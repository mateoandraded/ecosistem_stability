import { survivors, type World } from './eco'
import { simulate } from './life'

self.onmessage = ({ data: world }: MessageEvent<World>) => {
  let wins = 0
  for (let i = 0; i < 30; i++) {
    const { final } = simulate(world, 10000 + i, false)
    if (survivors(final) === world.species.length) wins++
  }
  self.postMessage(wins)
}
