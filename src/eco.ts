export const roles = ['Productor', 'Herbívoro', 'Carnívoro'] as const
export type Role = (typeof roles)[number]
export type Species = {
  id: string
  name: string
  role: Role
  population: number
  slot?: number
}
export type Edge = { from: string; to: string; weight: number }
export type World = { species: Species[]; edges: Edge[] }
export type Frame = Record<string, number>
export const horizon = 40

export const presets: Record<string, World> = {
  'Bosque andino': {
    species: [
      { id: 'grass', name: 'Pajonal', role: 'Productor', population: 160 },
      { id: 'shrub', name: 'Mortiño', role: 'Productor', population: 115 },
      { id: 'rabbit', name: 'Conejo', role: 'Herbívoro', population: 58 },
      { id: 'deer', name: 'Venado', role: 'Herbívoro', population: 43 },
      { id: 'fox', name: 'Zorro', role: 'Carnívoro', population: 16 },
      { id: 'puma', name: 'Puma', role: 'Carnívoro', population: 10 },
    ],
    edges: [
      { from: 'rabbit', to: 'grass', weight: 0.8 },
      { from: 'rabbit', to: 'shrub', weight: 0.3 },
      { from: 'deer', to: 'shrub', weight: 0.9 },
      { from: 'deer', to: 'grass', weight: 0.4 },
      { from: 'fox', to: 'rabbit', weight: 0.9 },
      { from: 'puma', to: 'deer', weight: 0.8 },
    ],
  },
}
const forest = presets['Bosque andino']
presets['Rescate del conejo'] = {
  ...forest,
  edges: forest.edges.filter((e) => e.from !== 'rabbit'),
}
presets['Sin productores'] = {
  ...forest,
  species: forest.species.map((s) =>
    s.role === 'Productor' ? { ...s, population: 0 } : s,
  ),
}
presets['Presión de depredadores'] = {
  ...forest,
  species: forest.species.map((s) =>
    s.role === 'Carnívoro' ? { ...s, population: 160 } : s,
  ),
}

export function initialFrame(world: World): Frame {
  return Object.fromEntries(world.species.map((s) => [s.id, s.population]))
}

export function advance(world: World, frame: Frame): Frame {
  const demand: Frame = {},
    eaten: Frame = {},
    food: Frame = {}
  const flows = world.edges.map((edge) => {
    const predator = frame[edge.from],
      prey = frame[edge.to]
    const amount = (0.32 * edge.weight * predator * prey) / (24 + prey)
    demand[edge.to] = (demand[edge.to] ?? 0) + amount
    return { ...edge, amount }
  })
  for (const { from, to, amount } of flows) {
    const consumed = amount * Math.min(1, frame[to] / (demand[to] || 1))
    eaten[to] = (eaten[to] ?? 0) + consumed
    food[from] = (food[from] ?? 0) + consumed
  }
  return Object.fromEntries(
    world.species.map(({ id, role }) => {
      const n = frame[id]
      const growth =
        role === 'Productor'
          ? 0.27 * n * (1 - n / 200)
          : 0.45 * (food[id] ?? 0) - 0.075 * n - 0.0005 * n * n
      const next = n + growth - (eaten[id] ?? 0)
      return [id, next < 1 ? 0 : next]
    }),
  )
}

export function forecast(world: World, steps = horizon): Frame[] {
  const frames = [initialFrame(world)]
  for (let step = 0; step < steps; step++)
    frames.push(advance(world, frames[step]))
  return frames
}

export function survivors(frame: Frame) {
  return Object.values(frame).filter((n) => n >= 1).length
}
