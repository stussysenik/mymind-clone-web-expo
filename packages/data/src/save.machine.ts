import type { EnrichmentResult, Item, SaveInput } from "@mymind/core";
/**
 * @mymind/data — save flow state machine.
 *
 * Single source of truth for "throw anything at it → enriched card in the DB".
 * idle → enriching → done | error, with retry/reset.
 *
 * The enriching state invokes the Gemini enrichment actor (from @mymind/enrich), then writes the
 * result to Turso. The UI renders these states; this machine owns the flow, not the UI.
 */
import { assign, fromPromise, setup } from "xstate";

export interface SaveContext {
  input: SaveInput | null;
  result: EnrichmentResult | null;
  item: Item | null;
  error: string | null;
}

export type SaveEvent =
  | { type: "CAPTURE"; input: SaveInput }
  | { type: "RETRY" }
  | { type: "RESET" };

export const saveMachine = setup({
  types: {} as {
    context: SaveContext;
    events: SaveEvent;
  },
  actors: {
    enrich: fromPromise(async ({ input }: { input: { input: SaveInput } }) => {
      // Dynamic import keeps @mymind/enrich out of the initial bundle; loaded only when saving.
      const { enrich } = await import("@mymind/enrich");
      return enrich(input.input);
    }),
    persist: fromPromise(
      async ({
        input,
      }: {
        input: { result: EnrichmentResult; saveInput: SaveInput };
      }): Promise<Item> => {
        const { persistCard } = await import("./turso-items");
        return persistCard(input.result, input.saveInput);
      },
    ),
  },
}).createMachine({
  id: "saveFlow",
  initial: "idle",
  context: { input: null, result: null, item: null, error: null },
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
          target: "persisting",
          actions: assign({ result: ({ event }) => event.output }),
        },
        onError: {
          target: "error",
          actions: assign({
            error: ({ event }) =>
              String((event as { error?: unknown })?.error ?? "enrichment failed"),
          }),
        },
      },
    },
    persisting: {
      invoke: {
        src: "persist",
        input: ({ context }) => ({
          result: context.result!,
          saveInput: context.input!,
        }),
        onDone: {
          target: "done",
          actions: assign({ item: ({ event }) => event.output }),
        },
        onError: {
          target: "error",
          actions: assign({
            error: ({ event }) => String((event as { error?: unknown })?.error ?? "persist failed"),
          }),
        },
      },
    },
    done: {
      on: { RESET: { target: "idle", actions: assign({ input: null, result: null, item: null }) } },
    },
    error: {
      on: {
        RETRY: { target: "enriching" },
        RESET: { target: "idle", actions: assign({ input: null, error: null }) },
      },
    },
  },
});
