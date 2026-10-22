import { useCallback, useEffect, useState } from "react";
import { Alert, AppState, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { layout, radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { DebugLogsScreen } from "./DebugLogsScreen";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen } from "@/components/ui/AnimatedScreen";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { StatCard } from "@/components/ui/StatCard";
import { ListRow } from "@/components/ui/ListRow";
import { ImportHistoryScreen } from "./ImportHistoryScreen";
import { exportTransactions } from "@/utils/exporterUtils";
import { hasSecurePin, setSecurePin } from "@/utils/security";
import { SetPinModal } from "@/components/modals/SetPinModal";

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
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
  const [showSetPin, setShowSetPin] = useState(false);
  const [permissionState, setPermissionState] = useState<string | null>(null);

  const [monthlyBudgetText, setMonthlyBudgetText] = useState<string>("");
  const [dailyLimitText, setDailyLimitText] = useState<string>("");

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
      setPermissionState("Permission active.");
    } else if (status === "denied") {
      setPermissionState("Access required. Tap to enable.");
    } else {
      setPermissionState("Status: " + status);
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

  const handleRequestPermissions = async () => {
    await requestPermissions();
    setTimeout(() => {
      refreshPermissionState();
    }, 1000);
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
    Alert.alert(
      "Export data",
      "Archive your complete history to local storage.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "CSV format", onPress: () => exportTransactions(transactions, categories, "CSV") },
        { text: "Text format", onPress: () => exportTransactions(transactions, categories, "TXT") }
      ]
    );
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
      if (!hasPin) {
        setShowSetPin(true);
        return;
      }
    }
    updateSettings({ lockEnabled: enabled });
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
      <NothingBackground tabName="Profile" />
      <AnimatedScreen>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Title */}
          <View style={styles.header}>
            <Pressable onLongPress={() => setShowDebug(true)} delayLongPress={2000}>
              <Text style={styles.title}>{settings.userName || "haneef"}</Text>
            </Pressable>
          </View>

          <Modal visible={showDebug} animationType="slide">
            <DebugLogsScreen onBack={() => setShowDebug(false)} />
          </Modal>

          <SetPinModal
            visible={showSetPin}
            onClose={() => setShowSetPin(false)}
            onSuccess={() => {
              updateSettings({ lockEnabled: true });
              Alert.alert("PIN Saved", "Your passcode has been updated securely.");
            }}
          />

          {/* Stat Cards (Transactions, Categories) */}
          <View style={styles.statsRow}>
            <StatCard value={transactions.length} label="Transactions" />
            <StatCard value={categories.length} label="Categories" />
          </View>

          {/* Section: Data Management */}
          <View style={styles.section}>
            <SectionLabel style={styles.sectionLabel}>Data management</SectionLabel>
            <View style={styles.card}>
              <ListRow
                title="Import history"
                subtitle="Migrate logs from CSV or text"
                icon="cloud-upload-outline"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={() => setShowImport(true)}
              />
              <View style={styles.divider} />
              <ListRow
                title="Export history"
                subtitle="Save all transactions as CSV/TXT"
                icon="share-outline"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={handleExport}
              />
            </View>
          </View>

          {/* Section: Personal Details */}
          <View style={styles.section}>
            <SectionLabel style={styles.sectionLabel}>Personal details</SectionLabel>
            <View style={styles.card}>
              <ListRow
                title="Display name"
                icon="person-outline"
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
                title="Currency symbol"
                icon="cash-outline"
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
            </View>
          </View>

          {/* Section: Financial Targets */}
          <View style={styles.section}>
            <SectionLabel style={styles.sectionLabel}>Financial targets</SectionLabel>
            <View style={styles.card}>
              <ListRow
                title="Monthly budget"
                icon="wallet-outline"
                rightElement={
                  <TextInput
                    style={styles.settingInput}
                    keyboardType="number-pad"
                    value={monthlyBudgetText}
                    onChangeText={handleMonthlyBudgetChange}
                    placeholder="0"
                    placeholderTextColor={colors.textDisabled}
                    maxLength={8}
                  />
                }
              />
              <View style={styles.divider} />
              <ListRow
                title="Daily budget"
                icon="speedometer-outline"
                rightElement={
                  <TextInput
                    style={styles.settingInput}
                    keyboardType="number-pad"
                    value={dailyLimitText}
                    onChangeText={handleDailyLimitChange}
                    placeholder="0"
                    placeholderTextColor={colors.textDisabled}
                    maxLength={8}
                  />
                }
              />
            </View>
          </View>

          {/* Section: Security & Privacy */}
          <View style={styles.section}>
            <SectionLabel style={styles.sectionLabel}>Security & privacy</SectionLabel>
            <View style={styles.card}>
              <ListRow
                title="App lock"
                icon="lock-closed-outline"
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
                    subtitle="Set a custom passcode for app lock"
                    icon="key-outline"
                    rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                    onPress={handlePromptChangePin}
                  />
                </>
              )}
              <View style={styles.divider} />
              <ListRow
                title="Fingerprint / Face ID"
                icon="finger-print-outline"
                rightElement={
                  <Switch
                    value={settings.biometricEnabled}
                    onValueChange={(val) => {
                      updateSettings({
                        biometricEnabled: val,
                        lockEnabled: val ? true : settings.lockEnabled
                      });
                    }}
                    trackColor={{ false: colors.bgMuted, true: colors.primaryContainer }}
                    thumbColor={settings.biometricEnabled ? colors.primary : colors.white}
                  />
                }
              />
              <View style={styles.divider} />
              <ListRow
                title="Auto-add trusted merchants"
                subtitle="Automatically confirm purchases from frequent merchants"
                icon="checkmark-circle-outline"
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
                title="Privacy mask"
                icon="eye-off-outline"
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
          </View>

          {/* On-Device Privacy Note */}
          <View style={styles.privacyNoteBox}>
            <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
            <Text style={styles.privacyNoteText}>
              All parsing is on-device. Raw message text is never stored, only extracted fields.
            </Text>
          </View>

          {/* Section: Diagnostics */}
          <View style={styles.section}>
            <SectionLabel style={styles.sectionLabel}>Diagnostics</SectionLabel>
            <View style={styles.card}>
              <ListRow
                title="Listener service"
                subtitle={permissionState || undefined}
                icon="shield-checkmark-outline"
                rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                onPress={handleRequestPermissions}
              />
              {Platform.OS === "android" ? (
                <>
                  <View style={styles.divider} />
                  <ListRow
                    title="Battery optimization"
                    subtitle="Set to Unrestricted for background capture"
                    icon="battery-charging-outline"
                    rightElement={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
                    onPress={handleBatterySettings}
                  />
                </>
              ) : null}
            </View>
          </View>

          {/* Reset Action */}
          <Pressable onPress={confirmReset} style={styles.dangerZone}>
            <Text style={styles.dangerText}>Factory reset</Text>
          </Pressable>
        </ScrollView>
      </AnimatedScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16, // 16px padding below status bar
  },
  header: {
    marginBottom: 16, // 16px space below title
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 28, // 28px Figtree Medium
    fontWeight: "500",
    color: colors.textPrimary, // #202124
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12, // 12px gap between side-by-side cards
  },
  section: {
    marginTop: 24, // 24px above section label
  },
  sectionLabel: {
    marginBottom: 8, // 8px between label and its card
  },
  card: {
    backgroundColor: colors.bgSurface, // White fill
    borderRadius: radius.card,         // Radius 24
    borderWidth: 1,
    borderColor: colors.borderSubtle,  // 1px #DADCE0 border
    overflow: 'hidden',
  },
  settingInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.textPrimary,
    textAlign: 'right',
    minWidth: 80,
    padding: 0,
    margin: 0,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle, // 1px #DADCE0
    marginLeft: 16,                      // Inset 16px from left
  },
  dangerZone: {
    marginTop: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
  dangerText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.negative,
  },
  privacyNoteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.card,
    marginTop: 16,
  },
  privacyNoteText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.primary,
    flex: 1,
    lineHeight: 18,
  },
});
