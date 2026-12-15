import { describe, test, expect } from 'vitest'
import { initializeChunks, extractKeyBound, findChunkForKey, splitChunk, processChunkSplits } from '../chunks'
import { MIN_KEY, MAX_KEY } from '../types'
import type { Chunk, ShardKey, Document } from '../types'
import { hashValue } from '../hash'

describe('initializeChunks', () => {
  test('creates one chunk MinKey to MaxKey', () => {
    const key: ShardKey = [{ field: 'userId', type: 'range' }]
    const chunks = initializeChunks(key, 'shard-0')
    expect(chunks).toHaveLength(1)
    expect(chunks[0]!.min).toEqual([MIN_KEY])
    expect(chunks[0]!.max).toEqual([MAX_KEY])
    expect(chunks[0]!.shardId).toBe('shard-0')
    expect(chunks[0]!.docCount).toBe(0)
    expect(chunks[0]!.isJumbo).toBe(false)
  })
})

describe('extractKeyBound', () => {
  test('with range fields', () => {
    const key: ShardKey = [
      { field: 'userId', type: 'range' },
      { field: 'ts', type: 'range' },
    ]
    const doc: Document = { userId: 'u1', ts: 5 }
    expect(extractKeyBound(doc, key)).toEqual(['u1', 5])
  })

  test('hashes hashed fields', () => {
    const key: ShardKey = [{ field: 'userId', type: 'hashed' }]
    const doc: Document = { userId: 'u1' }
    expect(extractKeyBound(doc, key)).toEqual([hashValue('u1')])
  })

  test('treats missing field as null', () => {
    const key: ShardKey = [
      { field: 'a', type: 'range' },
      { field: 'b', type: 'range' },
    ]
    const doc: Document = { a: 1 }
    expect(extractKeyBound(doc, key)).toEqual([1, null])
  })
})

describe('findChunkForKey', () => {
  test('returns correct chunk', () => {
    const chunks: Chunk[] = [
      { id: 'c1', min: [MIN_KEY], max: [10], shardId: 's0', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c2', min: [10], max: [20], shardId: 's1', docCount: 0, dataSize: 0, isJumbo: false },
      { id: 'c3', min: [20], max: [MAX_KEY], shardId: 's2', docCount: 0, dataSize: 0, isJumbo: false },
    ]
    expect(findChunkForKey([15], chunks).id).toBe('c2')
    expect(findChunkForKey([5], chunks).id).toBe('c1')
    expect(findChunkForKey([25], chunks).id).toBe('c3')
  })
})

describe('splitChunk', () => {
  const key: ShardKey = [{ field: 'x', type: 'range' }]

  test('at median', () => {
    const chunk: Chunk = { id: 'c1', min: [MIN_KEY], max: [MAX_KEY], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false }
    const docs: Document[] = Array.from({ length: 200 }, (_, i) => ({ x: i }))
    const result = splitChunk(chunk, docs, key, 100)
    expect(result).not.toBe('jumbo')
    if (result !== 'jumbo') {
      expect(result.chunks.length).toBe(2)
    }
  })

  test('produces valid ranges', () => {
    const chunk: Chunk = { id: 'c1', min: [0], max: [100], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false }
    const docs: Document[] = Array.from({ length: 200 }, (_, i) => ({ x: i % 100 }))
    const result = splitChunk(chunk, docs, key, 100)
    if (result !== 'jumbo') {
      const [a, b] = result.chunks
      expect(a!.max).toEqual(b!.min)
    }
  })

  test('returns jumbo when all same key', () => {
    const chunk: Chunk = { id: 'c1', min: [MIN_KEY], max: [MAX_KEY], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false }
    const docs: Document[] = Array.from({ length: 200 }, () => ({ x: 'same' }))
    expect(splitChunk(chunk, docs, key, 100)).toBe('jumbo')
  })

  test('returns jumbo for single distinct compound value', () => {
    const compoundKey: ShardKey = [
      { field: 'a', type: 'range' },
      { field: 'b', type: 'range' },
    ]
    const chunk: Chunk = { id: 'c1', min: [MIN_KEY, MIN_KEY], max: [MAX_KEY, MAX_KEY], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false }
    const docs: Document[] = Array.from({ length: 200 }, () => ({ a: 'x', b: 'y' }))
    expect(splitChunk(chunk, docs, compoundKey, 100)).toBe('jumbo')
  })
})

describe('processChunkSplits', () => {
  test('splits oversized and flags jumbo', () => {
    const key: ShardKey = [{ field: 'x', type: 'range' }]
    const splittableChunk: Chunk = { id: 'c1', min: [MIN_KEY], max: [50], shardId: 's0', docCount: 200, dataSize: 200, isJumbo: false }
    const jumboChunk: Chunk = { id: 'c2', min: [50], max: [MAX_KEY], shardId: 's1', docCount: 200, dataSize: 200, isJumbo: false }
    const smallChunk: Chunk = { id: 'c3', min: [100], max: [MAX_KEY], shardId: 's0', docCount: 10, dataSize: 10, isJumbo: false }

    const splittableDocs: Document[] = Array.from({ length: 200 }, (_, i) => ({ x: i % 50 }))
    const jumboDocs: Document[] = Array.from({ length: 200 }, () => ({ x: 'same' }))
    const allDocs = [...splittableDocs, ...jumboDocs]

    const result = processChunkSplits([splittableChunk, jumboChunk, smallChunk], allDocs, key, 100)
    expect(result.newJumbo).toContain('c2')
    expect(result.chunks.length).toBeGreaterThan(3)
  })
})
