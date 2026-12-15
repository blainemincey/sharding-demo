import { useSimulationStore } from '../../store/simulationStore'
import { DistributionBars } from './DistributionBars'
import { OpsSparklines } from './OpsSparklines'
import { RoutingBreakdown } from './RoutingBreakdown'
import { ThroughputChart } from './ThroughputChart'
import { AnalyzePanel } from './AnalyzePanel'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="font-body text-xs uppercase tracking-widest text-spring-green border-b border-spring-green/20 pb-1">
        {title}
      </h3>
      {children}
    </div>
  )
}

export function MetricsPanel() {
  const state = useSimulationStore((s) => s.state)
  const analyzeResult = useSimulationStore((s) => s.analyzeResult)
  const throughputCurve = useSimulationStore((s) => s.throughputCurve)

  if (!state) {
    return <p className="text-off-white/30 text-xs">No simulation</p>
  }

  return (
    <div className="space-y-4" role="region" aria-label="Simulation metrics" aria-live="polite">
      <Section title="Distribution">
        <DistributionBars shards={state.shards} chunks={state.chunks} />
      </Section>

      <Section title="Ops/sec">
        <OpsSparklines shards={state.shards} />
      </Section>

      <Section title="Routing">
        <RoutingBreakdown routing={state.metrics.routing} />
      </Section>

      <Section title="Throughput">
        <ThroughputChart curve={throughputCurve} currentShardCount={state.shards.length} />
      </Section>

      <Section title="analyzeShardKey">
        <AnalyzePanel result={analyzeResult} />
      </Section>

      <div className="text-[10px] font-mono text-off-white/30 space-y-0.5">
        <div>Hot shard: {state.metrics.hotShardPct.toFixed(1)}%</div>
        <div>Jumbo chunks: {state.metrics.jumboCount}</div>
        <div>Migrations: {state.metrics.migrationCount}</div>
      </div>
    </div>
  )
}
