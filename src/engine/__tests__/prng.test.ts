import { describe, test, expect } from 'vitest'
import { createPRNG, zipfSample } from '../prng'

describe('createPRNG', () => {
  test('same seed produces same sequence', () => {
    const a = createPRNG(42)
    const b = createPRNG(42)
    for (let i = 0; i < 100; i++) {
      expect(a.next()).toBe(b.next())
    }
  })

  test('different seeds produce different sequences', () => {
    const a = createPRNG(1)
    const b = createPRNG(2)
    const differs = [a.next() !== b.next(), a.next() !== b.next(), a.next() !== b.next()]
    expect(differs.some(Boolean)).toBe(true)
  })

  test('nextInt stays in range', () => {
    const rng = createPRNG(99)
    for (let i = 0; i < 1000; i++) {
      const val = rng.nextInt(0, 10)
      expect(val).toBeGreaterThanOrEqual(0)
      expect(val).toBeLessThan(10)
      expect(Number.isInteger(val)).toBe(true)
    }
  })
})

describe('zipfSample', () => {
  test('concentrates on low indices with high skew', () => {
    const rng = createPRNG(123)
    const counts = new Map<number, number>()
    const n = 100
    for (let i = 0; i < 10000; i++) {
      const idx = zipfSample(n, 1.5, rng)
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(n)
      counts.set(idx, (counts.get(idx) ?? 0) + 1)
    }
    const idx0Count = counts.get(0) ?? 0
    expect(idx0Count / 10000).toBeGreaterThan(0.3)
  })
})
