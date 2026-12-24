import { Leaf, PawPrint, Rabbit } from '@phosphor-icons/react'
import { roles, type Frame, type Role, type World } from './eco.ts'

export const colors: Record<Role, string> = {
  Productor: '#a8dc77',
  Herbívoro: '#f1c479',
  Carnívoro: '#ee947f',
}
export const glyphs = {
  Productor: Leaf,
  Herbívoro: Rabbit,
  Carnívoro: PawPrint,
}

export function Network({
  world,
  frame,
  selected,
  select,
}: {
  world: World
  frame: Frame
  selected: string
  select: (id: string) => void
}) {
  const subscripts = '₀₁₂₃₄₅₆₇₈₉'
  const points = new Map(
    roles.flatMap((role, layer) => {
      const group = world.species.filter((s) => s.role === role)
      return group.map(
        (s, index) =>
          [
            s.id,
            {
              x: (760 * (index + 1)) / (group.length + 1),
              y: 300 - 112 * layer,
            },
          ] as const,
      )
    }),
  )
  return (
    <div className="network">
      <svg viewBox="0 0 760 365" aria-label="Red trófica dirigida">
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#799385" />
          </marker>
        </defs>
        {[76, 188, 300].map((y) => (
          <line className="guide" key={y} x1="26" x2="734" y1={y} y2={y} />
        ))}
        {world.edges.map((e) => {
          const a = points.get(e.from)!,
            b = points.get(e.to)!
          const length = Math.hypot(b.x - a.x, b.y - a.y)
          const dx = (b.x - a.x) / length,
            dy = (b.y - a.y) / length
          return (
            <g key={e.from + ':' + e.to}>
              <line
                className={
                  selected === e.from || selected === e.to
                    ? 'edge highlighted'
                    : 'edge'
                }
                x1={a.x + dx * 27}
                y1={a.y + dy * 27}
                x2={b.x - dx * 32}
                y2={b.y - dy * 32}
                strokeWidth={1 + 2 * e.weight}
                markerEnd="url(#arrow)"
              >
                <title>Peso wᵢⱼ = {e.weight}</title>
              </line>
              {(selected === e.from || selected === e.to) && (
                <text
                  className="edge-weight"
                  x={a.x + (b.x - a.x) * 0.64}
                  y={a.y + (b.y - a.y) * 0.64 - 8}
                  textAnchor="middle"
                >
                  {e.weight.toFixed(2)}
                </text>
              )}
            </g>
          )
        })}
        {world.species.map((s, index) => {
          const { x, y } = points.get(s.id)!
          const symbol =
            'v' +
            String(index + 1).replace(
              /\d/g,
              (digit) => subscripts[Number(digit)],
            )
          return (
            <g
              key={s.id}
              transform={`translate(${x} ${y})`}
              className="node"
              role="button"
              tabIndex={0}
              aria-label={`Seleccionar ${s.name}`}
              aria-pressed={selected === s.id}
              onClick={() => select(s.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  select(s.id)
                }
              }}
            >
              <circle
                r="32"
                fill="none"
                stroke={colors[s.role]}
                opacity={selected === s.id ? 0.9 : 0.15}
              />
              <circle
                r="25"
                fill="#20362c"
                stroke={colors[s.role]}
                opacity={frame[s.id] ? 1 : 0.45}
              />
              <text
                className="node-symbol"
                y="7"
                textAnchor="middle"
                fill={colors[s.role]}
              >
                {symbol}
              </text>
              <text className="node-name" y="46" textAnchor="middle">
                {s.name.length > 16 ? s.name.slice(0, 15) + '…' : s.name}
              </text>
            </g>
          )
        })}
      </svg>
      {!world.species.length && (
        <p className="empty">Agrega una especie para empezar.</p>
      )}
    </div>
  )
}

export function Chart({ world, frames, step }: { world: World; frames: Frame[]; step: number }) {
  const maximum = Math.max(1, ...frames.flatMap(frame => Object.values(frame)))
  const palette = ['#468447','#bc7c27','#bb563c','#357780','#855298','#4e63ad']
  const dashes = ['none', '5 3']
  return <><svg className="chart" viewBox="0 0 760 160" role="img" aria-label="Proyección de poblaciones por paso">
    {[15, 55, 95, 135].map(y => <line key={y} x1="36" x2="740" y1={y} y2={y} stroke="#dce5db" />)}
    <text x="0" y="20">{Math.ceil(maximum)}</text><text x="12" y="139">0</text>
    <text x="34" y="155">0</text><text x="722" y="155">{frames.length - 1}</text>
    <line x1={36 + 704 * step / (frames.length-1)} x2={36 + 704 * step / (frames.length-1)} y1="15" y2="135" stroke="#42634b" strokeDasharray="4 4"/>
    {world.species.map((s, i) => <polyline key={s.id} fill="none" stroke={palette[i % palette.length]} strokeDasharray={dashes[Math.floor(i / palette.length)]} strokeWidth="2"
      points={frames.map((frame, t) => `${36 + 704 * t / (frames.length-1)},${135 - 120 * frame[s.id] / maximum}`).join(' ')}>
      <title>{s.name}</title></polyline>)}
  </svg><ul className="chart-key">{world.species.map((s, i) => <li key={s.id}>
    <svg width="18" height="6" aria-hidden="true"><line x1="0" x2="18" y1="3" y2="3" stroke={palette[i % palette.length]} strokeDasharray={dashes[Math.floor(i / palette.length)]} strokeWidth="2"/></svg>
    {s.name}
  </li>)}</ul></>
}

