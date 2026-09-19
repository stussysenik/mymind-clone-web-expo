import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { boot } from "../src/config";
import { colors, spacing, typography } from "../src/design/tokens";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    boot()
      .then(() => setReady(true))
      .catch((e) => setError(String(e)));
  }, []);

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg.base,
          alignItems: "center",
          justifyContent: "center",
          padding: spacing.xxl,
        }}
      >
        <Text style={{ color: colors.error, fontSize: typography.lg, textAlign: "center" }}>
          failed to start: {error}
        </Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg.base,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={colors.accent.DEFAULT} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg.base },
          headerTintColor: colors.text.primary,
          headerTitleStyle: { fontWeight: "600" },
          contentStyle: { backgroundColor: colors.bg.base },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ presentation: "fullScreenModal" }} />
        <Stack.Screen name="save" options={{ presentation: "modal" }} />
        <Stack.Screen name="top-of-mind" options={{ title: "top of mind" }} />
        <Stack.Screen name="serendipity" options={{ title: "serendipity" }} />
      </Stack>
    </View>
  );
}
