import { Play, Pause, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { useSimulationStore } from '../../store/simulationStore'
import { SCENARIOS } from '../scenarios/scenarioDefs'

const speeds = [0.5, 1, 2, 4]

export function Header() {
  const { isPlaying, playbackSpeed, togglePlay, setSpeed, mode, setMode, activeScenarioId, setScenario } = useUIStore()
  const reset = useSimulationStore((s) => s.reset)
  const init = useSimulationStore((s) => s.init)
  const state = useSimulationStore((s) => s.state)

  const handleReset = () => {
    if (!state) return
    reset()
    init(state.config)
  }

  const handleScenarioChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value
    if (val === 'sandbox') {
      setScenario(null)
      setMode('sandbox')
    } else {
      setScenario(val)
      setMode('scenario')
    }
  }

  return (
    <header className="flex items-center justify-between px-4 py-2 bg-slate border-b border-evergreen">
      <h1 className="font-headline text-2xl uppercase tracking-wider text-spring-green">
        Shard Lab
      </h1>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={togglePlay}
            className="p-1.5 rounded bg-evergreen text-spring-green hover:bg-spring-green hover:text-slate transition-colors"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 rounded bg-evergreen text-spring-green hover:bg-spring-green hover:text-slate transition-colors"
            aria-label="Reset simulation"
          >
            <RotateCcw size={16} />
          </button>
          <div className="flex gap-1">
            {speeds.map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-0.5 rounded text-xs font-mono ${
                  playbackSpeed === s
                    ? 'bg-spring-green text-slate'
                    : 'bg-evergreen text-off-white hover:bg-spring-green/20'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {state && (
          <span className="font-mono text-xs text-off-white/60">
            tick {state.tick}
          </span>
        )}

        <select
          value={activeScenarioId ?? 'sandbox'}
          onChange={handleScenarioChange}
          className="bg-evergreen text-off-white text-xs font-body rounded px-2 py-1 border border-spring-green/20 outline-none focus:border-spring-green"
        >
          <option value="sandbox">Sandbox</option>
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex gap-1">
          {(['sandbox', 'scenario', 'compare', 'presenter'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-2 py-0.5 rounded text-xs font-body capitalize ${
                mode === m
                  ? 'bg-spring-green text-slate'
                  : 'bg-evergreen text-off-white hover:bg-spring-green/20'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
