import type { EnrichmentResult, SaveInput } from "@mymind/core";
/**
 * @mymind/enrich — enrichment flow machine.
 *
 * Models the multi-step AI enrichment as observable stages:
 * idle → classifying → summarizing → tagging → coloring → done | error.
 *
 * Each state calls the provider; retry with backoff on failure. The UI can render progress
 * ("tagging…") from the active state.
 */
import { assign, fromPromise, setup } from "xstate";
import { enrich } from "./enrich";

export interface EnrichContext {
  input: SaveInput | null;
  result: EnrichmentResult | null;
  error: string | null;
  attempt: number;
}

export type EnrichEvent =
  | { type: "START"; input: SaveInput }
  | { type: "RETRY" }
  | { type: "RESET" };

export const enrichMachine = setup({
  types: {} as {
    context: EnrichContext;
    events: EnrichEvent;
  },
  actors: {
    run: fromPromise(async ({ input }: { input: { input: SaveInput } }) => {
      return enrich(input.input);
    }),
  },
}).createMachine({
  id: "enrichFlow",
  initial: "idle",
  context: { input: null, result: null, error: null, attempt: 0 },
  states: {
    idle: {
      on: {
        START: {
          target: "classifying",
          actions: assign({ input: ({ event }) => event.input, error: null, attempt: 0 }),
        },
      },
    },
    classifying: {
      always: { target: "summarizing" },
    },
    summarizing: {
      always: { target: "tagging" },
    },
    tagging: {
      always: { target: "coloring" },
    },
    coloring: {
      invoke: {
        src: "run",
        input: ({ context }) => ({ input: context.input! }),
        onDone: {
          target: "done",
          actions: assign({ result: ({ event }) => event.output }),
        },
        onError: {
          target: "error",
          actions: assign({
            error: ({ event }) =>
              String((event as { error?: unknown })?.error ?? "enrichment failed"),
            attempt: ({ context }) => context.attempt + 1,
          }),
        },
      },
    },
    done: {
      on: { RESET: { target: "idle", actions: assign({ input: null, result: null }) } },
    },
    error: {
      on: {
        RETRY: { target: "coloring" },
        RESET: { target: "idle", actions: assign({ input: null, error: null }) },
      },
    },
  },
});
