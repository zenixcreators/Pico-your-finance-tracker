import React from "react";
import { Modal } from "react-native";
import * as Haptics from "expo-haptics";

import { useMoneyStore } from "@/state/MoneyStore";
import { OnboardingShell } from "@/onboarding/OnboardingShell";

export function OnboardingModal() {
  const { settings, loading, updateSettings } = useMoneyStore();

  if (loading || settings.hasOnboarded) {
    return null;
  }

  const handleFinishOnboarding = (
    userName: string,
    monthlyBudget: number,
    openAddExpense = false
  ) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);

    updateSettings({
      userName: userName || "User",
      monthlyBudget,
      hasOnboarded: true,
    });
  };

  return (
    <Modal
      visible={!settings.hasOnboarded}
      animationType="none"
      transparent={false}
      statusBarTranslucent
    >
      <OnboardingShell onFinishOnboarding={handleFinishOnboarding} />
    </Modal>
  );
}
