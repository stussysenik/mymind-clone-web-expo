import type { ItemType } from "../db/schema";

// ── AI enrichment result ─────────────────────────────────────────
// This is what the LLM (or stub) returns. Hot-wire the real call
// in src/services/enrich.ts → enrichItem().
export interface EnrichmentResult {
  type: ItemType;
  title: string;
  excerpt?: string;
  summary: string;
  tags: string[];
  color: string; // hex, used as a visual memory anchor
  imageUrl?: string;
  domain?: string;
}

// ── Save intents (what the user can throw at the app) ────────────
export type SaveInput =
  | { kind: "url"; url: string; note?: string }
  | { kind: "text"; text: string; title?: string }
  | { kind: "image"; imageUrl: string; note?: string };

// ── Search query (associative: keyword, color, type, domain) ─────
export interface SearchQuery {
  q?: string;
  type?: ItemType;
  color?: string;
  domain?: string;
  tags?: string[];
  spaceId?: string;
}
