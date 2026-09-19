# Spec: Core Domain Types (`@mymind/core`)

> Innermost ring. Zero I/O, zero store dependencies. Every other package imports from here.

## Requirements

### R1: THE package SHALL define the canonical `Card`, `Space`, `Link`, `CardType` types
- **WHEN** any package or app needs the shape of a card
- **THEN** it imports from `@mymind/core` — never defines its own

### R2: THE types SHALL be the Drizzle schema's `inferSelect`/`inferInsert` truth
- **WHEN** `@mymind/db/turso` defines the Drizzle tables
- **THEN** the exported `Card`/`Space`/`Link` types in `@mymind/core` match them exactly (shared single source)

### R3: `CardType` SHALL be the union of recognized content types
- article, image, note, product, book, video, audio, social, movie, website, recipe, podcast

### R4: THE package SHALL define the enrichment contract types
- `EnrichmentResult` (type, title, excerpt, summary, tags, color, imageUrl, domain)
- `SaveInput` (url | text | image)
- `SearchQuery` (q, type, color, domain, tags, spaceId)

### R5: THE package SHALL define `DataService` as an interface (not implementation)
- `save(input): Promise<Card>`
- `list(query): Promise<Card[]>`
- `get(id): Promise<Card | undefined>`
- `remove(id): Promise<void>`
- `toggle(id, action): Promise<Card>`
- `similar(id): Promise<Card[]>`
- `spaces: { list(), create(name, icon) }`
- `stats(): Promise<CorpusStats>`
- **THEN** the app depends only on this interface; the implementation lives in `@mymind/data`

### R6: THE package SHALL have zero runtime dependencies
- **WHEN** `@mymind/core` is imported
- **THEN** it pulls in no store driver, no UI lib, no I/O — types and pure functions only
