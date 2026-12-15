import { useEffect, useRef } from 'react'
import { useSimulationStore } from '../store/simulationStore'
import { useUIStore } from '../store/uiStore'

const BASE_INTERVAL_MS = 100

export function useSimulationLoop(): void {
  const tick = useSimulationStore((s) => s.tick)
  const state = useSimulationStore((s) => s.state)
  const isPlaying = useUIStore((s) => s.isPlaying)
  const playbackSpeed = useUIStore((s) => s.playbackSpeed)
  const lastTickTime = useRef(0)

  useEffect(() => {
    if (!isPlaying || !state) return

    let rafId: number

    const loop = (timestamp: number) => {
      const interval = BASE_INTERVAL_MS / playbackSpeed
      if (timestamp - lastTickTime.current >= interval) {
        tick()
        lastTickTime.current = timestamp
      }
      rafId = requestAnimationFrame(loop)
    }

    lastTickTime.current = performance.now()
    rafId = requestAnimationFrame(loop)

    return () => cancelAnimationFrame(rafId)
  }, [isPlaying, playbackSpeed, state, tick])
}
