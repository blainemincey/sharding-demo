import { useMemo, useRef, useState, useEffect, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useSimulationStore } from '../../store/simulationStore'
import { AppNode } from './nodes/AppNode'
import { MongosNode } from './nodes/MongosNode'
import { ConfigServerNode } from './nodes/ConfigServerNode'
import { ShardCard } from './nodes/ShardCard'
import { ConnectionArrow } from './ConnectionArrow'
import { OpParticle } from './OpParticle'
import { MigrationAnim } from './MigrationAnim'
import { ChunkSplitAnim } from './ChunkSplitAnim'

let particleId = 0

interface ActiveParticle {
  id: number
  from: { x: number; y: number }
  via: { x: number; y: number }
  to: { x: number; y: number }
  color: string
}

interface ActiveMigration {
  id: number
  from: { x: number; y: number }
  to: { x: number; y: number }
}

interface ActiveSplit {
  id: number
  x: number
  y: number
}

const MAX_PARTICLES = 20

interface ClusterCanvasProps {
  overrideState?: import('../../engine/types').SimulationState | null
  overrideEvents?: import('../../engine/types').SimulationEvent[]
}

export function ClusterCanvas({ overrideState, overrideEvents }: ClusterCanvasProps = {}) {
  const storeState = useSimulationStore((s) => s.state)
  const storeEvents = useSimulationStore((s) => s.events)
  const state = overrideState ?? storeState
  const events = overrideEvents ?? (overrideState ? [] : storeEvents)
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 500 })
  const [particles, setParticles] = useState<ActiveParticle[]>([])
  const [migrations, setMigrations] = useState<ActiveMigration[]>([])
  const [splits, setSplits] = useState<ActiveSplit[]>([])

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

    const shardPosMap = new Map<string, { x: number; y: number }>()
    state.shards.forEach((s, i) => shardPosMap.set(s.id, shardPositions[i]!))

    return { appPos, mongosPos, configPos, shardPositions, shardPosMap }
  }, [state, size])

  useEffect(() => {
    if (!layout || !events.length) return

    const newParticles: ActiveParticle[] = []
    const newMigrations: ActiveMigration[] = []
    const newSplits: ActiveSplit[] = []

    for (const event of events) {
      if ((event.type === 'insert' || event.type === 'query' || event.type === 'update-targeted' || event.type === 'update-broadcast') && newParticles.length < MAX_PARTICLES) {
        for (const shardId of event.shardIds) {
          if (newParticles.length >= MAX_PARTICLES) break
          const shardPos = layout.shardPosMap.get(shardId)
          if (!shardPos) continue
          newParticles.push({
            id: particleId++,
            from: layout.appPos,
            via: layout.mongosPos,
            to: { x: shardPos.x, y: shardPos.y + 20 },
            color: event.type === 'query' ? '#00ED64' : event.type === 'update-broadcast' ? '#FF4F00' : '#B1FF05',
          })
        }
      }

      if (event.type === 'migration') {
        const match = event.detail.match(/from (shard-\d+) to (shard-\d+)/)
        if (match) {
          const fromPos = layout.shardPosMap.get(match[1]!)
          const toPos = layout.shardPosMap.get(match[2]!)
          if (fromPos && toPos) {
            newMigrations.push({
              id: particleId++,
              from: { x: fromPos.x, y: fromPos.y + 40 },
              to: { x: toPos.x, y: toPos.y + 40 },
            })
          }
        }
      }

      if (event.type === 'split') {
        const cx = layout.mongosPos.x
        newSplits.push({ id: particleId++, x: cx, y: layout.shardPositions[0]?.y ?? 200 + 40 })
      }
    }

    if (newParticles.length) setParticles((prev) => [...prev.slice(-MAX_PARTICLES), ...newParticles])
    if (newMigrations.length) setMigrations((prev) => [...prev, ...newMigrations])
    if (newSplits.length) setSplits((prev) => [...prev, ...newSplits])
  }, [events, layout])

  const removeParticle = useCallback((id: number) => {
    setParticles((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const removeMigration = useCallback((id: number) => {
    setMigrations((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const removeSplit = useCallback((id: number) => {
    setSplits((prev) => prev.filter((s) => s.id !== id))
  }, [])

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
    if (count > hotThreshold && totalDocs > 0) hotChunkIds.add(id)
  }

  const shardInsertPct = new Map<string, number>()
  const insertEvents = events.filter((e) => e.type === 'insert')
  for (const e of insertEvents) {
    for (const sid of e.shardIds) {
      shardInsertPct.set(sid, (shardInsertPct.get(sid) ?? 0) + 1)
    }
  }
  const totalInserts = insertEvents.reduce((s, e) => s + e.shardIds.length, 0)
  const hotShardIds = new Set<string>()
  if (totalInserts > 0) {
    for (const [sid, count] of shardInsertPct) {
      if (count / totalInserts > 0.6) hotShardIds.add(sid)
    }
  }

  const chunksByShard = new Map<string, typeof state.chunks>()
  for (const chunk of state.chunks) {
    const list = chunksByShard.get(chunk.shardId) ?? []
    list.push(chunk)
    chunksByShard.set(chunk.shardId, list)
  }

  const shardTiers = new Map<string, import('../../engine/types').ZoneTier>()
  const shardZoneNames = new Map<string, string>()
  for (const zone of state.zones) {
    for (const sid of zone.shardIds) {
      shardZoneNames.set(sid, zone.name)
    }
    if (zone.tier) {
      for (const sid of zone.shardIds) {
        shardTiers.set(sid, zone.tier)
      }
    }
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
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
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
            isHotShard={hotShardIds.has(shard.id)}
            x={layout.shardPositions[i]!.x}
            y={layout.shardPositions[i]!.y}
            index={i}
            tier={shardTiers.get(shard.id)}
            zoneName={shardZoneNames.get(shard.id)}
          />
        ))}

        <AnimatePresence>
          {particles.map((p) => (
            <OpParticle
              key={p.id}
              from={p.from}
              via={p.via}
              to={p.to}
              color={p.color}
              onComplete={() => removeParticle(p.id)}
            />
          ))}
          {migrations.map((m) => (
            <MigrationAnim
              key={m.id}
              from={m.from}
              to={m.to}
              onComplete={() => removeMigration(m.id)}
            />
          ))}
          {splits.map((s) => (
            <ChunkSplitAnim
              key={s.id}
              x={s.x}
              y={s.y}
              onComplete={() => removeSplit(s.id)}
            />
          ))}
        </AnimatePresence>
      </svg>
    </div>
  )
}
