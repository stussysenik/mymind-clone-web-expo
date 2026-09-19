/**
 * @mymind/data — runtime wiring.
 *
 * The single seam the app configures at startup. Holds the live Drizzle DB handle and the
 * enrichment context (id generator). Everything in this package reads from here — so the app
 * controls the runtime without the data layer knowing where the DB came from.
 *
 * Default: a local libsql file (offline dev). The app swaps in Turso (embedded replica) at boot.
 */
import type { EnrichContext } from "@mymind/enrich";

// The Drizzle handle is intentionally loosely typed here — this package runs on both the client
// (expo) and could be imported by the sync worker. The concrete type comes from @mymind/db/turso.
// biome-ignore lint/suspicious/noExplicitAny: deliberate loose seam, narrowed by @mymind/db/turso
export type DbHandle = any;

let _db: DbHandle | null = null;
let _enrichCtx: EnrichContext = { newId: defaultNewId, geminiApiKey: () => "" };

export function setDb(db: DbHandle): void {
  _db = db;
}

export function getDb(): DbHandle {
  if (!_db) throw new Error("@mymind/data: no DB configured. Call setDb() at app startup.");
  return _db;
}

export function setEnrichContext(ctx: EnrichContext): void {
  _enrichCtx = ctx;
}

export function getEnrichContext(): EnrichContext {
  return _enrichCtx;
}

// Default sortable id (matches src/services/ids.ts).
let counter = Math.floor(Math.random() * 0xffff);
function defaultNewId(prefix = ""): string {
  const time = Date.now().toString(36);
  counter = (counter + 1) % 0xffff;
  const c = counter.toString(36).padStart(3, "0");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}${time}-${c}${rand}`;
}
