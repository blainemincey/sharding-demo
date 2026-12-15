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

export function CompareMode() {
  const state = useSimulationStore((s) => s.state)
  const compareState = useSimulationStore((s) => s.compareState)
  const compareState2 = useSimulationStore((s) => s.compareState2)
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
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-0.5 text-xs font-body text-spring-green">
            Key A
          </div>
          <ClusterCanvas />
        </div>
        <div className="w-1/3 h-full border-r border-evergreen relative">
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-0.5 text-xs font-body text-deep-orange">
            Key B
          </div>
          <ClusterCanvas overrideState={compareState} />
        </div>
        <div className="w-1/3 h-full relative">
          <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-0.5 text-xs font-body text-lavender">
            Key C
          </div>
          <ClusterCanvas overrideState={compareState2} />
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
        <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-0.5 text-xs font-body text-spring-green">
          Key A
        </div>
        <ClusterCanvas />
      </div>
      <div className="w-1/2 h-full relative">
        <div className="absolute top-2 left-2 z-10 bg-evergreen/80 rounded px-2 py-0.5 text-xs font-body text-deep-orange">
          Key B
        </div>
        <ClusterCanvas overrideState={compareState} />
      </div>
      {state && compareState && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <MetricsDiff stateA={state} stateB={compareState} />
        </div>
      )}
    </div>
  )
}
