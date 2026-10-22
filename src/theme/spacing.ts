export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48
} as const;

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,      // Inputs, FAB
  lg: 20,
  xl: 24,      // Cards 24px radius
  "2xl": 28,   // Large cards 28px
  card: 24,    // Default Material 3 card radius
  navPill: 14, // Nav active indicator pill radius
  fab: 14,     // FAB radius
  pill: 100,   // Fully pill-shaped buttons
  full: 9999
} as const;

export const layout = {
  navHeight: 62,       // Compact bottom nav height ~62px
  navPillWidth: 52,    // Compact active pill width 52px
  navPillHeight: 28,   // Compact active pill height 28px
  fabSize: 48,         // Compact FAB size 48px
  touchTargetMin: 48,
} as const;
