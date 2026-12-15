import { describe, test, expect } from 'vitest'
import { computeThroughput, computeThroughputCurve } from '../throughput'
import type { Shard } from '../types'

function makeShards(count: number, capacity: number): Shard[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `s${i}`, members: ['P' as const, 'S' as const, 'S' as const],
    zones: [], opsCapacity: capacity, currentOps: 0, readOps: 0, writeOps: 0,
  }))
}

describe('computeThroughput', () => {
  test('all targeted ops scale linearly', () => {
    const shards = makeShards(4, 1000)
    const result = computeThroughput(shards, { targeted: 1, broadcast: 0 })
    expect(result.total).toBeCloseTo(4000, -1)
  })

  test('all broadcast ops flatline', () => {
    const shards = makeShards(4, 1000)
    const result = computeThroughput(shards, { targeted: 0, broadcast: 1 })
    expect(result.total).toBeCloseTo(1000, -1)
  })
})

describe('computeThroughputCurve', () => {
  test('increases with shards for targeted', () => {
    const curve = computeThroughputCurve(1000, { targeted: 1, broadcast: 0 }, 8)
    expect(curve[3]!.opsPerSec).toBeGreaterThan(curve[1]!.opsPerSec)
  })

  test('flat for broadcast', () => {
    const curve = computeThroughputCurve(1000, { targeted: 0, broadcast: 1 }, 8)
    expect(Math.abs(curve[3]!.opsPerSec - curve[0]!.opsPerSec)).toBeLessThan(100)
  })
})
