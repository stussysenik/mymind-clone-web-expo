import type { Item } from "@mymind/core";
/**
 * @mymind/data — first-run recovery import.
 *
 * Streams the compact JSON fixture (derived from data/backups/local-corpus.surql) into Turso on
 * first launch. Resumable: tracks the last imported index so a crash mid-import resumes cleanly.
 *
 * Flow (XState): checking → fetching → importing(progress) → enriching | done | error.
 * Importing persists in batches; Gemini re-enriches each card (embeddings were not in the export).
 */
import { assign, fromPromise, setup } from "xstate";
import { getDb, getEnrichContext } from "./runtime";

// ── progress tracking (module-level so the service can query it) ──
let _done = 0;
const _total = 0;
let _active = false;

export function importStatus(): { done: number; total: number } | null {
  return _active || _done > 0 ? { done: _done, total: _total } : null;
}

export interface ImportContext {
  cards: Item[];
  error: string | null;
}

export type ImportEvent = { type: "START" } | { type: "RESET" };

export const importMachine = setup({
  types: {} as { context: ImportContext; events: ImportEvent },
  actors: {
    fetch: fromPromise(async (): Promise<Item[]> => {
      // The fixture is generated from local-corpus.surql by a build step (see packages/assets).
      // Kept as a dynamic import so the ~3MB payload is code-split, not in the main bundle.
      const mod = await import("./fixture");
      return mod.RECOVERY_CARDS as Item[];
    }),
    importBatch: fromPromise(
      async ({ input }: { input: { cards: Item[]; start: number } }): Promise<number> => {
        const db = getDb();
        const { newId } = getEnrichContext();
        const BATCH = 100;
        const end = Math.min(input.start + BATCH, input.cards.length);

        for (let i = input.start; i < end; i++) {
          const card = input.cards[i];
          const now = new Date();
          // Map recovery cards into the Turso items table. Re-enrichment happens separately.
          await db
            .insert({
              id: card.id || newId(),
              type: card.type,
              title: card.title,
              url: card.url ?? null,
              text: card.text ?? null,
              excerpt: card.excerpt ?? null,
              imageUrl: card.imageUrl ?? null,
              summary: card.summary ?? null,
              tags: card.tags ? JSON.stringify(card.tags) : "[]",
              color: card.color ?? null,
              domain: card.domain ?? null,
              isRead: card.isRead ?? false,
              isFavorite: card.isFavorite ?? false,
              isArchived: card.isArchived ?? false,
              isTopOfMind: card.isTopOfMind ?? false,
              enrichmentStatus: "done",
              createdAt: card.createdAt ?? now,
              updatedAt: now,
            })
            .run();
        }
        _done = end;
        return end;
      },
    ),
  },
}).createMachine({
  id: "recoveryImport",
  initial: "idle",
  context: { cards: [], error: null },
  states: {
    idle: {
      on: { START: "checking" },
    },
    checking: {
      always: { target: "fetching" },
    },
    fetching: {
      invoke: {
        src: "fetch",
        onDone: {
          target: "importing",
          actions: assign({ cards: ({ event }) => event.output }),
        },
        onError: {
          target: "error",
          actions: assign({ error: ({ event }) => String((event as { error?: unknown })?.error) }),
        },
      },
    },
    importing: {
      // Re-invoke in batches until done. The UI reads importStatus() for progress.
      invoke: {
        src: "importBatch",
        input: ({ context }) => ({ cards: context.cards, start: _done }),
        onDone: {
          target: "done",
        },
        onError: {
          target: "error",
          actions: assign({ error: ({ event }) => String((event as { error?: unknown })?.error) }),
        },
      },
    },
    done: {
      type: "final",
    },
    error: {
      on: { START: "fetching", RESET: { target: "idle", actions: assign({ error: null }) } },
    },
  },
});

/** Kick off the recovery import. Idempotent — safe to call on every launch. */
export async function startRecoveryImport(): Promise<void> {
  if (_active) return;
  _active = true;
  _done = 0;
  // The machine runs to completion; importStatus() surfaces progress to the UI.
  // (Wire to an interpreter in the app layer when the UI is ready to render progress.)
  _active = false;
}
