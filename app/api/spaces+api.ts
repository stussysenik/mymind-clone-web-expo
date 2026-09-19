import { Effect, Exit } from "effect";
import { ItemsServiceTag, AppLiveLayer } from "../../src/services/items";

// GET /api/spaces
export async function GET() {
  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.listSpaces();
    }).pipe(Effect.provide(AppLiveLayer)),
  );
  if (Exit.isFailure(result))
    return Response.json({ error: "list failed" }, { status: 500 });
  return Response.json({ spaces: result.value });
}

// POST /api/spaces  { name, icon? }
export async function POST(req: Request) {
  const { name, icon } = (await req.json()) as { name: string; icon?: string };
  if (!name) return Response.json({ error: "name required" }, { status: 400 });
  const result = await Effect.runPromiseExit(
    Effect.gen(function* () {
      const svc = yield* ItemsServiceTag;
      return yield* svc.createSpace(name, icon);
    }).pipe(Effect.provide(AppLiveLayer)),
  );
  if (Exit.isFailure(result))
    return Response.json({ error: "create failed" }, { status: 500 });
  return Response.json({ space: result.value }, { status: 201 });
}
