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
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25 }}
        className="absolute bottom-[30%] left-1/2 -translate-x-1/2 max-w-[520px] w-[85%] z-20 pointer-events-none"
      >
        <div className="bg-[#001a24]/90 border border-spring-green/25 rounded-lg px-5 py-3 backdrop-blur-md shadow-lg shadow-spring-green/10 pointer-events-auto">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-spring-green text-[10px] font-mono font-semibold bg-spring-green/10 px-2 py-0.5 rounded">
              Step {stepIndex + 1} of {totalSteps}
            </span>
          </div>
          <p className="text-off-white text-[15px] font-body leading-relaxed">
            {step.caption}
          </p>
          {step.command && (
            <div className="mt-2 inline-block bg-evergreen/60 rounded px-3 py-1">
              <code className="text-spring-green font-mono text-xs">{step.command}</code>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
