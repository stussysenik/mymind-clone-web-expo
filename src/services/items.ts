import { and, desc, eq, like, or } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { db } from "../db/client";
import { itemSpaces, items, links, spaces } from "../db/schema";
import type { Item, NewItem, Space } from "../db/schema";
import type { EnrichmentResult, SaveInput, SearchQuery } from "../domain/types";
import { EnrichServiceLive, EnrichServiceTag } from "./enrich";
import { newId } from "./ids";

// ═══════════════════════════════════════════════════════════════════
// Items Service — all persistence + AI enrichment orchestration.
// Runs server-side (API routes). Client never touches Drizzle.
//
// Turso/libsql is async, so every DB call is wrapped in tryPromise.
// ═══════════════════════════════════════════════════════════════════

export interface ItemsService {
  readonly save: (input: SaveInput) => Effect.Effect<Item, never>;
  readonly list: (q: SearchQuery) => Effect.Effect<Item[], never>;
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
  readonly getLinks: (id: string) => Effect.Effect<Item[], never>;
  readonly listSpaces: () => Effect.Effect<Space[], never>;
  readonly createSpace: (name: string, icon?: string) => Effect.Effect<Space, never>;
}

export const ItemsServiceTag = Effect.Tag("ItemsService")<ItemsService, ItemsService>();

function toItem(row: typeof items.$inferSelect): Item {
  return row as Item;
}

// Wrap an async Drizzle op in an Effect (Turso is async).
// Errors become never (die) so the service interface stays total.
const q = <T>(p: Promise<T>): Effect.Effect<T, never> =>
  Effect.tryPromise({
    try: () => p,
    catch: (e) => new Error(String(e)),
  }).pipe(Effect.orDie);

const writeEnrichment = (id: string, e: EnrichmentResult, input: SaveInput) =>
  q(
    db
      .update(items)
      .set({
        type: e.type,
        title: e.title,
        excerpt: e.excerpt,
        summary: e.summary,
        tags: JSON.stringify(e.tags),
        color: e.color,
        imageUrl: e.imageUrl ?? (input.kind === "image" ? input.imageUrl : null),
        domain: e.domain ?? null,
        enrichmentStatus: "done",
        updatedAt: new Date(),
      })
      .where(eq(items.id, id))
      .run() as unknown as Promise<void>,
  );

export const ItemsServiceLive = Layer.effect(
  ItemsServiceTag,
  Effect.gen(function* () {
    const enrich = yield* EnrichServiceTag;

    const save = (input: SaveInput) =>
      Effect.gen(function* () {
        const id = newId();
        const now = new Date();
        // Every field explicit — never let `undefined` leak into the
        // libsql driver, which binds positionally and corrupts the row.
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
        yield* q(db.insert(items).values(seed).run() as unknown as Promise<void>);

        // Enrich synchronously (stub). Hot-wire: make this async + poll.
        const result = yield* enrich.enrich(input);
        yield* writeEnrichment(id, result, input);

        const inserted = yield* q(
          db.select().from(items).where(eq(items.id, id)).limit(1).all() as unknown as Promise<
            (typeof items.$inferSelect)[]
          >,
        );
        return toItem(inserted[0]);
      });

    const buildWhere = (q: SearchQuery) => {
      const conds: ReturnType<typeof eq>[] = [];
      if (q.q) {
        const lik = `%${q.q}%`;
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
      if (q.type) conds.push(eq(items.type, q.type));
      if (q.color) conds.push(eq(items.color, q.color));
      if (q.domain) conds.push(eq(items.domain, q.domain));
      conds.push(eq(items.isArchived, false));
      return and(...conds);
    };

    const list = (query: SearchQuery) =>
      Effect.gen(function* () {
        if (query.spaceId) {
          const rows = yield* q(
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
          db.select().from(items).where(eq(items.id, id)).limit(1).all() as unknown as Promise<
            (typeof items.$inferSelect)[]
          >,
        );
        return rows[0] ? toItem(rows[0]) : undefined;
      });

    const remove = (id: string) =>
      q(db.delete(items).where(eq(items.id, id)).run() as unknown as Promise<void>);

    const toggle = (field: "isFavorite" | "isRead" | "isTopOfMind") => (id: string) =>
      Effect.gen(function* () {
        const cur: Item | undefined = yield* get(id);
        if (!cur) throw new Error("item not found");
        const next = !cur[field];
        yield* q(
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
        db
          .insert(links)
          .values({ id: newId(), sourceId, targetId, note: note ?? null })
          .run() as unknown as Promise<void>,
      );

    const getLinks = (id: string) =>
      Effect.gen(function* () {
        const rows = yield* q(
          db
            .select()
            .from(links)
            .innerJoin(items, or(eq(links.targetId, items.id), eq(links.sourceId, items.id)))
            .where(or(eq(links.sourceId, id), eq(links.targetId, id)))
            .all() as unknown as Promise<{ items: typeof items.$inferSelect }[]>,
        );
        return rows.filter((r) => r.items.id !== id).map((r) => toItem(r.items));
      });

    const listSpaces = () =>
      q(db.select().from(spaces).orderBy(spaces.sortOrder).all() as unknown as Promise<Space[]>);

    const createSpace = (name: string, icon = "✨") =>
      Effect.gen(function* () {
        const all = yield* q(db.select().from(spaces).all() as unknown as Promise<Space[]>);
        const space = {
          id: newId(),
          name,
          icon,
          color: null as string | null,
          rules: "[]",
          sortOrder: all.length,
          createdAt: new Date(),
        };
        yield* q(db.insert(spaces).values(space).run() as unknown as Promise<void>);
        return space;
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
    });
  }),
);

// Combined live layer — provides both Enrich + Items services.
export const AppLiveLayer = Layer.provideMerge(ItemsServiceLive, EnrichServiceLive);
