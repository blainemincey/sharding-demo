import { useEffect } from 'react'
import { AppShell } from './components/layout/AppShell'
import { ClusterCanvas } from './components/canvas/ClusterCanvas'
import { MetricsPanel } from './components/metrics/MetricsPanel'
import { ScenarioRunner } from './components/scenarios/ScenarioRunner'
import { CompareMode } from './components/modes/CompareMode'
import { PresenterMode } from './components/modes/PresenterMode'
import { useSimulationStore } from './store/simulationStore'
import { useUIStore } from './store/uiStore'
import { useSimulationLoop } from './hooks/useSimulationLoop'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import type { SimulationConfig } from './engine/types'

const defaultConfig: SimulationConfig = {
  dataset: 'leafybank',
  datasetConfig: { docCount: 1000 },
  shardKey: [{ field: 'userId', type: 'range' }],
  shardCount: 3,
  chunkMaxSize: 128,
  workload: {
    readWriteRatio: 0.5,
    queryShapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }],
    insertsPerTick: 10,
    queriesPerTick: 5,
  },
  zones: [],
  balancerEnabled: true,
  seed: 42,
}

export default function App() {
  const init = useSimulationStore((s) => s.init)
  const state = useSimulationStore((s) => s.state)
  const tickCompare = useSimulationStore((s) => s.tickCompare)
  const isPlaying = useUIStore((s) => s.isPlaying)
  const mode = useUIStore((s) => s.mode)

  useEffect(() => {
    if (!state) init(defaultConfig)
  }, [state, init])

  useSimulationLoop()
  useKeyboardShortcuts()

  useEffect(() => {
    if (mode !== 'compare' || !isPlaying) return
    const id = setInterval(tickCompare, 100)
    return () => clearInterval(id)
  }, [mode, isPlaying, tickCompare])

  return (
    <AppShell
      canvas={
        <div className="relative w-full h-full">
          <ClusterCanvas />
          {mode === 'scenario' && <ScenarioRunner />}
        </div>
      }
      compareCanvas={<CompareMode />}
      presenterCanvas={<PresenterMode />}
      metrics={<MetricsPanel />}
    />
  )
}
