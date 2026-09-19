# MyMind Clone — Web & Mobile

A high-fidelity MyMind clone built with Expo 57, React Native, and TypeScript. "Remember everything. Organize nothing."

## Features

- **Visual card feed** — color-coded memory anchors, type glyphs, excerpts, tags
- **Smart Spaces** — auto-sorting collections with custom icons
- **Associative search** — keyword, type, color, domain filtering
- **Top of Mind** — pin shifting priorities
- **Serendipity** — resurface forgotten items
- **Reader view** — distraction-free item detail
- **AI enrichment** — auto-tagging, summarization, color assignment (stubbed, ready for LLM hot-wire)
- **Design system** — tokens-based dark "private oasis" theme
- **Cross-platform** — iOS, Android, Web

## Tech Stack

- **Expo 57** + React Native 0.86 + React 19
- **expo-router** — file-based routing with tabs
- **Drizzle ORM** + libsql/Turso — type-safe database
- **Effect** — functional service layer
- **XState** — save flow state machine
- **TypeScript** — strict mode

## Getting Started

```bash
npm install
npm start
```

## Project Structure

```
app/                    # Expo Router screens
  (tabs)/               # Tab navigator (mind, spaces, search, settings)
  item/[id].tsx         # Item reader (modal)
  save.tsx              # Save flow (modal)
  top-of-mind.tsx       # Pinned priorities
  serendipity.tsx       # Resurface forgotten things
src/
  design/               # Design system
    tokens.ts           # Colors, spacing, typography, radii, shadows
    components.tsx      # Button, Input, Sheet, EmptyState, etc.
  domain/               # Types, state machines
  services/             # Items, enrichment, IDs
  db/                   # Drizzle schema + client
  client/               # Store + API
  components/           # Card, TagPill, TypeIcon
```

## API

| Method | Route              | Description          |
|--------|--------------------|----------------------|
| GET    | /api/items         | List items (filter)  |
| POST   | /api/items         | Save item            |
| GET    | /api/items/:id     | Get item             |
| DELETE | /api/items/:id     | Delete item          |
| PATCH  | /api/items/:id     | Toggle favourite/read/topOfMind |
| GET    | /api/spaces        | List spaces          |
| POST   | /api/spaces        | Create space         |

## License

MIT
