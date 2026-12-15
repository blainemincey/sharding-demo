interface Props {
  routing: {
    singleShardReads: number
    multiShardReads: number
    scatterGatherReads: number
    singleShardWrites: number
  }
}

export function RoutingBreakdown({ routing }: Props) {
  const totalReads = routing.singleShardReads + routing.multiShardReads + routing.scatterGatherReads
  const pcts = totalReads > 0
    ? {
        single: (routing.singleShardReads / totalReads) * 100,
        multi: (routing.multiShardReads / totalReads) * 100,
        scatter: (routing.scatterGatherReads / totalReads) * 100,
      }
    : { single: 0, multi: 0, scatter: 0 }

  const w = 200
  const barH = 14

  return (
    <div className="space-y-1">
      <div className="text-[10px] font-mono text-off-white/40">Reads</div>
      <svg width={w} height={barH}>
        <rect x={0} y={0} width={(pcts.single / 100) * w} height={barH} fill="#00ED64" rx={2} />
        <rect x={(pcts.single / 100) * w} y={0} width={(pcts.multi / 100) * w} height={barH} fill="#FFAD00" rx={0} />
        <rect x={((pcts.single + pcts.multi) / 100) * w} y={0} width={(pcts.scatter / 100) * w} height={barH} fill="#FF4F00" rx={2} />
      </svg>
      <div className="flex gap-3 text-[9px] font-mono">
        <span className="text-spring-green">Single {pcts.single.toFixed(0)}%</span>
        <span className="text-chrome-yellow">Multi {pcts.multi.toFixed(0)}%</span>
        <span className="text-deep-orange">Scatter {pcts.scatter.toFixed(0)}%</span>
      </div>
    </div>
  )
}
