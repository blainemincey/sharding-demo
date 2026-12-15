import { MIN_KEY, MAX_KEY } from './types'
import type { KeyValue, KeyBound, ShardKey } from './types'

function compareValues(a: KeyValue, b: KeyValue): -1 | 0 | 1 {
  if (a === b) return 0
  if (a === MIN_KEY) return -1
  if (b === MIN_KEY) return 1
  if (a === MAX_KEY) return 1
  if (b === MAX_KEY) return -1
  if (a === null) return -1
  if (b === null) return 1

  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a < b ? -1 : a > b ? 1 : 0
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a < b ? -1 : a > b ? 1 : 0
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a < b ? -1 : a > b ? 1 : 0
  }

  const orderOf = (v: KeyValue): number => {
    if (v === null) return 0
    if (typeof v === 'number') return 1
    if (typeof v === 'bigint') return 2
    if (typeof v === 'string') return 3
    return 4
  }
  const oa = orderOf(a)
  const ob = orderOf(b)
  return oa < ob ? -1 : 1
}

export function compareKeyBounds(a: KeyBound, b: KeyBound): -1 | 0 | 1 {
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    const av = i < a.length ? a[i]! : MIN_KEY
    const bv = i < b.length ? b[i]! : MIN_KEY
    const cmp = compareValues(av, bv)
    if (cmp !== 0) return cmp
  }
  return 0
}

export function keyInChunkRange(key: KeyBound, min: KeyBound, max: KeyBound): boolean {
  return compareKeyBounds(min, key) <= 0 && compareKeyBounds(key, max) < 0
}

export function isShardKeyPrefix(queryFields: string[], shardKey: ShardKey): boolean {
  if (queryFields.length === 0) return false
  if (queryFields.length > shardKey.length) return false
  for (let i = 0; i < queryFields.length; i++) {
    if (queryFields[i] !== shardKey[i]!.field) return false
  }
  return true
}
