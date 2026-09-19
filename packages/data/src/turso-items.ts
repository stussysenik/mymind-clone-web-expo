import type {
  EnrichmentResult,
  Item,
  Link,
  NewItem,
  SaveInput,
  SearchQuery,
  Space,
} from "@mymind/core";
import { itemSpaces, items, links, spaces } from "@mymind/core";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
/**
 * @mymind/data — Turso-backed items service (Effect).
 *
 * Port of the existing src/services/items.ts into the @mymind/data facade. All persistence lives
 * here; the app never imports Drizzle directly. Turso is async, so every DB op is wrapped in
 * tryPromise; errors become `never` (die) so the service interface stays total.
 *
 * Writes go ONLY here (Turso is the source of truth). The Inngest worker reads from Turso to fan
 * out to SurrealDB + R2 — this module never calls them.
 */
import { Effect, Layer } from "effect";
import { getDb, getEnrichContext } from "./runtime";

// ── internal query helper ─────────────────────────────────────────
function q<T>(label: string, p: Promise<T>): Effect.Effect<T, never> {
  return Effect.tryPromise({
    try: () => p,
    catch: (e) => new Error(`${label}: ${e}`),
  }).pipe(Effect.orDie);
}

const toItem = (row: typeof items.$inferSelect): Item => row as Item;

// ── public functions (used by the DataService facade) ─────────────

