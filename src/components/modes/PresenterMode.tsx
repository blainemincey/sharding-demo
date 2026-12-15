import { ClusterCanvas } from '../canvas/ClusterCanvas'
import { ScenarioRunner } from '../scenarios/ScenarioRunner'
import { useUIStore } from '../../store/uiStore'
import { useSimulationStore } from '../../store/simulationStore'
import { SCENARIOS } from '../scenarios/scenarioDefs'

export function PresenterMode() {
  const scenarioId = useUIStore((s) => s.activeScenarioId)
  const stepIndex = useUIStore((s) => s.scenarioStep)
  const state = useSimulationStore((s) => s.state)

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)

  return (
    <div className="relative w-full h-full">
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3">
        {scenario && (
          <span className="text-spring-green font-body text-sm bg-slate/80 rounded px-3 py-1">
            {scenario.name}
          </span>
        )}
        {state && (
          <span className="font-mono text-xs text-off-white/40">
            tick {state.tick}
          </span>
        )}
        {scenario && (
          <span className="font-mono text-xs text-off-white/30">
            {stepIndex + 1}/{scenario.steps.length}
          </span>
        )}
      </div>
      <ClusterCanvas />
      <ScenarioRunner />
    </div>
  )
}
