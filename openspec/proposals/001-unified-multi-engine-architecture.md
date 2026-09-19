# Proposal 001 — Unified Multi-Engine Data Topology

> **Status:** DRAFT — awaiting approval
> **Drives:** All subsequent specs and changes. This is the architecture decision record.

## 1. Why

Previous iterations spread data across Supabase (db + auth + storage), then Convex, then
SurrealDB, then Turso — each migration lost momentum and left the product unfinished. The lesson:
**one database trying to do everything is the wrong abstraction.** Each engine below is best at
exactly one job. We compose them behind a single type layer (Drizzle) so the app sees one clean
data surface while each store does what it's best at.

Additionally: **3,226 real cards** exist in `data/backups/local-corpus.surql` (SurrealDB export).
The product must recover this corpus on first run — it's not synthetic seed data, it's the user's
own saved mind.

## 2. The topology

```
                          ┌──────────────────────────────┐
                          │        Drizzle ORM           │
                          │  (TypeScript schema blueprint│
                          │   — single source of types)  │
                          └──────────────┬───────────────┘
                                         │ one schema, multi-dialect mapping
         ┌───────────────────────────────┼───────────────────────────────┐
         ▼                               ▼                               ▼
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│   Turso (libsql)    │     │     SurrealDB       │     │      DuckDB         │
│   ─ OLTP edge ─     │     │  ─ Feature factory ─│     │  ─ Analytics OLAP ─ │
│                     │     │                     │     │                     │
│ Auth, users, billing│     │ Recommendations     │     │ Heavy aggregations  │
│ Low-latency edge    │     │ Complex JSON docs   │     │ Parquet / R2 engine │
│ ACID transactions   │     │ Graph edges         │     │ Vector search / BI  │
│ Embedded replicas   │     │ Schema-less features│     │ Corpus analytics    │
│ (offline-first)     │     │ HNSW vector index   │     │ Serendipity ranking │
└────────┬────────────┘     └────────┬────────────┘     └────────▲────────────┘
         │                           │                            │
         │ writes (source of truth)  │ one-way feed               │ reads parquet
         │                           │                            │
         └───────────────────────────┴──────────────┬─────────────┘
                                                    ▼
                                    ┌──────────────────────────────┐
                                    │     Cloudflare R2            │
                                    │  (immutable source of truth) │
                                    │  image assets + parquet lake │
                                    │  backup stream               │
                                    └──────────────────────────────┘
```

## 3. Store ownership (the one-job rule)

