/**
 * @mymind/core — the DataService interface.
 *
 * This is the ONLY data contract the app depends on. The implementation lives in @mymind/data
 * (in-process Effect services + remote fan-out). Swap the implementation — change @mymind/data —
 * and the UI never moves.
 *
 * Reads are routed by latency/offline need (see proposal §4):
 *   - Feed/spaces/CRUD/search → Turso local embedded replica (offline)
 *   - similar()             → SurrealDB HNSW vector index (remote; degrades to [] offline)
 *   - stats()               → DuckDB parquet-over-R2 (remote; degrades to local count offline)
 */
import type { Item, Link, Space } from "./schema";
import type { CorpusStats, SaveInput, SearchQuery } from "./types";

export interface DataService {
  /** Save a card: enrich via Gemini, persist to Turso, return the stored card. */
  save(input: SaveInput): Promise<Item>;

  /** List cards by associative query (keyword / type / color / domain / space). */
  query(q?: SearchQuery): Promise<Item[]>;

  /** Get one card by id. */
  get(id: string): Promise<Item | undefined>;

  /** Soft-delete a card. */
  remove(id: string): Promise<void>;

  /** Toggle favorite / read / top-of-mind. */
  toggle(id: string, action: "favorite" | "read" | "topOfMind"): Promise<Item>;

  /** Knowledge-graph neighbors (SurrealDB). Degrades to [] when remote is unreachable. */
  similar(id: string, limit?: number): Promise<Item[]>;

  /** Bidirectional links for a card (local Turso; graph edges). */
  links(id: string): Promise<Link[]>;

  spaces: {
    list(): Promise<Space[]>;
    create(name: string, icon?: string): Promise<Space>;
    remove(id: string): Promise<void>;
  };

  /** Corpus analytics (DuckDB). Degrades to a local count when remote is unreachable. */
  stats(): Promise<CorpusStats>;

  /** First-run recovery: number of cards still importing, or null when idle/done. */
  importProgress(): Promise<{ done: number; total: number } | null>;
}
