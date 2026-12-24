import { roles, type World } from './eco.ts'

export type Model = { hidden: number[][]; output: number[]; bias: number }
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0)

// Each node receives distinct, weighted messages from prey and predators.
export function messages(world: World): number[][] {
  const features = new Map(world.species.map(s => [
    s.id, [...roles.map(role => Number(s.role === role)), Math.log1p(s.population) / 5],
  ]))
  return world.species.map(s => {
    const prey = [0, 0, 0, 0], predators = [0, 0, 0, 0]
    for (const e of world.edges) {
      if (e.from === s.id) features.get(e.to)!.forEach((x, i) => { prey[i] += e.weight * x })
      if (e.to === s.id) features.get(e.from)!.forEach((x, i) => { predators[i] += e.weight * x })
    }
    return [...features.get(s.id)!, ...prey.map(Math.asinh), ...predators.map(Math.asinh), 1]
  })
}

export function forward(model: Model, nodes: number[][]) {
  const activations = nodes.map(node => model.hidden.map(unit => Math.tanh(dot(unit, node))))
  const pooled = model.output.map((_, i) => activations.reduce((sum, node) => sum + node[i], 0) / nodes.length)
  return { activations, pooled, score: sigmoid(dot(pooled, model.output) + model.bias) }
}

export function predict(model: Model, world: World) {
  return world.species.length ? forward(model, messages(world)).score : null
}

