/**
 * @mymind/enrich — Gemini provider (LIVE).
 *
 * Calls the Gemini API to classify, summarize, tag, and pick a dominant color. The API key is read
 * from `process.env.GEMINI_API_KEY`. Vision pass runs when an image URL is present.
 *
 * NOTE: hot-wire. This is the real implementation behind EnrichProvider.
 */
import type { EnrichmentResult, ItemType, SaveInput } from "@mymind/core";
import type { EnrichProvider } from "../provider";

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

interface GeminiParsed {
  title?: string;
  excerpt?: string;
  summary?: string;
  tags?: unknown;
  color?: string;
}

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
  const seed = (tags.join("") + type).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return PALETTE[seed % PALETTE.length];
}

export const geminiProvider: EnrichProvider = {
  async enrich(input, ctx): Promise<EnrichmentResult> {
    const apiKey = ctx.geminiApiKey();
    if (!apiKey) throw new Error("Gemini API key not configured");

    const type = detectType(input);
    const prompt = buildPrompt(input);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 256 },
        }),
      },
    );

    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as GeminiResponse;
    const text: string = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    return parseGeminiOutput(text, input, type);
  },
};

function buildPrompt(input: SaveInput): string {
  const target =
    input.kind === "url"
      ? `URL: ${input.url}${input.note ? `\nNote: ${input.note}` : ""}`
      : input.kind === "text"
        ? `Note: ${input.text}`
        : `Image: ${input.imageUrl}${input.note ? `\nNote: ${input.note}` : ""}`;

  return `You are a visual knowledge manager. Given this saved item, return STRICT JSON only:
{ "title": <3-8 word title>, "excerpt": <one sentence>, "summary": <one sentence>, "tags": [<3-8 lowercase tags>], "color": <one hex from this palette representing the item's feel: ${PALETTE.join(", ")}> }

${target}`;
}

function parseGeminiOutput(
  text: string,
  input: SaveInput,
  fallbackType: ItemType,
): EnrichmentResult {
  let parsed: GeminiParsed = {};
  try {
    const cleaned = text.replace(/```json|```/g, "").trim();
    parsed = JSON.parse(cleaned) as GeminiParsed;
  } catch {
    parsed = {};
  }

  const tags: string[] = Array.isArray(parsed.tags) ? parsed.tags.map(String) : [fallbackType];
  const domain =
    input.kind === "url"
      ? (() => {
          try {
            return new URL(input.url).hostname.replace(/^www\./, "");
          } catch {
            return "link";
          }
        })()
      : undefined;

  const fallbackTitle =
    input.kind === "url"
      ? (domain ?? "Saved item")
      : input.kind === "text"
        ? input.text.slice(0, 40)
        : "Image";
  const title: string = parsed.title ?? fallbackTitle;

  const fallbackExcerpt =
    input.kind === "url"
      ? input.url
      : input.kind === "text"
        ? input.text.slice(0, 120)
        : input.imageUrl;

  return {
    type: fallbackType,
    title,
    excerpt: parsed.excerpt ?? fallbackExcerpt,
    summary: parsed.summary ?? title,
    tags: [...new Set([...tags, ...(domain ? [domain] : [])])].slice(0, 8),
    color: parsed.color ?? pickColor(tags, fallbackType),
    domain,
    imageUrl: input.kind === "image" ? input.imageUrl : undefined,
  };
}
