import type { Item, Space } from "@mymind/core";
import type { SearchQuery } from "@mymind/core";
import type { SaveInput } from "@mymind/core";
import { dataService } from "@mymind/data";
/**
 * App state — UI=f(state), immutable snapshots, React-19 safe.
 *
 * Talks to the DataService facade (@mymind/data) directly — no API routes, no server round-trip.
 * The facade owns Turso (offline) and degrades gracefully when the remote stores are unreachable.
 * That makes the whole app a static SPA: Vercel hosts it, and it still works under the train.
 */
import { useSyncExternalStore } from "react";

export interface AppState {
  items: Item[];
  spaces: Space[];
  loading: boolean;
  query: SearchQuery;
  selectedSpaceId?: string;
  importProgress: { done: number; total: number } | null;
}

const initial: AppState = {
  items: [],
  spaces: [],
  loading: false,
  query: {},
  importProgress: null,
};

function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  function get(): T {
    return state;
  }

  function set(updater: (prev: T) => T) {
    const next = updater(state);
    if (next === state) return;
    state = next;
    for (const l of listeners) l();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function use(): T {
    return useSyncExternalStore(subscribe, get, get);
  }

  return Object.assign(use, { get, set, subscribe });
}

export const useStore = createStore<AppState>(initial);

export const actions = {
  setQuery: (q: SearchQuery) => {
    useStore.set((s) => ({ ...s, query: { ...s.query, ...q } }));
    void actions.refresh();
  },

  selectSpace: (spaceId: string | undefined) => {
    useStore.set((s) => ({ ...s, selectedSpaceId: spaceId }));
    void actions.refresh();
  },

  refresh: async () => {
    const s = useStore.get();
    useStore.set((st) => ({ ...st, loading: true }));
    const [items, spaces] = await Promise.all([
      dataService.query({ ...s.query, spaceId: s.selectedSpaceId }),
      dataService.spaces.list(),
    ]);
    useStore.set((st) => ({ ...st, items, spaces, loading: false }));
  },

  save: async (input: SaveInput): Promise<Item> => {
    const item = await dataService.save(input);
    await actions.refresh();
    return item;
  },

  remove: async (id: string) => {
    await dataService.remove(id);
    await actions.refresh();
  },

  toggle: async (id: string, action: "favorite" | "read" | "topOfMind") => {
    await dataService.toggle(id, action);
    await actions.refresh();
  },

  addSpace: async (name: string, icon?: string) => {
    await dataService.spaces.create(name, icon);
    await actions.refresh();
  },

  refreshImportProgress: async () => {
    const progress = await dataService.importProgress();
    useStore.set((st) => ({ ...st, importProgress: progress }));
  },
};
