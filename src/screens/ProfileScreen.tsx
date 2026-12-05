import { useCallback, useEffect, useState } from "react";
import { Alert, AppState, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { getSectionEntering } from "@/animations/motion";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors, darkColors, withOpacity } from "@/theme/colors";
import { layout, radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { DebugLogsScreen } from "./DebugLogsScreen";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen } from "@/components/ui/AnimatedScreen";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ListRow } from "@/components/ui/ListRow";
import { ImportHistoryScreen } from "./ImportHistoryScreen";
import { hasSecurePin } from "@/utils/security";
import { SetPinModal } from "@/components/modals/SetPinModal";
import { ExportModal } from "@/components/modals/ExportModal";
import { PermissionGuideModal } from "@/components/modals/PermissionGuideModal";
import { SuccessModal } from "@/components/modals/SuccessModal";
import * as LocalAuthentication from "expo-local-authentication";

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const isDark = false;
  const focusKey = isFocused ? "focused" : "unfocused";
  const {
    categories,
    clearAllData,
    settings,
    transactions,
    updateSettings,
    requestPermissions,
    checkNotificationPermission
  } = useMoneyStore();
  const [showDebug, setShowDebug] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSetPin, setShowSetPin] = useState(false);
  const [showPermissionGuideModal, setShowPermissionGuideModal] = useState(false);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);
  const [permissionState, setPermissionState] = useState<string | null>(null);
  const [successModal, setSuccessModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: "",
    message: "",
  });

  const [monthlyBudgetText, setMonthlyBudgetText] = useState<string>("");
  const [dailyLimitText, setDailyLimitText] = useState<string>("");

  const currencySymbol = settings.currency || "₹";
  const userInitial = settings.userName ? settings.userName.charAt(0).toUpperCase() : "U";

  useEffect(() => {
    setMonthlyBudgetText(settings.monthlyBudget ? String(settings.monthlyBudget) : "");
    setDailyLimitText(settings.dailyLimit ? String(settings.dailyLimit) : "");
  }, [settings.monthlyBudget, settings.dailyLimit]);

  const handleMonthlyBudgetChange = (val: string) => {
    const cleaned = val.replace(/[^\d]/g, "").slice(0, 8);
    setMonthlyBudgetText(cleaned);
    updateSettings({ monthlyBudget: Number(cleaned) || 0 });
  };

  const handleDailyLimitChange = (val: string) => {
    const cleaned = val.replace(/[^\d]/g, "").slice(0, 8);
    setDailyLimitText(cleaned);
    updateSettings({ dailyLimit: Number(cleaned) || 0 });
  };

  const refreshPermissionState = useCallback(async () => {
    const status = await checkNotificationPermission();
    if (status === "authorized") {
      setIsPermissionGranted(true);
      setPermissionState("Auto-capture active & monitoring");
    } else {
      setIsPermissionGranted(false);
      setPermissionState("Access required · Tap to enable");
    }
  }, [checkNotificationPermission]);

  useEffect(() => {
    refreshPermissionState();
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshPermissionState();
      }
    });
    return () => sub.remove();
  }, [refreshPermissionState]);

  const handleRequestPermissions = () => {
    setShowPermissionGuideModal(true);
  };

  const handleBatterySettings = () => {
    if (Platform.OS === "android") {
      try {
        Linking.sendIntent("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS");
      } catch {
        Linking.openSettings();
      }
    } else {
      Linking.openSettings();
    }
  };

  const handleExport = () => {
    setShowExportModal(true);
  };

  const confirmReset = () => {
    Alert.alert("Reset app", "This will wipe all data from this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm reset", style: "destructive", onPress: clearAllData }
    ]);
  };

  const handleToggleAppLock = async (enabled: boolean) => {
    if (enabled) {
      const hasPin = await hasSecurePin();
      if (!hasPin && !settings.biometricEnabled) {
        setShowSetPin(true);
        return;
      }
      updateSettings({ lockEnabled: true });
    } else {
      updateSettings({ lockEnabled: false, biometricEnabled: false });
    }
  };

  const handlePromptChangePin = () => {
    setShowSetPin(true);
  };

  if (showImport) {
    return <ImportHistoryScreen onBack={() => setShowImport(false)} />;
  }

  const topPadding = Math.max(insets.top, 24) + 12;
  const bottomPadding = layout.navHeight + Math.max(insets.bottom, 4) + 16;

  return (
    <View style={styles.screen}>
      <View style={styles.backgroundClip} pointerEvents="none">
        <NothingBackground tabName="Profile" />
        <LinearGradient
          colors={["transparent", isDark ? darkColors.bgBase : colors.bgBase]}
          style={styles.gradientOverlay}
        />
      </View>

      <AnimatedScreen>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Title */}
          <Animated.View
            key={`${focusKey}-sec-0`}
            style={styles.header}
            entering={reduceMotion ? undefined : getSectionEntering(0)}
          >
            <Text style={styles.title}>Settings</Text>
          </Animated.View>

          <Modal visible={showDebug} animationType="slide">
            <DebugLogsScreen onBack={() => setShowDebug(false)} />
          </Modal>

          <SetPinModal
            visible={showSetPin}
            onClose={() => setShowSetPin(false)}
            onSuccess={() => {
              updateSettings({ lockEnabled: true });
              setSuccessModal({
                visible: true,
                title: "PIN Saved",
                message: "Your passcode has been updated securely.",
              });
            }}
          />

          <SuccessModal
            visible={successModal.visible}
            title={successModal.title}
            message={successModal.message}
            onClose={() => setSuccessModal((prev) => ({ ...prev, visible: false }))}
          />

          <ExportModal
            visible={showExportModal}
            onClose={() => setShowExportModal(false)}
            transactions={transactions}
            categories={categories}
          />

          {/* GROUP 1: ACCOUNT & BUDGETS */}
          <Animated.View
            key={`${focusKey}-sec-1`}
            style={styles.section}
            entering={reduceMotion ? undefined : getSectionEntering(1)}
          >
            <SectionLabel style={styles.sectionLabel}>ACCOUNT & BUDGETS</SectionLabel>
            <View style={styles.groupCard}>
              {/* Profile Hero Header */}
              <Pressable
                onLongPress={() => {
                  if (__DEV__) {
                    setShowDebug(true);
                  }
                }}
                delayLongPress={2000}
                style={styles.profileHeaderRow}
              >
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{userInitial}</Text>
                </View>
                <View style={styles.profileMeta}>
                  <Text style={styles.userNameText}>{settings.userName || "User"}</Text>
                  <Text style={styles.userSubText}>Personal preferences & targets</Text>
                </View>
              </Pressable>

              <View style={styles.dividerFull} />

              {/* Embedded Stat Counters */}
              <View style={styles.statsRow}>
                <View style={styles.statPill}>
                  <Text style={styles.statVal}>{transactions.length}</Text>
                  <Text style={styles.statLbl}>Expenses</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statVal}>{categories.length}</Text>
                  <Text style={styles.statLbl}>Categories</Text>
                </View>
              </View>

              <View style={styles.dividerFull} />

              <ListRow
                title="Display Name"
                subtitle="Your profile name in app"
                icon="person-outline"
                iconColor="#1A73E8"
                iconBg="rgba(26, 115, 232, 0.12)"
                rightElement={
                  <TextInput
                    style={styles.settingInput}
                    value={settings.userName}
                    onChangeText={(val) => updateSettings({ userName: val })}
                    placeholder="Enter name"
                    placeholderTextColor={colors.textDisabled}
                  />
                }
              />

              <View style={styles.divider} />

              <ListRow
                title="Currency"
                subtitle="Preferred currency symbol"
                icon="cash-outline"
                iconColor="#0D9488"
                iconBg="rgba(13, 148, 136, 0.12)"
                rightElement={
                  <TextInput
                    style={styles.settingInput}
                    value={settings.currency || "₹"}
                    onChangeText={(val) => updateSettings({ currency: val })}
                    placeholder="₹"
                    placeholderTextColor={colors.textDisabled}
                    maxLength={3}
                  />
                }
              />

              <View style={styles.divider} />

              <ListRow
                title="Monthly Limit"
                subtitle="Your spending limit each month"
                icon="wallet-outline"
                iconColor="#2563EB"
                iconBg="rgba(37, 99, 235, 0.12)"
                rightElement={
                  <View style={styles.inputWithPrefix}>
                    <Text style={styles.prefixText}>{currencySymbol}</Text>
                    <TextInput
                      style={styles.settingInput}
                      keyboardType="number-pad"
                      value={monthlyBudgetText}
                      onChangeText={handleMonthlyBudgetChange}
                      placeholder="0"
                      placeholderTextColor={colors.textDisabled}
                      maxLength={8}
                    />
                  </View>
                }
              />

              <View style={styles.divider} />

              <ListRow
                title="Daily Limit"
                subtitle="Target spending cap per day"
                icon="speedometer-outline"
                iconColor="#D97706"
                iconBg="rgba(217, 119, 6, 0.12)"
                rightElement={
                  <View style={styles.inputWithPrefix}>
                    <Text style={styles.prefixText}>{currencySymbol}</Text>
                    <TextInput
                      style={styles.settingInput}
                      keyboardType="number-pad"
                      value={dailyLimitText}
                      onChangeText={handleDailyLimitChange}
                      placeholder="0"
                      placeholderTextColor={colors.textDisabled}
                      maxLength={8}
                    />
                  </View>
                }
              />
            </View>
          </Animated.View>

          {/* GROUP 2: AUTO-CAPTURE & DATA */}
          <Animated.View
            key={`${focusKey}-sec-2`}
            style={styles.section}
            entering={reduceMotion ? undefined : getSectionEntering(2)}
          >
            <SectionLabel style={styles.sectionLabel}>TRACKING & DATA</SectionLabel>
            <View style={styles.groupCard}>
              <ListRow
                title="Automatic Tracking"
                subtitle={permissionState || undefined}
                icon="shield-checkmark-outline"
                iconColor="#10B981"
                iconBg="rgba(16, 185, 129, 0.12)"
                rightElement={
                  isPermissionGranted ? (
                    <View style={styles.grantedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.positive} />
                      <Text style={styles.grantedBadgeText}>Active</Text>
                    </View>
                  ) : (
                    <View style={styles.disabledBadge}>
                      <Text style={styles.disabledBadgeText}>Enable</Text>
                      <Ionicons name="chevron-forward" size={14} color={colors.negative} />
                    </View>
                  )
                }
                onPress={handleRequestPermissions}
              />

              {Platform.OS === "android" && (
                <>
                  <View style={styles.divider} />
                  <ListRow
                    title="Background Access"
                    subtitle="Keep tracking active in the background"
                    icon="battery-charging-outline"
                    iconColor="#F59E0B"
                    iconBg="rgba(245, 158, 11, 0.12)"
                    rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                    onPress={handleBatterySettings}
                  />
                </>
              )}

              <View style={styles.divider} />

              <ListRow
                title="Import"
                subtitle="Import CSV statements or text"
                icon="cloud-upload-outline"
                iconColor="#6366F1"
                iconBg="rgba(99, 102, 241, 0.12)"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={() => setShowImport(true)}
              />

              <View style={styles.divider} />

              <ListRow
                title="Export"
                subtitle="Share your expense history"
                icon="share-outline"
                iconColor="#8B5CF6"
                iconBg="rgba(139, 92, 246, 0.12)"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={handleExport}
              />
            </View>
          </Animated.View>

          {/* GROUP 3: SECURITY & PRIVACY */}
          <Animated.View
            key={`${focusKey}-sec-3`}
            style={styles.section}
            entering={reduceMotion ? undefined : getSectionEntering(3)}
          >
            <SectionLabel style={styles.sectionLabel}>SECURITY & PRIVACY</SectionLabel>
            <View style={styles.groupCard}>
              <ListRow
                title="App Lock"
                subtitle="Require PIN passcode to open app"
                icon="lock-closed-outline"
                iconColor="#4F46E5"
                iconBg="rgba(79, 70, 229, 0.12)"
                rightElement={
                  <Switch
                    value={settings.lockEnabled}
                    onValueChange={handleToggleAppLock}
                    trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                    thumbColor={settings.lockEnabled ? colors.primary : colors.white}
                  />
                }
              />

              {settings.lockEnabled && (
                <>
                  <View style={styles.divider} />
                  <ListRow
                    title="Change PIN"
                    subtitle="Update custom security PIN"
                    icon="key-outline"
                    iconColor="#059669"
                    iconBg="rgba(5, 150, 105, 0.12)"
                    rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                    onPress={handlePromptChangePin}
                  />

                  <View style={styles.divider} />

                  <ListRow
                    title="Fingerprint / Face Unlock"
                    subtitle="Unlock with Fingerprint or Face ID"
                    icon="finger-print-outline"
                    iconColor="#EC4899"
                    iconBg="rgba(236, 72, 153, 0.12)"
                    rightElement={
                      <Switch
                        value={settings.biometricEnabled}
                        onValueChange={async (val) => {
                          if (!val) {
                            updateSettings({ biometricEnabled: false });
                            return;
                          }

                          const [hasHardware, types, isEnrolled] = await Promise.all([
                            LocalAuthentication.hasHardwareAsync(),
                            LocalAuthentication.supportedAuthenticationTypesAsync(),
                            LocalAuthentication.isEnrolledAsync(),
                          ]);

                          if (!hasHardware || types.length === 0 || !isEnrolled) {
                            Alert.alert(
                              "Biometrics unavailable",
                              "Set up fingerprint or face unlock in Android settings before enabling biometric unlock."
                            );
                            return;
                          }

                          updateSettings({ biometricEnabled: true, lockEnabled: true });
                        }}
                        trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                        thumbColor={settings.biometricEnabled ? colors.primary : colors.white}
                      />
                    }
                  />
                </>
              )}

              <View style={styles.divider} />

              <ListRow
                title="Trusted Stores"
                subtitle="Auto-confirm frequent expenses"
                icon="checkmark-circle-outline"
                iconColor="#10B981"
                iconBg="rgba(16, 185, 129, 0.12)"
                rightElement={
                  <Switch
                    value={settings.autoAddTrustedMerchants}
                    onValueChange={(val) => updateSettings({ autoAddTrustedMerchants: val })}
                    trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                    thumbColor={settings.autoAddTrustedMerchants ? colors.primary : colors.white}
                  />
                }
              />

              <View style={styles.divider} />

              <ListRow
                title="Hide Amounts"
                subtitle="Hide balances on main screens"
                icon="eye-off-outline"
                iconColor="#64748B"
                iconBg="rgba(100, 116, 139, 0.12)"
                rightElement={
                  <Switch
                    value={settings.privacyMode}
                    onValueChange={(val) => updateSettings({ privacyMode: val })}
                    trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                    thumbColor={settings.privacyMode ? colors.primary : colors.white}
                  />
                }
              />
            </View>
          </Animated.View>

          {/* GROUP 4: ABOUT & LEGAL */}
          <Animated.View
            key={`${focusKey}-sec-4`}
            style={styles.section}
            entering={reduceMotion ? undefined : getSectionEntering(4)}
          >
            <SectionLabel style={styles.sectionLabel}>ABOUT & LEGAL</SectionLabel>
            <View style={styles.groupCard}>
              <ListRow
                title="Privacy & Data Security"
                subtitle="Read our official privacy policy and terms"
                icon="document-text-outline"
                iconColor="#2563EB"
                iconBg="rgba(37, 99, 235, 0.12)"
                rightElement={<Ionicons name="open-outline" size={18} color={colors.textSecondary} />}
                onPress={() => Linking.openURL("https://zenixcreators.github.io/pico-legal")}
              />

              <View style={styles.divider} />

              <ListRow
                title="Contact Support"
                subtitle="Get help or report a security concern"
                icon="mail-outline"
                iconColor="#0D9488"
                iconBg="rgba(13, 148, 136, 0.12)"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={() => Linking.openURL("mailto:zenixcreators@gmail.com?subject=Pico%20Support")}
              />

              <View style={styles.divider} />

              <ListRow
                title="Pico Version"
                subtitle="100% on-device private storage"
                icon="information-circle-outline"
                iconColor="#64748B"
                iconBg="rgba(100, 116, 139, 0.12)"
                rightElement={<Text style={styles.versionText}>v1.0.1</Text>}
              />
            </View>
          </Animated.View>

          {/* Reset Action */}
          <Pressable onPress={confirmReset} style={styles.dangerZone}>
            <Text style={styles.dangerText}>Delete all data</Text>
          </Pressable>
        </ScrollView>
      </AnimatedScreen>

      <PermissionGuideModal
        visible={showPermissionGuideModal}
        onClose={() => setShowPermissionGuideModal(false)}
        onGrantPermission={async () => {
          await requestPermissions();
          setTimeout(() => {
            refreshPermissionState();
          }, 1000);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1,
  },
  backgroundClip: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    overflow: "hidden",
  },
  gradientOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  header: {
    marginBottom: 2,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    paddingLeft: 4,
  },
  groupCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: "hidden",
  },
  profileHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.md,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: fontFamily.display,
    fontSize: 16,
    color: colors.primary,
    fontWeight: "600",
  },
  profileMeta: {
    flex: 1,
    gap: 1,
  },
  userNameText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  userSubText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    backgroundColor: colors.bgSurface,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  statVal: {
    fontFamily: fontFamily.display,
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  statLbl: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  dividerFull: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginLeft: 48,
  },
  inputWithPrefix: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  prefixText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  settingInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
    textAlign: "right",
    minWidth: 60,
    padding: 0,
    margin: 0,
  },
  grantedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: withOpacity(colors.positive, 0.12),
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  grantedBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.positive,
  },
  disabledBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: withOpacity(colors.negative, 0.12),
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  disabledBadgeText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.negative,
  },
  dangerZone: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  dangerText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.negative,
  },
  versionText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
