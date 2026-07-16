export const colors = {
  bgBase: "#FFFFFF",
  bgSurface: "rgba(0, 0, 0, 0.035)",
  bgElevated: "rgba(0, 0, 0, 0.07)",
  glassStrong: "rgba(0, 0, 0, 0.12)",
  glassSoft: "rgba(255, 255, 255, 0.72)",
  glassHighlight: "rgba(0, 0, 0, 0.12)",
  glassShadow: "#000000",
  ink: "#050505",
  white: "#FFFFFF",
  grayLight: "#3A3A3A",
  grayMedium: "#696969",
  success: "#10B981",
  danger: "#EF4444",
  warning: "#F59E0B",
  info: "#3B82F6",
  textPrimary: "#050505",
  textSecondary: "#555555",
  textDisabled: "#9A9A9A",
  borderSubtle: "rgba(0, 0, 0, 0.12)",
  borderActive: "#050505",
  transparent: "transparent",
  overlay: "rgba(255, 255, 255, 0.72)"
} as const;

export type ColorName = keyof typeof colors;

export const categoryColors = [
  "#050505",
  "#242424",
  "#3D3D3D",
  "#5A5A5A",
  "#777777",
  "#949494"
] as const;

export const withOpacity = (hex: string, opacity: number): string => {
  const alpha = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");

  return `${hex}${alpha}`;
};
