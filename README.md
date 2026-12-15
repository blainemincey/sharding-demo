# Shard Lab

A presentation-grade single-page web app that simulates a MongoDB sharded cluster for live customer demos. Built with Vite, React 18, TypeScript, Tailwind CSS v4, Framer Motion, and Zustand.

## Quick Start

```bash
./start.sh           # builds and serves at http://localhost:4173
./start.sh dev       # dev server with HMR at http://localhost:5173
./start.sh build     # production build only (output in dist/)
```

Or manually:

```bash
npm install
npm run dev
```

## Deploy to a VPS

```bash
docker build -t shard-lab .
docker run -d -p 80:80 --name shard-lab shard-lab
```

The multi-stage Dockerfile builds the app with Node and serves it with nginx. The final image is small and production-ready.

## How It Works

Shard Lab runs a pure-TypeScript simulation engine in the browser. There is no backend. The engine models documents, chunks, shard keys, a balancer, and zone-aware routing. The React frontend renders an animated SVG cluster canvas with real-time metrics.

### Canvas Callouts

Each node in the architecture diagram has a label explaining its role:
- **Application** — "Your app sends queries"
- **mongos** — "Routes to the right shard"
- **Config Servers** — "Tracks chunk locations"
- **Shard cards** — show chunk count, document count, and replica set dots (P/S/S)

### Activity Feed

The bottom bar summarizes each simulation tick in plain language: how many docs were inserted and where, how many queries were targeted vs. scatter-gather, balancer migrations, chunk splits, and jumbo chunk alerts.

### Controls

The left panel shows three sections by default:
- **Dataset** — LeafyBank Messages, E-Commerce Orders, or IoT Telemetry, each with a hint about its data characteristics
- **Shard Key** — toggle fields on/off with range or hashed type; contextual hints explain tradeoffs per field
- **Cluster** — shard count and chunk size

An **Advanced** toggle reveals Skew, Workload, and Zone controls.

## Modes

| Mode | Purpose |
|------|---------|
| **Scenario** | Guided 10-scenario walkthrough with step captions and auto-advance |
| **Sandbox** | Full controls, free exploration |
| **Compare** | Side-by-side two or three shard keys with metrics diff |
| **Presenter** | Canvas-only with enlarged display |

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

### 9. Write-heavy vs. Read-heavy

Triple compare: `{createdAt: 1}` vs `{orderId: "hashed"}` vs `{customerId: 1, orderId: 1}`. Start at 90% inserts — hashed and compound spread writes evenly, while the range key piles them on the max shard. Flip to 90% reads — hashed turns every read into scatter-gather, while range and compound keys win. Scale out to 6 shards, then toggle secondary reads. **Takeaway:** writes scale with shards (when spread evenly); reads scale with targeting. Secondary reads are the first lever before sharding.

### 10. Can We Shard by Year?

`{year: 1}` — only ~6 chunks max. All inserts and 80% of reads hit the current-year shard. It turns jumbo fast. Add shards 4-8 — they sit idle. "Advance to Jan 1" — the hot spot jumps overnight. `refineCollectionShardKey` adds customerId — the jumbo chunk becomes splittable but writes still cluster. `reshardCollection` to `{customerId: 1, orderDate: 1}` — balanced writes with targeted customer + date-range reads. Then set up recent/archive zones with `{orderDate: 1}` and move the boundary year. **Takeaway:** year-based sharding is a low-cardinality trap. Compound keys with high-cardinality prefixes and tiered zones are the right pattern.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play / Pause |
| Left / Right | Previous / Next scenario step |
| R | Reset current scenario |
| C | Toggle compare mode |
| F | Toggle fullscreen |
| 1-9 | Jump to scenario 1-9 |
| 0 | Jump to scenario 10 |

## Testing

**Unit tests (engine logic):**
```bash
npm test
```

99 Vitest tests covering PRNG, hashing, key comparison, datasets, chunks, routing, balancer, zones, throughput, operations, simulation orchestrator, and workload model.

**Smoke tests with screenshots:**
```bash
npx playwright install chromium
npx playwright test
```

Generates screenshots in `screenshots/` for each scenario and mode.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Build | Vite 6 |
| UI | React 18 + TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| State | Zustand |
| Icons | Lucide React |
| Testing | Vitest + Playwright |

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
