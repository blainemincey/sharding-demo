export function hashValue(value: string | number | null): number {
  const str = value === null ? '\0null' : typeof value === 'number' ? `\0n${value}` : `\0s${value}`
  return murmur3_32(str)
}

function murmur3_32(key: string): number {
  const c1 = 0xcc9e2d51
  const c2 = 0x1b873593
  let h = 0x9747b28c

  for (let i = 0; i < key.length; i++) {
    let k = key.charCodeAt(i)
    k = Math.imul(k, c1)
    k = (k << 15) | (k >>> 17)
    k = Math.imul(k, c2)
    h ^= k
    h = (h << 13) | (h >>> 19)
    h = (Math.imul(h, 5) + 0xe6546b64) | 0
  }

  h ^= key.length
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16

  return h >>> 0
}
