/**
 * Thresholds and color definitions for Pico Daily Budget widget state evaluation.
 */
export const PICO_CONFIG = {
  UNDER_HIGH_RATIO: 0.60,
  UNDER_RATIO: 0.80,
  NEAR_LIMIT_RATIO: 1.00,
  SLIGHTLY_OVER_RATIO: 1.10,
  OVER_RATIO: 1.30,
  STREAK_MIN_DAYS: 3,

  // Colors
  COLOR_POSITIVE: "#188038", // Subtle green
  COLOR_NEUTRAL: "#1A73E8",  // Blue
  COLOR_WARNING: "#F9AB00",  // Amber
  COLOR_WARNING_TEXT: "#B06000",
  COLOR_NEGATIVE: "#D93025", // Controlled Red

  // Progress Bar thresholds
  PROGRESS_BLUE_LIMIT: 0.80,
  PROGRESS_AMBER_LIMIT: 1.00,
} as const;
