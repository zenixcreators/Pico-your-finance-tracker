import React, { useEffect, useState } from "react";
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useReducedMotion,
} from "react-native-reanimated";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { requestPostNotificationPermission } from "@/utils/permissionUtils";
import {
  getSavedOnboardingStep,
  saveOnboardingStep,
  clearSavedOnboardingStep,
} from "./onboardingStorage";

import { Screen1Intro } from "./Screen1Intro";
import { Screen2Control } from "./Screen2Control";
import { Screen3Budget } from "./Screen3Budget";
import { Screen4Permissions } from "./Screen4Permissions";
import { Screen5Ready } from "./Screen5Ready";
import { PermissionGuideModal } from "@/components/modals/PermissionGuideModal";

type OnboardingShellProps = {
  onFinishOnboarding: (
    userName: string,
    monthlyBudget: number,
    openAddExpense?: boolean
  ) => void;
};

export function OnboardingShell({ onFinishOnboarding }: OnboardingShellProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { settings, checkNotificationPermission, requestPermissions } = useMoneyStore();

  const [step, setStep] = useState<number>(1);
  const [budgetString, setBudgetString] = useState<string>(
    settings.monthlyBudget ? String(settings.monthlyBudget) : ""
  );
  const [isAutoCaptureOn, setIsAutoCaptureOn] = useState<boolean>(false);
  const [replayTrigger, setReplayTrigger] = useState<number>(0);

  // Resume saved step on mount
  useEffect(() => {
    getSavedOnboardingStep().then((saved) => {
      setStep(saved);
    });
  }, []);

  // Save step on change
  useEffect(() => {
    saveOnboardingStep(step);
  }, [step]);

  // Check real notification permission status for Screen 5
  useEffect(() => {
    checkNotificationPermission().then((status) => {
      setIsAutoCaptureOn(status === "authorized");
    });
  }, [checkNotificationPermission]);

  // Android hardware back button handler
  useEffect(() => {
    const onBackPress = () => {
      if (step > 1) {
        setStep((prev) => prev - 1);
        return true;
      }
      return true; // Step 1: do nothing
    };

    const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => subscription.remove();
  }, [step]);

  const handleFinish = (openAddExpense = false) => {
    clearSavedOnboardingStep();
    const numericBudget = parseInt(budgetString.replace(/[^\d]/g, ""), 10) || 0;
    // Keep userName unchanged
    onFinishOnboarding(settings.userName || "User", numericBudget, openAddExpense);
  };

  const [showPermissionGuideModal, setShowPermissionGuideModal] = useState(false);

  const handleAllowPermissions = () => {
    setShowPermissionGuideModal(true);
  };

  const handleGrantPermissionFromModal = async () => {
    await requestPostNotificationPermission().catch(() => undefined);
    await requestPermissions().catch(() => undefined);
    const status = await checkNotificationPermission();
    setIsAutoCaptureOn(status === "authorized");
    setStep(5);
  };

  const handleHeroTap = () => {
    if (step === 1 || step === 3 || step === 5) {
      setReplayTrigger((prev) => prev + 1);
    }
  };

  const parsedBudget = parseInt(budgetString.replace(/[^\d]/g, ""), 10) || 0;
  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16) + 4,
          paddingBottom: Math.max(insets.bottom, 16) + 4,
        },
      ]}
    >
      {/* Top Bar: Back Chevron, 5-Segment Progress Bar, Skip Button */}
      <View style={styles.topBar}>
        {/* Back Chevron (Hidden on Step 1) */}
        {step > 1 ? (
          <Pressable
            onPress={() => setStep((prev) => prev - 1)}
            accessibilityLabel="Go to previous step"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.backBtnPlaceholder} />
        )}

        {/* 5-Segment Progress Bar */}
        <View
          style={styles.progressTrack}
          accessibilityLabel={`Step ${step} of 5`}
          accessibilityRole="progressbar"
        >
          {[1, 2, 3, 4, 5].map((s) => (
            <View
              key={s}
              style={[
                styles.segment,
                step >= s && styles.segmentFilled,
              ]}
            />
          ))}
        </View>

        {/* Skip Button (Visible on Steps 1 & 2 only) */}
        {step === 1 || step === 2 ? (
          <Pressable
            onPress={() => setStep(3)}
            accessibilityLabel="Skip to budget setup"
            style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipBtnPlaceholder} />
        )}
      </View>

      {/* Screen Content Body with Reanimated Slide/Fade Transitions */}
      <View style={styles.screenBody}>
        <Animated.View
          key={step}
          style={StyleSheet.absoluteFill}
        >
          <Pressable style={styles.heroTouchable} onPress={handleHeroTap}>
            {step === 1 && (
              <Screen1Intro
                onNext={() => setStep(2)}
                replayTrigger={replayTrigger}
              />
            )}

            {step === 2 && (
              <Screen2Control
                onNext={() => setStep(3)}
                replayTrigger={replayTrigger}
              />
            )}

            {step === 3 && (
              <Screen3Budget
                budgetString={budgetString}
                setBudgetString={setBudgetString}
                onNext={() => setStep(4)}
                onSkipBudget={() => {
                  setBudgetString("");
                  setStep(4);
                }}
                replayTrigger={replayTrigger}
              />
            )}

            {step === 4 && (
              <Screen4Permissions
                onAllow={handleAllowPermissions}
                onNotNow={() => setStep(5)}
                permissionGranted={isAutoCaptureOn}
                replayTrigger={replayTrigger}
              />
            )}

            {step === 5 && (
              <Screen5Ready
                isAutoCaptureOn={isAutoCaptureOn}
                budgetVal={parsedBudget}
                onGoHome={() => handleFinish(false)}
                onAddFirstExpense={() => handleFinish(true)}
                replayTrigger={replayTrigger}
              />
            )}
          </Pressable>
        </Animated.View>
      </View>

      <PermissionGuideModal
        visible={showPermissionGuideModal}
        onClose={() => {
          setShowPermissionGuideModal(false);
          setStep(5);
        }}
        onGrantPermission={handleGrantPermissionFromModal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgBase,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
    height: 36,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnPlaceholder: {
    width: 36,
  },
  progressTrack: {
    flex: 1,
    flexDirection: "row",
    gap: 4,
    marginHorizontal: 12,
    height: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E8EAED",
  },
  segmentFilled: {
    backgroundColor: colors.primary, // #1A73E8
  },
  skipBtn: {
    height: 36,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  skipBtnPlaceholder: {
    width: 36,
  },
  screenBody: {
    flex: 1,
    position: "relative",
  },
  heroTouchable: {
    flex: 1,
  },
  pressed: {
    opacity: 0.88,
  },
});
