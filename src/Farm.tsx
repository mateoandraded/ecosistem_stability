import { locations, type Snapshot } from './life'
import { memo, useState } from 'react'
import {
  ArrowCounterClockwise,
  Brain,
  CaretRight,
  ChartLine,
  Graph,
  Info,
  Pause,
  Play,
  Plus,
  Sun,
  X,
} from '@phosphor-icons/react'
import {
  horizon,
  presets,
  roles,
  survivors,
  type Frame,
  type World,
  type Species,
} from './eco'
import { Chart as PopulationChart } from './visuals'
import '@fontsource-variable/baloo-2'
import './farm.css'

const Chart = memo(PopulationChart)
const names = [
  'Pajonal',
  'Mortiño',
  'Zanahoria',
  'Conejo',
  'Venado',
  'Gallina',
  'Zorro',
  'Puma',
  'Lobo',
]
const ids = [
  'grass',
  'shrub',
  'carrot',
  'rabbit',
  'deer',
  'hen',
  'fox',
  'puma',
  'wolf',
]
const spriteIndex = (s: Species) =>
  ids.includes(s.id) ? ids.indexOf(s.id) : roles.indexOf(s.role) * 3
function Sprite({ index }: { index: number }) {
  return (
    <span
      className="sprite"
      style={{
        backgroundPosition:
          (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%',
      }}
    />
  )
}

interface Props {
  snapshot: Snapshot
  reroll: () => void
  world: World
  frames: Frame[]
  step: number
  playing: boolean
  score: number | null
  scenario: string
  changeScenario: (name: string) => void
  update: (next: World) => void
  seek: (n: number) => void
  toggle: () => void
  lab: () => void
  info: () => void
  edit: (id: string) => void
}

export function Farm({
  snapshot,
  reroll,
  world,
  frames,
  step,
  playing,
  score,
  scenario,
  changeScenario,
  update,
  seek,
  toggle,
  lab,
  info,
  edit,
}: Props) {
  const [pending, choose] = useState<number>()
  const [expanded, expand] = useState(false)
  const frame = snapshot.frame
  const count = survivors(frame)
  const full = world.species.length >= 12
  const rescue =
    scenario === 'Rescate del conejo' &&
    !world.edges.some((e) => e.from === 'rabbit')
  const positions = locations(world)
  const occupied = new Set(positions)
  function place(slot: number) {
    if (pending === undefined || occupied.has(slot) || full) return
    const level = Math.floor(pending / 3)
    const unit = {
      id: ids[pending],
      name: names[pending],
      role: roles[level],
      population: [100, 5, 1][level],
      slot,
    }
    const species = world.species.map((s, i) => ({ ...s, slot: positions[i] }))
    const distance = (position: number) =>
      Math.hypot(
        (position % 4) - (slot % 4),
        Math.floor(position / 4) - Math.floor(slot / 4),
      )
    const prey = species
      .filter((s) => roles.indexOf(s.role) === level - 1 && s.population)
      .sort((a, b) => distance(a.slot) - distance(b.slot))[0]
    const edges = prey
      ? [...world.edges, { from: unit.id, to: prey.id, weight: 0.85 }]
      : world.edges
    const hungry = species.filter(
      (s) =>
        roles.indexOf(s.role) === level + 1 &&
        distance(s.slot) <= 1.5 &&
        !edges.some((e) => e.from === s.id),
    )
    update({
      species: [...species, unit],
      edges: [
        ...edges,
        ...hungry.map((s) => ({ from: s.id, to: unit.id, weight: 0.85 })),
      ],
    })
    choose(undefined)
  }

  return (
    <main className={'farm ' + (playing ? 'running' : '')}>
      <header className="farm-top">
        <div className="logo">
          Eco<span>Valle</span>
        </div>
        <select
          className="glass"
          aria-label="Escenario de juego"
          value={scenario}
          onChange={(e) => {
            choose(undefined)
            changeScenario(e.target.value)
          }}
        >
          {Object.keys(presets).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button className="glass lab-link" onClick={lab}>
          <Graph size={22} /> Laboratorio
        </button>
      </header>
      <section className="glass clock-panel">
        <strong>
          <Sun weight="fill" color="#ffdc62" size={24} /> Día {step}{' '}
          <small>/ {horizon}</small>
        </strong>
        <input
          aria-label="Día"
          type="range"
          min="0"
          max={horizon}
          value={step}
          onChange={(e) => seek(+e.target.value)}
        />
        <div className="transport">
          <button aria-label="Reiniciar" onClick={() => seek(0)}>
            <ArrowCounterClockwise />
          </button>
          <button
            className="go"
            aria-label={playing ? 'Pausar' : 'Simular'}
            disabled={!world.species.length}
            onClick={toggle}
          >
            {playing ? <Pause weight="fill" /> : <Play weight="fill" />}
          </button>
          <button
            aria-label="Día siguiente"
            disabled={step === horizon}
            onClick={() => seek(step + 1)}
          >
            <CaretRight />
          </button>
        </div>
        <button className="reroll" onClick={reroll}>
          Nueva partida
        </button>
      </section>
      <button className="glass prediction" onClick={info}>
        <strong>
          <Brain size={21} /> Modelo GNN <Info size={15} />
        </strong>
        <b>
          {score === null
            ? '—'
            : (score * 100).toFixed(1).replace('.', ',') + ' %'}
        </b>
        <span>Coexistencia al día 40</span>
        <small>
          {count} de {world.species.length} con vida
        </small>
        <small>
          {snapshot.births} crías · {snapshot.hunts} capturas
        </small>
      </button>
      <div className="pasture">
        {pending === undefined &&
          snapshot.animals.map((a) => {
            const species = world.species[a.kind]
            const action = a.age < 12 ? 'Cría' : a.action
            return (
              <button
                className={
                  'critter ' +
                  (a.age < 12 ? 'baby ' : '') +
                  (Math.cos(a.heading) > 0 ? 'right' : '')
                }
                key={'a' + a.id}
                style={{
                  transform: `translate3d(${a.x}cqw, ${(a.y / 66) * 100}cqh, 0) translate(-50%, -60%) scale(${a.age < 12 ? 0.67 : 1})`,
                }}
                onClick={() => edit(species.id)}
                aria-label={species.name + ' · ' + action}
                title={
                  species.name +
                  ' · ' +
                  action +
                  ' · Energía ' +
                  Math.round(a.energy)
                }
              >
                <Sprite index={spriteIndex(species)} />
                <i
                  style={{
                    transform: `scaleX(${Math.min(100, a.energy) / 100})`,
                    background: a.energy < 25 ? '#ff754a' : '#afff62',
                  }}
                />
                {['Huye', 'Come', 'Cría', 'Persigue'].includes(action) && (
                  <em>
                    {action === 'Cría'
                      ? '♥'
                      : action === 'Huye'
                        ? '!'
                        : action === 'Come'
                          ? '+'
                          : '◎'}
                  </em>
                )}
              </button>
            )
          })}
        {Array.from({ length: 12 }, (_, slot) => {
          const i = positions.indexOf(slot)
          const species = world.species[i]
          if (!species)
            return pending === undefined ? (
              <div key={slot} />
            ) : (
              <button
                key={slot}
                className="plot"
                aria-label={'Colocar en parcela ' + (slot + 1)}
                onClick={() => place(slot)}
              >
                <Plus />
              </button>
            )
          if (pending === undefined && species.role !== 'Productor')
            return <div key={slot} />
          const population = Math.round(frame[species.id])
          return (
            <button
              key={slot}
              className={'unit ' + (population ? '' : 'extinct')}
              onClick={() => {
                choose(undefined)
                edit(species.id)
              }}
              aria-label={'Editar ' + species.name}
              title={species.name}
            >
              <Sprite index={spriteIndex(species)} />
              <span className="tag">
                {species.name} <b>{population}</b>
              </span>
            </button>
          )
        })}
      </div>
      <button
        className="glass radar"
        onClick={() => expand(true)}
        aria-label="Ampliar gráfica"
      >
        <strong>
          <ChartLine size={18} /> Poblaciones
        </strong>
        <Chart world={world} frames={frames} step={step} />
      </button>
      <div className="deck">
        <div className="mission">
          {rescue
            ? 'Planta una zanahoria junto al conejo'
            : pending !== undefined
              ? 'Coloca ' + names[pending] + ' en una parcela libre'
              : step === horizon
                ? count && count === world.species.length
                  ? '¡Valle en equilibrio!'
                  : 'Ajusta la red y vuelve a intentar'
                : full
                  ? 'Valle completo · Edita una especie'
                  : 'Mantén todas las especies vivas durante 40 días'}
        </div>
        <div className="cards glass">
          {names.map((name, i) => {
            const unit = world.species.find(
              (s) =>
                s.id === ids[i] || s.name.toLowerCase() === name.toLowerCase(),
            )
            return (
              <button
                key={name}
                className={unit ? 'placed' : ''}
                disabled={!unit && full}
                aria-pressed={pending === i}
                title={unit ? 'Editar ' + unit.name : 'Añadir ' + name}
                aria-label={unit ? 'Ficha de ' + unit.name : 'Añadir ' + name}
                onClick={() => {
                  if (unit) {
                    choose(undefined)
                    edit(unit.id)
                  } else {
                    seek(step)
                    choose(pending === i ? undefined : i)
                  }
                }}
              >
                <Sprite index={i} />
                {!unit ? (
                  <Plus weight="bold" />
                ) : (
                  <b className="quantity">{Math.round(frame[unit.id])}</b>
                )}
              </button>
            )
          })}
        </div>
      </div>
      {expanded && (
        <div className="shade" onClick={() => expand(false)}>
          <section
            role="dialog"
            aria-label="Poblaciones"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-head">
              <h2>Evolución poblacional</h2>
              <button
                className="icon-button"
                aria-label="Cerrar gráfica"
                onClick={() => expand(false)}
              >
                <X />
              </button>
            </div>
            <Chart world={world} frames={frames} step={step} />
            <input
              type="range"
              aria-label="Ver día"
              min={0}
              max={horizon}
              value={step}
              onChange={(e) => seek(+e.target.value)}
            />
          </section>
        </div>
      )}
    </main>
  )
}
