import { useRef, useEffect } from 'react'
import { shardColors } from '../../lib/theme'
import type { Shard } from '../../engine/types'

interface Props {
  shards: Shard[]
}

const WINDOW = 50

export function OpsSparklines({ shards }: Props) {
  const historyRef = useRef<Map<string, number[]>>(new Map())

  useEffect(() => {
    for (const shard of shards) {
      const h = historyRef.current.get(shard.id) ?? []
      h.push(shard.currentOps)
      if (h.length > WINDOW) h.shift()
      historyRef.current.set(shard.id, h)
    }
  })

  const w = 200
  const lineH = 24
  const gap = 2
  const svgH = shards.length * (lineH + gap)

  return (
    <svg width={w} height={svgH} className="w-full">
      {shards.map((shard, i) => {
        const y = i * (lineH + gap)
        const history = historyRef.current.get(shard.id) ?? []
        const max = Math.max(...history, 1)
        const points = history
          .map((v, j) => `${(j / WINDOW) * w},${y + lineH - (v / max) * lineH}`)
          .join(' ')
        const color = shardColors[i % shardColors.length]!

        return (
          <g key={shard.id}>
            <rect x={0} y={y} width={w} height={lineH} rx={2} fill={color} fillOpacity={0.05} />
            {points && <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.7} />}
            <text x={2} y={y + 10} className="fill-off-white/40 text-[9px] font-mono">
              {shard.id.replace('shard-', 'S')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
