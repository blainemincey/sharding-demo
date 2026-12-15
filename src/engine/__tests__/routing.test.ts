import { describe, test, expect } from 'vitest'
import { routeInsert, routeQuery } from '../routing'
import { MIN_KEY, MAX_KEY } from '../types'
import type { Chunk, ShardKey, QueryShape } from '../types'
import { hashValue } from '../hash'

function makeChunks(): Chunk[] {
  return [
    { id: 'c1', min: [MIN_KEY], max: ['u3'], shardId: 'shard-A', docCount: 0, dataSize: 0, isJumbo: false },
    { id: 'c2', min: ['u3'], max: ['u7'], shardId: 'shard-B', docCount: 0, dataSize: 0, isJumbo: false },
    { id: 'c3', min: ['u7'], max: [MAX_KEY], shardId: 'shard-C', docCount: 0, dataSize: 0, isJumbo: false },
  ]
}

const rangeKey: ShardKey = [{ field: 'userId', type: 'range' }]

describe('routeInsert', () => {
  test('targets correct shard', () => {
    const shardId = routeInsert({ userId: 'u5' }, rangeKey, makeChunks())
    expect(shardId).toBe('shard-B')
  })

  test('missing shard key field routes to null chunk', () => {
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: ['a'], shardId: 'shard-A', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: ['a'], max: [MAX_KEY], shardId: 'shard-B', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    const shardId = routeInsert({ otherField: 'x' }, rangeKey, chunks)
    expect(shardId).toBe('shard-A')
  })
})

describe('routeQuery', () => {
  test('equality on shard key → targeted', () => {
    const query: QueryShape = { type: 'equality', fields: { userId: { eq: 'u5' } } }
    const result = routeQuery(query, rangeKey, makeChunks())
    expect(result.type).toBe('targeted')
    expect(result.shardIds).toContain('shard-B')
  })

  test('range on range key → targeted', () => {
    const tsKey: ShardKey = [{ field: 'ts', type: 'range' }]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [100], shardId: 's0', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: [100], max: [200], shardId: 's1', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c3', min: [200], max: [MAX_KEY], shardId: 's2', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    const query: QueryShape = { type: 'range', fields: { ts: { gte: 100, lte: 200 } } }
    const result = routeQuery(query, tsKey, chunks)
    expect(result.type).toBe('targeted')
    expect(result.shardIds).toContain('s1')
  })

  test('equality on hashed key → targeted', () => {
    const hashedKey: ShardKey = [{ field: 'userId', type: 'hashed' }]
    const h5 = hashValue('u5')
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [h5], shardId: 's0', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: [h5], max: [MAX_KEY], shardId: 's1', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    const query: QueryShape = { type: 'equality', fields: { userId: { eq: 'u5' } } }
    const result = routeQuery(query, hashedKey, chunks)
    expect(result.type).toBe('targeted')
  })

  test('range on hashed key → broadcast', () => {
    const hashedKey: ShardKey = [{ field: 'userId', type: 'hashed' }]
    const query: QueryShape = { type: 'range', fields: { userId: { gte: 'a', lte: 'm' } } }
    const result = routeQuery(query, hashedKey, makeChunks())
    expect(result.type).toBe('broadcast')
  })

  test('prefix of compound key → targeted', () => {
    const compoundKey: ShardKey = [
      { field: 'userId', type: 'range' },
      { field: 'ts', type: 'range' },
    ]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY, MIN_KEY], max: ['u5', MAX_KEY], shardId: 's0', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: ['u5', MIN_KEY], max: [MAX_KEY, MAX_KEY], shardId: 's1', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    const query: QueryShape = { type: 'equality', fields: { userId: { eq: 'u3' } } }
    const result = routeQuery(query, compoundKey, chunks)
    expect(result.type).toBe('targeted')
  })

  test('non-prefix field → broadcast', () => {
    const compoundKey: ShardKey = [
      { field: 'userId', type: 'range' },
      { field: 'ts', type: 'range' },
    ]
    const query: QueryShape = { type: 'equality', fields: { ts: { eq: 500 } } }
    const result = routeQuery(query, compoundKey, makeChunks())
    expect(result.type).toBe('broadcast')
  })

  test('no shard key fields → broadcast', () => {
    const query: QueryShape = { type: 'equality', fields: { category: { eq: 'loans' } } }
    const result = routeQuery(query, rangeKey, makeChunks())
    expect(result.type).toBe('broadcast')
  })

  test('compound range+hashed key routes to correct shard', () => {
    const compoundKey: ShardKey = [
      { field: 'region', type: 'range' },
      { field: 'userId', type: 'hashed' },
    ]
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY, MIN_KEY], max: ['EU', MAX_KEY], shardId: 'shard-EU', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: ['EU', MIN_KEY], max: ['US', MAX_KEY], shardId: 'shard-US', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c3', min: ['US', MIN_KEY], max: [MAX_KEY, MAX_KEY], shardId: 'shard-APAC', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    const query: QueryShape = { type: 'equality', fields: { region: { eq: 'US' }, userId: { eq: 'u5' } } }
    const result = routeQuery(query, compoundKey, chunks)
    expect(result.type).toBe('targeted')
    expect(result.shardIds).not.toContain('shard-EU')
  })
})
