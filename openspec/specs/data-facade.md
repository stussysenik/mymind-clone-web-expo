# Spec: Data Service Facade (`@mymind/data`)

> THE decoupling wall. Only package the app imports that knows stores exist.
> Implements `DataService` from `@mymind/core` using in-process Effect services + remote fan-out.

## Requirements

### R1: THE package SHALL implement the `DataService` interface from `@mymind/core`
- **WHEN** the app calls `data.save(input)` / `data.list(query)` / etc.
- **THEN** the call resolves through an in-process Effect service backed by Turso — no network required

### R2: THE package SHALL route reads by latency/offline need (binary: local vs remote)
- Feed, spaces, CRUD, keyword search → **Turso local embedded replica** (offline)
- `similar(id)` → **SurrealDB** HNSW vector index (remote, via Worker; degrades to empty if unreachable)
- `stats()` → **DuckDB** parquet-over-R2 (remote, via Worker; degrades to local-only count if unreachable)

### R3: THE package SHALL own the save flow as an XState machine
- States: `idle → enriching → done | error`, with `retry`/`reset`
- `enriching` invokes the Gemini enrichment actor (from `@mymind/enrich`)
- On `done`, the card is written to Turso and the local store updates
- **THEN** the UI renders states; the machine is the single source of save-flow truth

### R4: THE enrichment flow SHALL be an XState machine (`@mymind/enrich`)
- States: `classifying → summarizing → tagging → coloring → done | error`
- Each state invokes Gemini; retry with backoff on failure
- **THEN** progress is observable (the UI can show "tagging…" etc.)

### R5: THE recovery import SHALL be an XState machine
- States: `checking → fetching → importing(progress) → enriching | done | error`
- `importing` streams the compact JSON fixture into Turso in batches, resumable on crash
- **THEN** a 3,226-card import never blocks the UI and can resume after interruption

### R6: THE package SHALL NOT export any store driver
- **WHEN** the app imports `@mymind/data`
- **THEN** it sees only `DataService`, the save machine, and the import machine — never a Drizzle
  schema, Surreal client, or DuckDB handle. Those are internal to the package.

### R7: THE sync to SurrealDB + R2 SHALL be triggered only by the serverless worker
- **WHEN** a card is saved
- **THEN** the app writes ONLY to Turso. The sync worker fans out. The app never calls SurrealDB.
