import { describe, test, expect } from 'vitest'
import { analyzeShardKey } from '../analyzeShardKey'
import { MIN_KEY, MAX_KEY } from '../types'
import type { Chunk, Shard, ShardKey, Workload, Document } from '../types'

const shards: Shard[] = [
  { id: 's0', members: ['P', 'S', 'S'], zones: [], opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 },
  { id: 's1', members: ['P', 'S', 'S'], zones: [], opsCapacity: 1000, currentOps: 0, readOps: 0, writeOps: 0 },
]

const chunks: Chunk[] = [
  { id: 'c1', min: [MIN_KEY], max: ['u25'], shardId: 's0', docCount: 250, dataSize: 250, isJumbo: false },
  { id: 'c2', min: ['u25'], max: [MAX_KEY], shardId: 's1', docCount: 250, dataSize: 250, isJumbo: false },
]

const key: ShardKey = [{ field: 'userId', type: 'range' }]

function makeDocs(count: number, userCount: number): Document[] {
  return Array.from({ length: count }, (_, i) => ({
    _id: i.toString().padStart(24, '0'),
    userId: `u${i % userCount}`,
    timestamp: 1700000000 + i,
  }))
}

describe('analyzeShardKey', () => {
  test('numDistinctValues correct', () => {
    const docs = makeDocs(500, 50)
    const workload: Workload = {
      readWriteRatio: 0.5, queryShapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }],
      insertsPerTick: 10, queriesPerTick: 5,
    }
    const result = analyzeShardKey(docs, key, chunks, shards, workload)
    expect(result.keyCharacteristics.numDistinctValues).toBe(50)
  })

  test('mostCommonValues sorted by frequency', () => {
    const docs: Document[] = [
      ...Array.from({ length: 50 }, () => ({ userId: 'uTop' })),
      ...Array.from({ length: 30 }, () => ({ userId: 'uMid' })),
      ...Array.from({ length: 20 }, () => ({ userId: 'uLow' })),
    ]
    const workload: Workload = {
      readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 10, queriesPerTick: 5,
    }
    const result = analyzeShardKey(docs, key, chunks, shards, workload)
    expect(result.keyCharacteristics.mostCommonValues[0]!.frequency).toBeGreaterThanOrEqual(
      result.keyCharacteristics.mostCommonValues[1]!.frequency
    )
  })

  test('monotonicity detected', () => {
    const monoDocs = Array.from({ length: 100 }, (_, i) => ({ _id: i.toString().padStart(24, '0') }))
    const monoKey: ShardKey = [{ field: '_id', type: 'range' }]
    const workload: Workload = { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 10, queriesPerTick: 5 }
    const monoResult = analyzeShardKey(monoDocs, monoKey, chunks, shards, workload)
    expect(monoResult.keyCharacteristics.monotonicity).toBe('monotonic')

    const randomDocs = Array.from({ length: 100 }, (_, i) => ({ userId: `u${(i * 7 + 13) % 50}` }))
    const randomResult = analyzeShardKey(randomDocs, key, chunks, shards, workload)
    expect(randomResult.keyCharacteristics.monotonicity).toBe('not monotonic')
  })

  test('routing percentages sum to ~100', () => {
    const docs = makeDocs(500, 50)
    const workload: Workload = {
      readWriteRatio: 0.8,
      queryShapes: [
        { type: 'equality', fields: { userId: { eq: 'u0' } } },
        { type: 'equality', fields: { category: { eq: 'loans' } } },
      ],
      insertsPerTick: 10,
      queriesPerTick: 10,
    }
    const result = analyzeShardKey(docs, key, chunks, shards, workload)
    const { percentageOfSingleShardReads, percentageOfMultiShardReads, percentageOfScatterGatherReads } = result.readWriteDistribution
    const total = percentageOfSingleShardReads + percentageOfMultiShardReads + percentageOfScatterGatherReads
    expect(total).toBeCloseTo(100, 0)
  })
})
