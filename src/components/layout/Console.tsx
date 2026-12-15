import { useEffect, useRef } from 'react'
import { useSimulationStore } from '../../store/simulationStore'

export function Console() {
  const log = useSimulationStore((s) => s.state?.log ?? [])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [log.length])

  return (
    <div
      ref={scrollRef}
      role="log"
      aria-label="Simulation console"
      aria-live="polite"
      className="h-full overflow-y-auto bg-[#001520] px-3 py-2 font-mono text-xs text-spring-green/80"
    >
      {log.length === 0 && (
        <span className="text-off-white/30">Waiting for simulation...</span>
      )}
      {log.map((entry, i) => (
        <div key={i} className="leading-5">
          <span className="text-off-white/40">[{entry.tick.toString().padStart(4, '0')}]</span>{' '}
          <span className={entry.type === 'info' ? 'text-spring-green/60' : 'text-spring-green'}>
            {entry.message}
          </span>
        </div>
      ))}
    </div>
  )
}
