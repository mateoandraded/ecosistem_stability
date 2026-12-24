import { simulate } from '../src/life.ts'
import { writeFileSync } from 'node:fs'
import { roles, survivors } from '../src/eco.ts'
import { forward, messages } from '../src/gnn.ts'

let seed = 2026
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
const integer = (min, max) => min + Math.floor(random() * (max - min + 1))

function scenario() {
  const species = roles.flatMap((role, level) =>
    Array.from({ length: integer(1, 3) }, (_, i) => ({
      id: level + '-' + i,
      name: '',
      role,
      population: integer([35, 3, 1][level], [200, 12, 3][level]),
    })),
  )
  const density = 0.45 + 0.5 * random()
  const edges = species.flatMap((from) =>
    species
      .filter(
        (to) =>
          roles.indexOf(from.role) === roles.indexOf(to.role) + 1 &&
          random() < density,
      )
      .map((to) => ({
        from: from.id,
        to: to.id,
        weight: 0.15 + random() * 0.85,
      })),
  )
  const slots = Array.from({ length: 12 }, (_, i) => i)
  for (const s of species)
    s.slot = slots.splice(integer(0, slots.length - 1), 1)[0]
  const world = { species, edges }
  const results = Array.from({ length: 3 }, () =>
    Number(
      survivors(simulate(world, integer(1, 1e9), false).final) ===
        species.length,
    ),
  )
  return {
    nodes: messages(world),
    label: results.reduce((a, b) => a + b, 0) / results.length,
    results,
  }
}

const training = Array.from({ length: 2600 }, scenario)
const test = Array.from({ length: 600 }, scenario)
const validation = Array.from({ length: 600 }, scenario)
const model = {
  hidden: Array.from({ length: 16 }, () =>
    Array.from(
      { length: training[0].nodes[0].length },
      () => (random() - 0.5) * 0.6,
    ),
  ),
  output: Array.from({ length: 16 }, () => (random() - 0.5) * 0.6),
  bias: 0,
}

for (let epoch = 0; epoch < 55; epoch++) {
  const rate = 0.05 / (1 + epoch / 25)
  for (const { nodes, label } of training) {
    const { activations, pooled, score } = forward(model, nodes)
    const error = score - label
    for (const [unit, weights] of model.hidden.entries()) {
      const slope = (error * model.output[unit]) / nodes.length
      for (const [i, node] of nodes.entries()) {
        const delta = rate * slope * (1 - activations[i][unit] ** 2)
        for (const [j, x] of node.entries()) weights[j] -= delta * x
      }
      model.output[unit] -= rate * error * pooled[unit]
    }
    model.bias -= rate * error
  }
}

function evaluate(examples, threshold) {
  const confusion = { tp: 0, fp: 0, tn: 0, fn: 0 }
  for (const { score, label } of examples) {
    const predicted = score >= threshold
    confusion[label ? (predicted ? 'tp' : 'fn') : predicted ? 'fp' : 'tn']++
  }
  return confusion
}

const scoreExamples = (examples) =>
  examples.flatMap(({ nodes, results }) =>
    results.map((label) => ({ score: forward(model, nodes).score, label })),
  )
const f1 = ({ tp, fp, fn }) => (2 * tp) / (2 * tp + fp + fn || 1)
const validationScores = scoreExamples(validation)
let threshold = 0.5,
  bestF1 = 0
for (let cut = 20; cut <= 95; cut++) {
  const candidate = cut / 100
  const quality = f1(evaluate(validationScores, candidate))
  if (quality > bestF1) {
    threshold = candidate
    bestF1 = quality
  }
}
const confusion = evaluate(scoreExamples(test), threshold)
const { tp, fp, tn, fn } = confusion
const base = training.reduce((sum, x) => sum + x.label, 0) / training.length
const scores = scoreExamples(test)
const brier = (fn) =>
  scores.reduce((sum, x) => sum + (fn(x) - x.label) ** 2, 0) / scores.length
const metrics = {
  brier: brier((x) => x.score),
  constantBrier: brier(() => base),
  runs: scores.length,
  training: training.length,
  validation: validation.length,
  test: test.length,
  threshold,
  confusion,
  accuracy: (tp + tn) / scores.length,
  baseline: Math.max(tp + fn, tn + fp) / scores.length,
  precision: tp / (tp + fp || 1),
  recall: tp / (tp + fn || 1),
  f1: f1(confusion),
}
writeFileSync(
  new URL('../src/model.json', import.meta.url),
  JSON.stringify({ model, metrics }, null, 2) + '\n',
)
console.log(metrics)
