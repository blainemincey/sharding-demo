import { useEffect, useRef } from 'react'
import { useSimulationStore } from '../../store/simulationStore'

export function Console() {
  const state = useSimulationStore((s) => s.state)
  const events = useSimulationStore((s) => s.events)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [events])

  const summaries = summarizeEvents(events, state)

  return (
    <div
      ref={scrollRef}
      role="log"
      aria-label="Activity feed"
      aria-live="polite"
      className="h-full overflow-y-auto bg-[#001520] px-4 py-2 flex items-start gap-6 flex-wrap"
    >
      {summaries.length === 0 && (
        <span className="text-off-white/30 text-sm font-body">Press play to start the simulation</span>
      )}
      {summaries.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s.color}`} />
          <span className="text-sm font-body text-off-white/80">{s.text}</span>
        </div>
      ))}
    </div>
  )
}

interface Summary {
  text: string
  color: string
}

function summarizeEvents(
  events: import('../../engine/types').SimulationEvent[],
  state: import('../../engine/types').SimulationState | null,
): Summary[] {
  if (!events.length || !state) return []

  const summaries: Summary[] = []

  const inserts = events.filter((e) => e.type === 'insert')
  if (inserts.length) {
    const shardCounts = new Map<string, number>()
    for (const e of inserts) {
      for (const sid of e.shardIds) {
        shardCounts.set(sid, (shardCounts.get(sid) ?? 0) + 1)
      }
    }
    const parts = [...shardCounts.entries()].map(([sid, n]) => `${n} to ${sid.replace('shard-', 'Shard ')}`)
    summaries.push({ text: `Inserted ${inserts.length} docs — ${parts.join(', ')}`, color: 'bg-lime-400' })
  }

  const queries = events.filter((e) => e.type === 'query')
  if (queries.length) {
    const targeted = queries.filter((e) => e.routing === 'targeted').length
    const scatter = queries.length - targeted
    const parts = []
    if (targeted) parts.push(`${targeted} targeted`)
    if (scatter) parts.push(`${scatter} scatter-gather`)
    summaries.push({ text: `${queries.length} queries — ${parts.join(', ')}`, color: 'bg-spring-green' })
  }

  const migrations = events.filter((e) => e.type === 'migration')
  if (migrations.length) {
    summaries.push({ text: `Balancer moved ${migrations.length} chunk${migrations.length > 1 ? 's' : ''}`, color: 'bg-purple' })
  }

  const splits = events.filter((e) => e.type === 'split')
  if (splits.length) {
    summaries.push({ text: `${splits.length} chunk${splits.length > 1 ? 's' : ''} split`, color: 'bg-chrome-yellow' })
  }

  const jumbos = events.filter((e) => e.type === 'jumbo')
  if (jumbos.length) {
    summaries.push({ text: `${jumbos.length} jumbo chunk${jumbos.length > 1 ? 's' : ''} detected`, color: 'bg-deep-orange' })
  }

  const broadcasts = events.filter((e) => e.type === 'update-broadcast')
  if (broadcasts.length) {
    summaries.push({ text: `${broadcasts.length} broadcast update${broadcasts.length > 1 ? 's' : ''} (hit all shards)`, color: 'bg-deep-orange' })
  }

  return summaries
}
