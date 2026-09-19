# Change 001 — Extract `@mymind/core` foundation package

> Satisfies: spec `core-types` (R1–R6)

## What

Created `packages/core/` — the innermost ring. Contains:
- `src/schema.ts` — Drizzle table defs + inferred Item/Space/Link types (no client, no queries, no side effects)
- `src/types.ts` — EnrichmentResult, SaveInput, SearchQuery, CorpusStats
- `src/data-service.ts` — the `DataService` interface (the only data contract the app depends on)
- `src/index.ts` — public barrel
- `package.json` + `tsconfig.json`

Also scaffolded the monorepo: `pnpm-workspace.yaml`, `turbo.json`.

## Verification

- `packages/core` typechecks clean (`tsc --noEmit`, exit 0).
- Zero runtime deps beyond drizzle-orm + zod (types only). No store driver, no I/O.

## Notes

- Extracted from the existing `src/db/schema.ts` and `src/domain/types.ts` — same types, now centrally owned.
- The existing app (`src/`) still imports its own copies; a follow-up change migrates it to `@mymind/core`.
