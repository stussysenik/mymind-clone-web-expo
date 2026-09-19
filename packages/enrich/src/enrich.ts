/**
 * @mymind/enrich — the enrich() entry point used by the save machine.
 *
 * Delegates to whichever provider is registered (geminiProvider live, stubProvider default). The
 * provider is injected at runtime — this module stays provider-agnostic.
 */
import type { EnrichmentResult, SaveInput } from "@mymind/core";
import type { EnrichContext, EnrichProvider } from "./provider";
import { stubProvider } from "./providers/stub";

let activeProvider: EnrichProvider = stubProvider;
let ctx: EnrichContext = { newId: defaultNewId, geminiApiKey: () => "" };

export function configureEnrich(provider: EnrichProvider, context?: EnrichContext): void {
  activeProvider = provider;
  if (context) ctx = context;
}

export async function enrich(input: SaveInput): Promise<EnrichmentResult> {
  return activeProvider.enrich(input, ctx);
}

// Default sortable id (matches the existing src/services/ids.ts).
let counter = Math.floor(Math.random() * 0xffff);
function defaultNewId(prefix = ""): string {
  const time = Date.now().toString(36);
  counter = (counter + 1) % 0xffff;
  const c = counter.toString(36).padStart(3, "0");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}${time}-${c}${rand}`;
}
