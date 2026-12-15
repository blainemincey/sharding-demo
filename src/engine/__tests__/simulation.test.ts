import { describe, test, expect, beforeEach } from 'vitest'
import { createSimulation, tick } from '../simulation'
import { resetChunkCounter } from '../chunks'
import type { SimulationConfig, SimulationState, SimulationEvent } from '../types'

function makeConfig(overrides: Partial<SimulationConfig> = {}): SimulationConfig {
  return {
    dataset: 'leafybank',
    datasetConfig: { docCount: 500 },
    shardKey: [{ field: 'userId', type: 'range' }],
    shardCount: 3,
    chunkMaxSize: 100,
    workload: {
      readWriteRatio: 0.5,
      queryShapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }],
      insertsPerTick: 10,
      queriesPerTick: 5,
    },
    zones: [],
    balancerEnabled: true,
    seed: 42,
    ...overrides,
  }
}

beforeEach(() => {
  resetChunkCounter()
})

describe('createSimulation', () => {
  test('initializes N shards with one chunk', () => {
    const state = createSimulation(makeConfig({ shardCount: 3 }))
    expect(state.shards).toHaveLength(3)
    expect(state.chunks).toHaveLength(1)
    expect(state.chunks[0]!.shardId).toBe('shard-0')
  })
})

describe('tick', () => {
  test('inserts docs and routes them', () => {
    const state = createSimulation(makeConfig())
    const { state: next, events } = tick(state)
    const totalDocs = next.chunks.reduce((s, c) => s + c.docCount, 0)
    expect(totalDocs).toBeGreaterThan(0)
    expect(events.some(e => e.type === 'insert')).toBe(true)
  })

  test('triggers split when chunk exceeds maxSize', () => {
    const config = makeConfig({ chunkMaxSize: 20, workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 50, queriesPerTick: 0 } })
    let state = createSimulation(config)
    let allEvents: SimulationEvent[] = []
    for (let i = 0; i < 10; i++) {
      const result = tick(state)
      state = result.state
      allEvents.push(...result.events)
    }
    expect(allEvents.some(e => e.type === 'split')).toBe(true)
  })

  test('runs balancer when enabled and imbalanced', () => {
    const config = makeConfig({
      chunkMaxSize: 10,
      workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 100, queriesPerTick: 0 },
      balancerEnabled: true,
    })
    let state = createSimulation(config)
    let allEvents: SimulationEvent[] = []
    for (let i = 0; i < 20; i++) {
      const result = tick(state)
      state = result.state
      allEvents.push(...result.events)
    }
    const hasMigrationOrBalance = allEvents.some(e => e.type === 'migration' || e.type === 'balance')
    expect(hasMigrationOrBalance).toBe(true)
  })

  test('skips balancer when disabled', () => {
    const config = makeConfig({
      chunkMaxSize: 10,
      workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 100, queriesPerTick: 0 },
      balancerEnabled: false,
    })
    let state = createSimulation(config)
    let allEvents: SimulationEvent[] = []
    for (let i = 0; i < 20; i++) {
      const result = tick(state)
      state = result.state
      allEvents.push(...result.events)
    }
    expect(allEvents.filter(e => e.type === 'migration')).toHaveLength(0)
  })

  test('deterministic replay', () => {
    resetChunkCounter()
    const config = makeConfig()
    let stateA = createSimulation(config)
    for (let i = 0; i < 50; i++) {
      stateA = tick(stateA).state
    }

    resetChunkCounter()
    let stateB = createSimulation(config)
    for (let i = 0; i < 50; i++) {
      stateB = tick(stateB).state
    }

    expect(stateA.chunks.length).toBe(stateB.chunks.length)
    expect(stateA.tick).toBe(stateB.tick)
    for (let i = 0; i < stateA.chunks.length; i++) {
      expect(stateA.chunks[i]!.docCount).toBe(stateB.chunks[i]!.docCount)
      expect(stateA.chunks[i]!.shardId).toBe(stateB.chunks[i]!.shardId)
    }
  })

  test('monotonic key creates hot shard', () => {
    resetChunkCounter()
    const config = makeConfig({
      shardKey: [{ field: '_id', type: 'range' }],
      chunkMaxSize: 1000,
      workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 50, queriesPerTick: 0 },
    })
    let state = createSimulation(config)
    for (let i = 0; i < 20; i++) {
      state = tick(state).state
    }
    const totalDocs = state.chunks.reduce((s, c) => s + c.docCount, 0)
    const shardDocCounts = new Map<string, number>()
    for (const chunk of state.chunks) {
      shardDocCounts.set(chunk.shardId, (shardDocCounts.get(chunk.shardId) ?? 0) + chunk.docCount)
    }
    const maxShardDocs = Math.max(...shardDocCounts.values())
    expect(maxShardDocs / totalDocs).toBeGreaterThan(0.8)
  })
})
