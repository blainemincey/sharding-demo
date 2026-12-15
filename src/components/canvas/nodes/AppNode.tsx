import { Monitor } from 'lucide-react'

interface Props {
  x: number
  y: number
}

export function AppNode({ x, y }: Props) {
  const w = 120
  const h = 48

  return (
    <g transform={`translate(${x - w / 2}, ${y - h / 2})`}>
      <rect
        width={w}
        height={h}
        rx={10}
        fill="#023430"
        stroke="#00ED64"
        strokeWidth={1.5}
      />
      <foreignObject x={0} y={0} width={w} height={h}>
        <div className="flex items-center justify-center gap-2 h-full">
          <Monitor size={16} className="text-spring-green" />
          <span className="font-body text-xs text-off-white">Application</span>
        </div>
      </foreignObject>
      <text
        x={w / 2}
        y={h + 13}
        textAnchor="middle"
        className="fill-off-white/30 font-body"
        fontSize={9}
      >
        Your app sends queries
      </text>
    </g>
  )
}
