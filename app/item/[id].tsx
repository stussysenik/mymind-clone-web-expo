import type { Item } from "@mymind/core";
import { dataService } from "@mymind/data";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { actions } from "../../src/client/store";
import { TagPill } from "../../src/components/TagPill";
import { Screen } from "../../src/design/components";
import { colors, radii, spacing, typography } from "../../src/design/tokens";

export default function ItemReader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);

  useEffect(() => {
    dataService
      .get(id)
      .then((it) => setItem(it ?? null))
      .catch(() => setItem(null));
  }, [id]);

  if (!item) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.muted}>loading…</Text>
      </Screen>
    );
  }

  const tags: string[] = JSON.parse(item.tags ?? "[]");

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.hero} contentFit="cover" />
        ) : null}

        <View style={styles.body}>
          <View style={styles.typeRow}>
            <Text style={styles.type}>{item.type}</Text>
            {item.domain ? <Text style={styles.domain}>{item.domain}</Text> : null}
          </View>

          <Text style={styles.title}>{item.title}</Text>

          {item.url ? (
            <Pressable onPress={() => Linking.openURL(item.url!)}>
              <Text style={styles.url} numberOfLines={1}>
                {item.url} ↗
              </Text>
            </Pressable>
          ) : null}

          {item.summary ? <Text style={styles.summary}>{item.summary}</Text> : null}

          {item.text ? <Text style={styles.text}>{item.text}</Text> : null}

          <View style={styles.tags}>
            {tags.map((t) => (
              <TagPill key={t} tag={t} />
            ))}
          </View>

          <View style={styles.actions}>
            <Action
              label={item.isFavorite ? "★ un-fav" : "☆ favorite"}
              onPress={() => actions.toggle(item.id, "favorite")}
            />
            <Action
              label={item.isRead ? "○ unread" : "✓ read"}
              onPress={() => actions.toggle(item.id, "read")}
            />
            <Action
              label={item.isTopOfMind ? "↓ unpin" : "↑ top of mind"}
              onPress={() => actions.toggle(item.id, "topOfMind")}
            />
            <Action
              label="🗑 delete"
              onPress={() => {
                actions.remove(item.id);
                router.back();
              }}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.bg.base, paddingBottom: 40 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg.base,
  },
  muted: { color: colors.text.secondary },
  hero: { width: "100%", height: 220, backgroundColor: colors.bg.elevated },
  body: { padding: spacing.xxl },
  typeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  type: {
    color: colors.accent.DEFAULT,
    fontSize: typography.sm,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  domain: { color: colors.text.secondary, fontSize: typography.sm },
  title: {
    color: colors.text.primary,
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    lineHeight: typography.xxl * typography.tight,
  },
  url: { color: colors.accent.DEFAULT, fontSize: typography.sm, marginTop: spacing.md },
  summary: {
    color: "#B8BCC4",
    fontSize: typography.lg,
    lineHeight: typography.lg * typography.normal,
    marginTop: spacing.xl,
  },
  text: {
    color: colors.text.primary,
    fontSize: typography.md,
    lineHeight: typography.md * typography.normal,
    marginTop: spacing.xl,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xxl },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.xxxl },
  action: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  actionText: { color: colors.text.primary, fontSize: typography.sm },
});
