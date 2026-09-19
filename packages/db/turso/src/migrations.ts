/**
 * @mymind/db/turso — bundled migration SQL.
 *
 * drizzle-kit can't run on-device (Expo/React Native has no fs access to the drizzle/ folder), so
 * the generated SQL is bundled here as a string constant and applied statement-by-statement at
 * startup by `migrate()`. This is the canonical `0000_tidy_the_anarchist` migration, regenerated
 * via `pnpm db:generate` whenever @mymind/core's schema changes.
 *
 * Statement boundaries are the `--> statement-breakpoint` markers drizzle-kit emits — we split on
 * them so each DDL runs in its own `db.run()`.
 */
export const MIGRATION_SQL = `
CREATE TABLE \`item_spaces\` (
	\`item_id\` text NOT NULL,
	\`space_id\` text NOT NULL,
	FOREIGN KEY (\`item_id\`) REFERENCES \`items\`(\`id\`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (\`space_id\`) REFERENCES \`spaces\`(\`id\`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX \`item_spaces_pk\` ON \`item_spaces\` (\`item_id\`,\`space_id\`);
--> statement-breakpoint
CREATE TABLE \`items\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`type\` text DEFAULT 'article' NOT NULL,
	\`title\` text NOT NULL,
	\`url\` text,
	\`text\` text,
	\`excerpt\` text,
	\`image_url\` text,
	\`summary\` text,
	\`tags\` text DEFAULT '[]' NOT NULL,
	\`color\` text,
	\`domain\` text,
	\`is_read\` integer DEFAULT false NOT NULL,
	\`is_favorite\` integer DEFAULT false NOT NULL,
	\`is_archived\` integer DEFAULT false NOT NULL,
	\`is_top_of_mind\` integer DEFAULT false NOT NULL,
	\`enrichment_status\` text DEFAULT 'pending' NOT NULL,
	\`created_at\` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	\`updated_at\` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX \`items_created_idx\` ON \`items\` (\`created_at\`);
--> statement-breakpoint
CREATE INDEX \`items_type_idx\` ON \`items\` (\`type\`);
--> statement-breakpoint
CREATE TABLE \`links\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`source_id\` text NOT NULL,
	\`target_id\` text NOT NULL,
	\`note\` text,
	\`created_at\` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (\`source_id\`) REFERENCES \`items\`(\`id\`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (\`target_id\`) REFERENCES \`items\`(\`id\`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX \`links_pair_idx\` ON \`links\` (\`source_id\`,\`target_id\`);
--> statement-breakpoint
CREATE TABLE \`spaces\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`name\` text NOT NULL,
	\`icon\` text DEFAULT '✨' NOT NULL,
	\`color\` text,
	\`rules\` text DEFAULT '[]' NOT NULL,
	\`sort_order\` integer DEFAULT 0 NOT NULL,
	\`created_at\` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
`;
