export const colors = {
  // Google Pay / Material 3 Light Tokens
  primary: "#1A73E8",          // Google Blue primary action
  primaryContainer: "#E8F0FE", // Tonal buttons, active chips, active nav indicator pill
  navBackground: "#E8F0FE",    // Material 3 light-blue navigation surface
  navActiveSurface: "#1A73E8",  // Google blue selected capsule
  navInactiveIcon: "#5F6368",   // Material gray inactive icons
  navActiveContent: "#FFFFFF",
  bgBase: "#F8F9FA",           // Off-white background
  bgSurface: "#FFFFFF",        // Card surfaces
  bgSurfaceSubtle: "#F7F9FC",   // Low-emphasis tonal card surface
  bgElevated: "#F1F3F4",       // Tonal surfaces / subtle hover
  bgMuted: "#E8EAED",          // Input background / track fill / disabled button fill

  // Typography Tokens
  textPrimary: "#202124",     // Primary text contrast 12.6:1
  textSecondary: "#5F6368",   // Secondary subtext contrast 4.6:1
  textMuted: "#70757A",       // Labels & captions
  textDisabled: "#9AA0A6",    // Disabled / placeholders contrast
  white: "#FFFFFF",

  // Border Tokens
  borderSubtle: "#DADCE0",    // 1px flat card border & nav top border
  borderMedium: "#BDC1C6",    // Active inputs
  borderActive: "#1A73E8",    // Focused state

  // Semantic Signals
  positive: "#188038", // Income / Money In (Google Green)
  negative: "#D93025", // Expense / Money Out (Google Red)
  warning: "#F9AB00",  // Alert / Amber (>80% budget)
  textWarning: "#B06000", // Darker amber for text contrast at 80% or above

  // Category Row Progress Bar Tokens
  progressTrack: "#E8F0FE",
  progressFill: "#1A73E8",
  progressWarning: "#F9AB00",
  progressDanger: "#D93025",

  // Scrims, Overlays & Ripples
  scrim40: "rgba(0, 0, 0, 0.4)",
  scrim32: "rgba(0, 0, 0, 0.32)",
  rippleWhite: "rgba(255, 255, 255, 0.2)",
  rippleBlue: "rgba(26, 115, 232, 0.12)",
  rippleRed: "rgba(217, 48, 37, 0.12)",
  positiveContainer: "rgba(24, 128, 56, 0.12)",
  shadow: "#000000",
  darkTextLink: "#8AB4F8",
  borderVariant: "#C4C7C5",

  // Legacy Mappings for Backwards Compatibility
  accent: "#1A73E8",
  brand: "#1A73E8",
  success: "#188038",
  danger: "#D93025",
  info: "#1A73E8",
  navbtns: "#202124",

  transparent: "transparent",
  overlay: "rgba(32, 33, 36, 0.4)",
  glassShadow: "rgba(60, 64, 67, 0.08)",

  // Google Four-Color Set (Exclusively for category icons, illustrations & charts)
  googleBlue: "#4285F4",
  googleRed: "#EA4335",
  googleYellow: "#FBBC04",
  googleGreen: "#34A853",

  // Header Ambient Gradient Blobs (#D2E3FC, #E8F0FE, #E6F4EA, #FCE8E6)
  blobBlue: "#D2E3FC",
  blobContainer: "#E8F0FE",
  blobGreen: "#E6F4EA",
  blobRed: "#FCE8E6",

  // Subtle Auras
  auraRed: "rgba(234, 67, 53, 0.08)",
  auraBlue: "rgba(26, 115, 232, 0.08)"
} as const;

export const darkColors = {
  primary: "#8AB4F8",
  primaryContainer: "#3C4043",
  navBackground: "#2B2E31",
  bgBase: "#202124",
  bgSurface: "#303134",
  bgElevated: "#3C4043",
  bgMuted: "#4A4D51",

  textPrimary: "#E8EAED",
  textSecondary: "#9AA0A6",
  textMuted: "#80868B",
  textDisabled: "#5F6368",
  white: "#FFFFFF",

  borderSubtle: "#3C4043",
  borderMedium: "#5F6368",
  borderActive: "#8AB4F8",

  positive: "#81C995",
  negative: "#F28B82",
  warning: "#FDD663",
  info: "#8AB4F8",

  progressTrack: "#3C4043",
  progressFill: "#8AB4F8",
  progressWarning: "#FDD663",
  progressDanger: "#F28B82",

  accent: "#8AB4F8",
  brand: "#8AB4F8",
  success: "#81C995",
  danger: "#F28B82",
  navbtns: "#E8EAED",

  transparent: "transparent",
  overlay: "rgba(0, 0, 0, 0.6)",
  glassShadow: "rgba(0, 0, 0, 0.2)",

  googleBlue: "#8AB4F8",
  googleRed: "#F28B82",
  googleYellow: "#FDD663",
  googleGreen: "#81C995",

  blobBlue: "#2A3859",
  blobContainer: "#3C4043",
  blobGreen: "#1E3A2B",
  blobRed: "#3C2424"
} as const;

export type ColorName = keyof typeof colors;

export const categoryColors = [
  "#4285F4", // Google Blue
  "#34A853", // Google Green
  "#EA4335", // Google Red
  "#FBBC04", // Google Yellow
  "#129EAF", // Google Cyan/Teal
  "#A142F4", // Material Purple
  "#FA903E", // Material Orange
  "#E52592"  // Material Pink
] as const;

export const withOpacity = (hex: string, opacity: number): string => {
  if (hex.startsWith("rgba")) return hex;
  const alpha = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");

  return `${hex}${alpha}`;
};
