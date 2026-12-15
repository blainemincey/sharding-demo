# Shard Lab

A presentation-grade single-page web app that simulates a MongoDB sharded cluster for live customer demos. Built with Vite, React 18, TypeScript, Tailwind CSS v4, Framer Motion, and Zustand.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in a browser.

## Build

```bash
npm run build
```

Produces a static site in `dist/` suitable for any CDN or file server.

## Testing

**Unit tests (engine logic):**
```bash
npm run test
```

87 Vitest tests covering PRNG, hashing, key comparison, datasets, chunks, routing, balancer, zones, throughput, operations, and simulation orchestrator.

**Smoke tests with screenshots:**
```bash
npx playwright install chromium
npx playwright test
```

Generates screenshots in `screenshots/` for each scenario and mode.

## Scenarios

### 1. Anatomy of a Sharded Cluster

Walk the audience through the topology: application -> mongos -> config servers -> shards. Point out that mongos is the only entry point, config servers hold the routing table, and each shard is a 3-member replica set. Chunks appear as colored tiles on each shard. **Takeaway:** sharding adds mongos and config servers, but applications talk only to mongos.

### 2. The Monotonic Trap

Start with `{timestamp: 1}` — all inserts pile onto the max-key shard (watch the hot glow). Then switch to `{timestamp: "hashed"}` — writes spread evenly, but range queries on timestamp become scatter-gather (watch the routing bar turn red). **Takeaway:** monotonic keys create write hot spots; hashing fixes writes but kills range locality.

### 3. Low Cardinality

Shard on `{region: 1}` with 3 regions. Only 3 chunks can ever exist. Scale to 6 shards — 3 sit completely idle. **Takeaway:** the number of distinct shard key values is your ceiling on parallelism.

### 4. Whale Users (Jumbo Chunks)

High Zipf skew (s=2.5) concentrates data on one userId. Its chunk grows oversized and becomes "jumbo" (striped orange tile). The balancer refuses to move it. Then `refineCollectionShardKey` adds timestamp — the jumbo chunk can now split. **Takeaway:** low-cardinality prefixes create unmovable jumbo chunks; refine fixes them without downtime.

### 5. The Right Key

`{userId: 1}` with equality queries by userId: 90%+ single-shard reads. Point to the analyzeShardKey output: high cardinality, non-monotonic, nearly all queries targeted. **Takeaway:** a good shard key has high cardinality, matches your query pattern, and distributes writes.

### 6. Zones for Data Residency

Compound key `{region: 1, userId: "hashed"}` with 3 zones pinning regions to shard pairs. EU data stays on EU shards. The balancer only moves chunks within each zone. **Takeaway:** zones enforce data residency at the database layer.

### 7. Scale Out

Start with 2 shards, good key. Scale to 6. Watch the throughput chart: near-linear scaling because queries are targeted. **Takeaway:** with the right key, adding shards gives proportional throughput gains.

### 8. Fixing a Bad Key

`{_id: "hashed"}` — great write distribution, but every query by userId is scatter-gather. Then `reshardCollection` rebuilds under `{userId: 1}` — the overlay shows the phased process (clone, build indexes, catch-up, commit with brief write block). **Takeaway:** reshardCollection lets you fix a bad key online.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play / Pause |
| Left / Right | Previous / Next scenario step |
| R | Reset current scenario |
| C | Toggle compare mode |
| F | Toggle fullscreen |
| 1-8 | Jump to scenario 1-8 |

## Modes

- **Sandbox**: full controls, free exploration
- **Scenario**: guided 8-scenario walkthrough with auto-advance
- **Compare**: side-by-side two shard keys with metrics diff
- **Presenter**: canvas-only with enlarged display

## Simulation vs Reality

This is a teaching tool, not a faithful replica. Key simplifications:

- Documents are abstract counters, not full BSON objects
- Chunk size is measured in document count, not bytes
- No network latency or replication lag simulation
- The reshardCollection timeline is cosmetic, not proportional to real duration
- No index considerations beyond the shard key
- The balancer runs every tick, not on a configurable interval
- Hashing uses a simplified murmur3-style function, not MongoDB's exact hash
- Shard capacity and ops/sec are abstract units
- Zone key ranges use string prefixes, not full KeyRange documents
- Config servers are shown as a single node, not a 3-member replica set
