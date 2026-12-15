import { useMemo, useRef, useState, useEffect } from 'react'
import { useSimulationStore } from '../../store/simulationStore'
import { AppNode } from './nodes/AppNode'
import { MongosNode } from './nodes/MongosNode'
import { ConfigServerNode } from './nodes/ConfigServerNode'
import { ShardCard } from './nodes/ShardCard'
import { ConnectionArrow } from './ConnectionArrow'

export function ClusterCanvas() {
  const state = useSimulationStore((s) => s.state)
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 500 })

  useEffect(() => {
    if (!containerRef.current) return
    const obs = new ResizeObserver((entries) => {
      const { width, height } = entries[0]!.contentRect
      setSize({ w: width, h: height })
    })
    obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [])

  const layout = useMemo(() => {
    if (!state) return null
    const shardCount = state.shards.length
    const cx = size.w / 2

    const appPos = { x: cx, y: 40 }
    const mongosPos = { x: cx, y: 120 }
    const configPos = { x: cx + 140, y: 120 }

    const shardSpacing = Math.min(160, (size.w - 40) / shardCount)
    const shardsStartX = cx - ((shardCount - 1) * shardSpacing) / 2
    const shardY = 200

    const shardPositions = state.shards.map((_, i) => ({
      x: shardsStartX + i * shardSpacing,
      y: shardY,
    }))

    return { appPos, mongosPos, configPos, shardPositions }
  }, [state, size])

  if (!state || !layout) {
    return (
      <div className="h-full flex items-center justify-center text-off-white/20 font-body">
        No simulation
      </div>
    )
  }

  const totalDocs = state.chunks.reduce((s, c) => s + c.docCount, 0)
  const hotThreshold = totalDocs * 0.8
  const chunkDocCounts = new Map<string, number>()
  for (const chunk of state.chunks) {
    chunkDocCounts.set(chunk.id, chunk.docCount)
  }
  const hotChunkIds = new Set<string>()
  for (const [id, count] of chunkDocCounts) {
    if (count > hotThreshold && totalDocs > 0) {
      hotChunkIds.add(id)
    }
  }

  const chunksByShard = new Map<string, typeof state.chunks>()
  for (const chunk of state.chunks) {
    const list = chunksByShard.get(chunk.shardId) ?? []
    list.push(chunk)
    chunksByShard.set(chunk.shardId, list)
  }

  return (
    <div ref={containerRef} className="h-full w-full overflow-hidden">
      <svg
        width={size.w}
        height={size.h}
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="w-full h-full"
      >
        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="6"
            refX="8"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L8,3 L0,6" fill="#00ED64" fillOpacity={0.4} />
          </marker>
        </defs>

        <ConnectionArrow
          from={{ x: layout.appPos.x, y: layout.appPos.y + 24 }}
          to={{ x: layout.mongosPos.x, y: layout.mongosPos.y - 22 }}
          variant="data"
        />

        <ConnectionArrow
          from={{ x: layout.mongosPos.x + 50, y: layout.mongosPos.y }}
          to={{ x: layout.configPos.x - 60, y: layout.configPos.y }}
          variant="metadata"
        />

        {layout.shardPositions.map((pos, i) => (
          <ConnectionArrow
            key={i}
            from={{ x: layout.mongosPos.x, y: layout.mongosPos.y + 22 }}
            to={{ x: pos.x, y: pos.y - 4 }}
            variant="data"
          />
        ))}

        <AppNode x={layout.appPos.x} y={layout.appPos.y} />
        <MongosNode x={layout.mongosPos.x} y={layout.mongosPos.y} />
        <ConfigServerNode x={layout.configPos.x} y={layout.configPos.y} />

        {state.shards.map((shard, i) => (
          <ShardCard
            key={shard.id}
            shard={shard}
            chunks={chunksByShard.get(shard.id) ?? []}
            maxSize={state.config.chunkMaxSize}
            hotChunkIds={hotChunkIds}
            x={layout.shardPositions[i]!.x}
            y={layout.shardPositions[i]!.y}
            index={i}
          />
        ))}
      </svg>
    </div>
  )
}
