import { motion } from 'framer-motion'
import { useReducedMotion } from '../../hooks/useReducedMotion'

interface Props {
  from: { x: number; y: number }
  to: { x: number; y: number }
  onComplete: () => void
}

export function MigrationAnim({ from, to, onComplete }: Props) {
  const reduced = useReducedMotion()

  return (
    <motion.rect
      x={from.x - 12}
      y={from.y - 16}
      width={24}
      height={32}
      rx={3}
      fill="#00ED64"
      fillOpacity={0.6}
      stroke="#00ED64"
      strokeWidth={1}
      initial={{ x: from.x - 12, y: from.y - 16, opacity: 0.8 }}
      animate={{
        x: to.x - 12,
        y: to.y - 16,
        opacity: [0.8, 0.9, 0.3],
      }}
      transition={{ duration: reduced ? 0.01 : 1, ease: 'easeInOut' }}
      onAnimationComplete={onComplete}
    />
  )
}
