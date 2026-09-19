import { StyleSheet, Text } from "react-native";
import type { ItemType } from "../db/schema";
import { colors, typography } from "../design/tokens";

// Lightweight text glyphs instead of an icon dependency.
// Honors "respect how you think" — fast, no asset cost.
const GLYPH: Record<ItemType, string> = {
  article: "◧",
  product: "✦",
  book: "❒",
  recipe: "✿",
  image: "◉",
  video: "▶",
  note: "✎",
  podcast: "◐",
};

export function TypeIcon({ type }: { type: ItemType }) {
  return (
    <Text style={styles.glyph} aria-hidden>
      {GLYPH[type]}
    </Text>
  );
}

const styles = StyleSheet.create({
  glyph: {
    color: colors.text.secondary,
    fontSize: typography.lg,
  },
});
