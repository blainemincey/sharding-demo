import type { SimulationState } from '../../engine/types'

interface Props {
  stateA: SimulationState
  stateB: SimulationState
  stateC?: SimulationState | null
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

function getMetricValue(state: SimulationState, metric: string): string {
  switch (metric) {
    case 'stddev': return stdDev(getShardSizes(state)).toFixed(0)
    case 'single': return singleShardPct(state.metrics).toFixed(1) + '%'
    case 'hot': return state.metrics.hotShardPct.toFixed(1) + '%'
    case 'jumbo': return String(state.metrics.jumboCount)
    default: return '-'
  }
}

export function MetricsDiff({ stateA, stateB, stateC }: Props) {
  const metrics = [
    { key: 'stddev', label: 'Distribution StdDev', lowerIsBetter: true },
    { key: 'single', label: 'Single-shard %', lowerIsBetter: false },
    { key: 'hot', label: 'Hot shard %', lowerIsBetter: true },
    { key: 'jumbo', label: 'Jumbo chunks', lowerIsBetter: true },
  ]

  const states = stateC ? [stateA, stateB, stateC] : [stateA, stateB]
  const headers = stateC ? ['Key A', 'Key B', 'Key C'] : ['Key A', 'Key B']

  return (
    <div className="bg-slate/95 border border-evergreen rounded-lg p-3 backdrop-blur-sm">
      <table className="text-xs font-mono w-full">
        <thead>
          <tr className="text-off-white/40">
            <th className="text-left pb-1">Metric</th>
            {headers.map((h) => (
              <th key={h} className="text-right pb-1">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => {
            const values = states.map((s) => getMetricValue(s, m.key))
            const nums = values.map((v) => parseFloat(v))
            const best = m.lowerIsBetter ? Math.min(...nums) : Math.max(...nums)
            const worst = m.lowerIsBetter ? Math.max(...nums) : Math.min(...nums)

            return (
              <tr key={m.key}>
                <td className="text-off-white/60 py-0.5">{m.label}</td>
                {values.map((v, i) => {
                  const n = nums[i]!
                  const isBest = n === best && best !== worst
                  const isWorst = n === worst && best !== worst
                  return (
                    <td
                      key={i}
                      className={`text-right py-0.5 ${isBest ? 'text-spring-green' : isWorst ? 'text-deep-orange' : 'text-off-white/60'}`}
                    >
                      {v}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
