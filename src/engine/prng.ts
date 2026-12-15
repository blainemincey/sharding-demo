import type { PRNG } from './types'

export function createPRNG(seed: number): PRNG {
  let state = seed | 0

  function next(): number {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  return {
    next,
    nextInt(min: number, max: number): number {
      return Math.floor(next() * (max - min)) + min
    },
    nextFloat(): number {
      return next()
    },
  }
}

export function zipfSample(n: number, skew: number, rng: PRNG): number {
  let harmonicSum = 0
  for (let k = 1; k <= n; k++) {
    harmonicSum += 1 / Math.pow(k, skew)
  }

  const cdf: number[] = []
  let cumulative = 0
  for (let k = 1; k <= n; k++) {
    cumulative += 1 / Math.pow(k, skew) / harmonicSum
    cdf.push(cumulative)
  }

  const u = rng.nextFloat()
  let lo = 0
  let hi = cdf.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (cdf[mid]! < u) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return lo
}
