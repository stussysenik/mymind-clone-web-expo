# Spec: Toolchain & Runtimes

> Shared tooling decisions. Enforced everywhere in the monorepo.

## Lint / Format

### R1: THE repo SHALL use Biome as the single linter + formatter
- Replaces ESLint + Prettier (one binary, fast, zero-config sensible defaults)
- `biome check --write` is the only lint/format command
- **THEN** no `.eslintrc`, no `.prettierc`, no eslint/prettier deps anywhere

## State Machines

### R2: THE repo SHALL use XState v5 for all multi-step flows
- Save flow (capture → enrich → done)
- Enrichment flow (classify → summarize → tag → color)
- Recovery import flow (check → fetch → import → enrich)
- Sync status flow (tracking worker progress)
- **THEN** every flow with >2 states or retry logic is a machine, never boolean flags

## Background Jobs

### R3: THE repo SHALL use Inngest for durable serverless background work
- Replaces a hand-rolled sync worker / cron poller
- Event: `card/created` → Inngest function fans out to SurrealDB + R2 parquet
- Built-in retries, idempotency, observability dashboard
- **THEN** the app never waits on fan-out; Inngest owns durability

## Runtime

### R4: THE monorepo SHALL use pnpm workspaces + Turborepo
- `pnpm-workspace.yaml` at root; `turbo.json` for pipeline orchestration
- **THEN** `pnpm install` at root wires all packages; `turbo run build` respects dependency graph
