import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, Pressable, Share, TextInput, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";
import { spacing, radius } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";
import { useMoneyStore } from "@/state/MoneyStore";
import { clearSavedOnboardingStep } from "@/onboarding/onboardingStorage";

export function DebugLogsScreen({ onBack }: { onSelect?: (val: any) => void; onBack: () => void }) {
  const { simulateNotification, updateSettings } = useMoneyStore();
  const [logs, setLogs] = useState<string>("Loading logs...");
  const [simPackage, setSimPackage] = useState("com.phonepe.app");
  const [simText, setSimText] = useState("Paid ₹450 to Starbucks via PhonePe");

  const logFilePath = FileSystem.documentDirectory + "diag_logs.txt";
  const notificationDebugKey = "pico:notificationDebug:v1";

  const loadLogs = async () => {
    try {
      const rawDebugLogs = await AsyncStorage.getItem(notificationDebugKey);
      const debugLogs = rawDebugLogs ? (JSON.parse(rawDebugLogs) as string[]) : [];
      const fileInfo = await FileSystem.getInfoAsync(logFilePath);
      const appLogs = debugLogs.length > 0 ? debugLogs.join("\n") : "No JS notification logs yet.";

      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(logFilePath);
        setLogs(`JS notification logs:\n${appLogs}\n\nNative listener logs:\n${content || "Log file is empty."}`);
      } else {
        setLogs(`JS notification logs:\n${appLogs}\n\nNative listener logs:\nLog file does not exist yet.`);
      }
    } catch (error) {
      setLogs("Error reading logs: " + String(error));
    }
  };

  const clearLogs = async () => {
    try {
      await AsyncStorage.removeItem(notificationDebugKey);
      await FileSystem.deleteAsync(logFilePath, { idempotent: true });
      setLogs("Logs cleared.");
    } catch (error) {
      setLogs("Error clearing logs: " + String(error));
    }
  };

  const shareLogs = async () => {
    try {
      await Share.share({
        message: logs,
        title: "MoneyOS Diagnostic Logs"
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleSimulate = () => {
    if (!simText.trim()) return;
    simulateNotification(simText.trim());
    Alert.alert("Simulated", "Notification sent through full pipeline.");
    setTimeout(loadLogs, 500);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Diagnostic Logs</Text>
      </View>

      {__DEV__ && (
        <View style={styles.simCard}>
          <Text style={styles.simTitle}>__DEV__ Simulation Tool</Text>
          <TextInput
            style={styles.simInput}
            value={simPackage}
            onChangeText={setSimPackage}
            placeholder="Package name (e.g. com.phonepe.app)"
            placeholderTextColor={colors.textDisabled}
          />
          <TextInput
            style={styles.simInput}
            value={simText}
            onChangeText={setSimText}
            placeholder="Paste notification text"
            placeholderTextColor={colors.textDisabled}
          />
          <Pressable onPress={handleSimulate} style={styles.simBtn}>
            <Text style={styles.simBtnText}>Run Pipeline</Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              await clearSavedOnboardingStep();
              updateSettings({ hasOnboarded: false });
              Alert.alert("Reset", "Onboarding set to replay.");
            }}
            style={[styles.simBtn, { backgroundColor: colors.primaryContainer }]}
          >
            <Text style={styles.simBtnText}>Replay onboarding</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.actions}>
        <Pressable onPress={loadLogs} style={styles.actionButton}>
          <Ionicons name="refresh" size={16} color={colors.white} />
          <Text style={styles.actionText}>Refresh</Text>
        </Pressable>
        <Pressable onPress={shareLogs} style={styles.actionButton}>
          <Ionicons name="share-outline" size={16} color={colors.white} />
          <Text style={styles.actionText}>Share</Text>
        </Pressable>
        <Pressable onPress={clearLogs} style={[styles.actionButton, styles.clearButton]}>
          <Ionicons name="trash-outline" size={16} color={colors.white} />
          <Text style={styles.actionText}>Clear</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.logContainer} contentContainerStyle={styles.logContent}>
        <Text style={styles.logText}>{logs}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgBase,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  backButton: {
    padding: spacing.xs,
    marginRight: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  simCard: {
    margin: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 8,
  },
  simTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  simInput: {
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.bgBase,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 10,
    fontSize: 13,
    fontFamily: fontFamily.body,
    color: colors.textPrimary,
  },
  simBtn: {
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  simBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.primary,
  },
  actions: {
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  clearButton: {
    backgroundColor: colors.negative,
  },
  actionText: {
    color: colors.white,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
  },
  logContainer: {
    flex: 1,
    padding: spacing.md,
  },
  logContent: {
    paddingBottom: spacing.xl,
  },
  logText: {
    fontFamily: fontFamily.mono,
    fontSize: 12,
    color: colors.textPrimary,
  },
});
