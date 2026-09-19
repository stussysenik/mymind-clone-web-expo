/**
 * @mymind/core — public surface.
 *
 * Everything the app and @mymind/data import. Types, schema, and the DataService contract.
 * Nothing here performs I/O.
 */
export { items, spaces, links, itemSpaces, ITEM_TYPES } from "./schema";
export type { Item, NewItem, Space, NewSpace, Link, ItemType } from "./schema";

export type { EnrichmentResult, SaveInput, SearchQuery, CorpusStats } from "./types";
export type { DataService } from "./data-service";
