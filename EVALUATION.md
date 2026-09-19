# MyMind Clone — Repo Evaluation & Frontend State

> Evaluated 2026-09-18. Three GitHub repos + the in-progress Expo app, assessed for
> frontend completeness against the canonical product (`stussysenik/mymind-clone-web`).

---

## TL;DR

| Repo | Real stack | Frontend state | Product distance |
|------|-----------|----------------|------------------|
| `mymind-clone-web` *(canonical)* | Next.js 16 + React 19 + Supabase | **Shipped, feature-rich** — 692 files, live | 🟢 Reference target |
| `redwoodjs-mymind-clone-web` | Monorepo: Redwood + Next + Nuxt → SurrealDB API | **Deployed but partial** — Redwood app has feed/graph/save; Next app is default boilerplate | 🟡 Mid |
| `redwood-mymind-clone-web` *(misnamed)* | Laravel 13 + Inertia/React — **not Redwood** | **Deprecated** — frozen backend experiment | 🔴 Abandoned |
| **This Expo app** | Expo 57 + RN + Drizzle/Turso | **Solid skeleton, early feature stage** — all infra wired, AI stubbed, no graph/platform cards | 🟡 ~35% of canonical |

---

## 1. `stussysenik/mymind-clone-web` — Canonical Product 🟢

**Live:** https://curate-your-own-network.stussysenik.com · Last pushed 2026-07-11 · 692 files

### Stack
Next.js 16.1.1 · React 19.2 · Supabase (PostgreSQL + auth) · Tailwind 4 · Pinecone (vectors) ·
HuggingFace Transformers (local AI) · Playwright/Cypress/Vitest · WebGPU shaders

### Frontend feature set (the bar to hit)
- **Home** — search bar, tag scroller, masonry card grid w/ shimmer skeletons, color-coded memory anchors
- **Platform-specific card renderers (10):** Amazon, Goodreads, Instagram, Letterboxd, Movie, Reddit, StoryGraph, Twitter, YouTube + generic. Each extracts platform metadata (rating, director, year, upvotes, duration…)
- **Card Detail Modal** (~120 KB, the richest component) — image carousel, inline tag add/edit, editable title+summary, personal notes (auto-save debounce), space assignment + create-space, re-analyze, archive/restore/delete, video player, swipe navigation, enrichment progress ETA
- **Spaces** — smart auto-sorting collections, grid + create flow
- **Archive / Trash** — with bulk actions (TrashBulkActions)
- **Serendipity** — resurface forgotten cards
- **Search** — NLP search, visual similarity, "see similar" (search-broker, embeddings, vector store)
- **Settings** — account, download, shields, notifications
- **AI enrichment pipeline** — classification, summarization, tag generation, color extraction, embeddings, Instagram scraping (Playwright), screenshot capture
- **WebGPU** — card glow, fluid gradient, particle effects (WGSL shaders)
- **PWA** — service worker, manifest, apple icon
- **Auth** — Supabase SSR + guest mode + auth-token sync
- **Tests** — vitest unit, Playwright mobile (safari/chrome) + mobile auth-persistence + link-extraction, Cypress mobile grid, NLP search, similar-cards, visual-similarity, Instagram live parity

### Data model
`Card` with rich `metadata` JSONB (summary, colors, images, objects, OCR, price, author, platform fields, enrichment timestamps). `Space`, tags, vector embeddings.

**This is the reference.** Every feature decision here traces back to this repo.

---

## 2. `stussysenik/redwoodjs-mymind-clone-web` — Migration Monorepo 🟡

**Last pushed:** 2026-07-07 · Language: SurrealQL (DB-primary repo) · Deployed during Supabase→Convex→SurrealDB migration

### Structure
Monorepo. Three frontends, **none talk to the DB directly** — all go through a shared `mymind-api` service (SurrealDB, Eden typed client, JWT auth).

| App | State |
|-----|-------|
| `apps/redwood-app` | **Real frontend** — Feed, MindCard, GraphView + GraphCanvas2D (force graph), SaveBar, MasonryGrid, NavBar, NeedsAttention, TypographicCard, CardDetail, useForceGraph (gsap animations). Has its own Supabase schema.sql fallback. |
| `apps/next-app` | **Default `create-next-app` boilerplate** — literally the "To get started, edit page.tsx" placeholder. Empty. |
| `apps/nuxt-app` | Exists (not deeply inspected) |

### Frontend state
The Redwood app has the core loop (save → feed → card detail → graph) and a working force-directed knowledge graph. It was deployed and functional. But it's a migration waypoint, not the product — thinner than the canonical Next.js app (no platform-specific cards, no WebGPU, no vector search UI, no PWA).

**Takeaway:** Good reference for the graph view + save-step-feedback UX. Ignore the Next app (empty).

---

## 3. `stussysenik/redwood-mymind-clone-web` — Misnamed / Deprecated 🔴

**Last pushed:** 2026-08-25 · **DEPRECATED** — frozen

Despite the name, this is **not RedwoodJS**. It's **Laravel 13 + Inertia.js + React 18 + Vite**, self-hosted on Hetzner/Coolify (BYOA — "Build Your Own Algorithm"). The README explicitly says: *"not the canonical product,"* Redwood/Next live only in git history, `openspec/` proposals are historical.

### Stack
Laravel 13 · Inertia 2 · React 18 · PostgreSQL + pgvector · NVIDIA NIM · UnoCSS + Tailwind · XState 5 · Three.js + Pixi.js · Docker + Coolify

**Verdict:** Abandoned backend-heavy experiment. The product line deliberately stayed lean on Next.js. **Do not port from here.** Historical interest only.

---

## 4. This Expo App — Current State 🟡

