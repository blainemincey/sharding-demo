import type { Chunk, Zone, Shard, Migration } from './types'
import { keyInChunkRange } from './keyCompare'

export function getChunkZone(chunk: Chunk, zones: Zone[]): Zone | null {
  for (const zone of zones) {
    for (const range of zone.keyRanges) {
      if (keyInChunkRange([chunk.min[0]!], range.min, range.max)) {
        return zone
      }
    }
  }
  return null
}

export function assignChunkToZoneShard(
  chunk: Chunk,
  zones: Zone[],
  _shards: Shard[],
  chunks: Chunk[],
): string | null {
  const zone = getChunkZone(chunk, zones)
  if (!zone) return null

  if (zone.shardIds.includes(chunk.shardId)) return null

  const zoneSizes = new Map<string, number>()
  for (const id of zone.shardIds) {
    zoneSizes.set(id, chunks.filter(c => c.shardId === id).reduce((s, c) => s + c.dataSize, 0))
  }

  let lightest = zone.shardIds[0]!
  let lightestSize = zoneSizes.get(lightest) ?? 0
  for (const id of zone.shardIds) {
    const size = zoneSizes.get(id) ?? 0
    if (size < lightestSize) {
      lightest = id
      lightestSize = size
    }
  }

  return lightest
}

export function enforceZones(
  chunks: Chunk[],
  zones: Zone[],
  shards: Shard[],
): Migration[] {
  const migrations: Migration[] = []
  for (const chunk of chunks) {
    const target = assignChunkToZoneShard(chunk, zones, shards, chunks)
    if (target !== null) {
      migrations.push({
        chunkId: chunk.id,
        fromShardId: chunk.shardId,
        toShardId: target,
        progress: 0,
      })
    }
  }
  return migrations
}
