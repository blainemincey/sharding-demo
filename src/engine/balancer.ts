import type { Chunk, Shard, Zone, Migration } from './types'
import { getChunkZone } from './zones'

function shardDataSize(shardId: string, chunks: Chunk[]): number {
  return chunks.filter(c => c.shardId === shardId).reduce((sum, c) => sum + c.dataSize, 0)
}

export function shouldBalance(shards: Shard[], chunks: Chunk[], chunkMaxSize: number): boolean {
  const sizes = shards.map(s => shardDataSize(s.id, chunks))
  const max = Math.max(...sizes)
  const min = Math.min(...sizes)
  return max - min > 3 * chunkMaxSize
}

export function planMigrations(
  shards: Shard[],
  chunks: Chunk[],
  zones: Zone[],
  chunkMaxSize: number,
): Migration[] {
  const maxMigrations = Math.floor(shards.length / 2)
  const migrations: Migration[] = []
  const busyShards = new Set<string>()

  const shardSizes = new Map<string, number>()
  for (const shard of shards) {
    shardSizes.set(shard.id, shardDataSize(shard.id, chunks))
  }

  const sortedDesc = [...shards].sort((a, b) => (shardSizes.get(b.id) ?? 0) - (shardSizes.get(a.id) ?? 0))

  for (const source of sortedDesc) {
    if (migrations.length >= maxMigrations) break
    if (busyShards.has(source.id)) continue

    const sourceSize = shardSizes.get(source.id) ?? 0
    const candidates = sortedDesc.filter(s =>
      s.id !== source.id &&
      !busyShards.has(s.id) &&
      (shardSizes.get(s.id) ?? 0) < sourceSize
    )

    if (candidates.length === 0) continue

    const dest = candidates[candidates.length - 1]!
    const destSize = shardSizes.get(dest.id) ?? 0

    if (sourceSize - destSize <= 3 * chunkMaxSize) continue

    const sourceChunks = chunks.filter(c =>
      c.shardId === source.id && !c.isJumbo
    )

    const movableChunk = sourceChunks.find(c => {
      const zone = getChunkZone(c, zones)
      return !zone || zone.shardIds.includes(dest.id)
    })

    if (!movableChunk) continue

    migrations.push({
      chunkId: movableChunk.id,
      fromShardId: source.id,
      toShardId: dest.id,
      progress: 0,
    })
    busyShards.add(source.id)
    busyShards.add(dest.id)
  }

  return migrations
}

export function applyMigration(chunks: Chunk[], migration: Migration): Chunk[] {
  return chunks.map(c =>
    c.id === migration.chunkId ? { ...c, shardId: migration.toShardId } : c
  )
}
