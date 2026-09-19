// ── Design System Components ───────────────────────────────────────
// Reusable primitives built on the tokens. All StyleSheet-based.
import { Pressable, Text, TextInput, type TextStyle, View, type ViewStyle } from "react-native";
import { colors, radii, shadows, spacing, typography } from "./tokens";

// ── Button ─────────────────────────────────────────────────────────
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonBase: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: spacing.sm,
};

const buttonSizes: Record<ButtonSize, ViewStyle> = {
  sm: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radii.md },
  md: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radii.lg },
  lg: { paddingHorizontal: 20, paddingVertical: spacing.lg, borderRadius: radii.lg },
};

const buttonVariants: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: colors.accent.DEFAULT },
  secondary: {
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: colors.error },
};

const buttonTextColors: Record<ButtonVariant, TextStyle> = {
  primary: { color: "#fff" },
  secondary: { color: colors.text.primary },
  ghost: { color: colors.accent.DEFAULT },
  danger: { color: "#fff" },
};

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        buttonBase,
        buttonSizes[size],
        buttonVariants[variant],
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text
        style={{
          fontSize: typography.md,
          fontWeight: typography.semibold,
          ...buttonTextColors[variant],
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

// ── Input ──────────────────────────────────────────────────────────
const inputBase: TextStyle = {
  backgroundColor: colors.bg.card,
  borderRadius: radii.lg,
  paddingHorizontal: spacing.xl,
  paddingVertical: spacing.md,
  color: colors.text.primary,
  fontSize: typography.md,
  borderWidth: 1,
  borderColor: colors.border.default,
};

export function Input({
  placeholder,
  value,
  onChangeText,
  multiline = false,
  autoFocus = false,
  keyboardType,
  autoCapitalize,
  style,
}: {
  placeholder?: string;
  value?: string;
  onChangeText: (t: string) => void;
  multiline?: boolean;
  autoFocus?: boolean;
  keyboardType?: "default" | "url" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  style?: ViewStyle;
}) {
  return (
    <TextInput
      placeholder={placeholder}
      placeholderTextColor={colors.text.secondary}
      value={value}
      onChangeText={onChangeText}
      multiline={multiline}
      autoFocus={autoFocus}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      style={[inputBase, multiline && { minHeight: 100, textAlignVertical: "top" }, style]}
    />
  );
}

// ── Badge ──────────────────────────────────────────────────────────
export function Badge({ label }: { label: string }) {
  return (
    <View
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: radii.full,
        backgroundColor: colors.bg.surface,
        borderWidth: 1,
        borderColor: colors.border.default,
      }}
    >
      <Text
        style={{
          color: colors.text.secondary,
          fontSize: typography.xs,
          fontWeight: typography.medium,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

// ── Sheet (modal bottom sheet) ─────────────────────────────────────
export function Sheet({
  visible,
  onClose,
  children,
}: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!visible) return null;
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.bg.overlay,
        justifyContent: "flex-end",
      }}
    >
      <Pressable
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        onPress={onClose}
      />
      <View
        style={{
          backgroundColor: colors.bg.surface,
          borderTopLeftRadius: radii.xl,
          borderTopRightRadius: radii.xl,
          padding: spacing.xxl,
          paddingBottom: spacing.xxl + spacing.xxl,
          ...shadows.lg,
        }}
      >
        <View
          style={{
            width: 40,
            height: 4,
            borderRadius: radii.full,
            backgroundColor: colors.border.strong,
            alignSelf: "center",
            marginBottom: spacing.xxl,
          }}
        />
        {children}
      </View>
    </View>
  );
}

// ── EmptyState ─────────────────────────────────────────────────────
export function EmptyState({
  icon = "🌊",
  title,
  subtitle,
  action,
}: { icon?: string; title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: spacing.huge + spacing.xl,
        paddingHorizontal: spacing.xxl,
      }}
    >
      <Text style={{ fontSize: 48, marginBottom: spacing.xl }}>{icon}</Text>
      <Text
        style={{
          color: colors.text.primary,
          fontSize: typography.xl,
          fontWeight: typography.semibold,
          marginBottom: spacing.sm,
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            color: colors.text.secondary,
            fontSize: typography.md,
            textAlign: "center",
            lineHeight: typography.normal * typography.md,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.xl }}>{action}</View> : null}
    </View>
  );
}

// ── Screen wrapper ─────────────────────────────────────────────────
export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[{ flex: 1, backgroundColor: colors.bg.base }, style]}>{children}</View>;
}

export function ScreenHeader({
  title,
  subtitle,
  right,
}: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: spacing.xxl,
        paddingVertical: spacing.lg,
      }}
    >
      <View>
        <Text
          style={{
            color: colors.text.primary,
            fontSize: typography.xxl,
            fontWeight: typography.bold,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{ color: colors.text.secondary, fontSize: typography.sm, marginTop: spacing.xs }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

// ── Divider ────────────────────────────────────────────────────────
export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: 1, backgroundColor: colors.border.subtle }, style]} />;
}

// ── ColorDot ───────────────────────────────────────────────────────
export function ColorDot({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radii.full, backgroundColor: color }} />
  );
}
