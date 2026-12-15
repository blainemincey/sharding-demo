import type { SimulationConfig, Zone } from '../../engine/types'

export interface ScenarioStep {
  config?: Partial<SimulationConfig>
  caption: string
  command?: string
  duration: number
  action?: 'refine' | 'reshard' | 'addShards' | 'setZones'
  actionPayload?: unknown
}

export interface Scenario {
  id: string
  name: string
  steps: ScenarioStep[]
}

const base: SimulationConfig = {
  dataset: 'leafybank',
  datasetConfig: { docCount: 1000 },
  shardKey: [{ field: 'userId', type: 'range' }],
  shardCount: 3,
  chunkMaxSize: 128,
  workload: { readWriteRatio: 0.5, queryShapes: [], insertsPerTick: 10, queriesPerTick: 5 },
  zones: [],
  balancerEnabled: true,
  seed: 42,
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'anatomy',
    name: '1. Anatomy of a Sharded Cluster',
    steps: [
      {
        config: { ...base, shardCount: 3 },
        caption: 'Your application connects through mongos, the query router. It never talks to shards directly.',
        duration: 5,
      },
      {
        config: { ...base, shardCount: 3 },
        caption: 'Config servers store the routing table: which chunk lives on which shard. mongos reads this on every query.',
        duration: 5,
      },
      {
        config: { ...base, shardCount: 3 },
        caption: 'Each shard is a replica set (Primary + Secondaries). Data is split into chunks with [min, max) bounds on the shard key.',
        duration: 5,
      },
    ],
  },
  {
    id: 'monotonic-trap',
    name: '2. The Monotonic Trap',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: 'timestamp', type: 'range' }],
          workload: { readWriteRatio: 0.3, queryShapes: [{ type: 'range', fields: { timestamp: { gte: 0, lte: 999 } } }], insertsPerTick: 20, queriesPerTick: 5 },
        },
        caption: 'Sharding on {timestamp: 1} routes all new writes to the max-key chunk. One shard does all the work.',
        command: 'sh.shardCollection("db.messages", { timestamp: 1 })',
        duration: 8,
      },
      {
        config: {
          ...base,
          shardKey: [{ field: 'timestamp', type: 'hashed' }],
          workload: { readWriteRatio: 0.3, queryShapes: [{ type: 'range', fields: { timestamp: { gte: 0, lte: 999 } } }], insertsPerTick: 20, queriesPerTick: 5 },
        },
        caption: 'Hashing the timestamp distributes writes evenly, but range queries on timestamp become scatter-gather.',
        command: 'sh.shardCollection("db.messages", { timestamp: "hashed" })',
        duration: 8,
      },
      {
        caption: 'The tradeoff: hashing fixes write distribution but kills range locality. Neither is ideal alone.',
        duration: 5,
      },
    ],
  },
  {
    id: 'low-cardinality',
    name: '3. Low Cardinality',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: 'region', type: 'range' }],
          shardCount: 3,
        },
        caption: 'Sharding on {region: 1} with only 3 regions means at most 3 chunks. The data can never split further.',
        command: 'sh.shardCollection("db.messages", { region: 1 })',
        duration: 8,
      },
      {
        config: {
          ...base,
          shardKey: [{ field: 'region', type: 'range' }],
          shardCount: 6,
        },
        caption: 'Adding shards 4, 5, 6 does nothing. The balancer has no chunks to move. Three shards sit idle.',
        duration: 8,
      },
      {
        caption: 'Low-cardinality keys create an upper bound on parallelism. The number of distinct values is your ceiling.',
        duration: 5,
      },
    ],
  },
  {
    id: 'whale-users',
    name: '4. Whale Users (Jumbo Chunks)',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: 'userId', type: 'range' }],
          datasetConfig: { docCount: 1000, zipfSkew: 2.5 },
          chunkMaxSize: 64,
        },
        caption: 'With high skew (Zipf s=2.5), one userId owns most documents. Its chunk grows oversized and cannot split.',
        command: 'sh.shardCollection("db.messages", { userId: 1 })',
        duration: 8,
      },
      {
        caption: 'The chunk becomes "jumbo" (striped orange). The balancer refuses to move it, creating a permanent hot spot.',
        duration: 5,
      },
      {
        action: 'refine',
        actionPayload: [{ field: 'timestamp', type: 'range' }],
        caption: 'refineCollectionShardKey adds timestamp as a suffix. The formerly-jumbo chunk can now split on the compound key.',
        command: 'db.adminCommand({ refineCollectionShardKey: "db.messages", key: { userId: 1, timestamp: 1 } })',
        duration: 8,
      },
    ],
  },
  {
    id: 'right-key',
    name: '5. The Right Key',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: 'userId', type: 'range' }],
          workload: {
            readWriteRatio: 0.8,
            queryShapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }],
            insertsPerTick: 10,
            queriesPerTick: 10,
          },
        },
        caption: 'Shard on {userId: 1} and query by userId: mongos routes each query to exactly one shard. 90%+ single-shard reads.',
        command: 'db.messages.find({ userId: "u42" })',
        duration: 10,
      },
      {
        caption: 'analyzeShardKey confirms: high cardinality, non-monotonic, nearly all queries are targeted. This is a well-chosen key.',
        duration: 5,
      },
    ],
  },
  {
    id: 'zones',
    name: '6. Zones for Data Residency',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: 'region', type: 'range' }, { field: 'userId', type: 'hashed' }],
          shardCount: 6,
          zones: [],
        },
        caption: 'Compound key {region: 1, userId: "hashed"} lets zone-based routing. Region as prefix controls which zone a chunk lands in.',
        command: 'sh.shardCollection("db.messages", { region: 1, userId: "hashed" })',
        duration: 5,
      },
      {
        action: 'setZones',
        actionPayload: [
          { name: 'EU', shardIds: ['shard-0', 'shard-1'], keyRanges: [{ min: ['EU'], max: ['EU￿'] }] },
          { name: 'US', shardIds: ['shard-2', 'shard-3'], keyRanges: [{ min: ['US'], max: ['US￿'] }] },
          { name: 'APAC', shardIds: ['shard-4', 'shard-5'], keyRanges: [{ min: ['APAC'], max: ['APAC￿'] }] },
        ] as Zone[],
        caption: 'Three zones pin region prefixes to shard pairs. EU data stays on EU shards — data residency enforced at the database level.',
        command: 'sh.addShardToZone("shard-0", "EU")',
        duration: 8,
      },
      {
        caption: 'The balancer respects zones: it only moves chunks within the zone\'s shard set. Cross-zone migration never happens.',
        duration: 5,
      },
    ],
  },
  {
    id: 'scale-out',
    name: '7. Scale Out',
    steps: [
      {
        config: {
          ...base,
          shardCount: 2,
          shardKey: [{ field: 'userId', type: 'range' }],
        },
        caption: 'Start with 2 shards and a good key. Watch throughput in the right panel as we scale.',
        duration: 8,
      },
      {
        config: {
          ...base,
          shardCount: 6,
          shardKey: [{ field: 'userId', type: 'range' }],
        },
        caption: 'Scale to 6 shards. With targeted queries, throughput scales near-linearly. The throughput chart shows the curve.',
        duration: 8,
      },
    ],
  },
  {
    id: 'fix-bad-key',
    name: '8. Fixing a Bad Key',
    steps: [
      {
        config: {
          ...base,
          shardKey: [{ field: '_id', type: 'hashed' }],
          workload: {
            readWriteRatio: 0.8,
            queryShapes: [{ type: 'equality', fields: { userId: { eq: 'u0' } } }],
            insertsPerTick: 10,
            queriesPerTick: 10,
          },
        },
        caption: 'Hashed _id distributes writes perfectly, but every query by userId is scatter-gather. Watch the routing bar turn red.',
        command: 'sh.shardCollection("db.messages", { _id: "hashed" })',
        duration: 8,
      },
      {
        caption: 'analyzeShardKey confirms the problem: 0% single-shard reads. Every read fans out to all shards.',
        duration: 5,
      },
      {
        action: 'reshard',
        actionPayload: [{ field: 'userId', type: 'range' }],
        caption: 'reshardCollection rebuilds the collection online under {userId: 1}. Brief write block at commit, then targeted queries resume.',
        command: 'db.adminCommand({ reshardCollection: "db.messages", key: { userId: 1 } })',
        duration: 10,
      },
    ],
  },
]
