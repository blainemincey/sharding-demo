import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, AlertTriangle } from 'lucide-react'

interface ReshardPhase {
  name: string
  duration: number
  description: string
}

interface Props {
  phases: ReshardPhase[]
  newKeyLabel: string
  onComplete: () => void
}

const preflightChecks = [
  '~2x collection + index storage',
  'CPU < 80%',
  'I/O < 50%',
]

export function ReshardOverlay({ phases, newKeyLabel, onComplete }: Props) {
  const [checksDone, setChecksDone] = useState(0)
  const [currentPhase, setCurrentPhase] = useState(-1)
  const [finished, setFinished] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (checksDone < preflightChecks.length) {
      timerRef.current = setTimeout(() => setChecksDone((c) => c + 1), 600)
      return () => { if (timerRef.current) clearTimeout(timerRef.current) }
    }

    if (currentPhase === -1) {
      timerRef.current = setTimeout(() => setCurrentPhase(0), 400)
      return () => { if (timerRef.current) clearTimeout(timerRef.current) }
    }

    if (currentPhase >= 0 && currentPhase < phases.length) {
      const dur = phases[currentPhase]!.duration * 1000
      timerRef.current = setTimeout(() => {
        if (currentPhase < phases.length - 1) {
          setCurrentPhase((p) => p + 1)
        } else {
          setFinished(true)
          setTimeout(onComplete, 1500)
        }
      }, dur)
      return () => { if (timerRef.current) clearTimeout(timerRef.current) }
    }
  }, [checksDone, currentPhase, phases, onComplete])

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate/90 backdrop-blur-sm"
      >
        <div className="bg-slate border border-evergreen rounded-xl p-6 max-w-md w-full space-y-5">
          <h2 className="font-headline text-lg uppercase tracking-widest text-spring-green">
            reshardCollection
          </h2>

          <div className="space-y-2">
            <h3 className="text-off-white/60 text-xs font-body uppercase tracking-wide">Pre-flight</h3>
            {preflightChecks.map((check, i) => (
              <motion.div
                key={check}
                initial={{ opacity: 0.3 }}
                animate={{ opacity: i < checksDone ? 1 : 0.3 }}
                className="flex items-center gap-2 text-sm font-mono"
              >
                {i < checksDone ? (
                  <Check size={14} className="text-spring-green" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-off-white/20" />
                )}
                <span className={i < checksDone ? 'text-spring-green' : 'text-off-white/40'}>
                  {check}
                </span>
              </motion.div>
            ))}
          </div>

          {currentPhase >= 0 && (
            <div className="space-y-2">
              <h3 className="text-off-white/60 text-xs font-body uppercase tracking-wide">Phases</h3>
              {phases.map((phase, i) => {
                const done = i < currentPhase || finished
                const active = i === currentPhase && !finished
                const isCommit = phase.name.toLowerCase() === 'commit'

                return (
                  <motion.div
                    key={phase.name}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center gap-2 text-sm font-mono"
                  >
                    {done ? (
                      <Check size={14} className="text-spring-green" />
                    ) : active ? (
                      <motion.span
                        className="w-3.5 h-3.5 rounded-full bg-spring-green"
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                      />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-off-white/20" />
                    )}
                    <span className={done ? 'text-spring-green' : active ? 'text-off-white' : 'text-off-white/30'}>
                      {phase.name}
                    </span>
                    {active && isCommit && (
                      <span className="text-[10px] bg-deep-orange/80 text-off-white rounded px-1.5 py-0.5 flex items-center gap-1">
                        <AlertTriangle size={10} /> ~2s writes blocked
                      </span>
                    )}
                  </motion.div>
                )
              })}
            </div>
          )}

          {finished && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-spring-green font-body text-sm pt-2 border-t border-spring-green/20"
            >
              <Check size={16} />
              Reshard complete — new key: <code className="font-mono">{newKeyLabel}</code>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
