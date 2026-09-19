import type { SaveInput } from "@mymind/core";
import { saveMachine } from "@mymind/data";
import { useMachine } from "@xstate/react";
import { router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { Button, Input, Screen } from "../src/design/components";
import { colors, spacing, typography } from "../src/design/tokens";

export default function Save() {
  const [state, send] = useMachine(saveMachine);
  const { error } = state.context;

  const saveUrl = () => {
    const url = (globalThis as unknown as { _saveUrl?: string })._saveUrl?.trim();
    if (!url) return;
    send({ type: "CAPTURE", input: { kind: "url", url } satisfies SaveInput });
  };

  const saveNote = () => {
    const text = (globalThis as unknown as { _saveText?: string })._saveText?.trim();
    if (!text) return;
    send({ type: "CAPTURE", input: { kind: "text", text } satisfies SaveInput });
  };

  return (
    <Screen style={{ flex: 1, backgroundColor: colors.bg.base, padding: spacing.xxl }}>
      <Text
        style={{
          color: colors.text.primary,
          fontSize: typography.xxl,
          fontWeight: typography.bold,
        }}
      >
        save to your mind
      </Text>
      <Text
        style={{
          color: colors.text.secondary,
          fontSize: typography.md,
          marginTop: spacing.xs,
          marginBottom: spacing.xxl,
        }}
      >
        a link, a thought, an image — ai handles the rest.
      </Text>

      {state.value === "idle" || state.value === "error" ? (
        <>
          <Text style={labelStyle}>url</Text>
          <UrlInput />
          <Button title="save link" onPress={saveUrl} style={{ marginTop: spacing.lg }} />

          <View
            style={{
              height: 1,
              backgroundColor: colors.border.default,
              marginVertical: spacing.xxl,
            }}
          />

          <Text style={labelStyle}>note</Text>
          <NoteInput />
          <Button title="save note" onPress={saveNote} style={{ marginTop: spacing.lg }} />
        </>
      ) : null}

      {state.value === "enriching" || state.value === "persisting" ? (
        <View style={{ alignItems: "center", marginTop: spacing.xxxl, gap: spacing.md }}>
          <ActivityIndicator color={colors.accent.DEFAULT} />
          <Text style={{ color: colors.text.secondary, fontSize: typography.md }}>
            {state.value === "persisting" ? "saving…" : "ai is organizing…"}
          </Text>
        </View>
      ) : null}

      {state.value === "done" ? (
        <View style={{ alignItems: "center", marginTop: spacing.xxxl, gap: spacing.md }}>
          <Text
            style={{
              color: colors.success,
              fontSize: typography.xl,
              fontWeight: typography.semibold,
            }}
          >
            ✓ saved
          </Text>
          <Button
            title="done"
            onPress={() => {
              send({ type: "RESET" });
              router.back();
            }}
          />
        </View>
      ) : null}

      {state.value === "error" ? (
        <View style={{ alignItems: "center", marginTop: spacing.xxxl, gap: spacing.md }}>
          <Text style={{ color: colors.error, fontSize: typography.md }}>
            {error ?? "something went wrong"}
          </Text>
          <Button title="retry" onPress={() => send({ type: "RETRY" })} />
          <Button title="cancel" variant="ghost" onPress={() => send({ type: "RESET" })} />
        </View>
      ) : null}
    </Screen>
  );
}

const labelStyle = {
  color: colors.text.secondary,
  fontSize: typography.sm,
  marginBottom: spacing.sm,
  textTransform: "uppercase" as const,
  letterSpacing: 1,
};

function UrlInput() {
  return (
    <Input
      placeholder="https://…"
      keyboardType="url"
      autoCapitalize="none"
      onChangeText={(t) => {
        (globalThis as unknown as { _saveUrl?: string })._saveUrl = t;
      }}
    />
  );
}

function NoteInput() {
  return (
    <Input
      placeholder="a thought, a quote, an idea…"
      multiline
      onChangeText={(t) => {
        (globalThis as unknown as { _saveText?: string })._saveText = t;
      }}
    />
  );
}
