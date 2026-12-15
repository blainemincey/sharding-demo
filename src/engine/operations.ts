import type { SimulationState, ShardKeyField, ShardKey, ReshardPhase, KeyBound, Zone, Migration } from './types'
import { MIN_KEY, MAX_KEY } from './types'
import { extractKeyBound, initializeChunks, findChunkForKey } from './chunks'
import { compareKeyBounds } from './keyCompare'
import { enforceZones } from './zones'

export function refineShardKey(
  state: SimulationState,
  suffix: ShardKeyField[],
): SimulationState {
  const newKey: ShardKey = [...state.shardKey, ...suffix]

  const newChunks = state.chunks.map(chunk => {
    const extendedMin = [...chunk.min, ...suffix.map((): typeof MIN_KEY => MIN_KEY)] as KeyBound
    const extendedMax = [...chunk.max, ...suffix.map((): typeof MAX_KEY => MAX_KEY)] as KeyBound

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
    { name: 'Clone', duration: 2, description: 'Cloning collection data to temporary namespace' },
    { name: 'Build indexes', duration: 1.5, description: 'Building indexes on the new shard key' },
    { name: 'Catch-up', duration: 1, description: 'Applying oplog entries to catch up with writes' },
    { name: 'Commit', duration: 0.5, description: 'Committing reshard — brief write block (~2s)' },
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

export interface ZoneBoundaryPhase {
  name: string
  description: string
  command?: string
}

export function advanceYear(state: SimulationState): SimulationState {
  const currentYear = state.currentYear ?? new Date().getFullYear()
  const newYear = currentYear + 1

  const newDocs = state.documents.map(d => {
    if (d.year === currentYear && d.orderDate) {
      return d
    }
    return d
  })

  return {
    ...state,
    currentYear: newYear,
    documents: newDocs,
  }
}

export function moveZoneBoundary(
  state: SimulationState,
  newBoundaryYear: number,
): { phases: ZoneBoundaryPhase[]; newState: SimulationState; migrations: Migration[] } {
  const phases: ZoneBoundaryPhase[] = [
    { name: 'Stop balancer', description: 'Stopping the balancer before zone update', command: 'sh.stopBalancer()' },
    {
      name: 'Update zone range',
      description: `Moving recent zone boundary to ${newBoundaryYear}`,
      command: `sh.updateZoneKeyRange("orders", { year: ${newBoundaryYear} }, { year: MaxKey }, "recent")`,
    },
    { name: 'Start balancer', description: 'Restarting the balancer to trigger migrations', command: 'sh.startBalancer()' },
  ]

  const updatedZones = state.zones.map(z => {
    if (z.tier === 'recent') {
      return { ...z, keyRanges: [{ min: [newBoundaryYear] as KeyBound, max: [MAX_KEY] as KeyBound }] }
    }
    if (z.tier === 'archive') {
      return { ...z, keyRanges: [{ min: [0] as KeyBound, max: [newBoundaryYear] as KeyBound }] }
    }
    return z
  })

  const newState: SimulationState = {
    ...state,
    zones: updatedZones,
    balancerEnabled: true,
    config: { ...state.config, zones: updatedZones, balancerEnabled: true },
  }

  const migrations = enforceZones(newState.chunks, updatedZones, newState.shards)

  return { phases, newState, migrations }
}
