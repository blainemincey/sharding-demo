export function hashValue(value: string | number | null): bigint {
  const str = value === null ? '\0null' : typeof value === 'number' ? `\0n${value}` : `\0s${value}`
  return murmur3_64(str)
}

function murmur3_64(key: string): bigint {
  const c1 = 0xcc9e2d51
  const c2 = 0x1b873593
  let h1 = 0x9747b28c
  let h2 = 0x1f0d3804

  for (let i = 0; i < key.length; i++) {
    let k1 = key.charCodeAt(i)
    k1 = Math.imul(k1, c1)
    k1 = (k1 << 15) | (k1 >>> 17)
    k1 = Math.imul(k1, c2)
    h1 ^= k1
    h1 = (h1 << 13) | (h1 >>> 19)
    h1 = (Math.imul(h1, 5) + 0xe6546b64) | 0
  }

  h1 ^= key.length
  h1 ^= h1 >>> 16
  h1 = Math.imul(h1, 0x85ebca6b)
  h1 ^= h1 >>> 13
  h1 = Math.imul(h1, 0xc2b2ae35)
  h1 ^= h1 >>> 16

  for (let i = key.length - 1; i >= 0; i--) {
    let k2 = key.charCodeAt(i) ^ (i + 1)
    k2 = Math.imul(k2, c2)
    k2 = (k2 << 16) | (k2 >>> 16)
    k2 = Math.imul(k2, c1)
    h2 ^= k2
    h2 = (h2 << 17) | (h2 >>> 15)
    h2 = (Math.imul(h2, 3) + 0x631a1c29) | 0
  }

  h2 ^= key.length
  h2 ^= h2 >>> 16
  h2 = Math.imul(h2, 0x85ebca6b)
  h2 ^= h2 >>> 13
  h2 = Math.imul(h2, 0xc2b2ae35)
  h2 ^= h2 >>> 16

  const high = BigInt(h1 >>> 0)
  const low = BigInt(h2 >>> 0)
  return (high << 32n) | low
}
