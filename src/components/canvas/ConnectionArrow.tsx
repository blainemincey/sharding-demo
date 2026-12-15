interface Props {
  from: { x: number; y: number }
  to: { x: number; y: number }
  variant: 'data' | 'metadata'
}

export function ConnectionArrow({ from, to, variant }: Props) {
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke="#00ED64"
      strokeWidth={1}
      strokeDasharray={variant === 'metadata' ? '4 3' : undefined}
      strokeOpacity={0.4}
      markerEnd="url(#arrowhead)"
    />
  )
}
