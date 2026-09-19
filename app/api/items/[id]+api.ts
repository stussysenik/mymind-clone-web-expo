import { Effect, Exit } from "effect";
import { ItemsServiceTag, AppLiveLayer } from "../../../src/services/items";

type Ctx = { params: { id: string } };

// GET /api/items/:id
export async function GET(_req: Request, ctx: Ctx) {
  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.get(ctx.params.id);
    }).pipe(Effect.provide(AppLiveLayer)) as any,
  );
  if (Exit.isFailure(result) || !result.value)
    return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({ item: result.value });
}

// DELETE /api/items/:id
export async function DELETE(_req: Request, ctx: Ctx) {
  await Effect.runPromise(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.remove(ctx.params.id);
    }).pipe(Effect.provide(AppLiveLayer)) as any,
  );
  return Response.json({ ok: true });
}

// PATCH /api/items/:id  { action: "favorite"|"read"|"topOfMind" }
export async function PATCH(req: Request, ctx: Ctx) {
  const { action } = (await req.json()) as {
    action: "favorite" | "read" | "topOfMind";
  };
  const method =
    action === "favorite" ? "toggleFavorite"
    : action === "read" ? "toggleRead"
    : "toggleTopOfMind";

  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return (svc as any)[method](ctx.params.id);
    }).pipe(Effect.provide(AppLiveLayer)) as any,
  );
  if (Exit.isFailure(result))
    return Response.json({ error: "update failed" }, { status: 500 });
  return Response.json({ item: result.value });
}
