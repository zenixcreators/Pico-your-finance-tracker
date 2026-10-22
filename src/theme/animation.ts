import { Easing } from "react-native-reanimated";

export const animationTokens = {
  duration: {
    fast: 250,      // Nav pill transition, press animations
    normal: 300,    // Tab shift / screen transitions
    slow: 350,      // Screen entrance fade
    progress: 400,  // Progress bar fill animation
    stagger: 50,    // Row stagger delay
  },
  easing: Easing.bezier(0.2, 0, 0, 1), // Material 3 standard easing
  maxStaggeredRows: 6,
} as const;
