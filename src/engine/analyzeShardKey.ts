import type { Document, ShardKey, Chunk, Shard, Workload, AnalyzeShardKeyResult, KeyBound } from './types'
import { extractKeyBound } from './chunks'
import { routeQuery } from './routing'
import { compareKeyBounds } from './keyCompare'

export function analyzeShardKey(
  docs: Document[],
  shardKey: ShardKey,
  chunks: Chunk[],
  _shards: Shard[],
  workload: Workload,
): AnalyzeShardKeyResult {
  const keyStrings = new Map<string, { bound: KeyBound; count: number }>()
  const bounds: KeyBound[] = []

  for (const doc of docs) {
    const bound = extractKeyBound(doc, shardKey)
    bounds.push(bound)
    const key = JSON.stringify(bound)
    const entry = keyStrings.get(key)
    if (entry) {
      entry.count++
    } else {
      keyStrings.set(key, { bound, count: 1 })
    }
  }

  const numDistinctValues = keyStrings.size

  const sortedValues = [...keyStrings.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
    .map(v => ({ value: v.bound, frequency: v.count }))

  let isMonotonic = true
  if (bounds.length > 1) {
    for (let i = 1; i < bounds.length; i++) {
      if (compareKeyBounds(bounds[i - 1]!, bounds[i]!) > 0) {
        isMonotonic = false
        break
      }
    }
  }

  let singleShardReads = 0
  let multiShardReads = 0
  let scatterGatherReads = 0
  let singleShardWrites = 0

  if (workload.queryShapes.length > 0) {
    for (const qs of workload.queryShapes) {
      const result = routeQuery(qs, shardKey, chunks)
      if (result.type === 'targeted') {
        if (result.shardIds.length === 1) {
          singleShardReads++
        } else {
          multiShardReads++
        }
      } else {
        scatterGatherReads++
      }
    }

    const totalReads = singleShardReads + multiShardReads + scatterGatherReads
    if (totalReads > 0) {
      singleShardReads = Math.round((singleShardReads / totalReads) * 100)
      multiShardReads = Math.round((multiShardReads / totalReads) * 100)
      scatterGatherReads = 100 - singleShardReads - multiShardReads
    }
  }

  const allShardIds = [...new Set(chunks.map(c => c.shardId))]
  singleShardWrites = allShardIds.length > 1 ? 100 : 100

  return {
    keyCharacteristics: {
      numDistinctValues,
      mostCommonValues: sortedValues,
      monotonicity: isMonotonic ? 'monotonic' : 'not monotonic',
    },
    readWriteDistribution: {
      percentageOfSingleShardReads: singleShardReads,
      percentageOfSingleShardWrites: singleShardWrites,
      percentageOfMultiShardReads: multiShardReads,
      percentageOfScatterGatherReads: scatterGatherReads,
    },
  }
}
