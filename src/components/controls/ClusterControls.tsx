interface Props {
  shardCount: number
  balancerEnabled: boolean
  chunkMaxSize: number
  onShardCountChange: (n: number) => void
  onBalancerChange: (on: boolean) => void
  onChunkSizeChange: (size: number) => void
}

export function ClusterControls({
  shardCount,
  balancerEnabled,
  chunkMaxSize,
  onShardCountChange,
  onBalancerChange,
  onChunkSizeChange,
}: Props) {
  return (
    <div className="space-y-3">
      <label className="block text-xs text-off-white/60">
        Shards: {shardCount}
        <input
          type="range"
          min={1}
          max={8}
          value={shardCount}
          onChange={(e) => onShardCountChange(Number(e.target.value))}
          className="w-full accent-spring-green mt-1"
        />
      </label>

      <label className="flex items-center gap-2 text-sm text-off-white cursor-pointer">
        <input
          type="checkbox"
          checked={balancerEnabled}
          onChange={(e) => onBalancerChange(e.target.checked)}
          className="accent-spring-green"
        />
        Balancer
      </label>

      <label className="block text-xs text-off-white/60">
        Chunk size (docs)
        <select
          value={chunkMaxSize}
          onChange={(e) => onChunkSizeChange(Number(e.target.value))}
          className="w-full mt-1 px-2 py-1 rounded bg-evergreen text-off-white text-xs font-mono border border-spring-green/20"
        >
          <option value={64}>64</option>
          <option value={128}>128</option>
          <option value={256}>256</option>
        </select>
      </label>
    </div>
  )
}
