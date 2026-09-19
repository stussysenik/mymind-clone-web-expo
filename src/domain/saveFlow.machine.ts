import { setup, fromPromise, assign } from "xstate";
import type { SaveInput } from "./types";
import { api } from "../client/api";

// ── Save flow state machine ───────────────────────────────────────
// Models the "throw anything at it" capture UX:
// idle → enriching → done | error
export const saveFlow = setup({
  types: {} as {
    context: {
      input: SaveInput | null;
      itemId: string | null;
      error: string | null;
    };
    events:
      | { type: "CAPTURE"; input: SaveInput }
      | { type: "RETRY" }
      | { type: "RESET" };
  },
  actors: {
    enrich: fromPromise(async ({ input }: { input: { input: SaveInput } }) => {
      const { item } = await api.saveItem(input.input);
      return item;
    }),
  },
}).createMachine({
  id: "saveFlow",
  initial: "idle",
  context: { input: null, itemId: null, error: null },
  states: {
    idle: {
      on: {
        CAPTURE: {
          target: "enriching",
          actions: assign({ input: ({ event }) => event.input, error: null }),
        },
      },
    },
    enriching: {
      invoke: {
        src: "enrich",
        input: ({ context }) => ({ input: context.input! }),
        onDone: {
          target: "done",
          actions: assign({ itemId: ({ event }) => event.output.id }),
        },
        onError: {
          target: "error",
          actions: assign({
            error: ({ event }) => String((event as any).error ?? "failed"),
          }),
        },
      },
    },
    done: {
      on: { RESET: { target: "idle", actions: assign({ input: null, itemId: null }) } },
    },
    error: {
      on: {
        RETRY: { target: "enriching" },
        RESET: { target: "idle", actions: assign({ input: null, error: null }) },
      },
    },
  },
});
