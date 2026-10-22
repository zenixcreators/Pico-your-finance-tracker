export const fontFamily = {
  display: "plus-jakarta-sans-semibold", // Sans UI / Display for headlines
  displayBold: "clash-display",          // Bold Display for hero titles
  body: "plus-jakarta-sans",              // Sans UI for body text
  bodyMedium: "plus-jakarta-sans-semibold", // Sans UI semi-bold for buttons, chips, titles
  bodySemiBold: "plus-jakarta-sans-semibold",
  mono: "jetbrains-mono",                 // Tabular mono for dates & metrics
  monoBold: "jetbrains-mono-bold",        // Bold tabular mono for monetary integers
} as const;

export const fontSize = {
  eyebrow: 12,
  cardEyebrow: 12,
  chip: 13,
  body: 14,          // Subtitles / dates: 14px Regular #5F6368
  cardTitle: 16,     // Card titles / merchant: 16px SemiBold
  sectionHeader: 20, // Section headings: 20-22px
  greeting: 24,
  accountTotal: 36,  // Account total: 36px
  hero: 36,
} as const;

export const fontWeight = {
  regular: "400" as const,
  medium: "500" as const,
  semiBold: "600" as const,
  bold: "700" as const,
} as const;

export const letterSpacing = {
  tight: -0.5,
  normal: 0,
  chip: 0.1,
  cardEyebrow: 0.1,
  eyebrow: 0.1,
} as const;

export const lineHeight = {
  display: 1.2,
  body: 1.45,
} as const;

export const amountFontVariant = ["tabular-nums"] as const;
