import { motion, AnimatePresence } from 'framer-motion'
import type { ScenarioStep } from './scenarioDefs'

interface Props {
  step: ScenarioStep
  stepIndex: number
  totalSteps: number
}

export function StepCaption({ step, stepIndex, totalSteps }: Props) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={stepIndex}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3 }}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[600px] w-[90%] z-20"
      >
        <div className="bg-slate/95 border border-evergreen rounded-lg px-5 py-3 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-off-white/40 text-[10px] font-mono">
              {stepIndex + 1} / {totalSteps}
            </span>
          </div>
          <p className="text-off-white font-body text-sm leading-relaxed">
            {step.caption}
          </p>
          {step.command && (
            <div className="mt-2 inline-block bg-evergreen rounded px-3 py-1">
              <code className="text-spring-green font-mono text-xs">{step.command}</code>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
