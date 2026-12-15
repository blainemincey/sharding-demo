import type { Shard } from './types'

export function computeThroughput(
  shards: Shard[],
  routingMix: { targeted: number; broadcast: number },
): { perShard: number[]; total: number } {
  const totalCapacity = shards.reduce((s, sh) => s + sh.opsCapacity, 0)
  const minCapacity = Math.min(...shards.map(s => s.opsCapacity))

  const targetedThroughput = routingMix.targeted * totalCapacity
  const broadcastThroughput = routingMix.broadcast * minCapacity
  const total = targetedThroughput + broadcastThroughput

  const perShard = shards.map(s => {
    const targetedShare = routingMix.targeted * s.opsCapacity
    const broadcastShare = routingMix.broadcast * minCapacity / shards.length
    return targetedShare + broadcastShare
  })

  return { perShard, total }
}

export function computeThroughputCurve(
  shardCapacity: number,
  routingMix: { targeted: number; broadcast: number },
  maxShards: number,
): { shards: number; opsPerSec: number }[] {
  const curve: { shards: number; opsPerSec: number }[] = []
  for (let n = 1; n <= maxShards; n++) {
    const shards: Shard[] = Array.from({ length: n }, (_, i) => ({
      id: `s${i}`, members: ['P' as const, 'S' as const, 'S' as const],
      zones: [], opsCapacity: shardCapacity, currentOps: 0,
    }))
    const { total } = computeThroughput(shards, routingMix)
    curve.push({ shards: n, opsPerSec: total })
  }
  return curve
}
