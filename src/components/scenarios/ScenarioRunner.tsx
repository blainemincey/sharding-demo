import { useEffect, useRef, useCallback, useState } from 'react'
import { useUIStore } from '../../store/uiStore'
import { useSimulationStore } from '../../store/simulationStore'
import { SCENARIOS } from './scenarioDefs'
import { StepCaption } from './StepCaption'
import { ReshardOverlay } from '../shared/ReshardOverlay'
import type { ScenarioStep } from './scenarioDefs'
import type { SimulationConfig, Zone, ShardKeyField, WriteTypeMix } from '../../engine/types'

export function ScenarioRunner() {
  const scenarioId = useUIStore((s) => s.activeScenarioId)
  const stepIndex = useUIStore((s) => s.scenarioStep)
  const setScenarioStep = useUIStore((s) => s.setScenarioStep)
  const setPlaying = useUIStore((s) => s.setPlaying)
  const init = useSimulationStore((s) => s.init)
  const refine = useSimulationStore((s) => s.refine)
  const reshard = useSimulationStore((s) => s.reshard)
  const addZone = useSimulationStore((s) => s.addZone)
  const advanceYear = useSimulationStore((s) => s.advanceYear)
  const moveZoneBoundary = useSimulationStore((s) => s.moveZoneBoundary)
  const toggleSecondaryReads = useSimulationStore((s) => s.toggleSecondaryReads)
  const setWorkloadMix = useSimulationStore((s) => s.setWorkloadMix)
  const initCompare = useSimulationStore((s) => s.initCompare)
  const initCompare2 = useSimulationStore((s) => s.initCompare2)
  const setShardCount = useSimulationStore((s) => s.setShardCount)
  const setCompareShardCount = useSimulationStore((s) => s.setCompareShardCount)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const appliedRef = useRef<string>('')
  const [reshardOverlay, setReshardOverlay] = useState<{
    phases: { name: string; duration: number; description: string }[]
    newKeyLabel: string
    payload: ShardKeyField[]
  } | null>(null)

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)

  const applyStep = useCallback(
    (step: ScenarioStep) => {
      if (step.config) {
        init(step.config as SimulationConfig)
      }

      if (step.action === 'refine' && step.actionPayload) {
        refine(step.actionPayload as ShardKeyField[])
      } else if (step.action === 'reshard' && step.actionPayload) {
        const payload = step.actionPayload as ShardKeyField[]
        const result = reshard(payload)
        if (result) {
          const label = payload.map((f) => `${f.field}: ${f.type === 'hashed' ? '"hashed"' : '1'}`).join(', ')
          setReshardOverlay({ phases: result.phases, newKeyLabel: `{ ${label} }`, payload })
          return
        }
      } else if (step.action === 'setZones' && step.actionPayload) {
        const zones = step.actionPayload as Zone[]
        for (const z of zones) addZone(z)
      } else if (step.action === 'addShards' && step.actionPayload) {
        const target = step.actionPayload as number
        setShardCount(target)
        setCompareShardCount(target, 'compare')
        setCompareShardCount(target, 'compare2')
      } else if (step.action === 'advanceYear') {
        advanceYear()
      } else if (step.action === 'moveZoneBoundary' && step.actionPayload) {
        moveZoneBoundary(step.actionPayload as number)
      } else if (step.action === 'toggleSecondaryReads') {
        toggleSecondaryReads()
      } else if (step.action === 'setWorkloadMix' && step.actionPayload) {
        setWorkloadMix(step.actionPayload as Partial<{ readWriteRatio: number; writeTypes: WriteTypeMix; recencySkew: number; secondaryReads: boolean }>)
      } else if (step.action === 'initTripleCompare' && step.actionPayload) {
        const { configs } = step.actionPayload as { configs: SimulationConfig[] }
        if (configs[0]) init(configs[0])
        if (configs[1]) initCompare(configs[1])
        if (configs[2]) initCompare2(configs[2])
        useUIStore.getState().setMode('compare')
      }

      setPlaying(true)
    },
    [init, refine, reshard, addZone, setPlaying, advanceYear, moveZoneBoundary, toggleSecondaryReads, setWorkloadMix, initCompare, initCompare2, setShardCount, setCompareShardCount],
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
    <>
      <StepCaption step={step} stepIndex={stepIndex} totalSteps={scenario.steps.length} />
      {reshardOverlay && (
        <ReshardOverlay
          phases={reshardOverlay.phases}
          newKeyLabel={reshardOverlay.newKeyLabel}
          onComplete={() => {
            setReshardOverlay(null)
            setPlaying(true)
          }}
        />
      )}
    </>
  )
}
