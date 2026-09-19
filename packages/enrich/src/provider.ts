/**
 * @mymind/enrich — provider contract.
 *
 * One interface, multiple providers. Gemini is the live one; stub is the offline/test default.
 * The machine never imports a provider directly — it calls whatever is registered.
 */
import type { EnrichmentResult, SaveInput } from "@mymind/core";

export interface EnrichContext {
  /** Stable, URL-safe unique id (crockford-base32 + time prefix). */
  newId: (prefix?: string) => string;
  /** Gemini API key. Injected at runtime — never hardcoded, never read from process.env by the provider. */
  geminiApiKey: () => string;
}

export interface EnrichProvider {
  /** Classify + summarize + tag + color a save input. */
  enrich(input: SaveInput, ctx: EnrichContext): Promise<EnrichmentResult>;
}
