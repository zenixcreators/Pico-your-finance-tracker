import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
} from "react-native-reanimated";
import { useEffect, useRef, useState } from "react";

export const durations = {
  fast: 180,
  normal: 450,
  slow: 550,
} as const;

export const easing = Easing.bezier(0.22, 1, 0.36, 1);

export const stagger = 80;

export const springConfig = {
  damping: 24,
  stiffness: 120,
  mass: 1,
};

export function getSectionEntering(
  index: number,
  variant: "rise" | "scaleIn" | "slideLeft" | "slideRight" = "rise"
) {
  const delay = index * stagger;
  if (variant === "scaleIn") {
    return FadeIn.duration(durations.normal)
      .delay(delay)
      .easing(easing)
      .withInitialValues({ transform: [{ scale: 0.94 }] });
  }
  if (variant === "slideLeft") {
    return FadeIn.duration(durations.normal)
      .delay(delay)
      .easing(easing)
      .withInitialValues({ transform: [{ translateX: -24 }] });
  }
  if (variant === "slideRight") {
    return FadeIn.duration(durations.normal)
      .delay(delay)
      .easing(easing)
      .withInitialValues({ transform: [{ translateX: 24 }] });
  }
  return FadeInDown.duration(durations.normal)
    .delay(delay)
    .easing(easing)
    .withInitialValues({ transform: [{ translateY: 28 }, { scale: 0.97 }] });
}

export function useTween(
  target: number,
  duration: number = 300,
  reduceMotion: boolean = false,
  from?: number,
  resetKey?: string | number
): number {
  const safeTarget = Number.isNaN(target) || !Number.isFinite(target) ? 0 : target;
  const initialVal = from !== undefined ? from : safeTarget;

  const [val, setVal] = useState(initialVal);
  const startValRef = useRef(initialVal);
  const startTimeRef = useRef<number | null>(null);
  const prevResetKeyRef = useRef(resetKey);

  useEffect(() => {
    if (reduceMotion) {
      setVal(safeTarget);
      return;
    }

    const isReset = resetKey !== undefined && resetKey !== prevResetKeyRef.current;
    if (isReset) {
      prevResetKeyRef.current = resetKey;
      const start = from !== undefined ? from : 0;
      setVal(start);
      startValRef.current = start;
    } else {
      if (val === safeTarget) return;
      startValRef.current = val;
    }

    startTimeRef.current = null;
    let animFrame: number;

    const step = (now: number) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = progress === 1 ? safeTarget : startValRef.current + (safeTarget - startValRef.current) * eased;
      setVal(current);

      if (progress < 1) {
        animFrame = requestAnimationFrame(step);
      }
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [safeTarget, duration, reduceMotion, resetKey, from]);

  return val;
}
