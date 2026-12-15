import { create } from 'zustand'
import type { SimulationConfig, SimulationState, SimulationEvent, ShardKeyField, ShardKey, Zone, AnalyzeShardKeyResult } from '../engine/types'
import { createSimulation, tick as engineTick } from '../engine/simulation'
import { refineShardKey, reshardCollection } from '../engine/operations'
import { analyzeShardKey } from '../engine/analyzeShardKey'
import { computeThroughputCurve } from '../engine/throughput'
import { resetChunkCounter } from '../engine/chunks'

interface SimulationStore {
  state: SimulationState | null
  events: SimulationEvent[]
  analyzeResult: AnalyzeShardKeyResult | null
  throughputCurve: { shards: number; opsPerSec: number }[]
  compareState: SimulationState | null
  compareEvents: SimulationEvent[]
  init: (config: SimulationConfig) => void
  tick: () => void
  setShardCount: (n: number) => void
  setShardKey: (key: ShardKey) => void
  setBalancer: (on: boolean) => void
  addZone: (zone: Zone) => void
  removeZone: (name: string) => void
  refine: (suffix: ShardKeyField[]) => void
  reshard: (newKey: ShardKey) => { phases: { name: string; duration: number; description: string }[] } | null
  initCompare: (config: SimulationConfig) => void
  tickCompare: () => void
  reset: () => void
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  state: null,
  events: [],
  analyzeResult: null,
  throughputCurve: [],
  compareState: null,
  compareEvents: [],

  init: (config) => {
    resetChunkCounter()
    const sim = createSimulation(config)
    const routing = sim.metrics.routing
    const totalReads = routing.singleShardReads + routing.multiShardReads + routing.scatterGatherReads
    const targetedPct = totalReads > 0 ? routing.singleShardReads / totalReads : 0.5
    const curve = computeThroughputCurve(1000, { targeted: targetedPct, broadcast: 1 - targetedPct }, 12)
    set({ state: sim, events: [], analyzeResult: null, throughputCurve: curve })
  },

  tick: () => {
    const { state } = get()
    if (!state) return
    const result = engineTick(state)
    const shouldAnalyze = result.state.tick % 10 === 0
    let analyzeResult = get().analyzeResult
    if (shouldAnalyze) {
      analyzeResult = analyzeShardKey(
        result.state.documents,
        result.state.shardKey,
        result.state.chunks,
        result.state.shards,
        result.state.config.workload,
      )
    }
    set({ state: result.state, events: result.events, analyzeResult })
  },

  setShardCount: (n) => {
    const { state } = get()
    if (!state) return
    const newConfig = { ...state.config, shardCount: n }
    resetChunkCounter()
    const sim = createSimulation(newConfig)
    const routing = sim.metrics.routing
    const totalReads = routing.singleShardReads + routing.multiShardReads + routing.scatterGatherReads
    const targetedPct = totalReads > 0 ? routing.singleShardReads / totalReads : 0.5
    const curve = computeThroughputCurve(1000, { targeted: targetedPct, broadcast: 1 - targetedPct }, 12)
    set({ state: sim, events: [], throughputCurve: curve })
  },

  setShardKey: (key) => {
    const { state } = get()
    if (!state) return
    const newConfig = { ...state.config, shardKey: key }
    resetChunkCounter()
    set({ state: createSimulation(newConfig), events: [] })
  },

  setBalancer: (on) => {
    const { state } = get()
    if (!state) return
    set({ state: { ...state, balancerEnabled: on, config: { ...state.config, balancerEnabled: on } } })
  },

  addZone: (zone) => {
    const { state } = get()
    if (!state) return
    set({ state: { ...state, zones: [...state.zones, zone], config: { ...state.config, zones: [...state.config.zones, zone] } } })
  },

  removeZone: (name) => {
    const { state } = get()
    if (!state) return
    const zones = state.zones.filter(z => z.name !== name)
    set({ state: { ...state, zones, config: { ...state.config, zones } } })
  },

  refine: (suffix) => {
    const { state } = get()
    if (!state) return
    set({ state: refineShardKey(state, suffix), events: [] })
  },

  reshard: (newKey) => {
    const { state } = get()
    if (!state) return null
    const { phases, newState } = reshardCollection(state, newKey)
    set({ state: newState, events: [] })
    return { phases }
  },

  initCompare: (config) => {
    resetChunkCounter()
    const sim = createSimulation(config)
    set({ compareState: sim, compareEvents: [] })
  },

  tickCompare: () => {
    const { compareState } = get()
    if (!compareState) return
    const result = engineTick(compareState)
    set({ compareState: result.state, compareEvents: result.events })
  },

  reset: () => {
    resetChunkCounter()
    set({ state: null, events: [], analyzeResult: null, throughputCurve: [], compareState: null, compareEvents: [] })
  },
}))
