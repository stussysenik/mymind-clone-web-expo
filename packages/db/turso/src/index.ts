/**
 * @mymind/db/turso — the concrete Turso runtime.
 *
 * This is the ONLY package that constructs a Drizzle handle. Everything downstream (@mymind/data)
 * depends on the loose `DbHandle` seam — except here, where the seam is narrowed to the real typed
 * libsql + Drizzle type. The app calls `createDb()` once at boot and hands the handle to
 * `@mymind/data`'s `setDb()`.
 *
 * Three modes, one factory:
 *   - local file  : url = "file:./local.db"            (offline dev / first run)
 *   - remote      : url = turso url + authToken        (live server sync)
 *   - embedded    : url = file replica + syncUrl       (offline-first w/ periodic sync)
 */
import { type Client, type Config, createClient } from "@libsql/client";
import { itemSpaces, items, links, spaces } from "@mymind/core";
import { type LibSQLDatabase, drizzle } from "drizzle-orm/libsql";

// The schema object Drizzle wants. Re-assembled from @mymind/core (the type blueprint) so there is
// a single source of truth for table definitions.
const schema = { items, spaces, links, itemSpaces };

/** The concrete database handle. This is what @mymind/data's loose seam narrows to. */
export type DbHandle = LibSQLDatabase<typeof schema>;

export interface CreateDbOptions {
  /** libsql connection string. Defaults to a local file (offline dev). */
  url?: string;
  /** Turso auth token (remote mode). */
  authToken?: string;
  /** Embedded-replica sync URL (offline-first mode). */
  syncUrl?: string;
  /** Sync interval in seconds (embedded-replica mode). */
  syncIntervalSec?: number;
  /** Encryption key for the local replica file. */
  encryptionKey?: string;
}

/**
 * Build a configured libsql client. No env access here — this package ships to Expo (no
 * process.env / @types/node at runtime). The app reads its config however it wants
 * (expo-constants, babel plugin, hardcoded) and passes explicit options. A zero-arg call falls back
 * to a local file so offline dev / first run works with no configuration at all.
 */
export function createLibsqlClient(opts: CreateDbOptions = {}): Client {
  const url = opts.url ?? "file:./local.db";
  const base: Config = { url };
  if (opts.authToken) base.authToken = opts.authToken;
  if (opts.syncUrl) base.syncUrl = opts.syncUrl;
  if (opts.syncIntervalSec) base.syncInterval = opts.syncIntervalSec;
  if (opts.encryptionKey) base.encryptionKey = opts.encryptionKey;
  return createClient(base);
}

/**
 * Create a fully-typed Drizzle handle over libsql. This is the single entry point the app uses.
 *
 *   import { createDb } from "@mymind/db/turso";
 *   import { setDb } from "@mymind/data";
 *   setDb(createDb()); // local file by default; pass opts for Turso/embedded.
 */
export function createDb(opts: CreateDbOptions = {}): DbHandle {
  const client = createLibsqlClient(opts);
  return drizzle(client, { schema });
}

/** Sync an embedded replica with the remote. No-op for pure-local/remote modes. */
export async function syncDb(db: DbHandle): Promise<void> {
  // drizzle's libsql driver exposes the underlying client; sync if it exists.
  const client = (db as unknown as { $client: Client }).$client;
  if (typeof (client as unknown as { sync?: () => Promise<void> }).sync === "function") {
    await (client as unknown as { sync: () => Promise<unknown> }).sync();
  }
}

export { migrate } from "./migrate";
export { schema };
export type { Client };
