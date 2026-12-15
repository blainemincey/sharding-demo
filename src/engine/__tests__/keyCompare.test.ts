import { describe, test, expect } from 'vitest'
import { compareKeyBounds, keyInChunkRange, isShardKeyPrefix } from '../keyCompare'
import { MIN_KEY, MAX_KEY } from '../types'
import type { ShardKey } from '../types'

describe('compareKeyBounds', () => {
  test('MinKey < any value', () => {
    expect(compareKeyBounds([MIN_KEY], [0])).toBe(-1)
  })

  test('any value < MaxKey', () => {
    expect(compareKeyBounds([42], [MAX_KEY])).toBe(-1)
  })

  test('MinKey < MaxKey', () => {
    expect(compareKeyBounds([MIN_KEY], [MAX_KEY])).toBe(-1)
  })

  test('equal values return 0', () => {
    expect(compareKeyBounds(['hello', 5], ['hello', 5])).toBe(0)
  })

  test('compound comparison second field', () => {
    expect(compareKeyBounds(['US', 5], ['US', 10])).toBe(-1)
  })

  test('compound first field wins', () => {
    expect(compareKeyBounds(['EU', 999], ['US', 1])).toBe(-1)
  })

  test('numbers compare numerically', () => {
    expect(compareKeyBounds([2], [10])).toBe(-1)
  })

  test('large numbers compare correctly', () => {
    expect(compareKeyBounds([50000], [100000])).toBe(-1)
    expect(compareKeyBounds([100000], [50000])).toBe(1)
  })

  test('null < any real value', () => {
    expect(compareKeyBounds([null], [0])).toBe(-1)
    expect(compareKeyBounds([null], ['a'])).toBe(-1)
  })
})

describe('keyInChunkRange', () => {
  test('inclusive min exclusive max', () => {
    expect(keyInChunkRange([5], [5], [10])).toBe(true)
    expect(keyInChunkRange([10], [5], [10])).toBe(false)
  })

  test('value within range', () => {
    expect(keyInChunkRange([7], [5], [10])).toBe(true)
  })

  test('value outside range', () => {
    expect(keyInChunkRange([3], [5], [10])).toBe(false)
  })

  test('works with MinKey and MaxKey bounds', () => {
    expect(keyInChunkRange([42], [MIN_KEY], [MAX_KEY])).toBe(true)
  })
})

describe('isShardKeyPrefix', () => {
  const key: ShardKey = [
    { field: 'userId', type: 'range' },
    { field: 'ts', type: 'range' },
  ]

  test('finds prefix', () => {
    expect(isShardKeyPrefix(['userId'], key)).toBe(true)
  })

  test('full key is a prefix', () => {
    expect(isShardKeyPrefix(['userId', 'ts'], key)).toBe(true)
  })

  test('rejects non-prefix', () => {
    expect(isShardKeyPrefix(['ts'], key)).toBe(false)
  })

  test('rejects unrelated field', () => {
    expect(isShardKeyPrefix(['region'], key)).toBe(false)
  })

  test('empty query is not a prefix', () => {
    expect(isShardKeyPrefix([], key)).toBe(false)
  })
})
