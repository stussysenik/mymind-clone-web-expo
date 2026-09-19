import { View, Text, TextInput, ScrollView, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Card } from "../../src/components/Card";
import { actions, useStore } from "../../src/client/store";
import type { ItemType } from "../../src/db/schema";
import { colors, spacing, radii, typography } from "../../src/design/tokens";
import { EmptyState, ScreenHeader, Input } from "../../src/design/components";

const TYPES: ItemType[] = ["article", "product", "book", "recipe", "image", "video", "note", "podcast"];

export default function Search() {
  const [q, setQ] = useState("");
  const { items } = useStore();

  const run = (next: string) => {
    setQ(next);
    actions.setQuery({ q: next || undefined });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="search" subtitle="associative: keyword, color, brand…" />

      <View style={styles.searchWrap}>
        <Input
          placeholder="search by keyword, color, brand…"
          value={q}
          onChangeText={run}
          autoFocus
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeRow}>
        {TYPES.map((t) => (
          <Pressable
            key={t}
            onPress={() => actions.setQuery({ type: t })}
            style={styles.typeChip}
          >
            <Text style={styles.typeChipText}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.results}>
        {items.length === 0 ? (
          <EmptyState icon="🔍" title="no matches" subtitle="try a different keyword or filter." />
        ) : (
          items.map((item) => <Card key={item.id} item={item} />)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  searchWrap: { paddingHorizontal: spacing.xl, marginBottom: spacing.lg },
  typeRow: { maxHeight: 44, paddingHorizontal: spacing.xl, marginBottom: spacing.sm },
  typeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.bg.card,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  typeChipText: { color: colors.text.secondary, fontSize: typography.sm, textTransform: "capitalize" },
  results: { paddingHorizontal: spacing.xl, paddingBottom: 40 },
});
