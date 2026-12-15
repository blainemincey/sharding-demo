import type { SimulationConfig, Zone, WriteTypeMix } from '../../engine/types'

export interface ScenarioStep {
  config?: Partial<SimulationConfig>
  caption: string
  command?: string
  duration: number
  action?: 'refine' | 'reshard' | 'addShards' | 'setZones' | 'advanceYear' | 'moveZoneBoundary' | 'toggleSecondaryReads' | 'setWorkloadMix' | 'initTripleCompare'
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
  {
    id: 'write-vs-read',
    name: '9. Write-heavy vs. Read-heavy',
    steps: [
      {
        action: 'initTripleCompare',
        actionPayload: {
          configs: [
            {
              ...base,
              dataset: 'ecommerce' as const,
              datasetConfig: { docCount: 500 },
              shardKey: [{ field: 'createdAt', type: 'range' }],
              workload: {
                readWriteRatio: 0.1, queryShapes: [{ type: 'range', fields: { createdAt: { gte: 0, lte: 999999999 } } }],
                insertsPerTick: 20, queriesPerTick: 2,
                writeTypes: { inserts: 1, targetedUpdates: 0, broadcastUpdates: 0 } as WriteTypeMix,
              },
            },
            {
              ...base,
              dataset: 'ecommerce' as const,
              datasetConfig: { docCount: 500 },
              shardKey: [{ field: 'orderId', type: 'hashed' }],
              workload: {
                readWriteRatio: 0.1, queryShapes: [{ type: 'equality', fields: { orderId: { eq: 1 } } }],
                insertsPerTick: 20, queriesPerTick: 2,
                writeTypes: { inserts: 1, targetedUpdates: 0, broadcastUpdates: 0 } as WriteTypeMix,
              },
            },
            {
              ...base,
              dataset: 'ecommerce' as const,
              datasetConfig: { docCount: 500 },
              shardKey: [{ field: 'customerId', type: 'range' }, { field: 'orderId', type: 'range' }],
              workload: {
                readWriteRatio: 0.1, queryShapes: [{ type: 'equality', fields: { customerId: { eq: 'c10' } } }],
                insertsPerTick: 20, queriesPerTick: 2,
                writeTypes: { inserts: 1, targetedUpdates: 0, broadcastUpdates: 0 } as WriteTypeMix,
              },
            },
          ],
        },
        caption: '90% inserts across three keys. Hashed and compound spread writes evenly; {createdAt: 1} piles them on the max-key shard.',
        duration: 8,
      },
      {
        action: 'setWorkloadMix',
        actionPayload: { readWriteRatio: 0.9, writeTypes: { inserts: 0.5, targetedUpdates: 0.3, broadcastUpdates: 0.2 } },
        caption: 'Flip to 90% reads with range queries. Hashed key turns every read into scatter-gather. Compound and range keys win.',
        duration: 8,
      },
      {
        action: 'addShards',
        actionPayload: 6,
        caption: 'Scale from 3 to 6 shards. Read and write throughput curves diverge — writes only scale when spread evenly.',
        duration: 8,
      },
      {
        action: 'toggleSecondaryReads',
        actionPayload: null,
        caption: 'Turn on secondary reads (readPreference: secondaryPreferred). Read capacity jumps without adding shards — the first lever before sharding.',
        command: 'db.getMongo().setReadPref("secondaryPreferred")',
        duration: 8,
      },
      {
        caption: 'Writes scale with shards. Reads scale with targeting.',
        duration: 5,
      },
    ],
  },
  {
    id: 'shard-by-year',
    name: '10. Can We Shard by Year?',
    steps: [
      {
        config: {
          ...base,
          dataset: 'ecommerce' as const,
          datasetConfig: { docCount: 1000 },
          shardKey: [{ field: 'year', type: 'range' }],
          shardCount: 3,
          chunkMaxSize: 64,
          workload: {
            readWriteRatio: 0.5,
            queryShapes: [{ type: 'equality', fields: { year: { eq: new Date().getFullYear() } } }],
            insertsPerTick: 15,
            queriesPerTick: 10,
            recencySkew: 0.8,
          },
        },
        caption: '{year: 1} creates ~6 chunks max. All inserts and 80% of reads hit the current-year shard. It turns jumbo fast.',
        command: 'sh.shardCollection("db.orders", { year: 1 })',
        duration: 8,
      },
      {
        action: 'addShards',
        actionPayload: 8,
        caption: 'Adding shards 4 through 8 leaves them empty. The balancer has nothing to move — all data is pinned to a few year chunks.',
        duration: 6,
      },
      {
        action: 'advanceYear',
        actionPayload: null,
        caption: '"Advance to Jan 1" — the hot spot jumps to the new year\'s chunk. Last year\'s shard goes cold overnight.',
        duration: 6,
      },
      {
        action: 'refine',
        actionPayload: [{ field: 'customerId', type: 'range' }],
        caption: 'refineCollectionShardKey adds customerId. The jumbo chunk becomes splittable, but inserts still concentrate on the current year.',
        command: 'db.adminCommand({ refineCollectionShardKey: "db.orders", key: { year: 1, customerId: 1 } })',
        duration: 8,
      },
      {
        action: 'reshard',
        actionPayload: [{ field: 'customerId', type: 'range' }, { field: 'orderDate', type: 'range' }],
        caption: 'reshardCollection to {customerId: 1, orderDate: 1}. Even writes, targeted customer + date-range reads.',
        command: 'db.adminCommand({ reshardCollection: "db.orders", key: { customerId: 1, orderDate: 1 } })',
        duration: 10,
      },
      {
        action: 'setZones',
        actionPayload: [
          { name: 'recent', shardIds: ['shard-0', 'shard-1', 'shard-2', 'shard-3'], keyRanges: [{ min: [2025], max: [9999] }], tier: 'recent' } as Zone,
          { name: 'archive', shardIds: ['shard-4', 'shard-5', 'shard-6', 'shard-7'], keyRanges: [{ min: [0], max: [2025] }], tier: 'archive' } as Zone,
        ],
        config: {
          ...base,
          dataset: 'ecommerce' as const,
          datasetConfig: { docCount: 1000 },
          shardKey: [{ field: 'orderDate', type: 'range' }],
          shardCount: 8,
          chunkMaxSize: 64,
        },
        caption: '{orderDate: 1} with recent/archive zones. Recent data on fast shards, archive on dense storage. Legit for hot/cold tiering.',
        command: 'sh.addShardToZone("shard-0", "recent")',
        duration: 8,
      },
      {
        action: 'moveZoneBoundary',
        actionPayload: 2026,
        caption: '"Move recent boundary" — stop balancer, update zone range, restart. Migrations flow from recent to archive. Someone has to do this on a schedule.',
        command: 'sh.stopBalancer(); sh.updateZoneKeyRange(...); sh.startBalancer()',
        duration: 8,
      },
    ],
  },
]
