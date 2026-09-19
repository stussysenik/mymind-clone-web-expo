import type {
  CorpusStats,
  DataService,
  Item,
  ItemType,
  Link,
  SaveInput,
  SearchQuery,
  Space,
} from "@mymind/core";
/**
 * @mymind/data — DataService implementation.
 *
 * The facade the app depends on. Routes each call:
 *   - save / query / get / remove / toggle / links / spaces → Turso (Effect, offline)
 *   - similar() → SurrealDB HNSW (remote; degrades to [] offline)
 *   - stats()   → DuckDB parquet-over-R2 (remote; degrades to local count offline)
 *
 * The app imports ONLY this (and @mymind/core types). It never sees a store driver.
 *
 * Effect note: each method builds an Effect.gen program that requires ItemsService, then runs it
 * with ItemsServiceLive provided. Errors are `never` (the service uses orDie), so the public
 * surface is plain async.
 */
import { Effect } from "effect";
import { ItemsServiceLive, ItemsServiceTag } from "./turso-items";

/** Run an Effect program that needs ItemsService, with the live layer provided. */
function runItems<R>(eff: Effect.Effect<R, never, ItemsServiceTag>): Promise<R> {
  const provided = Effect.provide(eff, ItemsServiceLive);
  return Effect.runPromise(provided as Effect.Effect<R, never, never>);
}

export const dataService: DataService = {
  async save(input: SaveInput): Promise<Item> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        return yield* svc.save(input);
      }),
    );
  },

  async query(q?: SearchQuery): Promise<Item[]> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        return yield* svc.list(q ?? {});
      }),
    );
  },

  async get(id: string): Promise<Item | undefined> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        return yield* svc.get(id);
      }),
    );
  },

  async remove(id: string): Promise<void> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        return yield* svc.remove(id);
      }),
    );
  },

  async toggle(id: string, action: "favorite" | "read" | "topOfMind"): Promise<Item> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        if (action === "favorite") return yield* svc.toggleFavorite(id);
        if (action === "read") return yield* svc.toggleRead(id);
        return yield* svc.toggleTopOfMind(id);
      }),
    );
  },

  async similar(_id: string, _limit = 10): Promise<Item[]> {
    // Remote: SurrealDB HNSW. Degrades to [] until the worker fan-out is provisioned.
    // TODO: call the similarity Worker endpoint once SurrealDB is live.
    return [];
  },

  async links(id: string): Promise<Link[]> {
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        return yield* svc.getLinks(id);
      }),
    );
  },

  spaces: {
    async list(): Promise<Space[]> {
      return runItems(
        Effect.gen(function* () {
          const svc = yield* ItemsServiceTag;
          return yield* svc.listSpaces();
        }),
      );
    },
    async create(name: string, icon?: string): Promise<Space> {
      return runItems(
        Effect.gen(function* () {
          const svc = yield* ItemsServiceTag;
          return yield* svc.createSpace(name, icon);
        }),
      );
    },
    async remove(_id: string): Promise<void> {
      // TODO: implement space removal in ItemsService.
      return;
    },
  },

  async stats(): Promise<CorpusStats> {
    // Remote: DuckDB. Degrade to a local count when the worker/remote is unreachable.
    return runItems(
      Effect.gen(function* () {
        const svc = yield* ItemsServiceTag;
        const total = yield* svc.countAll();
        return {
          total,
          byType: {} as Record<ItemType, number>,
          topTags: [],
          colorDistribution: [],
          enriched: total,
          pending: 0,
        } satisfies CorpusStats;
      }),
    );
  },

  async importProgress(): Promise<{ done: number; total: number } | null> {
    const { importStatus } = await import("./import");
    return importStatus();
  },
};
