# Prompt for Claude Code: "Shard Lab", an interactive MongoDB sharding visualizer

> Paste everything below the line into Claude Code (or save this file in an empty project folder and say "Follow PROMPT.md").

---

## Goal

Build **Shard Lab**: a polished, presentation-grade single-page web app that *simulates* a MongoDB sharded cluster so I can demonstrate, live, in front of customers:

1. What sharding is (mongos → config servers → shards → chunks)
2. Ranged vs hashed vs zoned sharding strategies
3. How shard key choice (cardinality, frequency, monotonicity, query targeting) changes data distribution, query routing and future scalability
4. How you fix a bad key (refine, reshard) and what happens when you add shards

This is **not** connected to a real MongoDB cluster. It is a deterministic, in-browser simulation that follows real MongoDB sharding rules closely enough that a MongoDB Solutions Architect won't find anything misleading. Visual quality matters as much as correctness: it should look like a product demo, not a homework project.

The app accompanies my deck "Sharding in MongoDB" (chapters: What is sharding → Sharding strategies → The shard key & future scale), so scenario names and terminology should match.

## Tech stack

- Vite + React 18 + TypeScript (strict)
- Tailwind CSS for styling; Framer Motion for animation
- Rendering: SVG for the cluster topology; `<canvas>` for document/particle animation if SVG struggles past ~5k elements
- State: Zustand (or a small reducer). Keep the **simulation engine as pure TypeScript with no React imports** (`src/engine/`) so it is unit-testable
- Vitest for engine tests; Playwright for a smoke test plus screenshots of each scenario
- No backend. `npm run dev` for local and `npm run build` for a static site I can host anywhere
- No paid or proprietary dependencies

## Brand / visual design (MongoDB 2026 brand)

