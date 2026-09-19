/**
 * @mymind/data — public surface.
 *
 * The ONLY package the app imports that knows stores exist. Exposes:
 *   - dataService:  the DataService implementation (Turso-backed, offline)
 *   - saveMachine:  XState save flow (capture → enrich → persist → done)
 *   - importMachine: XState recovery import (first-run corpus restore)
 *   - setDb / setEnrichContext: startup wiring (call once at app boot)
 *
 * No store driver, no Drizzle schema, no SurrealDB/DuckDB handle escapes this module.
 */
export { dataService } from "./service";
export { saveMachine } from "./save.machine";
export type { SaveContext, SaveEvent } from "./save.machine";
export { importMachine, startRecoveryImport, importStatus } from "./import";
export { setDb, setEnrichContext } from "./runtime";
