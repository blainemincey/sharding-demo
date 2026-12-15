import { useEffect } from 'react'
import { AppShell } from './components/layout/AppShell'
import { useSimulationStore } from './store/simulationStore'
import { useSimulationLoop } from './hooks/useSimulationLoop'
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

  useEffect(() => {
    if (!state) init(defaultConfig)
  }, [state, init])

  useSimulationLoop()

  return (
    <AppShell
      canvas={
        <div className="h-full flex items-center justify-center text-off-white/20 font-body text-lg">
          Cluster Canvas (Task 11)
        </div>
      }
      metrics={
        <div className="text-off-white/20 font-body text-sm">
          Metrics Panel (Task 13)
        </div>
      }
    />
  )
}
