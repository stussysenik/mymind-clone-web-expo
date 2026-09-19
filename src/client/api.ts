import type { Item, Space } from "../db/schema";
import type { SaveInput, SearchQuery } from "../domain/types";

const BASE = "/api";

async function send<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

export const api = {
  listItems: async (q: SearchQuery = {}) => {
    const params = new URLSearchParams();
    if (q.q) params.set("q", q.q);
    if (q.type) params.set("type", q.type);
    if (q.color) params.set("color", q.color);
    if (q.domain) params.set("domain", q.domain);
    if (q.spaceId) params.set("spaceId", q.spaceId);
    const qs = params.toString();
    const res = await fetch(`${BASE}/items${qs ? `?${qs}` : ""}`);
    return send<{ items: Item[] }>(res);
  },

  saveItem: async (input: SaveInput) => {
    const res = await fetch(`${BASE}/items`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    return send<{ item: Item }>(res);
  },

  getItem: async (id: string) => {
    const res = await fetch(`${BASE}/items/${id}`);
    return send<{ item: Item }>(res);
  },

  deleteItem: async (id: string) => {
    const res = await fetch(`${BASE}/items/${id}`, { method: "DELETE" });
    return send<{ ok: boolean }>(res);
  },

  toggle: async (id: string, action: "favorite" | "read" | "topOfMind") => {
    const res = await fetch(`${BASE}/items/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    return send<{ item: Item }>(res);
  },

  listSpaces: async () => {
    const res = await fetch(`${BASE}/spaces`);
    return send<{ spaces: Space[] }>(res);
  },

  createSpace: async (name: string, icon?: string) => {
    const res = await fetch(`${BASE}/spaces`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, icon }),
    });
    return send<{ space: Space }>(res);
  },
};
