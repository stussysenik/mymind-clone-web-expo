import { Effect, Exit } from "effect";
import { ItemsServiceTag, AppLiveLayer } from "../../src/services/items";
import type { SaveInput, SearchQuery } from "../../src/domain/types";

// GET /api/items?q=&type=&color=&domain=&spaceId=
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q: SearchQuery = {
    q: url.searchParams.get("q") ?? undefined,
    type: (url.searchParams.get("type") as SearchQuery["type"]) ?? undefined,
    color: url.searchParams.get("color") ?? undefined,
    domain: url.searchParams.get("domain") ?? undefined,
    spaceId: url.searchParams.get("spaceId") ?? undefined,
  };

  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.list(q);
    }).pipe(Effect.provide(AppLiveLayer)),
  );

  if (Exit.isFailure(result))
    return Response.json({ error: "list failed" }, { status: 500 });
  return Response.json({ items: result.value });
}

// POST /api/items  { kind: "url"|"text"|"image", ... }
export async function POST(req: Request) {
  const body = (await req.json()) as SaveInput;
  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.save(body);
    }).pipe(Effect.provide(AppLiveLayer)),
  );

  if (Exit.isFailure(result))
    return Response.json({ error: "save failed" }, { status: 500 });
  return Response.json({ item: result.value }, { status: 201 });
}
