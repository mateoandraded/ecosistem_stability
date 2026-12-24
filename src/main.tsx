import { simulate, ticksPerDay } from './life'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  Brain,
  CaretRight,
  GithubLogo,
  Graph,
  Leaf,
  Pause,
  Play,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react'
import '@fontsource-variable/outfit'
import '@fontsource/ibm-plex-mono/400.css'
import {
  horizon,
  presets,
  roles,
  survivors,
  type Role,
  type World,
} from './eco.ts'
import { predict } from './gnn.ts'
import trained from './model.json'
import { Chart, colors, glyphs, Network } from './visuals.tsx'
import './style.css'
import { Farm } from './Farm'

type Editor = 'species' | 'edge' | 'method'
const percentage = (value: number) =>
  new Intl.NumberFormat('es', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(value)
const repo = 'https://github.com/mateoandraded/ecosistem_stability'

function App() {
  const [game, setGame] = useState(true)
  const [scenario, setScenario] = useState('Bosque andino')
  const [world, setWorld] = useState<World>(presets[scenario])
  const [tick, setTick] = useState(0)
  const step = Math.floor(tick / ticksPerDay)
  const setStep = (day: number) => setTick(day * ticksPerDay)
  const [seed, setSeed] = useState(42)
  const [computing, setComputing] = useState(false)
  const [trialError, setTrialError] = useState(false)
  const [trials, setTrials] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  const [selected, select] = useState('')
  const [editor, setEditor] = useState<Editor>()
  const [source, setSource] = useState('')
  const [error, setError] = useState('')
  const [observation, setObservation] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const history = useMemo(() => simulate(world, seed).history, [world, seed])
  const frames = useMemo(
    () => history.filter((_, i) => i % ticksPerDay === 0).map((s) => s.frame),
    [history],
  )
  const score = useMemo(() => predict(trained.model, world), [world])
  const frame = history[tick].frame
  const finalSurvivors = survivors(frames[horizon])
  const active = world.species.find((s) => s.id === selected)
  const validSource = world.species.find((s) => s.id === source)
  const consumers = world.species.filter((s) => s.role !== 'Productor')
  const { metrics } = trained

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(
      () => setTick((n) => Math.min(horizon * ticksPerDay, n + 1)),
      180,
    )
    return () => window.clearInterval(timer)
  }, [playing])
  useEffect(() => {
    if (step === horizon) setPlaying(false)
  }, [step])
  useEffect(() => {
    if (editor && !dialog.current?.open) dialog.current?.showModal()
    if (!editor && dialog.current?.open) dialog.current.close()
  }, [editor])

  useEffect(() => {
    if (!computing) return
    const worker = new Worker(new URL('./trials.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }) => {
      setTrials(data)
      setComputing(false)
    }
    worker.onerror = () => {
      setComputing(false)
      setTrialError(true)
    }
    worker.postMessage(world)
    return () => worker.terminate()
  }, [world, computing])

  function update(next: World) {
    setWorld(next)
    setTrials(null)
    setComputing(false)
    setTrialError(false)
    setSeed(42)
    setPlaying(false)
    setStep(0)
    setObservation('')
  }

  function open(next: Editor) {
    setError('')
    setSource(consumers[0]?.id ?? '')
    setPlaying(false)
    setEditor(next)
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (editor === 'species') {
      const name = String(data.get('name')).trim()
      const role = data.get('role') as Role
      const population = Number(data.get('population'))
      if (
        !name ||
        world.species.some(
          (s) =>
            s.id !== active?.id && s.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        setError('Escribe un nombre distinto para esta especie.')
        return
      }
      const species = {
        id: active?.id ?? crypto.randomUUID(),
        name,
        role,
        population,
        slot: active?.slot,
      }
      if (active) {
        const edges =
          role === 'Productor'
            ? world.edges.filter((e) => e.from !== species.id)
            : world.edges
        update({
          species: world.species.map((s) =>
            s.id === species.id ? species : s,
          ),
          edges,
        })
      } else update({ ...world, species: [...world.species, species] })
      select(species.id)
    } else {
      const to = String(data.get('target'))
      const edge = { from: source, to, weight: Number(data.get('weight')) }
      update({
        ...world,
        edges: [
          ...world.edges.filter((e) => e.from !== source || e.to !== to),
          edge,
        ],
      })
    }
    setEditor(undefined)
  }

  function label(value: string) {
    try {
      const stored: unknown[] = JSON.parse(
        localStorage.getItem('eco-observations') ?? '[]',
      )
      localStorage.setItem(
        'eco-observations',
        JSON.stringify([...stored, { world, label: value }]),
      )
      setObservation('Etiqueta guardada en este navegador.')
    } catch {
      setObservation('El navegador no pudo guardar la etiqueta.')
    }
  }

  return (
    <>
      {game ? (
        <Farm
          snapshot={history[tick]}
          reroll={() => {
            setSeed(seed + 1)
            setStep(0)
            setPlaying(true)
          }}
          world={world}
          frames={frames}
          step={step}
          score={score}
          playing={playing}
          scenario={scenario}
          changeScenario={(name) => {
            setScenario(name)
            select('')
            update(presets[name])
          }}
          update={update}
          seek={(day) => {
            setPlaying(false)
            setStep(day)
          }}
          toggle={() => {
            if (step === horizon) setStep(0)
            setPlaying(!playing)
          }}
          lab={() => {
            setPlaying(false)
            setGame(false)
          }}
          info={() => open('method')}
          edit={(id) => {
            setPlaying(false)
            select(id)
            open('species')
          }}
        />
      ) : (
        <>
          <button
            className="back-game primary-button"
            onClick={() => setGame(true)}
          >
            Volver al valle
          </button>
          <header className="top">
            <div className="wrap top-inner">
              <a className="brand" href="./">
                <span>
                  <Leaf size={21} weight="fill" />
                </span>{' '}
                ecosistema<span className="brand-dot">.</span>
              </a>
              <a className="repo" href={repo}>
                <GithubLogo size={19} /> <span>Código fuente</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </header>
          <main className="wrap">
            <section className="intro">
              <div>
                <p className="eyebrow">
                  <span /> LABORATORIO DE ECOLOGÍA COMPUTACIONAL
                </p>
                <h1>
                  Explora un ecosistema<span>.</span>
                </h1>
                <p className="subtitle">
                  Conecta especies, altera el equilibrio y observa cómo
                  evoluciona la red.
                </p>
              </div>
              <label className="scenario">
                ESCENARIO
                <select
                  value={scenario}
                  onChange={(e) => {
                    setScenario(e.target.value)
                    select('')
                    update(presets[e.target.value])
                  }}
                >
                  {Object.keys(presets).map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
            </section>
            <div className="layout">
              <div className="primary">
                <section className="board">
                  <div className="board-head">
                    <div>
                      <p className="eyebrow">
                        <Graph size={15} /> GRAFO DIRIGIDO
                      </p>
                      <h2>Red trófica</h2>
                    </div>
                    <span className="step">
                      PASO {String(step).padStart(2, '0')} / {horizon}
                    </span>
                  </div>
                  <Network
                    world={world}
                    frame={frame}
                    selected={selected}
                    select={select}
                  />
                  <div className="board-foot">
                    {roles.map((role) => (
                      <span key={role}>
                        <i style={{ background: colors[role] }} />
                        {role}
                      </span>
                    ))}
                    <small>Consumidor → alimento</small>
                  </div>
                </section>
                <section className="timeline">
                  <div className="timeline-head">
                    <h2>Evolución poblacional</h2>
                    <div className="controls">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Reiniciar tiempo"
                        onClick={() => {
                          setPlaying(false)
                          setStep(0)
                        }}
                      >
                        <ArrowCounterClockwise size={18} />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Avanzar un paso"
                        disabled={step === horizon}
                        onClick={() => {
                          setPlaying(false)
                          setStep(step + 1)
                        }}
                      >
                        <CaretRight size={18} />
                      </button>
                      <button
                        type="button"
                        className="primary-button"
                        disabled={!world.species.length}
                        onClick={() => {
                          if (step === horizon) setStep(0)
                          setPlaying(!playing)
                        }}
                      >
                        {playing ? (
                          <Pause weight="fill" />
                        ) : (
                          <Play weight="fill" />
                        )}
                        {playing ? 'Pausar' : 'Simular'}
                      </button>
                    </div>
                  </div>
                  <Chart world={world} frames={frames} step={step} />
                  <input
                    aria-label="Paso de simulación"
                    type="range"
                    min={0}
                    max={horizon}
                    value={step}
                    onChange={(e) => {
                      setPlaying(false)
                      setStep(Number(e.target.value))
                    }}
                  />
                </section>
              </div>
              <aside className="sidebar">
                <section className="insight">
                  <p className="eyebrow">
                    <Brain size={17} /> PREDICCIÓN GNN
                  </p>
                  <div className="score">
                    {score === null ? '—' : percentage(score)}
                  </div>
                  <h2>Coexistencia al paso {horizon}</h2>
                  <p>
                    Puntaje del modelo para que todas las especies sobrevivan.
                  </p>
                  <div className="meter">
                    <i style={{ width: `${(score ?? 0) * 100}%` }} />
                  </div>
                  <div className="comparison">
                    <span>Resultado simulado</span>
                    <strong>
                      {world.species.length
                        ? `${finalSurvivors} / ${world.species.length} sobreviven`
                        : '—'}
                    </strong>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => open('method')}
                  >
                    Cómo funciona <ArrowUpRight size={14} />
                  </button>
                </section>
                <section className="inventory">
                  <div className="section-head">
                    <h2>
                      Especies <small>{world.species.length}</small>
                    </h2>
                    <button
                      className="icon-button"
                      aria-label="Agregar especie"
                      disabled={world.species.length >= 12}
                      onClick={() => {
                        select('')
                        open('species')
                      }}
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                  {world.species.map((s) => {
                    const Icon = glyphs[s.role]
                    return (
                      <button
                        key={s.id}
                        className="species-row"
                        aria-pressed={s.id === selected}
                        onClick={() => select(s.id)}
                      >
                        <span className={'role-icon ' + s.role}>
                          <Icon size={20} />
                        </span>
                        <span>
                          {s.name}
                          <small>{s.role}</small>
                        </span>
                        <strong>
                          {frame[s.id]
                            ? Math.max(1, Math.round(frame[s.id]))
                            : 0}
                        </strong>
                      </button>
                    )
                  })}
                  {active && (
                    <div className="row-actions">
                      <button onClick={() => open('species')}>
                        Editar {active.name}
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Eliminar ${active.name}`}
                        onClick={() => {
                          update({
                            species: world.species.filter(
                              (s) => s.id !== selected,
                            ),
                            edges: world.edges.filter(
                              (e) => e.from !== selected && e.to !== selected,
                            ),
                          })
                          select('')
                        }}
                      >
                        <Trash size={17} />
                      </button>
                    </div>
                  )}
                </section>
                <section className="inventory">
                  <div className="section-head">
                    <h2>
                      Relaciones <small>{world.edges.length}</small>
                    </h2>
                    <button
                      className="icon-button"
                      aria-label="Agregar relación"
                      disabled={!consumers.length || world.species.length < 2}
                      onClick={() => open('edge')}
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                  {world.edges.map((e) => (
                    <div className="edge-row" key={e.from + ':' + e.to}>
                      <span>
                        {world.species.find((s) => s.id === e.from)?.name} →{' '}
                        {world.species.find((s) => s.id === e.to)?.name}
                      </span>
                      <small>{e.weight.toFixed(2)}</small>
                      <button
                        className="icon-button"
                        aria-label={`Eliminar relación ${e.from} a ${e.to}`}
                        onClick={() =>
                          update({
                            ...world,
                            edges: world.edges.filter((other) => other !== e),
                          })
                        }
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </section>
              </aside>
            </div>
          </main>
          <footer className="wrap">Ecosistema · Simulación educativa</footer>
        </>
      )}
      <dialog ref={dialog} onClose={() => setEditor(undefined)}>
        {editor && (
          <>
            <div className="section-head">
              <h2>
                {editor === 'method'
                  ? 'Cómo funciona'
                  : editor === 'edge'
                    ? 'Relación trófica'
                    : active
                      ? 'Editar especie'
                      : 'Nueva especie'}
              </h2>
              <button
                className="icon-button"
                aria-label="Cerrar"
                onClick={() => setEditor(undefined)}
              >
                <X size={20} />
              </button>
            </div>
            {editor === 'method' ? (
              <div className="method">
                <p>
                  Cada día tiene seis turnos. Los animales gastan energía,
                  buscan alimento, huyen y pueden tener crías. Las plantas
                  regeneran biomasa. La posición inicial y el azar cambian los
                  encuentros. Semilla de esta partida · {seed}.
                </p>
                <button
                  className="primary-button"
                  disabled={!world.species.length || computing}
                  onClick={() => {
                    setTrialError(false)
                    setTrials(null)
                    setComputing(true)
                  }}
                >
                  {computing ? 'Calculando…' : 'Simular 30 partidas'}
                </button>
                {trialError && (
                  <p role="alert">El cálculo falló. Vuelve a intentarlo.</p>
                )}
                {trials !== null && (
                  <p>
                    En {trials} de 30 partidas sobrevivieron todas las especies
                    ({percentage(trials / 30)}).
                  </p>
                )}
                <p>
                  La GNN usa la distancia inicial, la población inicial y
                  mensajes ponderados de presas y depredadores. Aprendió con{' '}
                  {metrics.training} escenarios sintéticos. En {metrics.runs}{' '}
                  partidas de {metrics.test} grafos de prueba obtuvo{' '}
                  {percentage(metrics.accuracy)} de acierto y F1 de{' '}
                  {percentage(metrics.f1)} con un umbral de{' '}
                  {percentage(metrics.threshold)}. La clase mayoritaria obtiene{' '}
                  {percentage(metrics.baseline)} de acierto.
                </p>
                <p>
                  El error de Brier fue {metrics.brier.toFixed(3)} frente a{' '}
                  {metrics.constantBrier.toFixed(3)} de una predicción
                  constante. Menos es mejor. El puntaje describe el modelo
                  didáctico. La etiqueta se guarda localmente para revisión y el
                  entrenamiento se ejecuta por separado.
                </p>
                <div className="row-actions">
                  <button
                    disabled={!world.species.length}
                    onClick={() => label('estable')}
                  >
                    Etiquetar estable
                  </button>
                  <button
                    disabled={!world.species.length}
                    onClick={() => label('inestable')}
                  >
                    Etiquetar inestable
                  </button>
                </div>
                <p role="status">{observation}</p>
              </div>
            ) : (
              <form onSubmit={save}>
                {editor === 'species' ? (
                  <>
                    <label>
                      Nombre
                      <input
                        name="name"
                        required
                        maxLength={24}
                        defaultValue={active?.name}
                      />
                    </label>
                    <label>
                      Grupo
                      <select name="role" defaultValue={active?.role}>
                        {roles.map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Población inicial
                      <input
                        name="population"
                        type="number"
                        min="0"
                        max="200"
                        required
                        defaultValue={active?.population ?? 20}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Consumidor
                      <select
                        value={source}
                        onChange={(e) => setSource(e.target.value)}
                      >
                        {consumers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Alimento de {validSource?.name}
                      <select key={source} name="target" required>
                        {world.species
                          .filter((s) => s.id !== source)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      Intensidad (0,05–1)
                      <input
                        name="weight"
                        type="number"
                        min=".05"
                        max="1"
                        step=".05"
                        defaultValue=".5"
                        required
                      />
                    </label>
                    <small>
                      Si la relación ya existe, se actualizará su intensidad.
                    </small>
                  </>
                )}
                {error && <p role="alert">{error}</p>}
                <button className="primary-button" type="submit">
                  Guardar
                </button>
              </form>
            )}
          </>
        )}
      </dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
