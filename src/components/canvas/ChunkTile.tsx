import { AlertTriangle, Flame } from 'lucide-react'
import { Tooltip } from '../shared/Tooltip'
import type { Chunk } from '../../engine/types'
import { MIN_KEY, MAX_KEY } from '../../engine/types'

interface Props {
  chunk: Chunk
  maxSize: number
  isHot: boolean
}

function formatBound(v: unknown): string {
  if (v === MIN_KEY) return 'MinKey'
  if (v === MAX_KEY) return 'MaxKey'
  if (typeof v === 'bigint') return `hash(${v.toString(16).slice(0, 8)})`
  if (v === null) return 'null'
  return String(v)
}

export function ChunkTile({ chunk, maxSize, isHot }: Props) {
  const fillPct = Math.min(chunk.docCount / maxSize, 1)
  const h = 32
  const w = 24

  const tooltipContent = (
    <div className="space-y-0.5">
      <div>[{chunk.min.map(formatBound).join(', ')}, {chunk.max.map(formatBound).join(', ')})</div>
      <div>docs: {chunk.docCount} | size: {chunk.dataSize}</div>
      <div>shard: {chunk.shardId}</div>
      {chunk.isJumbo && <div className="text-deep-orange">JUMBO</div>}
    </div>
  )

  return (
    <Tooltip content={tooltipContent}>
      <div
        className="relative rounded-sm overflow-hidden border"
        style={{
          width: w,
          height: h,
          borderColor: chunk.isJumbo ? '#FF4F00' : isHot ? '#FFAD00' : 'rgba(0,237,100,0.3)',
        }}
      >
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-300"
          style={{
            height: `${fillPct * 100}%`,
            background: chunk.isJumbo
              ? 'repeating-linear-gradient(45deg, #FF4F00, #FF4F00 2px, #FFAD00 2px, #FFAD00 4px)'
              : isHot
              ? '#FFAD00'
              : '#00ED64',
            opacity: 0.7,
          }}
        />
        {chunk.isJumbo && (
          <AlertTriangle size={10} className="absolute top-0.5 left-0.5 text-deep-orange" />
        )}
        {isHot && !chunk.isJumbo && (
          <Flame size={10} className="absolute top-0.5 left-0.5 text-chrome-yellow" />
        )}
      </div>
    </Tooltip>
  )
}
