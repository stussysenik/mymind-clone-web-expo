import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ScreenHeader } from "../../src/design/components";
import { colors, radii, spacing, typography } from "../../src/design/tokens";

export default function Settings() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="settings" subtitle="your mind, your rules" />

      <ScrollView contentContainerStyle={styles.content}>
        <Section title="capture">
          <Row label="save link" sub="quick bookmark" onPress={() => router.push("/save")} />
          <Row label="save note" sub="thought, quote, idea" onPress={() => router.push("/save")} />
          <Row label="save image" sub="visual memory" onPress={() => router.push("/save")} />
        </Section>

        <Section title="organize">
          <Row
            label="spaces"
            sub="auto-sorting collections"
            onPress={() => router.push("/spaces")}
          />
          <Row
            label="top of mind"
            sub="pinned priorities"
            onPress={() => router.push("/top-of-mind")}
          />
          <Row
            label="serendipity"
            sub="resurface forgotten things"
            onPress={() => router.push("/serendipity")}
          />
        </Section>

        <Section title="about">
          <Row label="privacy" sub="local-first, no tracking" />
          <Row label="version" sub="1.0.0" />
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Row({ label, sub, onPress }: { label: string; sub?: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.row} disabled={!onPress}>
      <View>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {onPress ? <Text style={styles.rowArrow}>→</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  content: { padding: spacing.xl, paddingBottom: 40 },
  section: { marginBottom: spacing.xxl },
  sectionTitle: {
    color: colors.text.tertiary,
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  rowLabel: { color: colors.text.primary, fontSize: typography.md, fontWeight: typography.medium },
  rowSub: { color: colors.text.secondary, fontSize: typography.sm, marginTop: 2 },
  rowArrow: { color: colors.text.tertiary, fontSize: typography.lg },
});
