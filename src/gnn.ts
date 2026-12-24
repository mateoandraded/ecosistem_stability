import { locations, center } from './life.ts'
import { roles, type World } from './eco.ts'

export type Model = { hidden: number[][]; output: number[]; bias: number }
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
const dot = (a: number[], b: number[]) =>
  a.reduce((sum, x, i) => sum + x * b[i], 0)

// Each node receives distinct, weighted messages from prey and predators.
export function messages(world: World): number[][] {
  const homes = locations(world).map(center)
  const byId = new Map(world.species.map((s, i) => [s.id, i]))
  const features = new Map(
    world.species.map((s) => [
      s.id,
      [
        ...roles.map((role) => Number(s.role === role)),
        Math.log1p(s.population) / 5,
      ],
    ]),
  )
  return world.species.map((s, index) => {
    let access = 0,
      pressure = 0,
      food = 0
    const prey = [0, 0, 0, 0],
      predators = [0, 0, 0, 0]
    for (const e of world.edges) {
      if (e.from !== s.id && e.to !== s.id) continue
      const other = byId.get(e.from === s.id ? e.to : e.from)!
      const distance = Math.hypot(
        homes[other].x - homes[index].x,
        homes[other].y - homes[index].y,
      )
      const proximity = e.weight / (1 + distance / 40)
      if (e.from === s.id) {
        access += proximity
        food += e.weight * world.species[other].population
      } else pressure += proximity * world.species[other].population
      if (e.from === s.id)
        features.get(e.to)!.forEach((x, i) => {
          prey[i] += e.weight * x
        })
      if (e.to === s.id)
        features.get(e.from)!.forEach((x, i) => {
          predators[i] += e.weight * x
        })
    }
    return [
      ...features.get(s.id)!,
      ...prey.map(Math.asinh),
      ...predators.map(Math.asinh),
      Math.asinh(access),
      Math.log1p(pressure / (1 + s.population)),
      Math.log1p(food / (1 + s.population)),
      Number(s.population === 0),
      Number(s.role !== 'Productor' && !food),
      1,
    ]
  })
}

export function forward(model: Model, nodes: number[][]) {
  const activations = nodes.map((node) =>
    model.hidden.map((unit) => Math.tanh(dot(unit, node))),
  )
  const pooled = model.output.map(
    (_, i) =>
      activations.reduce((sum, node) => sum + node[i], 0) / nodes.length,
  )
  return {
    activations,
    pooled,
    score: sigmoid(dot(pooled, model.output) + model.bias),
  }
}

export function predict(model: Model, world: World) {
  if (!world.species.length) return null
  if (world.species.some((s) => !s.population)) return 0
  return forward(model, messages(world)).score
}
