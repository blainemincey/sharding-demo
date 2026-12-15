import { motion } from 'framer-motion'
import { useReducedMotion } from '../../hooks/useReducedMotion'

interface Props {
  x: number
  y: number
  onComplete: () => void
}

export function ChunkSplitAnim({ x, y, onComplete }: Props) {
  const reduced = useReducedMotion()

  if (reduced) {
    onComplete()
    return null
  }

  return (
    <g>
      <motion.line
        x1={x}
        y1={y - 16}
        x2={x}
        y2={y + 16}
        stroke="#00ED64"
        strokeWidth={2}
        initial={{ opacity: 1, strokeWidth: 3 }}
        animate={{ opacity: 0, strokeWidth: 0 }}
        transition={{ duration: 0.3 }}
        onAnimationComplete={onComplete}
      />
      <motion.rect
        x={x - 14}
        y={y - 16}
        width={12}
        height={32}
        rx={2}
        fill="none"
        stroke="#00ED64"
        strokeWidth={1}
        initial={{ x: x - 12 }}
        animate={{ x: x - 16 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
      <motion.rect
        x={x + 2}
        y={y - 16}
        width={12}
        height={32}
        rx={2}
        fill="none"
        stroke="#00ED64"
        strokeWidth={1}
        initial={{ x: x }}
        animate={{ x: x + 4 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
    </g>
  )
}