| Store | Job | What it owns | What it does NOT do |
|-------|-----|--------------|---------------------|
| **Turso** | OLTP + sync | Users, auth state, cards (relational core), spaces, links, ACID writes, offline-first embedded replicas, cloud sync | Analytics, graph traversal, full-text search |
| **SurrealDB** | Graph + vector | Card graph edges, HNSW vector similarity, dynamic metadata, "see similar", knowledge graph | Writes from the app (it's fed from Turso), auth |
| **DuckDB** | OLAP analytics | Corpus-wide aggregations, serendipity ranking, color/tag distribution, parquet-over-R2 queries, BI | Writes, sync, auth |
| **Cloudflare R2** | Immutable lake | Image assets (screenshots, carousel media), parquet data lake, backup stream | Querying (DuckDB reads it) |

### 3.1 Write path (single, clear)

```
App → Turso (write, offline-first, syncs to cloud)
            ↓ card/created event → Inngest durable function
       SurrealDB (graph + vector index, read-only from app's perspective)
       DuckDB (parquet over R2, analytical queries)
```

**The app writes ONLY to Turso.** SurrealDB and DuckDB are read models populated by the sync
worker. This eliminates sync ambiguity — there is exactly one write path.

### 3.2 Read path

| Need | Reads from |
|------|-----------|
| Feed, spaces, auth, CRUD | Turso (local embedded replica — works offline) |
| "See similar", knowledge graph | SurrealDB |
| Corpus stats, serendipity, export | DuckDB |
| Images | R2 (cached on-device by expo-image) |

## 4. Decoupling — the binary decision tree (locked)

The frontend is **fully decoupled** from the data stores. This is not accidental — it was decided
by the following binary tree. Every branch was resolved; the result is one consistent architecture.

```
START: How is the frontend decoupled from the stores?
├─ Q1: Does the Expo app import store drivers (Turso/Surreal/DuckDB) directly?
│   ├─ YES → coupled, a store swap touches the UI ✗
│   └─ NO  → frontend talks to a DataService facade; stores live behind it ✓
├─ Q2: Where does the DataService facade run?
│   ├─ Server-only (Expo → HTTP API → stores) → breaks "under the train" ✗
│   └─ In-app (Effect services in-process) + remote fan-out for graph/vector/analytics ✓
├─ Q3: Which reads go local vs remote?
│   ├─ Everything remote → no offline ✗
│   ├─ Everything local → no graph/vector/analytics ✗
│   └─ Feed/spaces/CRUD/search → Turso local. Graph/vector/analytics → remote services ✓
├─ Q4: Where do remote services live?
│   ├─ Self-hosted box → you just lost one; unrepeatable ✗
│   └─ Serverless (SurrealDB Cloud + Cloudflare Worker + R2) → zero-ops, free tier ✓
├─ Q5: How does the 3,226-card corpus enter the app on first run?
│   ├─ Bundle the 45MB .surql → blows the 30MB ceiling ✗
│   ├─ Fetch full .surql over network → slow, fails offline ✗
│   └─ Transform → compact JSON fixture (~3MB compressed), bundle it, stream-import into
│      Turso on first launch, resumable ✓
├─ Q6: Who fans out Turso writes → SurrealDB + R2 parquet?
│   ├─ In-app on every write → battery, dual-write risk ✗
│   └─ Serverless worker (Cloudflare), hand-rolled cron/Cloudflare worker → retries + observability on us ✗
│  └─ Inngest durable function (event: card/created) → retries, idempotency, dashboard ✓
└─ Q7: Does any code outside packages/core know about the stores?
    ├─ Yes → leaky abstraction ✗
    └─ No → only the DataService facade + sync worker touch stores. Expo app imports
       only @mymind/core types + @mymind/data facade. ✓
```

**The guarantee:** the Expo app depends on **zero** store drivers. It imports only:
- `@mymind/core` — domain types and business rules (no I/O)
- `@mymind/data` — a typed `DataService` interface

Any store can be swapped, added, or removed without a single UI change. The `@mymind/data`
package holds the in-process Effect services (Turso reads/writes, local enrichment) and issues
remote calls to serverless services (SurrealDB, DuckDB worker). The sync worker is the **only**
other writer, and it never touches the UI.

### 4.1 Package dependency direction (enforced)

```
apps/expo ──► @mymind/data ──► @mymind/core
                  │
                  ├─► @mymind/db/turso      (Effect service, in-app)
                  ├─► @mymind/db/surreal     (remote client, via Worker)
                  └─► @mymind/db/duck        (remote, via Worker)

apps/worker/sync ──► @mymind/db/turso → @mymind/db/surreal + R2     (serverless only)
```

`@mymind/core` has **zero dependencies** on any store. `@mymind/data` is the only place that knows
stores exist. The app never imports a Drizzle schema, a Surreal client, or a DuckDB handle.

## 5. Drizzle as the type blueprint

Drizzle's SQLite dialect maps directly to Turso (libsql). The **same Drizzle schema** is the
TypeScript source of truth for card/space/link shapes across the whole system:

- `packages/db/turso/` — Drizzle schema + client for Turso. Migrations via drizzle-kit.
- `packages/db/surreal/` — SurrealDB client. Does NOT use Drizzle (Surreal has its own query
  language). Imports shared types from `packages/db/turso` so the wire format matches.
- `packages/db/duck/` — DuckDB client (DuckDB uses SQL, but we drive it via its native JS API,
  not Drizzle, because it reads parquet on R2). Imports shared types.

**The type is singular; the query surface is per-engine.** This is the honest version of "Drizzle
maps to multi-dialects" — types are shared, queries are engine-native.

## 5. Honest engineering flags (read before building)

These are real constraints, not blockers. Each has a mitigation.

| Flag | Reality | Mitigation |
|------|---------|------------|
| **DuckDB on React Native** | No first-class native iOS/Android binding today. DuckDB runs in Node/web/worker. | Phase 1: DuckDB runs in Inngest (serverless) + WASM on Expo Web. Mobile reads analytics via the same worker API. Phase 2: evaluate native DuckDB bindings when mature. |
| **SurrealDB write conflict** | If the app wrote to both Turso and Surreal, we'd have dual-write inconsistency. | App writes ONLY to Turso. SurrealDB is populated by Inngest — single writer. |
| **Three stores = three failure modes** | More moving parts. | Each store is independent and optional at read time. Turso is the only hard dependency; SurrealDB and DuckDB degrade gracefully (app still works, just no "similar"/analytics until they catch up). |
| **Turso egress/row limits** | Free tier has row-read caps; we hit them before. | Keep the hot corpus in the local embedded replica (no egress for reads). Sync only deltas. Archive cold cards to parquet on R2. |
| **Recovery corpus is 3,226 cards** | First-run import must not block the UI. | Stream the import; show progress; make it resumable. |

## 6. Recovery (the existing corpus)

`data/backups/local-corpus.surql` — 44 MB SurrealDB export, **3,226 cards + 1,003 tags + carousel
metadata.** No embeddings in this export (they lived in Pinecone/computed separately) — those are
recomputed via Gemini enrichment on import. This is the user's saved mind from the Supabase/SurrealDB
era.

**Decision: import on first run from a compact fixture.** The 45 MB `.surql` is too large to bundle
(breaches the 30 MB ceiling) and too large to fetch reliably offline. So a build step transforms
it into a **compact JSON fixture** (~3 MB compressed) that ships in the repo (not the app bundle —
fetched on first launch from the package, or bundled if offline). The app detects an empty local DB
and streams the fixture into Turso (the new source of truth), showing a resumable progress UI.
Embeddings are recomputed via Gemini enrichment as each card imports. Images referenced from the
dead Supabase project persist as re-fetchable URLs; live CDN images (Twitter, Microlink, Luma) load
normally. The corpus is the starting state of the user's mind — not synthetic demo data.

## 7. Asset strategy

| Concern | Choice | Why |
|---------|--------|-----|
| Image storage | **Cloudflare R2** | Free egress (vs AWS/S3), S3-compatible, cheapest at scale |
| On-the-fly transforms | **Cloudflare Worker** (image resize/format/webp) | Replaces the Fly.io screenshot microservice + Supabase Storage transforms |
| Screenshots | Worker calls a screenshot API (ScreenshotOne → Microlink fallback, exponential backoff) | Same logic the canonical app used, now owned by us |
| On-device caching | **expo-image** disk cache | Offline image rendering ("under the train") for free |
| Parquet data lake | R2 + DuckDB reads directly | Analytics without a running DB |

## 8. Monorepo layout (Shopify-style centralization)

```
mymind-clone/
├─ apps/
│  ├─ expo/                     # the product: iOS / Android / Web
│  └─ web/                      # (future) marketing / optional web app
├─ packages/
│  ├─ core/                     # domain types, schemas, business rules (no UI, no I/O — zero store deps)
│  ├─ data/                     # THE FACADE: DataService interface + in-process Effect services.
│  │                             # Only package the app imports that touches stores. Swappable.
│  ├─ db/turso/                 # Drizzle schema + Turso client + migrations (shared types)
│  ├─ db/surreal/               # SurrealDB client + graph/vector queries (remote)
│  ├─ db/duck/                  # DuckDB client + parquet analytics (remote)
│  ├─ sync/                     # Inngest functions (durable serverless): card/created → SurrealDB + R2 parquet
│  ├─ enrich/                   # Gemini enrichment: classify, summarize, tags, color, vision
│  ├─ ui/                       # Unistyles design tokens + primitives (shared, no store deps)
│  └─ assets/                   # R2 upload + screenshot Worker + image pipeline
├─ data/backups/
│  └─ local-corpus.surql        # 3,226 recovered cards
├─ openspec/                    # this spec
├─ pnpm-workspace.yaml
└─ turbo.json
```

**Packages are the complexity wall.** Apps consume packages; packages never import apps. `core`
is the innermost ring — pure types and rules, no I/O, zero store dependencies. `data` is the
facade — the *only* package the app imports that knows stores exist. DB packages depend only on
`core`. The Expo app imports **only** `@mymind/core` (types) and `@mymind/data` (DataService) — never a
Drizzle schema, Surreal client, or DuckDB handle. Swap a store → change `data` + Inngest,
UI untouched.

## 9. Size discipline — the 30 MB ceiling

**Constraint: the entire service + application footprint stays under 30 MB at a sane baseline.**
Not just data — the whole thing: app binary + runtime deps + local DB + cached assets. This is a
forcing function that keeps us honest. How we honor it:

| Lever | Rule | Savings |
|-------|------|---------|
| **Local DB holds text + metadata ONLY** | Embeddings (768-dim float = 3 KB/card → 30 MB @10K cards) live in SurrealDB, not Turso. Images are never blob-stored in the DB. | Caps DB growth at ~2–3 MB per 1,000 cards |
| **NativeWind → Unistyles** | Unistyles has a smaller runtime than NativeWind's string-parse layer. | ~2–5 MB + faster startup |
| **Lazy image cache** | expo-image disk cache with a user-controllable cap (default 200 MB soft limit, not counted in baseline). Images are fetched, never bundled. | 0 MB bundled images |
| **Embeddings computed on enrichment, stored in SurrealDB** | Turso never stores arrays of floats. "See similar" reads SurrealDB's HNSW index. | Keeps Turso lean |
| **Dependency audit** | Every dependency must earn its place. No barrel imports. Tree-shake aggressively. | Prevents silent bloat |
| **No assets bundled** | No seed images, no demo media shipped in the binary. The 3,226-card corpus streams from the repo on first run, not from the app bundle. | Smaller binary |

**Baseline target:** ~20–28 MB install (RN/Expo + design system + lean local DB), scaling ~2 MB per 1,000 new cards. The 30 MB ceiling is enforced by a CI size check on the release build.

## 10. Design system

- **Unistyles** (C++ JSI, strict token objects) replaces NativeWind — eliminates web-string-parse
  overhead, gives deterministic theme tokens.
- **React Native Primitives** (or react-native-aria) for accessible, unstyled behavior primitives.
- **Light + dark themes** as first-class,studied from the canonical app's Riso palette and the
  Redwood app's spacing rhythm. Color anchors (the memory-cue system) are a core token.

## 11. Enrichment contract

Gemini API (key provided) hot-wired into `packages/enrich`:
- Classification (card type from URL/content)
- Summarization (excerpt + summary)
- Tag generation
- Dominant color extraction (visual memory anchor)
- Vision pass on images (when present)

The enrichment interface is the contract (`EnrichService`); the Gemini implementation is one
provider behind it. Swapable later.

---

## Approval checklist

- [ ] Store ownership lines accepted (Turso write-only-from-app, Surreal/Duck read-models)
- [ ] Recovery decision accepted (import 3,226 cards on first run)
- [ ] DuckDB-on-mobile strategy accepted (worker-first, native later)
- [ ] Monorepo layout accepted
- [ ] Asset stack accepted (R2 + Worker, drop Supabase Storage + Fly.io)
- [ ] Design system direction accepted (Unistyles + primitives, light+dark)
- [ ] 30 MB footprint ceiling accepted as a hard constraint

Once approved, specs are written per capability and changes are cut against them.
