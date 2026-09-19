import { Effect, Layer } from "effect";
import type { ItemType } from "../db/schema";
import type { EnrichmentResult, SaveInput } from "../domain/types";

// ═══════════════════════════════════════════════════════════════════
// AI Enrichment Service
// ─────────────────
// STUBBED. The real implementation hot-wires the LongCat/Anthropic
// proxy here. The interface is the contract — swap the body of
// `enrich()` for the live LLM call and everything downstream works.
// ═══════════════════════════════════════════════════════════════════

export interface EnrichService {
  readonly enrich: (input: SaveInput) => Effect.Effect<EnrichmentResult>;
}

export const EnrichServiceTag = Effect.Tag("EnrichService")<EnrichService, EnrichService>();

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

function detectType(input: SaveInput): ItemType {
  if (input.kind === "image") return "image";
  if (input.kind === "text") return "note";
  const u = input.url.toLowerCase();
  if (/amazon|shop|store|product/i.test(u)) return "product";
  if (/youtube|vimeo/i.test(u)) return "video";
  if (/spotify|podcast|apple\.com\/podcast/i.test(u)) return "podcast";
  if (/goodreads|book/i.test(u)) return "book";
  if (/recipe|allrecipes|food\.com/i.test(u)) return "recipe";
  return "article";
}

function pickColor(tags: string[], type: ItemType): string {
  // Deterministic-ish: same tags → same anchor color (memory cue).
  const seed = (tags.join("") + type).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return PALETTE[seed % PALETTE.length];
}

// ── STUB implementation ──────────────────────────────────────────
const stubEnrich = (input: SaveInput): EnrichmentResult => {
  const type = detectType(input);
  if (input.kind === "url") {
    const domain = (() => {
      try {
        return new URL(input.url).hostname.replace(/^www\./, "");
      } catch {
        return "link";
      }
    })();
    const title = domain;
    return {
      type,
      title,
      excerpt: input.url,
      summary: `Saved from ${domain}. (AI summary pending — hot-wire enrich.ts)`,
      tags: [type, domain],
      color: pickColor([type, domain], type),
      domain,
    };
  }
  if (input.kind === "image") {
    return {
      type: "image",
      title: "Image",
      excerpt: input.note,
      summary: input.note ?? "Saved image. (AI description pending)",
      tags: ["image"],
      color: pickColor(["image"], "image"),
      imageUrl: input.imageUrl,
    };
  }
  // text / note
  const title = input.title ?? input.text.slice(0, 40);
  return {
    type: "note",
    title,
    excerpt: input.text,
    summary: input.text,
    tags: ["note"],
    color: pickColor(["note"], "note"),
  };
};

export const EnrichServiceLive = Layer.succeed(EnrichServiceTag, {
  enrich: (input) => Effect.sync(() => stubEnrich(input)),
});
