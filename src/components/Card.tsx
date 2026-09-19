import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Item } from "../db/schema";
import { colors, radii, shadows, spacing, typography } from "../design/tokens";
import { TagPill } from "./TagPill";
import { TypeIcon } from "./TypeIcon";

export function Card({ item }: { item: Item }) {
  const tags: string[] = JSON.parse(item.tags ?? "[]");
  const href = `/item/${item.id}` as const;

  return (
    <Link href={href} asChild>
      <Pressable style={[styles.card, { borderLeftColor: item.color ?? colors.accent.DEFAULT }]}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : null}

        <View style={styles.body}>
          <View style={styles.header}>
            <TypeIcon type={item.type} />
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            {item.isFavorite ? <Text style={styles.star}>★</Text> : null}
          </View>

          {item.excerpt ? (
            <Text style={styles.excerpt} numberOfLines={2}>
              {item.excerpt}
            </Text>
          ) : null}

          {item.summary && item.summary !== item.excerpt ? (
            <Text style={styles.summary} numberOfLines={3}>
              {item.summary}
            </Text>
          ) : null}

          <View style={styles.footer}>
            {item.domain ? <Text style={styles.domain}>{item.domain}</Text> : null}
            <View style={styles.tags}>
              {tags.slice(0, 3).map((t) => (
                <TagPill key={t} tag={t} />
              ))}
            </View>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: radii.lg,
    borderLeftWidth: 3,
    overflow: "hidden",
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  image: {
    width: "100%",
    height: 160,
    backgroundColor: colors.bg.elevated,
  },
  body: { padding: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: {
    flex: 1,
    color: colors.text.primary,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
  star: { color: colors.warning, fontSize: typography.md },
  excerpt: { color: colors.text.secondary, fontSize: typography.sm, marginTop: spacing.sm },
  summary: {
    color: "#B8BCC4",
    fontSize: typography.sm,
    marginTop: spacing.sm,
    lineHeight: typography.sm * typography.normal,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  domain: { color: colors.accent.DEFAULT, fontSize: typography.sm },
  tags: { flexDirection: "row", gap: spacing.sm },
});
