/**
 * @mymind/core — Drizzle schema blueprint.
 *
 * Single source of truth for the relational shape. The Turso package (@mymind/db/turso) is the
 * runtime home for migrations and queries; this copy is the shared type blueprint so that
 * @mymind/data and @mymind/core can import item/space/link types without pulling a DB driver.
 *
 * Rule: this file has NO side effects, NO client instantiation, NO queries. Tables + inferred types only.
 */
import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// ── Content types mymind recognizes ──────────────────────────────
export const ITEM_TYPES = [
  "article",
  "product",
  "book",
  "recipe",
  "image",
  "video",
  "note",
  "podcast",
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

// ── Core: a saved item (bookmark) ────────────────────────────────
export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    type: text("type").$type<ItemType>().notNull().default("article"),
    title: text("title").notNull(),
    url: text("url"),
    text: text("text"),
    excerpt: text("excerpt"),
    imageUrl: text("image_url"),
    // AI enrichment (populated async; nullable until enrichment runs)
    summary: text("summary"),
    // stored as JSON string of string[]
    tags: text("tags").notNull().default("[]"),
    color: text("color"),
    domain: text("domain"),
    // reading / interaction state
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
    isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
    isTopOfMind: integer("is_top_of_mind", { mode: "boolean" }).notNull().default(false),
    enrichmentStatus: text("enrichment_status")
      .$type<"pending" | "done" | "error">()
      .notNull()
      .default("pending"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => ({
    createdIdx: index("items_created_idx").on(t.createdAt),
    typeIdx: index("items_type_idx").on(t.type),
  }),
);

// ── Smart Spaces (auto-sorting collections) ──────────────────────
export const spaces = sqliteTable("spaces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("✨"),
  color: text("color"),
  // a space auto-filters items by these tag/type rules (JSON)
  rules: text("rules").notNull().default("[]"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

// ── Bidirectional links between items (knowledge graph) ──────────
export const links = sqliteTable(
  "links",
  {
    id: text("id").primaryKey(),
    sourceId: text("source_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    targetId: text("target_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    note: text("note"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => ({
    pairIdx: index("links_pair_idx").on(t.sourceId, t.targetId),
  }),
);

// ── Item ↔ Space membership ──────────────────────────────────────
export const itemSpaces = sqliteTable("item_spaces", {
  itemId: text("item_id")
    .notNull()
    .references(() => items.id, { onDelete: "cascade" }),
  spaceId: text("space_id")
    .notNull()
    .references(() => spaces.id, { onDelete: "cascade" }),
});

// ── Inferred types (single source) ───────────────────────────────
export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;
export type Space = typeof spaces.$inferSelect;
export type NewSpace = typeof spaces.$inferInsert;
export type Link = typeof links.$inferSelect;
