import type { SimulationState, ShardKeyField, ShardKey, ReshardPhase, Document } from './types'
import { MIN_KEY, MAX_KEY } from './types'
import { extractKeyBound, initializeChunks, findChunkForKey } from './chunks'
import { compareKeyBounds } from './keyCompare'

export function refineShardKey(
  state: SimulationState,
  suffix: ShardKeyField[],
): SimulationState {
  const newKey: ShardKey = [...state.shardKey, ...suffix]

  const newChunks = state.chunks.map(chunk => {
    const extendedMin = [...chunk.min, ...suffix.map(() => MIN_KEY as typeof MIN_KEY)]
    const extendedMax = [...chunk.max, ...suffix.map(() => MAX_KEY as typeof MAX_KEY)]

    let isJumbo = chunk.isJumbo
    if (isJumbo) {
      const docsInChunk = state.documents.filter(doc => {
        const key = extractKeyBound(doc, newKey)
        const inRange =
          compareKeyBounds(extendedMin, key) <= 0 &&
          compareKeyBounds(key, extendedMax) < 0
        return inRange
      })

      const distinctKeys = new Set<string>()
      for (const doc of docsInChunk) {
        distinctKeys.add(JSON.stringify(extractKeyBound(doc, newKey)))
      }
      if (distinctKeys.size > 1) {
        isJumbo = false
      }
    }

    return { ...chunk, min: extendedMin, max: extendedMax, isJumbo }
  })

  return {
    ...state,
    shardKey: newKey,
    chunks: newChunks,
    config: { ...state.config, shardKey: newKey },
  }
}

export function reshardCollection(
  state: SimulationState,
  newKey: ShardKey,
): { phases: ReshardPhase[]; newState: SimulationState } {
  const phases: ReshardPhase[] = [
    { name: 'Clone', duration: 2000, description: 'Cloning collection data to temporary namespace' },
    { name: 'Build indexes', duration: 1500, description: 'Building indexes on the new shard key' },
    { name: 'Catch-up', duration: 1000, description: 'Applying oplog entries to catch up with writes' },
    { name: 'Commit', duration: 500, description: 'Committing reshard — brief write block (~2s)' },
  ]

  const newChunks = initializeChunks(newKey, state.shards[0]!.id)
  let chunks = newChunks

  for (const doc of state.documents) {
    const key = extractKeyBound(doc, newKey)
    const chunk = findChunkForKey(key, chunks)
    chunk.docCount++
    chunk.dataSize++
  }

  const newState: SimulationState = {
    ...state,
    shardKey: newKey,
    chunks,
    config: { ...state.config, shardKey: newKey },
  }

  return { phases, newState }
}
