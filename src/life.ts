import { horizon, type World, type Frame } from './eco.ts'

export const ticksPerDay = 6
export const slots = [8, 11, 5, 6, 0, 3, 9, 10, 4, 7, 1, 2]
export function locations(world: World) {
  const used = new Set(world.species.map((s) => s.slot))
  return world.species.map((s) => {
    const slot = s.slot ?? slots.find((i) => !used.has(i))!
    used.add(slot)
    return slot
  })
}
export function center(slot: number) {
  return { x: 12.5 + 25 * (slot % 4), y: 11 + 22 * Math.floor(slot / 4) }
}
export type Animal = {
  id: number
  kind: number
  x: number
  y: number
  energy: number
  age: number
  heading: number
  action: string
  rest: number
  alive: boolean
}
export type Snapshot = {
  animals: Animal[]
  frame: Frame
  births: number
  hunts: number
}
const bound = (x: number, max: number) => Math.max(3, Math.min(max - 3, x))
export function simulate(world: World, seed = 42, record = true) {
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { species, edges } = world
  const homes = locations(world).map(center)
  const diet = species.map((s) =>
    species.map(
      (t) => edges.find((e) => e.from === s.id && e.to === t.id)?.weight ?? 0,
    ),
  )
  const plants = species.map((s) => s.role === 'Productor')
  const hunters = species.map((s) => s.role === 'Carnívoro')
  const stock = species.map((s) => s.population)
  let nextId = 0,
    births = 0,
    hunts = 0
  function spawn(kind: number, x: number, y: number, baby = false): Animal {
    return {
      id: nextId++,
      kind,
      x,
      y,
      age: baby ? 0 : 30,
      energy: baby ? 43 : 35 + random() * 47,
      heading: random() * 6.28,
      action: 'Explora',
      rest: 0,
      alive: true,
    }
  }
  let animals: Animal[] = []
  species.forEach((s, k) => {
    if (plants[k]) return
    for (let i = 0; i < s.population; i++)
      animals.push(
        spawn(
          k,
          bound(homes[k].x + random() * 20 - 10, 100),
          bound(homes[k].y + random() * 18 - 9, 66),
        ),
      )
  })
  const history: Snapshot[] = []
  const frame = () =>
    Object.fromEntries(species.map((s, i) => [s.id, stock[i]]))
  function capture() {
    if (record)
      history.push({
        // Keep render order stable while the simulation shuffles turns.
        animals: animals.map((a) => ({ ...a })).sort((a, b) => a.id - b.id),
        frame: frame(),
        births,
        hunts,
      })
  }
  capture()
  for (let tick = 1; tick <= horizon * ticksPerDay; tick++) {
    const groups: Animal[][] = species.map(() => [])
    for (const a of animals) groups[a.kind].push(a)
    const babies: Animal[] = []
    for (let index = animals.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1))
      ;[animals[index], animals[swap]] = [animals[swap], animals[index]]
    }
    for (const a of animals) {
      if (!a.alive) continue
      const k = a.kind
      a.age++
      a.energy -= hunters[k] ? 0.53 : 0.83
      if (a.energy <= 0) {
        a.alive = false
        stock[k]--
        continue
      }
      if (a.rest > 0) {
        a.rest--
        continue
      }
      let target: { x: number; y: number } | undefined,
        victim: Animal | undefined,
        food = -1,
        best = Infinity,
        threat: Animal | undefined
      let danger = 13 ** 2
      for (let j = 0; j < species.length; j++) {
        if (!stock[j]) continue
        const weight = diet[k][j]
        if (diet[j][k])
          for (const other of groups[j]) {
            if (!other.alive || other.energy > 64 || other.rest) continue
            const distance = (other.x - a.x) ** 2 + (other.y - a.y) ** 2
            if (distance < danger) {
              danger = distance
              threat = other
            }
          }
        if (!weight || a.energy > 64) continue
        if (plants[j]) {
          const distance =
            ((homes[j].x - a.x) ** 2 + (homes[j].y - a.y) ** 2) / weight
          if (distance < best) {
            best = distance
            target = homes[j]
            food = j
            victim = undefined
          }
        } else
          for (const other of groups[j]) {
            if (!other.alive) continue
            const distance =
              ((other.x - a.x) ** 2 + (other.y - a.y) ** 2) / weight
            if (distance < best) {
              best = distance
              target = other
              victim = other
              food = j
            }
          }
      }
      let speed = 1.2
      if (threat) {
        a.heading =
          Math.atan2(a.y - threat.y, a.x - threat.x) + (random() - 0.5) * 1.2
        a.action = 'Huye'
        speed = 2.7
      } else if (target) {
        a.heading = Math.atan2(target.y - a.y, target.x - a.x)
        a.action = victim ? 'Persigue' : 'Busca alimento'
        speed = victim ? 3.25 : 2
        if (
          (target.x - a.x) ** 2 + (target.y - a.y) ** 2 < 16 &&
          random() < diet[k][food]
        ) {
          if (victim) {
            victim.alive = false
            stock[food]--
            hunts++
          } else
            stock[food] = Math.max(0, stock[food] - Math.min(3, stock[food]))
          a.energy = Math.min(108, a.energy + (victim ? 48 : 41))
          a.action = 'Come'
          a.rest = 5
          speed = 0
          a.heading = Math.atan2(33 - a.y, 50 - a.x) + (random() - 0.5) * 2.2
        }
      } else {
        a.heading += (random() - 0.5) * 0.78
        a.action = 'Explora'
      }
      a.x = bound(a.x + Math.cos(a.heading) * speed, 100)
      a.y = bound(a.y + Math.sin(a.heading) * speed, 66)
      if (a.x === 3 || a.x === 97) a.heading = Math.PI - a.heading
      if (a.y === 3 || a.y === 63) a.heading = -a.heading
      const capacity = hunters[k] ? 3 : 12
      if (
        a.age >= 30 &&
        a.energy >= 85 &&
        stock[k] < capacity &&
        random() < 0.18 * (1 - stock[k] / capacity)
      ) {
        babies.push(spawn(k, a.x, a.y, true))
        stock[k]++
        births++
        a.energy -= 47
        a.action = 'Cría'
        a.rest = 3
      }
    }
    animals = animals.filter((a) => a.alive).concat(babies)
    for (let k = 0; k < stock.length; k++)
      if (plants[k]) stock[k] += 0.045 * stock[k] * (1 - stock[k] / 200)
    capture()
  }
  return { history, final: frame() }
}
