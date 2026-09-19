# OpenSpec — How to Read This

> MyMind Clone. Single source of truth for architecture decisions, capability specs,
> and change proposals. Every significant change gets a proposal before code.

## Structure

```
openspec/
├── AGENTS.md              ← you are here
├── proposals/             ← why + what (decision record, approved before build)
├── specs/                 ← the running capability specification (requirements, scenarios)
└── changes/               ← atomic change records (one per implemented unit)
```

## Conventions

- **Proposals** answer *why* and *what*. They name the stores, the data flow, the ownership
  lines. A proposal is approved before any code under it is written.
- **Specs** are requirement + scenario format (`THE SYSTEM SHALL... WHEN... THEN...`). They are
  the contract a change must satisfy. Specs are living — they grow as capabilities ship.
- **Changes** are the smallest unit that delivers one spec scenario end-to-end. One change =
  one reviewable, shippable slice. Changes reference the spec IDs they satisfy.

## Architecture decisions are owned here

Data topology, store ownership, sync boundaries, theme system, enrichment contract — these are
recorded in `proposals/001-unified-multi-engine-architecture.md`. Code that touches a store
boundary MUST reference the relevant proposal section.

## Golden rules (from CLAUDE.md)

- **One job per store.** Turso = OLTP + sync. SurrealDB = graph + vector. DuckDB = analytics.
  Never let a store do two jobs.
- **Drizzle is the type blueprint** for the SQLite/Turso dialect. SurrealDB and DuckDB have their
  own query surfaces but share TypeScript types from `packages/core`.
- **95% confidence before touching code.** If a decision is unclear, reopen the proposal — don't
  guess in the implementation.
