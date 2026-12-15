import type { SimulationState } from '../../engine/types'

interface Props {
  stateA: SimulationState
  stateB: SimulationState
}

function stdDev(shards: { size: number }[]): number {
  if (shards.length === 0) return 0
  const mean = shards.reduce((s, x) => s + x.size, 0) / shards.length
  const variance = shards.reduce((s, x) => s + (x.size - mean) ** 2, 0) / shards.length
  return Math.sqrt(variance)
}

function singleShardPct(metrics: SimulationState['metrics']): number {
  const total = metrics.routing.singleShardReads + metrics.routing.multiShardReads + metrics.routing.scatterGatherReads
  return total > 0 ? (metrics.routing.singleShardReads / total) * 100 : 0
}

function getShardSizes(state: SimulationState): { size: number }[] {
  return state.shards.map((s) => ({
    size: state.chunks.filter((c) => c.shardId === s.id).reduce((sum, c) => sum + c.dataSize, 0),
  }))
}

export function MetricsDiff({ stateA, stateB }: Props) {
  const rows = [
    {
      label: 'Distribution StdDev',
      a: stdDev(getShardSizes(stateA)).toFixed(0),
      b: stdDev(getShardSizes(stateB)).toFixed(0),
      lowerIsBetter: true,
    },
    {
      label: 'Single-shard %',
      a: singleShardPct(stateA.metrics).toFixed(1) + '%',
      b: singleShardPct(stateB.metrics).toFixed(1) + '%',
      lowerIsBetter: false,
    },
    {
      label: 'Hot shard %',
      a: stateA.metrics.hotShardPct.toFixed(1) + '%',
      b: stateB.metrics.hotShardPct.toFixed(1) + '%',
      lowerIsBetter: true,
    },
    {
      label: 'Jumbo chunks',
      a: String(stateA.metrics.jumboCount),
      b: String(stateB.metrics.jumboCount),
      lowerIsBetter: true,
    },
  ]

  return (
    <div className="bg-slate/95 border border-evergreen rounded-lg p-3 backdrop-blur-sm">
      <table className="text-xs font-mono w-full">
        <thead>
          <tr className="text-off-white/40">
            <th className="text-left pb-1">Metric</th>
            <th className="text-right pb-1">Key A</th>
            <th className="text-right pb-1">Key B</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const aNum = parseFloat(r.a)
            const bNum = parseFloat(r.b)
            const aIsBetter = r.lowerIsBetter ? aNum < bNum : aNum > bNum
            const bIsBetter = r.lowerIsBetter ? bNum < aNum : bNum > aNum
            return (
              <tr key={r.label}>
                <td className="text-off-white/60 py-0.5">{r.label}</td>
                <td className={`text-right py-0.5 ${aIsBetter ? 'text-spring-green' : bIsBetter ? 'text-deep-orange' : 'text-off-white/60'}`}>
                  {r.a}
                </td>
                <td className={`text-right py-0.5 ${bIsBetter ? 'text-spring-green' : aIsBetter ? 'text-deep-orange' : 'text-off-white/60'}`}>
                  {r.b}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
