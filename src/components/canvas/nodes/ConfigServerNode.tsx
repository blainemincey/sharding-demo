import { Database } from 'lucide-react'

interface Props {
  x: number
  y: number
}

export function ConfigServerNode({ x, y }: Props) {
  const w = 120
  const h = 44

  return (
    <g transform={`translate(${x - w / 2}, ${y - h / 2})`}>
      <rect
        width={w}
        height={h}
        rx={10}
        fill="#023430"
        stroke="#00ED64"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <foreignObject x={0} y={0} width={w} height={h}>
        <div className="flex items-center justify-center gap-2 h-full">
          <Database size={14} className="text-spring-green" />
          <span className="font-body text-[11px] text-off-white">Config Servers</span>
        </div>
      </foreignObject>
      <text
        x={w / 2}
        y={h + 13}
        textAnchor="middle"
        className="fill-off-white/30 font-body"
        fontSize={9}
      >
        Tracks chunk locations
      </text>
    </g>
  )
}
