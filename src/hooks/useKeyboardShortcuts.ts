import { useEffect } from 'react'
import { useUIStore } from '../store/uiStore'
import { useSimulationStore } from '../store/simulationStore'
import { SCENARIOS } from '../components/scenarios/scenarioDefs'

export function useKeyboardShortcuts() {
  const mode = useUIStore((s) => s.mode)

  useEffect(() => {
    if (mode !== 'scenario' && mode !== 'presenter') return

    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return

      const { togglePlay, setMode, activeScenarioId, setScenarioStep, setScenario } = useUIStore.getState()
      const { reset, state, init } = useSimulationStore.getState()

      if (e.key === ' ') {
        e.preventDefault()
        togglePlay()
      }

      if (e.key === 'r' || e.key === 'R') {
        if (state) {
          reset()
          init(state.config)
        }
        if (activeScenarioId) {
          setScenarioStep(0)
        }
      }

      if (e.key === 'c' || e.key === 'C') {
        setMode('compare')
      }

      if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) {
          document.exitFullscreen()
        } else {
          document.documentElement.requestFullscreen()
        }
      }

      if (e.key === '0') {
        const idx = SCENARIOS.findIndex((s) => s.id === 'shard-by-year')
        if (idx >= 0) setScenario(SCENARIOS[idx]!.id)
      } else {
        const num = parseInt(e.key)
        if (num >= 1 && num <= 9 && num <= SCENARIOS.length) {
          setScenario(SCENARIOS[num - 1]!.id)
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mode])
}
