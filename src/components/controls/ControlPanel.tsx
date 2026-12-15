import { useState } from 'react'
import { DatasetPicker } from './DatasetPicker'
import { ShardKeyBuilder } from './ShardKeyBuilder'
import { ClusterControls } from './ClusterControls'
import { WorkloadControls, queryPatterns } from './WorkloadControls'
import { ZipfSlider } from './ZipfSlider'
import { ZoneEditor } from './ZoneEditor'
import { useSimulationStore } from '../../store/simulationStore'
import type { DatasetType, ShardKey, SimulationConfig, WriteTypeMix } from '../../engine/types'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-body text-xs uppercase tracking-widest text-spring-green border-b border-spring-green/20 pb-1">
        {title}
      </h3>
      {children}
    </div>
  )
}

export function ControlPanel() {
  const state = useSimulationStore((s) => s.state)
  const init = useSimulationStore((s) => s.init)
  const setBalancer = useSimulationStore((s) => s.setBalancer)
  const addZone = useSimulationStore((s) => s.addZone)
  const removeZone = useSimulationStore((s) => s.removeZone)
  const toggleSecondaryReads = useSimulationStore((s) => s.toggleSecondaryReads)
  const setWorkloadMix = useSimulationStore((s) => s.setWorkloadMix)

  const [dataset, setDataset] = useState<DatasetType>('leafybank')
  const [docCount, setDocCount] = useState(1000)
  const [shardKey, setShardKey] = useState<ShardKey>([{ field: 'userId', type: 'range' }])
  const [shardCount, setShardCount] = useState(3)
  const [chunkMaxSize, setChunkMaxSize] = useState(128)
  const [readWriteRatio, setReadWriteRatio] = useState(0.5)
  const [queryPattern, setQueryPattern] = useState(0)
  const [zipfSkew, setZipfSkew] = useState(1.0)
  const [recencySkew, setRecencySkew] = useState(0.5)

  const rebuildSim = (overrides: Partial<SimulationConfig> = {}) => {
    const config: SimulationConfig = {
      dataset,
      datasetConfig: { docCount, zipfSkew: dataset === 'leafybank' ? zipfSkew : undefined },
      shardKey,
      shardCount,
      chunkMaxSize,
      workload: {
        readWriteRatio,
        queryShapes: queryPatterns[queryPattern]?.shapes ?? [],
        insertsPerTick: 10,
        queriesPerTick: 5,
      },
      zones: state?.zones ?? [],
      balancerEnabled: state?.balancerEnabled ?? true,
      seed: 42,
      ...overrides,
    }
    init(config)
  }

  const handleDatasetChange = (d: DatasetType) => {
    setDataset(d)
    rebuildSim({ dataset: d })
  }

  const handleShardKeyChange = (key: ShardKey) => {
    setShardKey(key)
    if (key.length > 0) rebuildSim({ shardKey: key })
  }

  const handleShardCountChange = (n: number) => {
    setShardCount(n)
    rebuildSim({ shardCount: n })
  }

  const handleChunkSizeChange = (size: number) => {
    setChunkMaxSize(size)
    rebuildSim({ chunkMaxSize: size })
  }

  const handleDocCountChange = (count: number) => {
    setDocCount(count)
    rebuildSim({ datasetConfig: { docCount: count } })
  }

  const handleRatioChange = (ratio: number) => {
    setReadWriteRatio(ratio)
    rebuildSim({
      workload: {
        readWriteRatio: ratio,
        queryShapes: queryPatterns[queryPattern]?.shapes ?? [],
        insertsPerTick: 10,
        queriesPerTick: 5,
      },
    })
  }

  const handlePatternChange = (idx: number) => {
    setQueryPattern(idx)
    rebuildSim({
      workload: {
        readWriteRatio,
        queryShapes: queryPatterns[idx]?.shapes ?? [],
        insertsPerTick: 10,
        queriesPerTick: 5,
      },
    })
  }

  return (
    <aside className="h-full overflow-y-auto px-3 py-3 space-y-4 bg-slate border-r border-evergreen">
      <Section title="Dataset">
        <DatasetPicker
          current={dataset}
          docCount={docCount}
          onChange={handleDatasetChange}
          onDocCountChange={handleDocCountChange}
        />
      </Section>

      <Section title="Shard Key">
        <ShardKeyBuilder dataset={dataset} shardKey={shardKey} onChange={handleShardKeyChange} />
      </Section>

      <Section title="Cluster">
        <ClusterControls
          shardCount={shardCount}
          balancerEnabled={state?.balancerEnabled ?? true}
          chunkMaxSize={chunkMaxSize}
          onShardCountChange={handleShardCountChange}
          onBalancerChange={setBalancer}
          onChunkSizeChange={handleChunkSizeChange}
        />
      </Section>

      {dataset === 'leafybank' && (
        <Section title="Skew">
          <ZipfSlider value={zipfSkew} onChange={setZipfSkew} />
        </Section>
      )}

      <Section title="Workload">
        <WorkloadControls
          readWriteRatio={readWriteRatio}
          selectedPattern={queryPattern}
          recencySkew={recencySkew}
          secondaryReads={state?.config.workload.secondaryReads ?? false}
          onRatioChange={handleRatioChange}
          onPatternChange={handlePatternChange}
          onRecencySkewChange={(skew: number) => {
            setRecencySkew(skew)
            setWorkloadMix({ recencySkew: skew })
          }}
          onSecondaryReadsToggle={toggleSecondaryReads}
          onWritePresetChange={(mix: WriteTypeMix) => setWorkloadMix({ writeTypes: mix })}
        />
      </Section>

      <Section title="Zones">
        <ZoneEditor
          zones={state?.zones ?? []}
          shardCount={shardCount}
          onAdd={addZone}
          onRemove={removeZone}
        />
      </Section>
    </aside>
  )
}
