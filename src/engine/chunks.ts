import type { Chunk, ShardKey, Document, KeyBound } from './types'
import { MIN_KEY, MAX_KEY } from './types'
import { hashValue } from './hash'
import { compareKeyBounds, keyInChunkRange } from './keyCompare'

let chunkCounter = 0

function nextChunkId(): string {
  return `chunk-${chunkCounter++}`
}

export function resetChunkCounter(): void {
  chunkCounter = 0
}

export function initializeChunks(shardKey: ShardKey, shardId: string): Chunk[] {
  const min = shardKey.map(() => MIN_KEY as KeyBound[number])
  const max = shardKey.map(() => MAX_KEY as KeyBound[number])
  return [{
    id: nextChunkId(),
    min,
    max,
    shardId,
    docCount: 0,
    dataSize: 0,
    isJumbo: false,
  }]
}

export function extractKeyBound(doc: Document, shardKey: ShardKey): KeyBound {
  return shardKey.map(field => {
    const val = doc[field.field]
    const resolved = val === undefined ? null : val
    if (field.type === 'hashed' && resolved !== null) {
      return hashValue(resolved as string | number)
    }
    return resolved as KeyBound[number]
  })
}

export function findChunkForKey(key: KeyBound, chunks: Chunk[]): Chunk {
  for (const chunk of chunks) {
    if (keyInChunkRange(key, chunk.min, chunk.max)) {
      return chunk
    }
  }
  return chunks[chunks.length - 1]!
}

export function splitChunk(
  chunk: Chunk,
  docs: Document[],
  shardKey: ShardKey,
  maxSize: number,
): { chunks: Chunk[] } | 'jumbo' {
  const chunkDocs = docs.filter(doc => {
    const key = extractKeyBound(doc, shardKey)
    return keyInChunkRange(key, chunk.min, chunk.max)
  })

  if (chunkDocs.length <= maxSize) {
    return { chunks: [chunk] }
  }

  const keys = chunkDocs.map(doc => extractKeyBound(doc, shardKey))
  const sorted = [...keys].sort(compareKeyBounds)

  const distinctKeys: KeyBound[] = [sorted[0]!]
  for (let i = 1; i < sorted.length; i++) {
    if (compareKeyBounds(sorted[i]!, sorted[i - 1]!) !== 0) {
      distinctKeys.push(sorted[i]!)
    }
  }

  if (distinctKeys.length <= 1) {
    return 'jumbo'
  }

  const medianIdx = Math.floor(distinctKeys.length / 2)
  const splitPoint = distinctKeys[medianIdx]!

  const left: Chunk = {
    id: chunk.id,
    min: chunk.min,
    max: splitPoint,
    shardId: chunk.shardId,
    docCount: 0,
    dataSize: 0,
    isJumbo: false,
  }

  const right: Chunk = {
    id: nextChunkId(),
    min: splitPoint,
    max: chunk.max,
    shardId: chunk.shardId,
    docCount: 0,
    dataSize: 0,
    isJumbo: false,
  }

  for (const doc of chunkDocs) {
    const key = extractKeyBound(doc, shardKey)
    if (keyInChunkRange(key, left.min, left.max)) {
      left.docCount++
      left.dataSize++
    } else {
      right.docCount++
      right.dataSize++
    }
  }

  return { chunks: [left, right] }
}

export function processChunkSplits(
  chunks: Chunk[],
  docs: Document[],
  shardKey: ShardKey,
  maxSize: number,
): { chunks: Chunk[]; newJumbo: string[] } {
  const result: Chunk[] = []
  const newJumbo: string[] = []

  for (const chunk of chunks) {
    if (chunk.isJumbo || chunk.docCount <= maxSize) {
      result.push(chunk)
      continue
    }

    const splitResult = splitChunk(chunk, docs, shardKey, maxSize)
    if (splitResult === 'jumbo') {
      chunk.isJumbo = true
      newJumbo.push(chunk.id)
      result.push(chunk)
    } else {
      for (const c of splitResult.chunks) {
        if (c.docCount > maxSize) {
          const reSplit = splitChunk(c, docs, shardKey, maxSize)
          if (reSplit === 'jumbo') {
            c.isJumbo = true
            newJumbo.push(c.id)
            result.push(c)
          } else {
            result.push(...reSplit.chunks)
          }
        } else {
          result.push(c)
        }
      }
    }
  }

  return { chunks: result, newJumbo }
}
