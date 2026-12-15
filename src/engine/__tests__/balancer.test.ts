import { describe, test, expect } from 'vitest'
import { shouldBalance, planMigrations, applyMigration } from '../balancer'
import { MIN_KEY, MAX_KEY } from '../types'
import type { Chunk, Shard } from '../types'

function makeShard(id: string, zones: string[] = []): Shard {
  return { id, members: ['P', 'S', 'S'], zones, opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 }
}

describe('shouldBalance', () => {
  test('false when balanced', () => {
    const shards = [makeShard('s0'), makeShard('s1'), makeShard('s2')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [10], shardId: 's0', docCount: 100, dataSize: 100, isJumbo: false },
      { id: 'c2', min: [10], max: [20], shardId: 's1', docCount: 100, dataSize: 100, isJumbo: false },
      { id: 'c3', min: [20], max: [MAX_KEY], shardId: 's2', docCount: 100, dataSize: 100, isJumbo: false },
    ]
    expect(shouldBalance(shards, chunks, 50)).toBe(false)
  })

  test('true when imbalanced', () => {
    const shards = [makeShard('s0'), makeShard('s1')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [10], shardId: 's0', docCount: 400, dataSize: 400, isJumbo: false },
      { id: 'c2', min: [10], max: [MAX_KEY], shardId: 's1', docCount: 50, dataSize: 50, isJumbo: false },
    ]
    expect(shouldBalance(shards, chunks, 100)).toBe(true)
  })
})

describe('planMigrations', () => {
  test('moves from largest to smallest', () => {
    const shards = [makeShard('s0'), makeShard('s1')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [5], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false },
      { id: 'c2', min: [5], max: [10], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false },
      { id: 'c3', min: [10], max: [MAX_KEY], shardId: 's1', docCount: 50, dataSize: 50, isJumbo: false },
    ]
    const migrations = planMigrations(shards, chunks, [], 100)
    expect(migrations.length).toBeGreaterThan(0)
    expect(migrations[0]!.fromShardId).toBe('s0')
    expect(migrations[0]!.toShardId).toBe('s1')
  })

  test('skips jumbo chunks', () => {
    const shards = [makeShard('s0'), makeShard('s1')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [10], shardId: 's0', docCount: 400, dataSize: 400, isJumbo: true },
      { id: 'c2', min: [10], max: [MAX_KEY], shardId: 's1', docCount: 50, dataSize: 50, isJumbo: false },
    ]
    const migrations = planMigrations(shards, chunks, [], 100)
    expect(migrations).toHaveLength(0)
  })

  test('max parallel is floor(n/2)', () => {
    const shards = [makeShard('s0'), makeShard('s1'), makeShard('s2'), makeShard('s3')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [3], shardId: 's0', docCount: 300, dataSize: 300, isJumbo: false },
      { id: 'c2', min: [3], max: [6], shardId: 's0', docCount: 300, dataSize: 300, isJumbo: false },
      { id: 'c3', min: [6], max: [9], shardId: 's0', docCount: 300, dataSize: 300, isJumbo: false },
      { id: 'c4', min: [9], max: [MAX_KEY], shardId: 's1', docCount: 10, dataSize: 10, isJumbo: false },
    ]
    const migrations = planMigrations(shards, chunks, [], 100)
    expect(migrations.length).toBeLessThanOrEqual(2)
  })

  test('one migration per shard', () => {
    const shards = [makeShard('s0'), makeShard('s1'), makeShard('s2')]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [5], shardId: 's0', docCount: 300, dataSize: 300, isJumbo: false },
      { id: 'c2', min: [5], max: [10], shardId: 's0', docCount: 300, dataSize: 300, isJumbo: false },
      { id: 'c3', min: [10], max: [MAX_KEY], shardId: 's1', docCount: 10, dataSize: 10, isJumbo: false },
    ]
    const migrations = planMigrations(shards, chunks, [], 100)
    const involvedShards = new Set<string>()
    for (const m of migrations) {
      expect(involvedShards.has(m.fromShardId)).toBe(false)
      expect(involvedShards.has(m.toShardId)).toBe(false)
      involvedShards.add(m.fromShardId)
      involvedShards.add(m.toShardId)
    }
  })
})

describe('applyMigration', () => {
  test('reassigns chunk shardId', () => {
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [MAX_KEY], shardId: 's0', docCount: 100, dataSize: 100, isJumbo: false },
    ]
    const result = applyMigration(chunks, { chunkId: 'c1', fromShardId: 's0', toShardId: 's1', progress: 0 })
    expect(result.find(c => c.id === 'c1')!.shardId).toBe('s1')
  })
})
