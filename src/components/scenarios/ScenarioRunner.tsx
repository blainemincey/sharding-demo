import { useEffect, useRef, useCallback } from 'react'
import { useUIStore } from '../../store/uiStore'
import { useSimulationStore } from '../../store/simulationStore'
import { SCENARIOS } from './scenarioDefs'
import { StepCaption } from './StepCaption'
import type { ScenarioStep } from './scenarioDefs'
import type { SimulationConfig, Zone, ShardKeyField } from '../../engine/types'

export function ScenarioRunner() {
  const scenarioId = useUIStore((s) => s.activeScenarioId)
  const stepIndex = useUIStore((s) => s.scenarioStep)
  const setScenarioStep = useUIStore((s) => s.setScenarioStep)
  const setPlaying = useUIStore((s) => s.setPlaying)
  const init = useSimulationStore((s) => s.init)
  const refine = useSimulationStore((s) => s.refine)
  const reshard = useSimulationStore((s) => s.reshard)
  const addZone = useSimulationStore((s) => s.addZone)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const appliedRef = useRef<string>('')

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)

  const applyStep = useCallback(
    (step: ScenarioStep) => {
      if (step.config) {
        init(step.config as SimulationConfig)
      }

      if (step.action === 'refine' && step.actionPayload) {
        refine(step.actionPayload as ShardKeyField[])
      } else if (step.action === 'reshard' && step.actionPayload) {
        reshard(step.actionPayload as ShardKeyField[])
      } else if (step.action === 'setZones' && step.actionPayload) {
        const zones = step.actionPayload as Zone[]
        for (const z of zones) addZone(z)
      }

      setPlaying(true)
    },
    [init, refine, reshard, addZone, setPlaying],
  )

  useEffect(() => {
    if (!scenario) return
    const step = scenario.steps[stepIndex]
    if (!step) return

    const key = `${scenarioId}-${stepIndex}`
    if (appliedRef.current === key) return
    appliedRef.current = key

    applyStep(step)

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setPlaying(false)
      if (stepIndex < scenario.steps.length - 1) {
        setScenarioStep(stepIndex + 1)
      }
    }, step.duration * 1000)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [scenario, scenarioId, stepIndex, applyStep, setPlaying, setScenarioStep])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!scenario) return
      if (e.key === 'ArrowRight' && stepIndex < scenario.steps.length - 1) {
        setScenarioStep(stepIndex + 1)
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setScenarioStep(stepIndex - 1)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [scenario, stepIndex, setScenarioStep])

  if (!scenario) return null

  const step = scenario.steps[stepIndex]
  if (!step) return null

  return (
    <StepCaption step={step} stepIndex={stepIndex} totalSteps={scenario.steps.length} />
  )
}
