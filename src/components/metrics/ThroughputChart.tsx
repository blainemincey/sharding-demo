interface Props {
  curve: { shards: number; opsPerSec: number }[]
  currentShardCount: number
}

export function ThroughputChart({ curve, currentShardCount }: Props) {
  if (curve.length === 0) return null

  const w = 200
  const h = 80
  const pad = { top: 8, right: 8, bottom: 16, left: 32 }
  const plotW = w - pad.left - pad.right
  const plotH = h - pad.top - pad.bottom

  const maxOps = Math.max(...curve.map((c) => c.opsPerSec), 1)
  const maxShards = Math.max(...curve.map((c) => c.shards), 1)

  const toX = (s: number) => pad.left + ((s - 1) / (maxShards - 1 || 1)) * plotW
  const toY = (ops: number) => pad.top + plotH - (ops / maxOps) * plotH

  const points = curve.map((c) => `${toX(c.shards)},${toY(c.opsPerSec)}`).join(' ')

  const idealPoints = curve
    .map((c) => `${toX(c.shards)},${toY((c.shards / 1) * curve[0]!.opsPerSec)}`)
    .join(' ')

  const curX = toX(currentShardCount)

  return (
    <svg width={w} height={h} className="w-full">
      <polyline points={idealPoints} fill="none" stroke="#00ED64" strokeWidth={1} strokeDasharray="3 3" strokeOpacity={0.3} />
      <polyline points={points} fill="none" stroke="#00ED64" strokeWidth={1.5} />
      {curve.map((c) => (
        <circle key={c.shards} cx={toX(c.shards)} cy={toY(c.opsPerSec)} r={2} fill="#00ED64" />
      ))}
      <line x1={curX} y1={pad.top} x2={curX} y2={pad.top + plotH} stroke="#B1FF05" strokeWidth={1} strokeDasharray="2 2" />
      {[1, Math.ceil(maxShards / 2), maxShards].map((s) => (
        <text key={s} x={toX(s)} y={h - 2} textAnchor="middle" className="fill-off-white/30 text-[8px] font-mono">
          {s}
        </text>
      ))}
      <text x={pad.left - 4} y={pad.top + 4} textAnchor="end" className="fill-off-white/30 text-[8px] font-mono">
        {maxOps.toFixed(0)}
      </text>
    </svg>
  )
}
