/**
 * @mymind/core — domain types and enrichment/save contracts.
 *
 * These are the shapes that cross the store boundary. Defined here (not in any store package) so
 * the @mymind/data facade and the UI agree on a contract no single store owns.
 */
import type { ItemType } from "./schema";

// ── AI enrichment result ─────────────────────────────────────────
// What the LLM (or stub) returns. The real Gemini call lives in @mymind/enrich; this is its contract.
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

// ── Corpus analytics (served by DuckDB; may degrade to a local count) ──
export interface CorpusStats {
  total: number;
  byType: Record<ItemType, number>;
  topTags: { tag: string; count: number }[];
  colorDistribution: { color: string; count: number }[];
  enriched: number;
  pending: number;
}
