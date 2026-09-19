import { Text, StyleSheet } from "react-native";
import { colors, spacing, radii, typography } from "../design/tokens";

export function TagPill({ tag }: { tag: string }) {
  return <Text style={styles.pill}>#{tag}</Text>;
}

const styles = StyleSheet.create({
  pill: {
    color: colors.text.secondary,
    fontSize: typography.xs,
    backgroundColor: colors.bg.surface,
    paddingHorizontal: spacing["2"],
    paddingVertical: spacing["1"],
    borderRadius: radii.full,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border.default,
  },
});
