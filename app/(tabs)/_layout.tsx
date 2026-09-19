import { Tabs } from "expo-router";
import { Text, View, StyleSheet } from "react-native";
import { colors, spacing, typography } from "../../src/design/tokens";

const TAB_ICONS: Record<string, string> = {
  index: "◧",
  spaces: "✦",
  search: "⌕",
  settings: "⚙",
};

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <Text style={[styles.icon, focused && styles.iconFocused]}>
      {TAB_ICONS[name] ?? "○"}
    </Text>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.accent.DEFAULT,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarLabelStyle: styles.label,
        tabBarIconStyle: styles.iconWrap,
        tabBarBackground: () => <View style={styles.tabBarBg} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "mind",
          tabBarIcon: ({ focused }) => <TabIcon name="index" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="spaces"
        options={{
          title: "spaces",
          tabBarIcon: ({ focused }) => <TabIcon name="spaces" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "search",
          tabBarIcon: ({ focused }) => <TabIcon name="search" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "settings",
          tabBarIcon: ({ focused }) => <TabIcon name="settings" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.bg.surface,
    borderTopColor: colors.border.subtle,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabBarBg: {
    flex: 1,
    backgroundColor: colors.bg.surface,
  },
  label: {
    fontSize: typography.xs,
    fontWeight: typography.medium,
  },
  iconWrap: {
    marginBottom: 2,
  },
  icon: {
    fontSize: 20,
    color: colors.text.tertiary,
  },
  iconFocused: {
    color: colors.accent.DEFAULT,
  },
});