- **Dark mode by default** (it's for presenting), with an optional light toggle
- Colors:
  - Slate `#001E2B` (background), Evergreen `#023430` (cards and surfaces), Spring Green `#00ED64` (primary accent, lines, icons), Chartreuse `#B1FF05` (highlight / "new" items), Off-white `#FAFBFC` (text on dark)
  - Secondary colors only for data encoding: Deep Orange `#FF4F00` (hot/danger), Chrome Yellow `#FFAD00` (warning), Sky `#00C2EB`, Purple `#765CF8`, Pink `#D959EA` (per-zone or per-shard tints)
- Typography (Google Fonts): **Special Gothic Condensed One** for UPPERCASE headlines; **Special Gothic** for body and labels (Title Case); **Source Code Pro** for shard keys, commands and JSON
- Diagram style: thin (1–1.5px) spring-green outlines, rounded rectangles (radius ~10px), icons always captioned, short labels, thin green arrows (solid = data path, dotted = metadata)
- Motion: purposeful and smooth (spring easing). Documents "fly" to their shard, chunks split with a quick crack animation, migrations slide a chunk between shards, hot shards glow orange. Respect `prefers-reduced-motion`
- Use the Lucide icon set in spring green. Don't use the MongoDB leaf logo

## Layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ SHARD LAB   [Scenario ▾]  [Compare mode]  [Presenter mode]   ▶ ❚❚ ⟲ 1x  │
├──────────────┬────────────────────────────────────────┬──────────────────┤
│ CONTROLS     │  CLUSTER CANVAS                        │ METRICS          │
│ Dataset      │  App → mongos → shards (replica sets)  │ Distribution     │
│ Shard key    │  config servers (routing table)        │ Routing %        │
│ builder      │  chunks inside each shard              │ Hot shard %      │
│ Workload     │  animated ops / documents              │ Jumbo chunks     │
│ Cluster      │                                        │ analyzeShardKey  │
├──────────────┴────────────────────────────────────────┴──────────────────┤
│ CONSOLE: live mongosh-style log ("find {userId:'u42'} → targeted: shard-B")│
└──────────────────────────────────────────────────────────────────────────┘
```

- **Cluster canvas:** an Application node, 1–2 mongos routers, a config server replica set (dotted metadata link to mongos, with a hover tooltip showing the routing table of chunk ranges → shard), and N shards (1–8). Each shard is a card showing its P/S/S members and a grid or strip of chunk tiles colored by fill level. Ops animate as particles: App → mongos → target shard(s). Broadcast ops visibly fan out to every shard and fan back in to mongos for the merge
- **Shard key builder:** pick fields from the dataset, order them, and set each to `1` (range) or `"hashed"` (at most one hashed field, as in MongoDB). Show a live, copyable snippet: `sh.shardCollection("leafybank.messages", { userId: 1, timestamp: 1 })`, plus validation messages (e.g. "Zones require the key to start with the zone field")
- **Metrics panel:** per-shard data size (bars), per-shard ops/sec (sparklines), % single-shard / multi-shard / scatter-gather reads and writes, share of inserts on the hottest shard, jumbo chunk count, migrations count, and an **analyzeShardKey-style JSON panel** (`keyCharacteristics`: numDistinctValues, mostCommonValues with frequency, monotonicity; `readWriteDistribution`: percentageOfSingleShardReads/Writes, percentageOfMultiShardReads, percentageOfScatterGatherReads) computed from the simulated sample

## Simulation engine rules (must be faithful)

Implement in `src/engine/` with unit tests for each rule:

1. **Datasets** (seeded PRNG, deterministic):
   - *LeafyBank messages*: `{ _id: ObjectId (monotonic), userId, timestamp (monotonic), category (8 values), region ("US","EU","APAC") }`, with a configurable user count and a **Zipf skew slider** to create "whale" power users
   - *E-commerce orders*: `{ orderId (monotonic int), customerId, createdAt, status (5 values), region }`
   - *IoT telemetry*: `{ deviceId, ts, siteId, reading }`
2. **Chunks** cover the key space with `[min, max)` bounds from `MinKey` to `MaxKey`. Compound keys compare field by field. Hashed fields use a deterministic 64-bit-style hash (e.g. a small murmur/xxhash implementation); show hashed values in the tooltip
3. **Chunk size** is configurable and scaled down (e.g. "128 MB" = 128 simulated docs). A chunk splits at a median key value when it exceeds max size, **unless every doc in it shares one shard-key value**. Then it's flagged **jumbo** (striped red tile, "cannot split")
4. **Balancer** balances by **data size per collection per shard** (6.0+ behavior): migrate when the difference between the largest and smallest shard exceeds **3× chunk size**; one migration per shard at a time (max ⌊n/2⌋ parallel). It can be toggled on/off. Jumbo chunks can't be moved. Animate migrations
5. **Routing (mongos):**
   - Equality or range on the shard key (or its prefix) → targeted to the owning chunk(s)' shards
   - Equality on a hashed field → targeted; **range on a hashed field → broadcast**
   - Query without the shard key or its prefix → **broadcast (scatter-gather)**
   - Inserts are always routed by the shard-key value; a missing shard-key field is treated as `null`
6. **Ranged on a monotonic key:** new inserts all land in the chunk with the `MaxKey` upper bound, which must visibly create a hot shard and constant balancer churn
7. **Zones:** define zones (e.g. `EU → shard-A, shard-B`; `US → shard-C`; `APAC → shard-D`) with key ranges on the leading field. Docs matching a zone can **only** live on shards in that zone; the balancer migrates only within zones. Support compound hashed keys like `{ region: 1, userId: "hashed" }`
8. **Cardinality cap:** with a low-cardinality key (e.g. `{ region: 1 }`) the number of chunks can never exceed the distinct values, so adding shards beyond that shows idle, empty shards
9. **Add/remove shards** at runtime (1–8). New shards start empty and the balancer fills them
10. **Throughput model:** each shard has a fixed ops/sec capacity. Cluster throughput = sum of what each shard can actually serve given the routing mix (broadcast ops cost every shard). Plot "throughput vs number of shards" for the current key so a bad key visibly flatlines and a good key scales roughly linearly
11. **refineCollectionShardKey:** append suffix field(s) to the current key, after which previously jumbo chunks become splittable
12. **reshardCollection:** an animated, phased timeline (clone → index build → catch-up applying oplog → commit with a brief "~2s writes blocked" banner), then data redistributed under the new key. Show the pre-flight checks as a checklist: "~2× collection + index storage", "CPU < 80%", "I/O < 50%"

## Scenarios (guided "story mode")

Each scenario is a sequence of steps. Each step sets the state (dataset, key, shards, workload), runs for a few seconds, and shows a concise caption (1–2 sentences) plus the relevant mongosh command. Arrow keys move between steps.

1. **Anatomy:** zoom through App → mongos → config servers → shards → chunks
2. **The monotonic trap:** `{ timestamp: 1 }` ranged → one hot shard. Switch to `{ timestamp: "hashed" }` → even inserts, but "last 24h" range queries become broadcast
3. **Low cardinality:** `{ region: 1 }` → 3 chunks max, jumbo chunks. Add shards 4–6, and they sit idle
4. **Whale users:** `{ userId: 1 }` with high Zipf skew → a jumbo chunk for the power user → `refineCollectionShardKey` to `{ userId: 1, timestamp: 1 }` → splits and balances
5. **The right key:** `{ userId: 1 }` on LeafyBank. Show ~90%+ single-shard reads/writes in the analyzeShardKey panel
6. **Zones for data residency:** `{ region: 1, userId: "hashed" }` with EU/US/APAC zones. EU docs never leave EU shards; spread is even within each zone
7. **Scale out:** go from 2 to 6 shards with a good key and a bad key side by side (Compare mode) and show the throughput curves diverge
8. **Fixing a bad key:** `{ _id: "hashed" }` (scatter-gather for user queries) → `reshardCollection` to `{ userId: 1 }`, with the phased animation

## Modes

- **Compare mode:** two clusters side by side with the same dataset and workload but different keys. Metrics are shown as a diff
- **Presenter mode:** hide the controls, enlarge fonts ~1.3×, show captions as lower-thirds. Shortcuts: `←/→` step, `Space` play/pause, `R` reset, `C` compare, `F` fullscreen, `1–8` jump to scenario
- **Sandbox:** full manual control of everything

## Quality bar

- Smooth 60fps at ~10k simulated docs on a MacBook. Aggregate documents into chunk tiles rather than rendering every doc; only animate a sample of particles
- Deterministic seeds so a demo replays identically
- Vitest coverage for: chunk split/jumbo logic, hashed vs range routing, prefix targeting, zone enforcement, balancer thresholds, refine and reshard
- Playwright smoke test that loads each scenario and saves a screenshot to `/screenshots`
- Accessible: color isn't the only signal (hot = orange **and** a flame icon; jumbo = red **and** striped), focus states, and labels on all controls
- `README.md` with setup, a 5-minute talk track per scenario, and a "Simulation vs reality" section listing any simplifications

## How to work

1. Plan first: propose the folder structure, engine API and component tree, then wait for my OK
2. Build and test the engine before the UI
3. Build the static cluster canvas, then animation, then metrics, then scenarios, then compare/presenter modes
4. After each milestone, run the tests and take Playwright screenshots, check the visuals against the brand rules above, and fix anything that looks templated or cluttered
5. Keep the copy tight; every caption should be presentation-ready
