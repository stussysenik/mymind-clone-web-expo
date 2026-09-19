import { useSyncExternalStore } from "react";

// Minimal external store — zero deps, React 19 safe.
// Honors UI=f(state): immutable snapshots, no in-place mutation.
// `useStore()` calls the hook; useStore.get()/.set() for actions.
export function createStore<T extends object>(initial: T) {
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
