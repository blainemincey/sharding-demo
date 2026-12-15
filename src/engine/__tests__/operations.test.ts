import { describe, test, expect } from 'vitest'
import { refineShardKey, reshardCollection } from '../operations'
import { MIN_KEY, MAX_KEY } from '../types'
import type { SimulationState, ShardKeyField, Document } from '../types'

function makeMinimalState(overrides: Partial<SimulationState> = {}): SimulationState {
  return {
    shards: [
      { id: 's0', members: ['P', 'S', 'S'], zones: [], opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 },
      { id: 's1', members: ['P', 'S', 'S'], zones: [], opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 },
    ],
    chunks: [{
      id: 'c0', min: [MIN_KEY], max: [MAX_KEY], shardId: 's0',
      docCount: 200, dataSize: 200, isJumbo: true,
    }],
    shardKey: [{ field: 'userId', type: 'range' }],
    zones: [],
    balancerEnabled: true,
    documents: Array.from({ length: 200 }, (_, i) => ({ userId: 'u0', timestamp: i })),
    config: {
      dataset: 'leafybank', datasetConfig: { docCount: 200 }, shardKey: [{ field: 'userId', type: 'range' }],
      shardCount: 2, chunkMaxSize: 100, workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 10, queriesPerTick: 5 },
      zones: [], balancerEnabled: true, seed: 42,
    },
    metrics: {
      perShard: new Map(), routing: { singleShardReads: 0, multiShardReads: 0, scatterGatherReads: 0, singleShardWrites: 0, broadcastWrites: 0 },
      hotShardPct: 0, jumboCount: 1, migrationCount: 0, throughputCurve: [],
    },
    log: [],
    tick: 0,
    pendingMigrations: [],
    ...overrides,
  }
}

describe('refineShardKey', () => {
  test('appends suffix', () => {
    const state = makeMinimalState()
    const suffix: ShardKeyField[] = [{ field: 'timestamp', type: 'range' }]
    const refined = refineShardKey(state, suffix)
    expect(refined.shardKey).toHaveLength(2)
    expect(refined.shardKey[1]!.field).toBe('timestamp')
  })

  test('clears jumbo on previously-uniform chunks', () => {
    const state = makeMinimalState()
    expect(state.chunks[0]!.isJumbo).toBe(true)
    const suffix: ShardKeyField[] = [{ field: 'timestamp', type: 'range' }]
    const refined = refineShardKey(state, suffix)
    expect(refined.chunks[0]!.isJumbo).toBe(false)
  })
})

describe('reshardCollection', () => {
  test('returns correct phases', () => {
    const state = makeMinimalState()
    const { phases } = reshardCollection(state, [{ field: 'userId', type: 'range' }])
    const names = phases.map(p => p.name)
    expect(names).toContain('Clone')
    expect(names).toContain('Build indexes')
    expect(names).toContain('Catch-up')
    expect(names).toContain('Commit')
  })

  test('phase durations are in seconds not milliseconds', () => {
    const state = makeMinimalState()
    const { phases } = reshardCollection(state, [{ field: 'userId', type: 'range' }])
    for (const phase of phases) {
      expect(phase.duration).toBeLessThan(10)
    }
  })

  test('redistributes to new key', () => {
    const docs: Document[] = [
      { _id: '001', userId: 'u0' },
      { _id: '002', userId: 'u1' },
      { _id: '003', userId: 'u2' },
    ]
    const state = makeMinimalState({
      shardKey: [{ field: '_id', type: 'hashed' }],
      documents: docs,
    })
    const { newState } = reshardCollection(state, [{ field: 'userId', type: 'range' }])
    expect(newState.shardKey[0]!.field).toBe('userId')
    expect(newState.chunks.length).toBeGreaterThanOrEqual(1)
  })
})
