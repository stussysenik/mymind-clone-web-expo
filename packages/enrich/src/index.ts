/**
 * @mymind/enrich — public surface.
 *
 * `enrich(input)` is the contract the save machine calls. The Gemini provider is one implementation
 * behind the `EnrichProvider` interface — swap it without touching the machine.
 */
export { enrichMachine } from "./enrich.machine";
export type { EnrichProvider, EnrichContext } from "./provider";
export { enrich, configureEnrich } from "./enrich";
export { geminiProvider } from "./providers/gemini";
export { stubProvider } from "./providers/stub";
