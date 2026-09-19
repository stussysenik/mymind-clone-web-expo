import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useStore } from "../src/client/store";
import { Card } from "../src/components/Card";
import type { Item } from "../src/db/schema";
import { Button, EmptyState, Screen, ScreenHeader } from "../src/design/components";
import { spacing } from "../src/design/tokens";

export default function Serendipity() {
  const { items } = useStore();
  const [current, setCurrent] = useState<Item | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const draw = useCallback(() => {
    const pool = itemsRef.current;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setCurrent(pick);
  }, []);

  useEffect(() => {
    if (!current) draw();
  }, [current, draw]);

  return (
    <Screen>
      <ScreenHeader title="serendipity" subtitle="resurface something forgotten. keep or forget." />
      <ScrollView contentContainerStyle={styles.feed}>
        {current ? (
          <Card item={current} />
        ) : (
          <EmptyState icon="🎲" title="nothing yet." subtitle="save something first." />
        )}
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
