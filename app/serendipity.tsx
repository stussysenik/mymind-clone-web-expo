import { View, Text, ScrollView, StyleSheet } from "react-native";
import { useEffect, useState } from "react";
import { Card } from "../src/components/Card";
import { useStore } from "../src/client/store";
import type { Item } from "../src/db/schema";
import { colors, spacing, typography } from "../src/design/tokens";
import { Button, EmptyState, Screen, ScreenHeader } from "../src/design/components";

export default function Serendipity() {
  const { items } = useStore();
  const [current, setCurrent] = useState<Item | null>(null);

  const draw = () => {
    if (items.length === 0) return;
    const pick = items[Math.floor(Math.random() * items.length)];
    setCurrent(pick);
  };

  useEffect(draw, [items.length]);

  return (
    <Screen>
      <ScreenHeader title="serendipity" subtitle="resurface something forgotten. keep or forget." />
      <ScrollView contentContainerStyle={styles.feed}>
        {current ? <Card item={current} /> : <EmptyState icon="🎲" title="nothing yet." subtitle="save something first." />}
      </ScrollView>
      <View style={styles.actions}>
        <Button title="skip" variant="secondary" onPress={draw} />
        <Button title="keep →" onPress={draw} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  feed: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
  actions: { flexDirection: "row", gap: spacing.md, padding: spacing.xl },
});
