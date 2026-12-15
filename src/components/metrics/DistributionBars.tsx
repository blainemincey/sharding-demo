import { shardColors } from '../../lib/theme'
import type { Chunk, Shard } from '../../engine/types'

interface Props {
  shards: Shard[]
  chunks: Chunk[]
}

export function DistributionBars({ shards, chunks }: Props) {
  const shardSizes = shards.map((s, i) => ({
    id: s.id,
    color: shardColors[i % shardColors.length]!,
    size: chunks.filter((c) => c.shardId === s.id).reduce((sum, c) => sum + c.dataSize, 0),
    docs: chunks.filter((c) => c.shardId === s.id).reduce((sum, c) => sum + c.docCount, 0),
  }))

  const maxSize = Math.max(...shardSizes.map((s) => s.size), 1)
  const barH = 16
  const gap = 4
  const svgH = shards.length * (barH + gap)
  const labelW = 60
  const chartW = 160

  return (
    <svg width={labelW + chartW} height={svgH} className="w-full">
      {shardSizes.map((s, i) => {
        const y = i * (barH + gap)
        const w = (s.size / maxSize) * chartW
        return (
          <g key={s.id}>
            <text x={0} y={y + barH - 4} className="fill-off-white/60 text-[10px] font-mono">
              {s.id.replace('shard-', 'S')}
            </text>
            <rect x={labelW} y={y} width={w} height={barH} rx={3} fill={s.color} fillOpacity={0.7} />
            <text x={labelW + w + 4} y={y + barH - 4} className="fill-off-white/40 text-[9px] font-mono">
              {s.docs}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
