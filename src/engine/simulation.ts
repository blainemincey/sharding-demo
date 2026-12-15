import type { SimulationConfig, SimulationState, SimulationEvent, Shard, Chunk, Metrics, Document } from './types'
import { MIN_KEY, MAX_KEY } from './types'
import { createPRNG } from './prng'
import { generateDataset } from './datasets'
import { initializeChunks, extractKeyBound, findChunkForKey, processChunkSplits, resetChunkCounter } from './chunks'
import { routeInsert, routeQuery } from './routing'
import { shouldBalance, planMigrations, applyMigration } from './balancer'
import { enforceZones } from './zones'
import { computeThroughputCurve } from './throughput'

export function createSimulation(config: SimulationConfig): SimulationState {
  const rng = createPRNG(config.seed)

  const shards: Shard[] = Array.from({ length: config.shardCount }, (_, i) => ({
    id: `shard-${i}`,
    members: ['P' as const, 'S' as const, 'S' as const],
    zones: [],
    opsCapacity: 1000,
    currentOps: 0,
  }))

  const chunks = initializeChunks(config.shardKey, 'shard-0')

  const documents = generateDataset(config.dataset, config.datasetConfig, config.seed)

  const metrics: Metrics = {
    perShard: new Map(),
    routing: { singleShardReads: 0, multiShardReads: 0, scatterGatherReads: 0, singleShardWrites: 0 },
    hotShardPct: 0,
    jumboCount: 0,
    migrationCount: 0,
    throughputCurve: [],
  }

  return {
    shards,
    chunks,
    shardKey: config.shardKey,
    zones: config.zones,
    balancerEnabled: config.balancerEnabled,
    documents,
    config,
    metrics,
    log: [],
    tick: 0,
    pendingMigrations: [],
  }
}

export function tick(state: SimulationState): { state: SimulationState; events: SimulationEvent[] } {
  const events: SimulationEvent[] = []
  let { chunks, documents, metrics, log, pendingMigrations } = state
  const { shards, shardKey, zones, config } = state
  const currentTick = state.tick + 1

  chunks = chunks.map(c => ({ ...c }))
  metrics = {
    ...metrics,
    perShard: new Map(metrics.perShard),
    routing: { ...metrics.routing },
  }

  const startIdx = currentTick * config.workload.insertsPerTick
  const endIdx = Math.min(startIdx + config.workload.insertsPerTick, documents.length)
  const batch = documents.slice(startIdx, endIdx)

  for (const doc of batch) {
    const shardId = routeInsert(doc, shardKey, chunks)
    const key = extractKeyBound(doc, shardKey)
    const chunk = findChunkForKey(key, chunks)
    chunk.docCount++
    chunk.dataSize++

    events.push({
      type: 'insert',
      detail: `Inserted doc to ${shardId}`,
      shardIds: [shardId],
      routing: 'targeted',
    })
  }

  for (let i = 0; i < config.workload.queriesPerTick; i++) {
    if (config.workload.queryShapes.length === 0) continue
    const shape = config.workload.queryShapes[i % config.workload.queryShapes.length]!
    const result = routeQuery(shape, shardKey, chunks)

    if (result.type === 'targeted') {
      if (result.shardIds.length === 1) {
        metrics.routing.singleShardReads++
      } else {
        metrics.routing.multiShardReads++
      }
    } else {
      metrics.routing.scatterGatherReads++
    }

    events.push({
      type: 'query',
      detail: `Query routed to ${result.shardIds.length} shard(s)`,
      shardIds: result.shardIds,
      routing: result.type === 'targeted' ? 'targeted' : 'broadcast',
    })
  }

  const splitResult = processChunkSplits(chunks, documents, shardKey, config.chunkMaxSize)
  if (splitResult.chunks.length > chunks.length) {
    const newChunkCount = splitResult.chunks.length - chunks.length
    events.push({
      type: 'split',
      detail: `${newChunkCount} chunk(s) split`,
      shardIds: [],
    })
  }
  for (const jumboId of splitResult.newJumbo) {
    events.push({
      type: 'jumbo',
      detail: `Chunk ${jumboId} flagged as jumbo`,
      shardIds: [],
    })
  }
  chunks = splitResult.chunks

  if (state.balancerEnabled) {
    const zoneMigrations = enforceZones(chunks, zones, shards)
    for (const m of zoneMigrations) {
      chunks = applyMigration(chunks, m)
      metrics.migrationCount++
      events.push({
        type: 'migration',
        detail: `Zone enforcement: ${m.chunkId} from ${m.fromShardId} to ${m.toShardId}`,
        shardIds: [m.fromShardId, m.toShardId],
      })
    }

    if (shouldBalance(shards, chunks, config.chunkMaxSize)) {
      const migrations = planMigrations(shards, chunks, zones, config.chunkMaxSize)
      for (const m of migrations) {
        chunks = applyMigration(chunks, m)
        metrics.migrationCount++
        events.push({
          type: 'migration',
          detail: `Balancer moved ${m.chunkId} from ${m.fromShardId} to ${m.toShardId}`,
          shardIds: [m.fromShardId, m.toShardId],
        })
      }
      if (migrations.length > 0) {
        events.push({
          type: 'balance',
          detail: `Balancer moved ${migrations.length} chunk(s)`,
          shardIds: [],
        })
      }
    }
  }

  const shardSizes = new Map<string, number>()
  for (const chunk of chunks) {
    shardSizes.set(chunk.shardId, (shardSizes.get(chunk.shardId) ?? 0) + chunk.dataSize)
  }
  const totalSize = [...shardSizes.values()].reduce((a, b) => a + b, 0)
  const maxSize = Math.max(...shardSizes.values(), 0)
  metrics.hotShardPct = totalSize > 0 ? (maxSize / totalSize) * 100 : 0
  metrics.jumboCount = chunks.filter(c => c.isJumbo).length

  for (const shard of shards) {
    metrics.perShard.set(shard.id, {
      dataSize: shardSizes.get(shard.id) ?? 0,
      opsPerSec: shard.opsCapacity,
    })
  }

  return {
    state: {
      ...state,
      chunks,
      metrics,
      log: [...log, { tick: currentTick, message: `Tick ${currentTick}: ${events.length} events`, type: 'info' }],
      tick: currentTick,
      pendingMigrations: [],
    },
    events,
  }
}
