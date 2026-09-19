// ── Design Tokens ──────────────────────────────────────────────────
// Single source of truth for the MyMind design system.
// Dark "private oasis" palette with warm accents.

export const colors = {
  bg: {
    base: "#0E0F12",
    surface: "#17181C",
    card: "#1E2026",
    elevated: "#24262E",
    overlay: "rgba(0,0,0,0.6)",
  },
  border: { default: "#2A2D35", subtle: "#1E2026", strong: "#3A3D45" },
  text: { primary: "#ECEDEF", secondary: "#8A8F99", tertiary: "#5A5F69", inverse: "#0E0F12" },
  accent: { DEFAULT: "#6C8CFF", hover: "#5A7AFF", muted: "rgba(108,140,255,0.15)" },
  success: "#5BCB8C",
  warning: "#EFCB6B",
  error: "#E55B5B",
  info: "#4FD0D0",
  warm: "#F2A07A",
  anchor: {
    blue: "#6C8CFF",
    orange: "#F2A07A",
    green: "#5BCB8C",
    yellow: "#EFCB6B",
    red: "#E55B5B",
    purple: "#B07AFF",
    teal: "#4FD0D0",
    pink: "#E87BA8",
  },
} as const;

// Numeric keys for Tachyons-style spacing + named aliases for readable code
export const spacing = {
  "0": 0,
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  "8": 32,
  "9": 36,
  "10": 40,
  "11": 48,
  "12": 56,
  "13": 64,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  huge: 32,
} as const;

export type SpacingKey = keyof typeof spacing;

export const radii = { sm: 6, md: 10, lg: 14, xl: 18, full: 999 } as const;

export const typography = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.7,
  regular: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
} as const;

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
} as const;

export const animation = { fast: 150, normal: 250, slow: 400 } as const;

export type AnchorColor = keyof typeof colors.anchor;
