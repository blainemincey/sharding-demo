import { useRef, useEffect } from 'react'
import { shardColors } from '../../lib/theme'
import type { Shard } from '../../engine/types'

interface Props {
  shards: Shard[]
}

const WINDOW = 50

export function OpsSparklines({ shards }: Props) {
  const readHistoryRef = useRef<Map<string, number[]>>(new Map())
  const writeHistoryRef = useRef<Map<string, number[]>>(new Map())

  useEffect(() => {
    for (const shard of shards) {
      const rh = readHistoryRef.current.get(shard.id) ?? []
      rh.push(shard.readOps)
      if (rh.length > WINDOW) rh.shift()
      readHistoryRef.current.set(shard.id, rh)

      const wh = writeHistoryRef.current.get(shard.id) ?? []
      wh.push(shard.writeOps)
      if (wh.length > WINDOW) wh.shift()
      writeHistoryRef.current.set(shard.id, wh)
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
        const readHistory = readHistoryRef.current.get(shard.id) ?? []
        const writeHistory = writeHistoryRef.current.get(shard.id) ?? []
        const allValues = [...readHistory, ...writeHistory]
        const max = Math.max(...allValues, 1)

        const readPoints = readHistory
          .map((v, j) => `${(j / WINDOW) * w},${y + lineH - (v / max) * lineH}`)
          .join(' ')
        const writePoints = writeHistory
          .map((v, j) => `${(j / WINDOW) * w},${y + lineH - (v / max) * lineH}`)
          .join(' ')
        const color = shardColors[i % shardColors.length]!

        return (
          <g key={shard.id}>
            <rect x={0} y={y} width={w} height={lineH} rx={2} fill={color} fillOpacity={0.05} />
            {readPoints && <polyline points={readPoints} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.7} />}
            {writePoints && <polyline points={writePoints} fill="none" stroke={color} strokeWidth={1} strokeOpacity={0.4} strokeDasharray="3 2" />}
            <text x={2} y={y + 10} className="fill-off-white/40 text-[9px] font-mono">
              {shard.id.replace('shard-', 'S')}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
