import { useEffect } from 'react'
import { ClusterCanvas } from '../canvas/ClusterCanvas'
import { MetricsDiff } from './MetricsDiff'
import { useSimulationStore } from '../../store/simulationStore'
import type { SimulationConfig } from '../../engine/types'

const defaultCompareConfig: SimulationConfig = {
  dataset: 'leafybank',
  datasetConfig: { docCount: 1000 },
  shardKey: [{ field: '_id', type: 'hashed' }],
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

function formatKey(state: { config: { shardKey: { field: string; type: string }[] } } | null): string {
  if (!state) return '?'
  return state.config.shardKey.map(f => `${f.field}: ${f.type === 'hashed' ? '"hashed"' : '1'}`).join(', ')
}

export function CompareMode() {
  const state = useSimulationStore((s) => s.state)
  const compareState = useSimulationStore((s) => s.compareState)
  const compareState2 = useSimulationStore((s) => s.compareState2)
  const compareEvents = useSimulationStore((s) => s.compareEvents)
  const compareEvents2 = useSimulationStore((s) => s.compareEvents2)
  const initCompare = useSimulationStore((s) => s.initCompare)

  const isTriple = compareState2 !== null

  useEffect(() => {
    if (!compareState) {
      initCompare(defaultCompareConfig)
    }
  }, [compareState, initCompare])

  if (isTriple) {
    return (
      <div className="relative w-full h-full flex">
        <div className="w-1/3 h-full border-r border-evergreen relative">
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-1 text-[10px] font-mono text-spring-green">
            {`{ ${formatKey(state)} }`}
          </div>
          <ClusterCanvas />
        </div>
        <div className="w-1/3 h-full border-r border-evergreen relative">
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-1 text-[10px] font-mono text-deep-orange">
            {`{ ${formatKey(compareState)} }`}
          </div>
          <ClusterCanvas overrideState={compareState} overrideEvents={compareEvents} />
        </div>
        <div className="w-1/3 h-full relative">
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-1 text-[10px] font-mono text-lavender">
            {`{ ${formatKey(compareState2)} }`}
          </div>
          <ClusterCanvas overrideState={compareState2} overrideEvents={compareEvents2} />
        </div>
        {state && compareState && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
            <MetricsDiff stateA={state} stateB={compareState} stateC={compareState2} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative w-full h-full flex">
      <div className="w-1/2 h-full border-r border-evergreen relative">
        <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-1 text-[10px] font-mono text-spring-green">
          {`{ ${formatKey(state)} }`}
        </div>
        <ClusterCanvas />
      </div>
      <div className="w-1/2 h-full relative">
        <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-1 text-[10px] font-mono text-deep-orange">
          {`{ ${formatKey(compareState)} }`}
        </div>
        <ClusterCanvas overrideState={compareState} overrideEvents={compareEvents} />
      </div>
      {state && compareState && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <MetricsDiff stateA={state} stateB={compareState} />
        </div>
      )}
    </div>
  )
}
