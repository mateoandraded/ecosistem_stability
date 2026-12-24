import { writeFileSync } from 'node:fs'
import { forecast, roles, survivors } from '../src/eco.ts'
import { forward, messages } from '../src/gnn.ts'

let seed = 2026
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32)
const integer = (min, max) => min + Math.floor(random() * (max - min + 1))

function scenario() {
  const species = roles.flatMap((role, level) => Array.from({ length: integer(1, 4) }, (_, i) => ({
    id: level + '-' + i, name: '', role,
    population: random() < .035 ? 0 : integer(2, [200, 100, 65][level]),
  })))
  const density = .45 + .5 * random()
  const edges = species.flatMap(from => species
    .filter(to => roles.indexOf(from.role) === roles.indexOf(to.role) + 1 && random() < density)
    .map(to => ({ from: from.id, to: to.id, weight: .15 + random() * .85 })))
  const world = { species, edges }
  return { nodes: messages(world), label: Number(survivors(forecast(world).at(-1)) === species.length) }
}

const training = Array.from({ length: 4000 }, scenario)
const test = Array.from({ length: 1000 }, scenario)
const validation = Array.from({ length: 1000 }, scenario)
const positives = training.filter(example => example.label).length
const classWeight = [training.length / (2 * (training.length - positives)), training.length / (2 * positives)]
const model = {
  hidden: Array.from({ length: 16 }, () => Array.from({ length: 13 }, () => (random() - .5) * .6)),
  output: Array.from({ length: 16 }, () => (random() - .5) * .6),
  bias: 0,
}

for (let epoch = 0; epoch < 55; epoch++) {
  const rate = .05 / (1 + epoch / 25)
  for (const { nodes, label } of training) {
    const { activations, pooled, score } = forward(model, nodes)
    const error = (score - label) * classWeight[label]
    for (const [unit, weights] of model.hidden.entries()) {
      const slope = error * model.output[unit] / nodes.length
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
    confusion[label ? (predicted ? 'tp' : 'fn') : (predicted ? 'fp' : 'tn')]++
  }
  return confusion
}

const scoreExamples = examples => examples.map(({ nodes, label }) => ({ score: forward(model, nodes).score, label }))
const f1 = ({ tp, fp, fn }) => 2 * tp / (2 * tp + fp + fn || 1)
const validationScores = scoreExamples(validation)
let threshold = .5, bestF1 = 0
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
const metrics = {
  training: training.length, validation: validation.length, test: test.length, threshold, confusion,
  accuracy: (tp + tn) / test.length,
  baseline: Math.max(tp + fn, tn + fp) / test.length,
  precision: tp / (tp + fp || 1),
  recall: tp / (tp + fn || 1),
  f1: f1(confusion),
}
writeFileSync(new URL('../src/model.json', import.meta.url), JSON.stringify({ model, metrics }, null, 2) + '\n')
console.log(metrics)

