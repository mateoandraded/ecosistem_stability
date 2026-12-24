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
      { id: 'rabbit', name: 'Conejo', role: 'Herbívoro', population: 6 },
      { id: 'deer', name: 'Venado', role: 'Herbívoro', population: 5 },
      { id: 'fox', name: 'Zorro', role: 'Carnívoro', population: 1 },
      { id: 'puma', name: 'Puma', role: 'Carnívoro', population: 1 },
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
  species: forest.species.map((s) =>
    s.id === 'rabbit' ? { ...s, population: 10 } : s,
  ),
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
    s.role === 'Carnívoro' ? { ...s, population: 9 } : s,
  ),
}

export function survivors(frame: Frame) {
  return Object.values(frame).filter((n) => n >= 1).length
}
