import { setDb, setEnrichContext } from "@mymind/data";
/**
 * App boot wiring — the single place that ties the @mymind/* packages together.
 *
 * The Expo app imports ONLY @mymind/core (types) + @mymind/data (facade). This module is the one
 * exception where we also touch @mymind/db/turso (to build the handle) and @mymind/enrich (to
 * register the live Gemini provider). It runs once at startup, before the first render.
 *
 * Data flow:
 *   createDb() → migrate() → setDb()        Turso handle is live and schema is current
 *   configureEnrich(geminiProvider, ctx)     Gemini is the live provider; stub is the offline default
 *
 * Everything is client-side → the app is a static SPA Vercel hosts directly. No server required.
 */
import { type DbHandle, createDb, migrate } from "@mymind/db/turso";
import { configureEnrich, geminiProvider } from "@mymind/enrich";

let _booted = false;
let _db: DbHandle | null = null;

/** Stable, URL-safe unique id (crockford-style + time prefix). Shared across the app. */
export function newId(prefix = ""): string {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}${time}-${rand}`;
}

/**
 * Boot the data layer. Idempotent — safe to call multiple times. Returns the DB handle.
 *
 * The Gemini key is read from EXPO_PUBLIC_GEMINI_KEY (inlined at build). When absent, enrichment
 * falls back to the deterministic stub so the app stays fully functional offline.
 */
export async function boot(): Promise<DbHandle> {
  if (_booted && _db) return _db;

  const db = createDb();
  await migrate(db);
  setDb(db);
  _db = db;

  // Enrichment context: id generator + (optional) Gemini key.
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_KEY ?? "";
  setEnrichContext({ newId, geminiApiKey: () => apiKey });
  if (apiKey) {
    configureEnrich(geminiProvider, { newId, geminiApiKey: () => apiKey });
  }

  _booted = true;
  return db;
}

export function getBootDb(): DbHandle | null {
  return _db;
}
