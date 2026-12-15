import { describe, test, expect } from 'vitest'
import { hashValue } from '../hash'

describe('hashValue', () => {
  test('deterministic', () => {
    expect(hashValue('hello')).toBe(hashValue('hello'))
  })

  test('uniform distribution', () => {
    const bins = new Array(8).fill(0) as number[]
    for (let i = 0; i < 1000; i++) {
      const h = hashValue(i)
      const bin = Number(((h < 0n ? -h : h) % 8n))
      bins[bin]!++
    }
    const expected = 1000 / 8
    let chiSq = 0
    for (const count of bins) {
      chiSq += (count - expected) ** 2 / expected
    }
    expect(chiSq).toBeLessThan(20)
  })

  test('string and number hash differently', () => {
    expect(hashValue('1')).not.toBe(hashValue(1))
  })
})
