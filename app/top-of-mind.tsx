import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Card } from "../src/components/Card";
import { useStore } from "../src/client/store";
import { colors, spacing, typography } from "../src/design/tokens";
import { EmptyState, Screen, ScreenHeader } from "../src/design/components";

export default function TopOfMind() {
  const { items } = useStore();
  const pinned = items.filter((i) => i.isTopOfMind);

  return (
    <Screen>
      <ScreenHeader title="top of mind" subtitle="what is top of mind right now." />
      <ScrollView contentContainerStyle={styles.feed}>
        {pinned.length === 0 ? (
          <EmptyState
            icon="📌"
            title="nothing pinned"
            subtitle="open an item and tap top of mind."
          />
        ) : (
          pinned.map((item) => <Card key={item.id} item={item} />)
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  feed: { paddingHorizontal: spacing.xl, paddingBottom: 40 },
});
