import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { actions, useStore } from "../../src/client/store";
import { EmptyState, Input, ScreenHeader } from "../../src/design/components";
import { colors, radii, spacing, typography } from "../../src/design/tokens";

const SPACE_ICONS = ["✨", "📚", "🎯", "💡", "🎨", "🔬", "🌍", "💼", "🏠", "🎵"];

export default function Spaces() {
  const { spaces, items } = useStore();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("✨");

  const count = (spaceId: string) => items.filter((i) => i.tags?.includes(spaceId)).length;

  const create = () => {
    if (!name.trim()) return;
    actions.addSpace(name.trim(), icon);
    setName("");
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="spaces" subtitle="auto-sorting collections" />

      {/* Create row */}
      <View style={styles.createRow}>
        <Input
          placeholder="new space…"
          value={name}
          onChangeText={setName}
          style={styles.createInput}
        />
        <Pressable style={styles.addBtn} onPress={create}>
          <Text style={styles.addBtnText}>＋</Text>
        </Pressable>
      </View>

      {/* Icon picker */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconRow}>
        {SPACE_ICONS.map((ic) => (
          <Pressable
            key={ic}
            onPress={() => setIcon(ic)}
            style={[styles.iconChip, icon === ic && styles.iconChipActive]}
          >
            <Text style={styles.iconChipText}>{ic}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.grid}>
        {spaces.length === 0 ? (
          <EmptyState
            icon="✨"
            title="no spaces yet"
            subtitle="create collections that auto-sort your saves."
          />
        ) : (
          spaces.map((s) => (
            <Pressable
              key={s.id}
              style={styles.spaceCard}
              onPress={() => actions.selectSpace(s.id)}
            >
              <Text style={styles.spaceIcon}>{s.icon}</Text>
              <Text style={styles.spaceName}>{s.name}</Text>
              <Text style={styles.spaceCount}>{count(s.id)} items</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  createRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  createInput: { flex: 1 },
  addBtn: {
    width: 48,
    borderRadius: radii.lg,
    backgroundColor: colors.accent.DEFAULT,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontSize: 22 },
  iconRow: { maxHeight: 44, paddingHorizontal: spacing.xl, marginBottom: spacing.xl },
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.bg.card,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  iconChipActive: { borderColor: colors.accent.DEFAULT, backgroundColor: colors.accent.muted },
  iconChipText: { fontSize: 20 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: 40,
  },
  spaceCard: {
    width: "47%",
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  spaceIcon: { fontSize: 24, marginBottom: spacing.md },
  spaceName: {
    color: colors.text.primary,
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  spaceCount: { color: colors.text.secondary, fontSize: typography.sm, marginTop: spacing.xs },
});
