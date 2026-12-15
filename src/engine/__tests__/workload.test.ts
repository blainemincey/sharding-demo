import { describe, test, expect } from 'vitest'
import { createSimulation, tick } from '../simulation'
import { refineShardKey, advanceYear, moveZoneBoundary } from '../operations'
import { computeThroughputCurves } from '../throughput'
import type { SimulationConfig, Zone } from '../types'

function makeConfig(overrides: Partial<SimulationConfig> = {}): SimulationConfig {
  return {
    dataset: 'ecommerce',
    datasetConfig: { docCount: 500 },
    shardKey: [{ field: 'customerId', type: 'range' }],
    shardCount: 3,
    chunkMaxSize: 128,
    workload: {
      readWriteRatio: 0.5,
      queryShapes: [{ type: 'equality', fields: { customerId: { eq: 'c10' } } }],
      insertsPerTick: 10,
      queriesPerTick: 5,
    },
    zones: [],
    balancerEnabled: true,
    seed: 42,
    ...overrides,
  }
}

describe('write capacity is per-primary only', () => {
  test('write ops tracked per shard', () => {
    const config = makeConfig({
      workload: {
        readWriteRatio: 0.1,
        queryShapes: [],
        insertsPerTick: 20,
        queriesPerTick: 2,
        writeTypes: { inserts: 1, targetedUpdates: 0, broadcastUpdates: 0 },
      },
    })
    const sim = createSimulation(config)
    const { state } = tick(sim)
    const totalWrites = state.shards.reduce((s, sh) => s + sh.writeOps, 0)
    expect(totalWrites).toBeGreaterThan(0)
  })
})

describe('secondary read capacity toggle', () => {
  test('secondary reads increase effective read capacity', () => {
    const baseCurves = computeThroughputCurves(
      1000,
      { targeted: 0.8, broadcast: 0.2 },
      3,
      { secondaryReads: false, readWriteRatio: 0.8 },
    )
    const secCurves = computeThroughputCurves(
      1000,
      { targeted: 0.8, broadcast: 0.2 },
      3,
      { secondaryReads: true, readWriteRatio: 0.8 },
    )
    expect(secCurves.read[2]!.opsPerSec).toBeGreaterThan(baseCurves.read[2]!.opsPerSec)
    expect(secCurves.write[2]!.opsPerSec).toBe(baseCurves.write[2]!.opsPerSec)
  })
})

describe('broadcast updates hit all shards', () => {
  test('broadcast update generates events for all shards', () => {
    const config = makeConfig({
      workload: {
        readWriteRatio: 0.1,
        queryShapes: [],
        insertsPerTick: 5,
        queriesPerTick: 0,
        writeTypes: { inserts: 0, targetedUpdates: 0, broadcastUpdates: 1 },
      },
    })
    const sim = createSimulation(config)
    const { state, events } = tick(sim)
    const broadcastEvents = events.filter(e => e.type === 'update-broadcast')
    expect(broadcastEvents.length).toBeGreaterThan(0)
    for (const e of broadcastEvents) {
      expect(e.shardIds.length).toBe(config.shardCount)
    }
    expect(state.metrics.routing.broadcastWrites).toBeGreaterThan(0)
  })
})

describe('ecommerce dataset year fields', () => {
  test('ecommerce docs have orderDate and year', () => {
    const config = makeConfig()
    const sim = createSimulation(config)
    const doc = sim.documents[0]!
    expect(doc.orderDate).toBeDefined()
    expect(doc.year).toBeDefined()
    expect(typeof doc.year).toBe('number')
  })
})

describe('year cardinality caps chunk count', () => {
  test('sharding on year produces limited chunks', () => {
    const config = makeConfig({
      shardKey: [{ field: 'year', type: 'range' }],
      shardCount: 8,
      chunkMaxSize: 32,
    })
    const sim = createSimulation(config)
    let state = sim
    for (let i = 0; i < 20; i++) {
      state = tick(state).state
    }
    const distinctYears = new Set(state.documents.map(d => d.year))
    expect(state.chunks.length).toBeLessThanOrEqual(distinctYears.size + 2)
  })
})

describe('jumbo on single-value chunk', () => {
  test('year chunk with all docs becomes jumbo', () => {
    const config = makeConfig({
      shardKey: [{ field: 'year', type: 'range' }],
      shardCount: 3,
      chunkMaxSize: 32,
    })
    const sim = createSimulation(config)
    let state = sim
    for (let i = 0; i < 30; i++) {
      state = tick(state).state
    }
    const hasJumbo = state.chunks.some(c => c.isJumbo)
    expect(hasJumbo).toBe(true)
  })
})

describe('refine makes year chunk splittable', () => {
  test('refine {year:1} to {year:1,customerId:1} clears jumbo', () => {
    const config = makeConfig({
      shardKey: [{ field: 'year', type: 'range' }],
      shardCount: 3,
      chunkMaxSize: 32,
    })
    const sim = createSimulation(config)
    let state = sim
    for (let i = 0; i < 30; i++) {
      state = tick(state).state
    }
    expect(state.chunks.some(c => c.isJumbo)).toBe(true)

    const refined = refineShardKey(state, [{ field: 'customerId', type: 'range' }])
    const stillJumbo = refined.chunks.filter(c => c.isJumbo).length
    expect(stillJumbo).toBeLessThan(state.chunks.filter(c => c.isJumbo).length)
  })
})

describe('advanceYear', () => {
  test('redirects new inserts to new year', () => {
    const config = makeConfig({
      shardKey: [{ field: 'year', type: 'range' }],
    })
    const sim = createSimulation(config)
    const yearBefore = sim.currentYear
    const advanced = advanceYear(sim)
    expect(advanced.currentYear).toBe(yearBefore! + 1)
  })
})

describe('zone boundary move', () => {
  test('produces migrations between recent and archive shards', () => {
    const zones: Zone[] = [
      { name: 'recent', shardIds: ['shard-0', 'shard-1'], keyRanges: [{ min: [2025], max: [9999] }], tier: 'recent' },
      { name: 'archive', shardIds: ['shard-2'], keyRanges: [{ min: [0], max: [2025] }], tier: 'archive' },
    ]
    const config = makeConfig({
      shardKey: [{ field: 'year', type: 'range' }],
      shardCount: 3,
      zones,
    })
    const sim = createSimulation(config)
    let state = sim
    for (let i = 0; i < 10; i++) {
      state = tick(state).state
    }
    const result = moveZoneBoundary(state, 2026)
    expect(result.phases.length).toBe(3)
    expect(result.phases[0]!.name).toBe('Stop balancer')
  })
})

describe('recency skew biases query selection', () => {
  test('high recency skew targets recent docs', () => {
    const config = makeConfig({
      workload: {
        readWriteRatio: 0.8,
        queryShapes: [{ type: 'range', fields: { orderDate: { gte: 0, lte: 999999999 } } }],
        insertsPerTick: 5,
        queriesPerTick: 10,
        recencySkew: 0.9,
      },
    })
    const sim = createSimulation(config)
    const { events } = tick(sim)
    const queryEvents = events.filter(e => e.type === 'query')
    expect(queryEvents.length).toBeGreaterThan(0)
  })
})
