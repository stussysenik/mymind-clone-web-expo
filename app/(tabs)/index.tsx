import { Link, router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { actions, useStore } from "../../src/client/store";
import { Card } from "../../src/components/Card";
import { Button, EmptyState } from "../../src/design/components";
import { colors, radii, spacing, typography } from "../../src/design/tokens";

export default function Home() {
  const { items, loading, spaces } = useStore();

  return (
    <View style={styles.container}>
      {/* Top-of-mind strip */}
      <TopOfMindStrip items={items.filter((i) => i.isTopOfMind)} />

      {/* Space pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.spaceRow}
        contentContainerStyle={styles.spaceRowContent}
      >
        <SpacePill
          label="all"
          active={!useStore().selectedSpaceId}
          onPress={() => actions.selectSpace(undefined)}
        />
        {spaces.map((s) => (
          <SpacePill
            key={s.id}
            label={`${s.icon} ${s.name}`}
            active={useStore().selectedSpaceId === s.id}
            onPress={() => actions.selectSpace(s.id)}
          />
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.feed}
        refreshControl={
          <RefreshControl
            tintColor={colors.text.secondary}
            refreshing={loading}
            onRefresh={() => actions.refresh()}
          />
        }
      >
        {items.length === 0 ? (
          <EmptyState
            icon="🌊"
            title="your mind is empty"
            subtitle="save a link, a thought, an image. ai organizes it."
            action={<Button title="save something →" onPress={() => router.push("/save")} />}
          />
        ) : (
          items.map((item) => <Card key={item.id} item={item} />)
        )}
      </ScrollView>

      {/* FABs */}
      <View style={styles.fabCol}>
        <Pressable style={styles.fab} onPress={() => router.push("/search")}>
          <Text style={styles.fabText}>⌕</Text>
        </Pressable>
        <Pressable style={[styles.fab, styles.fabPrimary]} onPress={() => router.push("/save")}>
          <Text style={styles.fabText}>＋</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TopOfMindStrip({ items }: { items: ReturnType<typeof useStore>["items"] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.tomStrip}>
      <Text style={styles.tomLabel}>TOP OF MIND</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map((i) => (
          <Link key={i.id} href={`/item/${i.id}`} asChild>
            <Pressable style={styles.tomChip}>
              <Text style={styles.tomChipText} numberOfLines={1}>
                {i.title}
              </Text>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </View>
  );
}

function SpacePill({
  label,
  active,
  onPress,
}: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  feed: { padding: spacing.lg, paddingBottom: 100 },
  spaceRow: { maxHeight: 52 },
  spaceRowContent: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.sm },
  pill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  pillActive: { backgroundColor: colors.accent.DEFAULT, borderColor: colors.accent.DEFAULT },
  pillText: { color: colors.text.secondary, fontSize: typography.sm },
  pillTextActive: { color: "#fff", fontWeight: typography.semibold },
  fabCol: { position: "absolute", right: spacing.xl, bottom: spacing.xxl, gap: spacing.md },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.bg.elevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  fabPrimary: { backgroundColor: colors.accent.DEFAULT, borderColor: colors.accent.DEFAULT },
  fabText: { color: colors.text.primary, fontSize: 24, lineHeight: 26 },
  tomStrip: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  tomLabel: {
    color: colors.text.tertiary,
    fontSize: typography.xs,
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  tomChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bg.card,
    marginRight: spacing.sm,
    maxWidth: 160,
  },
  tomChipText: { color: colors.text.primary, fontSize: typography.sm },
});
