/**
 * @mymind/db/turso — on-device migration runner.
 *
 * drizzle-orm's libsql migrator reads SQL files off disk, which doesn't work on Expo (no fs at
 * runtime). So we bundle the generated SQL as a string and apply it statement-by-statement here.
 *
 * Idempotent: every statement is CREATE TABLE/INDEX — running migrate() on an already-migrated DB
 * would fail, so we guard with a `schema_migrations` tracking table and skip applied statements.
 *
 * The app calls this once at startup, after `setDb()`:
 *   import { migrate } from "@mymind/db/turso";
 *   await migrate(db);
 */
import type { DbHandle } from "./index";
import { MIGRATION_SQL } from "./migrations";

const TRACKING_TABLE = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  idx integer PRIMARY KEY,
  applied_at integer DEFAULT (unixepoch() * 1000) NOT NULL
);
`;

/** Split the bundled SQL into individual statements at drizzle-kit's breakpoint markers. */
function splitStatements(sql: string): string[] {
  return sql
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Apply the bundled migration to the given handle. Safe to call every startup — already-applied
 * statements are skipped via the tracking table.
 */
export async function migrate(db: DbHandle): Promise<void> {
  // Drizzle's libsql driver exposes `$client` (the raw Client) for direct SQL.
  const client = (
    db as unknown as {
      $client: { execute: (q: { sql: string; args: unknown[] }) => Promise<unknown> };
    }
  ).$client;

  await client.execute({ sql: TRACKING_TABLE, args: [] });

  const applied = new Set<number>();
  const rows = (await client.execute({
    sql: "SELECT idx FROM schema_migrations",
    args: [],
  })) as { rows: Array<{ idx: number }> };
  for (const r of rows.rows) applied.add(r.idx);

  const statements = splitStatements(MIGRATION_SQL);
  for (let i = 0; i < statements.length; i++) {
    if (applied.has(i)) continue;
    await client.execute({ sql: statements[i], args: [] });
    await client.execute({
      sql: "INSERT INTO schema_migrations (idx) VALUES (?)",
      args: [i],
    });
  }
}
