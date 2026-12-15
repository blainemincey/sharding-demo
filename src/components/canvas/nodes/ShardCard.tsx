import { HardDrive } from 'lucide-react'
import { ChunkTile } from '../ChunkTile'
import { shardColors } from '../../../lib/theme'
import type { Chunk, Shard } from '../../../engine/types'

interface Props {
  shard: Shard
  chunks: Chunk[]
  maxSize: number
  hotChunkIds: Set<string>
  x: number
  y: number
  index: number
}

export function ShardCard({ shard, chunks, maxSize, hotChunkIds, x, y, index }: Props) {
  const w = 140
  const baseH = 80
  const chunkRows = Math.ceil(chunks.length / 4)
  const h = baseH + chunkRows * 36
  const tint = shardColors[index % shardColors.length]!

  return (
    <g transform={`translate(${x - w / 2}, ${y})`}>
      <rect
        width={w}
        height={h}
        rx={10}
        fill={`${tint}18`}
        stroke={tint}
        strokeWidth={1}
      />
      <foreignObject x={0} y={0} width={w} height={h}>
        <div className="p-2 h-full">
          <div className="flex items-center gap-1.5 mb-1">
            <HardDrive size={12} style={{ color: tint }} />
            <span className="font-body text-xs text-off-white">{shard.id}</span>
          </div>
          <div className="flex gap-1 mb-2">
            {shard.members.map((m, i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full"
                style={{ background: m === 'P' ? '#00ED64' : '#666' }}
                title={m === 'P' ? 'Primary' : 'Secondary'}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {chunks.map((c) => (
              <ChunkTile
                key={c.id}
                chunk={c}
                maxSize={maxSize}
                isHot={hotChunkIds.has(c.id)}
              />
            ))}
          </div>
        </div>
      </foreignObject>
    </g>
  )
}
