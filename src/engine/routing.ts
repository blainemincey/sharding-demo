import type { Document, ShardKey, Chunk, QueryShape, RoutingResult, KeyBound, KeyValue } from './types'
import { MIN_KEY, MAX_KEY } from './types'
import { extractKeyBound, findChunkForKey } from './chunks'
import { isShardKeyPrefix } from './keyCompare'
import { hashValue } from './hash'
import { compareKeyBounds, keyInChunkRange } from './keyCompare'

export function routeInsert(doc: Document, shardKey: ShardKey, chunks: Chunk[]): string {
  const key = extractKeyBound(doc, shardKey)
  const chunk = findChunkForKey(key, chunks)
  return chunk.shardId
}

export function routeQuery(query: QueryShape, shardKey: ShardKey, chunks: Chunk[]): RoutingResult {
  const allShardIds = [...new Set(chunks.map(c => c.shardId))]
  const queryFields = Object.keys(query.fields)

  if (!isShardKeyPrefix(queryFields, shardKey)) {
    return { type: 'broadcast', shardIds: allShardIds }
  }

  for (const fieldName of queryFields) {
    const keyField = shardKey.find(f => f.field === fieldName)
    if (!keyField) {
      return { type: 'broadcast', shardIds: allShardIds }
    }

    const qf = query.fields[fieldName]!
    if (keyField.type === 'hashed') {
      if (qf.eq !== undefined) {
        const hashedVal = hashValue(qf.eq as string | number)
        const targetChunk = findChunkForKey([hashedVal], chunks)
        return { type: 'targeted', shardIds: [targetChunk.shardId] }
      }
      return { type: 'broadcast', shardIds: allShardIds }
    }
  }

  const leadingField = queryFields[0]!
  const qf = query.fields[leadingField]!

  if (qf.eq !== undefined) {
    const matchingShards = new Set<string>()
    for (const chunk of chunks) {
      const eqBound: KeyBound = [qf.eq as KeyBound[number]]
      if (keyInChunkRange(eqBound, [chunk.min[0]!], [chunk.max[0]!])) {
        matchingShards.add(chunk.shardId)
      }
    }
    if (matchingShards.size > 0) {
      return { type: 'targeted', shardIds: [...matchingShards] }
    }
  }

  if (qf.gte !== undefined || qf.lte !== undefined) {
    const matchingShards = new Set<string>()
    const rangeLow: KeyValue = qf.gte ?? MIN_KEY
    const rangeHigh: KeyValue = qf.lte ?? MAX_KEY

    for (const chunk of chunks) {
      const chunkMin = chunk.min[0]!
      const chunkMax = chunk.max[0]!

      const overlaps =
        compareKeyBounds([chunkMin], [rangeHigh]) <= 0 &&
        compareKeyBounds([rangeLow], [chunkMax]) < 0

      if (overlaps) {
        matchingShards.add(chunk.shardId)
      }
    }

    if (matchingShards.size > 0) {
      return { type: 'targeted', shardIds: [...matchingShards] }
    }
  }

  return { type: 'broadcast', shardIds: allShardIds }
}
