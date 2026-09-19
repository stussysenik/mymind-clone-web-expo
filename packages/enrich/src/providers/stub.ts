/**
 * @mymind/enrich — stub provider (offline / test default).
 *
 * Deterministic, no network. Mirrors the old src/services/enrich.ts stub so behavior is preserved
 * until the live Gemini provider is active. Registered by default; swap in geminiProvider via the
 * data layer's runtime config.
 */
import type { EnrichmentResult } from "@mymind/core";
import type { EnrichProvider } from "../provider";

const PALETTE = [
  "#6C8CFF",
  "#F2A07A",
  "#5BCB8C",
  "#EFCB6B",
  "#E55B5B",
  "#B07AFF",
  "#4FD0D0",
  "#E87BA8",
];

export const stubProvider: EnrichProvider = {
  async enrich(input, _ctx): Promise<EnrichmentResult> {
    if (input.kind === "url") {
      const domain = (() => {
        try {
          return new URL(input.url).hostname.replace(/^www\./, "");
        } catch {
          return "link";
        }
      })();
      return {
        type: "article",
        title: domain,
        excerpt: input.url,
        summary: `Saved from ${domain}.`,
        tags: ["article", domain],
        color: PALETTE[0],
        domain,
      };
    }
    if (input.kind === "image") {
      return {
        type: "image",
        title: "Image",
        excerpt: input.note,
        summary: input.note ?? "Saved image.",
        tags: ["image"],
        color: PALETTE[0],
        imageUrl: input.imageUrl,
      };
    }
    const title = input.title ?? input.text.slice(0, 40);
    return {
      type: "note",
      title,
      excerpt: input.text,
      summary: input.text,
      tags: ["note"],
      color: PALETTE[0],
    };
  },
};