**Stack:** Expo 57 · React Native 0.86 · React 19.2 · expo-router · Drizzle ORM + Turso/libsql · XState 5 · Effect · NativeWind 4 · Zod

### What's built & working (the skeleton is solid)
| Area | Status |
|------|--------|
| **Data model** (Drizzle schema) | ✅ `items`, `spaces`, `links`, `itemSpaces` — full relational model w/ indexes, cascade deletes, timestamps |
| **DB client** | ✅ Turso/libsql via Drizzle, local.db fallback |
| **Store** | ✅ `useSyncExternalStore` external store, immutable snapshots, actions (setQuery, selectSpace, refresh, save, remove, toggle, addSpace) |
| **Save flow** | ✅ XState machine: idle → enriching → done/error, with retry/reset |
| **API layer** | ✅ typed REST client → local expo-router API routes (`/api/items`, `/api/spaces`) |
| **Services** | ✅ `ItemsService` (Effect, full CRUD + links + spaces), `EnrichmentService` (**stubbed**) |
| **Design system** | ✅ tokens (colors, spacing, radii, typography), reusable components (Button, Input, EmptyState, Screen…) |
| **Routes** | ✅ tabs (index, search, settings, spaces) + save modal, item detail reader, top-of-mind, serendipity |
| **Home feed** | ✅ top-of-mind strip, space pills, card list, FABs, empty state, pull-to-refresh |
| **Search** | ✅ keyword + type filtering |
| **Item detail** | ✅ reader view w/ hero image, tags, open URL |
| **IDs** | ✅ sortable, URL-safe (crockford-base32 + time prefix) |

### What's missing vs. canonical (the gap)
| Feature | Canonical | This app |
|---------|-----------|----------|
| AI enrichment (real LLM) | Live classification, summary, tags, color, embeddings | **Stubbed** — `enrich.ts` is a deterministic placeholder |
| Platform-specific card renderers | 10 (YouTube, Instagram, Amazon, Twitter, Reddit, Movie, Letterboxd, Goodreads, StoryGraph…) | ❌ None — single generic `Card` |
| Card detail modal richness | carousel, inline tag edit, editable title/summary, notes, space assign, re-analyze, video | ❌ Basic reader only |
| Knowledge graph view | Force-directed graph (in redwoodjs repo) | ❌ Not built |
| Vector / visual similarity search | Pinecone embeddings, "see similar" | ❌ Not built |
| Masonry grid | Responsive masonry w/ shimmer | ❌ Plain list |
| Tag scroller | Horizontal tag filter bar | ❌ Not built |
| Archive / Trash / Bulk actions | Full | ❌ Not built |
| Spaces (full) | Grid + create + auto-rules | Partial — schema has rules, UI is pills only |
| Auth (Supabase/guest) | SSR auth + guest mode | ❌ None |
| PWA / service worker | SW + manifest | ❌ Not applicable (native), but no offline |
| WebGPU effects | Glow/gradient/particle shaders | ❌ Not applicable (RN) |
| Instagram/social scraping | Playwright pipeline | ❌ Not built |
| Tests | vitest + Playwright + Cypress | ❌ None |
| Settings page | Account, download, shields, notifications | ❌ Placeholder |

### Architecture notes (good)
- Clean **UI/logic segregation**: components render + dispatch, `ItemsService` owns persistence, `EnrichService` owns AI. ✅
- **Effect** for orchestration, **XState** for save flow — proper state machine, not boolean spaghetti. ✅
- **Immutable store** via `useSyncExternalStore`. ✅
- API routes keep Drizzle server-side; client never touches the DB. ✅
- Schema is well-designed: `links` + `itemSpaces` mean the graph and spaces are modeled, just not surfaced in UI yet.

### Architecture notes (watch)
- `enrich.ts` stub returns deterministic fake data — the "hot-wire" comment is the right contract, but it's synchronous. Canonical enriches async with progress tracking.
- `globalThis._saveUrl` / `_saveText` hacks in `save.tsx` — works but not idiomatic RN; a ref or local state is cleaner.
- No error boundary / no loading states on many screens beyond the feed.

---

## Product Distance Summary

```
Canonical (Next.js)  ████████████████████████████████████████ 100%  (shipped, live)
Redwood monorepo     ████████████████████░░░░░░░░░░░░░░░░░░░░  ~40%  (deployed, partial)
This Expo app        ██████████████░░░░░░░░░░░░░░░░░░░░░░░░░  ~35%  (skeleton + core loop)
Laravel (deprecated) ██████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ~15%  (backend-only, frozen)
```

The Expo app has **all the infrastructure** (DB, store, services, routing, design system) and the **core save→feed→read loop**. The remaining work is almost entirely **feature surface area**: real AI enrichment, platform-specific cards, the graph, richer detail modal, archive/trash, and auth. The hard architectural decisions are already made and made well.

---

## Recommended Port Priority (Expo)

1. **Hot-wire `enrich.ts`** — real LLM call (LongCat/Anthropic proxy). Unlocks tags, summary, color, type. Everything downstream already works.
2. **Platform card renderers** — port the canonical type→component map (YouTube, Twitter, Instagram, Amazon, generic). Reuse the `metadata` pattern.
3. **Card detail modal** — tags inline-edit, notes, space assignment, archive/delete. The reader view is the start.
4. **Knowledge graph** — port from the redwoodjs repo's `GraphView`/`useForceGraph`; data model (`links`) already exists.
5. **Archive / Trash / bulk actions** — schema supports `isArchived`; just need UI.
6. **Auth** — expo-secure-store + a provider; guest mode first.
7. **Search upgrade** — vector/semantic when embeddings exist; type+tag+color filters now.
8. **Tests** — unit for services, component tests for cards.
