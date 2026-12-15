import { describe, test, expect } from 'vitest'
import { assignChunkToZoneShard, enforceZones } from '../zones'
import { planMigrations } from '../balancer'
import { MIN_KEY, MAX_KEY } from '../types'
import type { Chunk, Shard, Zone } from '../types'

function makeShard(id: string, zones: string[] = []): Shard {
  return { id, members: ['P', 'S', 'S'], zones, opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 }
}

const euZone: Zone = {
  name: 'EU',
  shardIds: ['shard-A', 'shard-B'],
  keyRanges: [{ min: ['EU'], max: ['EU￿'] }],
}

const usZone: Zone = {
  name: 'US',
  shardIds: ['shard-C'],
  keyRanges: [{ min: ['US'], max: ['US￿'] }],
}

const zones: Zone[] = [euZone, usZone]

describe('assignChunkToZoneShard', () => {
  test('detects zone violation', () => {
    const chunk: Chunk = {
      id: 'c1', min: ['EU', MIN_KEY], max: ['EU', MAX_KEY],
      shardId: 'shard-C', docCount: 100, dataSize: 100, isJumbo: false,
    }
    const shards = [makeShard('shard-A'), makeShard('shard-B'), makeShard('shard-C')]
    const result = assignChunkToZoneShard(chunk, zones, shards, [chunk])
    expect(result).not.toBeNull()
    expect(['shard-A', 'shard-B']).toContain(result)
  })

  test('returns null when compliant', () => {
    const chunk: Chunk = {
      id: 'c1', min: ['EU', MIN_KEY], max: ['EU', MAX_KEY],
      shardId: 'shard-A', docCount: 100, dataSize: 100, isJumbo: false,
    }
    const shards = [makeShard('shard-A'), makeShard('shard-B')]
    expect(assignChunkToZoneShard(chunk, zones, shards, [chunk])).toBeNull()
  })
})

describe('enforceZones', () => {
  test('generates migrations for violations', () => {
    const chunks: Chunk[] = [
      { id: 'c1', min: ['EU', MIN_KEY], max: ['EU', 50], shardId: 'shard-C', docCount: 100, dataSize: 100, isJumbo: false },
      { id: 'c2', min: ['EU', 50], max: ['EU', MAX_KEY], shardId: 'shard-C', docCount: 100, dataSize: 100, isJumbo: false },
    ]
    const shards = [makeShard('shard-A'), makeShard('shard-B'), makeShard('shard-C')]
    const migrations = enforceZones(chunks, zones, shards)
    expect(migrations).toHaveLength(2)
    for (const m of migrations) {
      expect(['shard-A', 'shard-B']).toContain(m.toShardId)
    }
  })
})

describe('zone-aware balancer', () => {
  test('never crosses zones', () => {
    const shards = [
      makeShard('shard-A', ['EU']),
      makeShard('shard-B', ['EU']),
      makeShard('shard-C', ['US']),
    ]
    const chunks: Chunk[] = [
      { id: 'c1', min: ['EU', MIN_KEY], max: ['EU', MAX_KEY], shardId: 'shard-A', docCount: 500, dataSize: 500, isJumbo: false },
      { id: 'c2', min: ['US', MIN_KEY], max: ['US', MAX_KEY], shardId: 'shard-C', docCount: 10, dataSize: 10, isJumbo: false },
    ]
    const migrations = planMigrations(shards, chunks, zones, 100)
    for (const m of migrations) {
      expect(m.toShardId).not.toBe('shard-C')
    }
  })

  test('chunks outside all zones can go anywhere', () => {
    const shards = [makeShard('shard-A'), makeShard('shard-B')]
    const chunk: Chunk = {
      id: 'c1', min: ['APAC', MIN_KEY], max: ['APAC', MAX_KEY],
      shardId: 'shard-A', docCount: 100, dataSize: 100, isJumbo: false,
    }
    const result = assignChunkToZoneShard(chunk, zones, shards, [chunk])
    expect(result).toBeNull()
  })
})
