import { HardDrive, Flame } from 'lucide-react'
import { motion } from 'framer-motion'
import { ChunkTile } from '../ChunkTile'
import { shardColors } from '../../../lib/theme'
import type { Chunk, Shard, ZoneTier } from '../../../engine/types'

interface Props {
  shard: Shard
  chunks: Chunk[]
  maxSize: number
  hotChunkIds: Set<string>
  isHotShard: boolean
  x: number
  y: number
  index: number
  tier?: ZoneTier
  zoneName?: string
}

export function ShardCard({ shard, chunks, maxSize, hotChunkIds, isHotShard, x, y, index, tier, zoneName }: Props) {
  const w = 140
  const baseH = 80
  const chunkRows = Math.ceil(chunks.length / 4)
  const h = baseH + chunkRows * 36
  const tint = shardColors[index % shardColors.length]!
  const tierOpacity = tier === 'archive' ? 0.4 : 1

  return (
    <g transform={`translate(${x - w / 2}, ${y})`} opacity={tierOpacity}>
      {isHotShard && (
        <motion.rect
          width={w + 4}
          height={h + 4}
          x={-2}
          y={-2}
          rx={12}
          fill="none"
          stroke="#FF4F00"
          strokeWidth={2}
          initial={{ opacity: 0.3 }}
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
      <rect
        width={w}
        height={h}
        rx={10}
        fill={`${tint}18`}
        stroke={isHotShard ? '#FF4F00' : tint}
        strokeWidth={1}
      />
      <foreignObject x={0} y={0} width={w} height={h}>
        <div className="p-2 h-full">
          <div className="flex items-center gap-1.5 mb-0.5">
            <HardDrive size={12} style={{ color: tint }} />
            <span className="font-body text-xs text-off-white">Shard {index}</span>
            {zoneName && (
              <span className="text-[9px] font-mono px-1 rounded bg-chrome-yellow/20 text-chrome-yellow">
                {zoneName}
              </span>
            )}
            {tier && (
              <span className={`text-[9px] font-mono px-1 rounded ${tier === 'recent' ? 'bg-spring-green/20 text-spring-green' : 'bg-off-white/10 text-off-white/40'}`}>
                {tier}
              </span>
            )}
            {isHotShard && <Flame size={12} className="text-deep-orange" />}
          </div>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex gap-1">
              {shard.members.map((m, i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full"
                  style={{ background: m === 'P' ? '#00ED64' : '#666' }}
                  title={m === 'P' ? 'Primary' : 'Secondary'}
                />
              ))}
            </div>
            <span className="text-[9px] font-mono text-off-white/40">
              {chunks.length} chunk{chunks.length !== 1 ? 's' : ''} · {chunks.reduce((s, c) => s + c.docCount, 0)} docs
            </span>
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