/** Persist an enriched card. Called by the save machine's persist actor. */
export async function persistCard(result: EnrichmentResult, input: SaveInput): Promise<Item> {
  const db = getDb();
  const id = getEnrichContext().newId();
  const now = new Date();

  const seed: NewItem = {
    id,
    type: result.type,
    title: result.title,
    url: input.kind === "url" ? input.url : null,
    text: input.kind === "text" ? input.text : null,
    excerpt: result.excerpt ?? null,
    imageUrl: result.imageUrl ?? (input.kind === "image" ? input.imageUrl : null),
    summary: result.summary,
    tags: JSON.stringify(result.tags),
    color: result.color,
    domain: result.domain ?? null,
    isRead: false,
    isFavorite: false,
    isArchived: false,
    isTopOfMind: false,
    enrichmentStatus: "done",
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(items).values(seed).run();
  const [inserted] = await db.select().from(items).where(eq(items.id, id)).limit(1).all();
  return toItem(inserted);
}

// ── Effect service (for full DataService implementation) ──────────

export interface ItemsService {
  readonly save: (input: SaveInput) => Effect.Effect<Item, never>;
  readonly list: (query: SearchQuery) => Effect.Effect<Item[], never>;
  readonly get: (id: string) => Effect.Effect<Item | undefined, never>;
  readonly remove: (id: string) => Effect.Effect<void, never>;
  readonly toggleFavorite: (id: string) => Effect.Effect<Item, never>;
  readonly toggleRead: (id: string) => Effect.Effect<Item, never>;
  readonly toggleTopOfMind: (id: string) => Effect.Effect<Item, never>;
  readonly addLink: (
    sourceId: string,
    targetId: string,
    note?: string,
  ) => Effect.Effect<void, never>;
  readonly getLinks: (id: string) => Effect.Effect<Link[], never>;
  readonly listSpaces: () => Effect.Effect<Space[], never>;
  readonly createSpace: (name: string, icon?: string) => Effect.Effect<Space, never>;
  readonly countAll: () => Effect.Effect<number, never>;
}

export class ItemsServiceTag extends Effect.Tag("@mymind/data/ItemsService")<
  ItemsServiceTag,
  ItemsService
>() {}

const buildWhere = (query: SearchQuery) => {
  const conds: ReturnType<typeof eq>[] = [];
  if (query.q) {
    const lik = `%${query.q}%`;
    conds.push(
      or(
        like(items.title, lik)!,
        like(items.summary, lik)!,
        like(items.text, lik)!,
        like(items.tags, lik)!,
        like(items.domain, lik)!,
      )!,
    );
  }
  if (query.type) conds.push(eq(items.type, query.type));
  if (query.color) conds.push(eq(items.color, query.color));
  if (query.domain) conds.push(eq(items.domain, query.domain));
  conds.push(eq(items.isArchived, false));
  return and(...conds);
};

export const ItemsServiceLive = Layer.effect(
  ItemsServiceTag,
  Effect.gen(function* () {
    const db = yield* Effect.tryPromise({
      try: () => Promise.resolve(getDb()),
      catch: (e) => new Error(String(e)),
    });
    const enrichCtx = getEnrichContext();

    const save = (input: SaveInput) =>
      Effect.gen(function* () {
        const { enrich } = yield* Effect.tryPromise({
          try: () => import("@mymind/enrich").then((m) => ({ enrich: m.enrich })),
          catch: (e) => new Error(String(e)),
        }).pipe(Effect.orDie);
        const id = enrichCtx.newId();
        const now = new Date();
        const seed: NewItem = {
          id,
          type: "article",
          title:
            input.kind === "text"
              ? (input.title ?? input.text.slice(0, 40))
              : input.kind === "url"
                ? input.url
                : "Image",
          url: input.kind === "url" ? input.url : null,
          text: input.kind === "text" ? input.text : null,
          excerpt: null,
          imageUrl: input.kind === "image" ? input.imageUrl : null,
          summary: null,
          tags: "[]",
          color: null,
          domain: null,
          isRead: false,
          isFavorite: false,
          isArchived: false,
          isTopOfMind: false,
          enrichmentStatus: "pending",
          createdAt: now,
          updatedAt: now,
        };
        yield* q("insert", db.insert(items).values(seed).run() as unknown as Promise<void>);
        const result = yield* Effect.tryPromise({
          try: () => enrich(input),
          catch: (e) => new Error(String(e)),
        }).pipe(Effect.orDie);
        yield* q(
          "writeEnrichment",
          db
            .update(items)
            .set({
              type: result.type,
              title: result.title,
              excerpt: result.excerpt ?? null,
              summary: result.summary,
              tags: JSON.stringify(result.tags),
              color: result.color,
              imageUrl: result.imageUrl ?? (input.kind === "image" ? input.imageUrl : null),
              domain: result.domain ?? null,
              enrichmentStatus: "done",
              updatedAt: new Date(),
            })
            .where(eq(items.id, id))
            .run() as unknown as Promise<void>,
        );
        const inserted = yield* q(
          "selectInserted",
          db.select().from(items).where(eq(items.id, id)).limit(1).all() as unknown as Promise<
            (typeof items.$inferSelect)[]
          >,
        );
        return toItem(inserted[0]);
      });

    const list = (query: SearchQuery) =>
      Effect.gen(function* () {
        if (query.spaceId) {
          const rows = yield* q(
            "listBySpace",
            db
              .select()
              .from(items)
              .innerJoin(itemSpaces, eq(items.id, itemSpaces.itemId))
              .where(and(eq(itemSpaces.spaceId, query.spaceId), eq(items.isArchived, false)))
              .orderBy(desc(items.createdAt))
              .all() as unknown as Promise<{ items: typeof items.$inferSelect }[]>,
          );
          return rows.map((r) => toItem(r.items));
        }
        const rows = yield* q(
          "listWhere",
          db
            .select()
            .from(items)
            .where(buildWhere(query))
            .orderBy(desc(items.createdAt))
            .all() as unknown as Promise<(typeof items.$inferSelect)[]>,
        );
        return rows.map(toItem);
      });

    const get = (id: string) =>
      Effect.gen(function* () {
        const rows = yield* q(
          "get",
          db.select().from(items).where(eq(items.id, id)).limit(1).all() as unknown as Promise<
            (typeof items.$inferSelect)[]
          >,
        );
        return rows[0] ? toItem(rows[0]) : undefined;
      });

    const remove = (id: string) =>
      q("delete", db.delete(items).where(eq(items.id, id)).run() as unknown as Promise<void>);

    const toggle = (field: "isFavorite" | "isRead" | "isTopOfMind") => (id: string) =>
      Effect.gen(function* () {
        const cur = yield* get(id);
        if (!cur) throw new Error("item not found");
        const next = !cur[field];
        yield* q(
          "toggle",
          db
            .update(items)
            .set({ [field]: next, updatedAt: new Date() } as Partial<typeof items.$inferInsert>)
            .where(eq(items.id, id))
            .run() as unknown as Promise<void>,
        );
        const updated = yield* get(id);
        return updated!;
      });

    const addLink = (sourceId: string, targetId: string, note?: string) =>
      q(
        "insertLink",
        db
          .insert(links)
          .values({ id: enrichCtx.newId(), sourceId, targetId, note: note ?? null })
          .run() as unknown as Promise<void>,
      );

    const getLinks = (id: string) =>
      q(
        "getLinks",
        db
          .select()
          .from(links)
          .where(or(eq(links.sourceId, id), eq(links.targetId, id)))
          .all() as unknown as Promise<Link[]>,
      );

    const listSpaces = () =>
      q(
        "listSpaces",
        db.select().from(spaces).orderBy(spaces.sortOrder).all() as unknown as Promise<Space[]>,
      );

    const createSpace = (name: string, icon = "✨") =>
      Effect.gen(function* () {
        const all = yield* q(
          "allSpaces",
          db.select().from(spaces).all() as unknown as Promise<Space[]>,
        );
        const space: Space = {
          id: enrichCtx.newId(),
          name,
          icon,
          color: null,
          rules: "[]",
          sortOrder: all.length,
          createdAt: new Date(),
        };
        yield* q("insertSpace", db.insert(spaces).values(space).run() as unknown as Promise<void>);
        return space;
      });

    const countAll = () =>
      Effect.gen(function* () {
        const rows = yield* q(
          "count",
          db.select({ c: sql<number>`count(*)` }).from(items).all() as unknown as Promise<
            { c: number }[]
          >,
        );
        return rows[0]?.c ?? 0;
      });

    return ItemsServiceTag.of({
      save,
      list,
      get,
      remove,
      toggleFavorite: toggle("isFavorite"),
      toggleRead: toggle("isRead"),
      toggleTopOfMind: toggle("isTopOfMind"),
      addLink,
      getLinks,
      listSpaces,
      createSpace,
      countAll,
    });
  }),
);
