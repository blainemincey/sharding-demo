export const MIN_KEY = Symbol.for('MinKey')
export const MAX_KEY = Symbol.for('MaxKey')

export type KeyFieldType = 'range' | 'hashed'

export interface ShardKeyField {
  field: string
  type: KeyFieldType
}

export type ShardKey = ShardKeyField[]

export type KeyValue = string | number | null | typeof MIN_KEY | typeof MAX_KEY
export type KeyBound = KeyValue[]

export interface Document {
  [key: string]: string | number | null | undefined
}

export interface Chunk {
  id: string
  min: KeyBound
  max: KeyBound
  shardId: string
  docCount: number
  dataSize: number
  isJumbo: boolean
}

export interface Shard {
  id: string
  members: ('P' | 'S')[]
  zones: string[]
  opsCapacity: number
  currentOps: number
  readOps: number
  writeOps: number
}

export type ZoneTier = 'recent' | 'archive'

export interface Zone {
  name: string
  shardIds: string[]
  keyRanges: { min: KeyBound; max: KeyBound }[]
  tier?: ZoneTier
}

export interface Migration {
  chunkId: string
  fromShardId: string
  toShardId: string
  progress: number
}

export interface LogEntry {
  tick: number
  message: string
  type: 'insert' | 'query' | 'split' | 'migration' | 'balance' | 'info'
}

export type RoutingResult =
  | { type: 'targeted'; shardIds: string[] }
  | { type: 'broadcast'; shardIds: string[] }

export type DatasetType = 'leafybank' | 'ecommerce' | 'iot'

export interface DatasetConfig {
  docCount: number
  userCount?: number
  zipfSkew?: number
  deviceCount?: number
  siteCount?: number
}

export interface QueryField {
  eq?: KeyValue
  gte?: KeyValue
  lte?: KeyValue
}

export interface QueryShape {
  type: 'equality' | 'range'
  fields: Record<string, QueryField>
}

export interface WriteTypeMix {
  inserts: number
  targetedUpdates: number
  broadcastUpdates: number
}

export interface Workload {
  readWriteRatio: number
  queryShapes: QueryShape[]
  insertsPerTick: number
  queriesPerTick: number
  writeTypes?: WriteTypeMix
  recencySkew?: number
  secondaryReads?: boolean
}

export interface PerShardMetrics {
  dataSize: number
  opsPerSec: number
  readOps: number
  writeOps: number
}

export interface Metrics {
  perShard: Map<string, PerShardMetrics>
  routing: {
    singleShardReads: number
    multiShardReads: number
    scatterGatherReads: number
    singleShardWrites: number
    broadcastWrites: number
  }
  hotShardPct: number
  jumboCount: number
  migrationCount: number
  throughputCurve: { shards: number; opsPerSec: number }[]
}

export interface AnalyzeShardKeyResult {
  keyCharacteristics: {
    numDistinctValues: number
    mostCommonValues: { value: KeyBound; frequency: number }[]
    monotonicity: 'monotonic' | 'not monotonic'
  }
  readWriteDistribution: {
    percentageOfSingleShardReads: number
    percentageOfSingleShardWrites: number
    percentageOfMultiShardReads: number
    percentageOfScatterGatherReads: number
  }
}

export interface SimulationConfig {
  dataset: DatasetType
  datasetConfig: DatasetConfig
  shardKey: ShardKey
  shardCount: number
  chunkMaxSize: number
  workload: Workload
  zones: Zone[]
  balancerEnabled: boolean
  seed: number
}

export interface SimulationEvent {
  type: 'insert' | 'query' | 'split' | 'migration' | 'jumbo' | 'balance' | 'update-targeted' | 'update-broadcast'
  detail: string
  shardIds: string[]
  routing?: 'targeted' | 'broadcast'
}

export interface SimulationState {
  shards: Shard[]
  chunks: Chunk[]
  shardKey: ShardKey
  zones: Zone[]
  balancerEnabled: boolean
  documents: Document[]
  config: SimulationConfig
  metrics: Metrics
  log: LogEntry[]
  tick: number
  pendingMigrations: Migration[]
  currentYear?: number
}

export interface PRNG {
  next(): number
  nextInt(min: number, max: number): number
  nextFloat(): number
}

export interface ReshardPhase {
  name: string
  duration: number
  description: string
}
