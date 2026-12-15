import { motion } from 'framer-motion'
import { useReducedMotion } from '../../hooks/useReducedMotion'

interface Props {
  from: { x: number; y: number }
  via: { x: number; y: number }
  to: { x: number; y: number }
  color: string
  onComplete: () => void
}

export function OpParticle({ from, via, to, color, onComplete }: Props) {
  const reduced = useReducedMotion()

  if (reduced) {
    return null
  }

  return (
    <>
      <motion.circle
        cx={from.x}
        cy={from.y}
        r={3}
        fill={color}
        opacity={0.8}
        initial={{ cx: from.x, cy: from.y }}
        animate={{
          cx: [from.x, via.x, to.x],
          cy: [from.y, via.y, to.y],
          opacity: [0.8, 0.9, 0],
        }}
        transition={{ duration: 0.6, ease: 'easeOut', times: [0, 0.4, 1] }}
        onAnimationComplete={onComplete}
      />
    </>
  )
}
