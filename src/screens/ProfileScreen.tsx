import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { AmountText } from "@/components/ui/AmountText";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

const csvCell = (value: string | number): string => `"${String(value).replace(/"/g, '""')}"`;

export function ProfileScreen() {
  const {
    categories,
    clearAllData,
    getCategoryById,
    lockApp,
    monthLabel,
    notifications,
    settings,
    totalSpent,
    transactions,
    updateSettings,
    simulateNotification
  } = useMoneyStore();
  const [message, setMessage] = useState("");
  const [testText, setTestText] = useState("Paid ₹450 to Zomato");

  const showMessage = (nextMessage: string) => {
    setMessage(nextMessage);
    setTimeout(() => setMessage(""), 3500);
  };

  const handleReset = () => {
    clearAllData();
    showMessage("All transactions and saved data cleared.");
  };

  const exportCsv = async () => {
    const header = ["Date", "Merchant", "Reason", "Category", "Payment App", "Amount"];
    const rows = transactions.map((transaction) => {
      const category = getCategoryById(transaction.categoryId);
      return [
        new Date(transaction.timestamp).toLocaleString("en-IN"),
        transaction.merchant,
        transaction.reason,
        category.name,
        transaction.paymentApp,
        transaction.amount
      ];
    });
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const file = new File(Paths.document, "moneyos-transactions.csv");
    file.write(csv);

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        dialogTitle: "Export MoneyOS transactions",
        mimeType: "text/csv"
      });
      showMessage("CSV ready to share.");
      return;
    }

    showMessage("CSV saved on this device.");
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Haneef · Local device mode</Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.stat}>
          <Text style={styles.meta}>{monthLabel}</Text>
          <AmountText amount={totalSpent} size="medium" />
        </View>
        <View style={styles.stat}>
          <Text style={styles.meta}>Transactions</Text>
          <Text style={styles.value}>{transactions.length}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.meta}>Categories</Text>
          <Text style={styles.value}>{categories.length}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.cardTitle}>Export</Text>
          <Pressable
            accessibilityLabel="Export transactions as CSV"
            accessibilityRole="button"
            onPress={exportCsv}
            style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
          >
            <Ionicons color={colors.white} name="share-outline" size={16} />
            <Text style={styles.smallButtonText}>CSV</Text>
          </Pressable>
        </View>
        <Text style={styles.rowText}>Share your saved transactions as a CSV file.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Financials</Text>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Monthly Salary / Income</Text>
          <View style={styles.formRow}>
            <TextInput
              accessibilityLabel="Monthly salary"
              keyboardType="number-pad"
              onChangeText={(val) => updateSettings({ monthlySalary: Number(val) || 0 })}
              placeholder="e.g. 50000"
              placeholderTextColor={colors.textDisabled}
              style={styles.input}
              value={settings.monthlySalary ? String(settings.monthlySalary) : ""}
            />
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyText}>₹</Text>
            </View>
          </View>
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Daily Spending Limit</Text>
          <View style={styles.formRow}>
            <TextInput
              accessibilityLabel="Daily limit"
              keyboardType="number-pad"
              onChangeText={(val) => updateSettings({ dailyLimit: Number(val) || 0 })}
              placeholder="e.g. 2000"
              placeholderTextColor={colors.textDisabled}
              style={styles.input}
              value={settings.dailyLimit ? String(settings.dailyLimit) : ""}
            />
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyText}>₹</Text>
            </View>
          </View>
        </View>
        <Text style={styles.rowText}>This is used to calculate your savings rate and overspending alerts.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Security</Text>
        <View style={styles.formRow}>
          <Pressable
            accessibilityLabel="Toggle privacy mode"
            accessibilityRole="switch"
            accessibilityState={{ checked: settings.privacyMode }}
            onPress={() => updateSettings({ privacyMode: !settings.privacyMode })}
            style={[styles.toggle, settings.privacyMode && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, settings.privacyMode && styles.toggleTextActive]}>
              {settings.privacyMode ? "Privacy on" : "Privacy off"}
            </Text>
          </Pressable>
          <View style={{ flex: 1 }} />
        </View>
        <View style={styles.formRow}>
          <TextInput
            accessibilityLabel="App lock PIN"
            keyboardType="number-pad"
            onChangeText={(pin) => updateSettings({ pin })}
            placeholder="PIN"
            placeholderTextColor={colors.textDisabled}
            secureTextEntry
            style={styles.input}
            value={settings.pin}
          />
          <Pressable
            accessibilityLabel="Toggle app lock"
            accessibilityRole="switch"
            accessibilityState={{ checked: settings.lockEnabled }}
            onPress={() => updateSettings({ lockEnabled: !settings.lockEnabled })}
            style={[styles.toggle, settings.lockEnabled && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, settings.lockEnabled && styles.toggleTextActive]}>
              {settings.lockEnabled ? "Lock on" : "Lock off"}
            </Text>
          </Pressable>
        </View>
        <View style={styles.formRow}>
          <Pressable
            accessibilityLabel="Toggle biometric unlock"
            accessibilityRole="switch"
            accessibilityState={{ checked: settings.biometricEnabled }}
            onPress={() => updateSettings({ biometricEnabled: !settings.biometricEnabled })}
            style={[styles.toggle, settings.biometricEnabled && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, settings.biometricEnabled && styles.toggleTextActive]}>
              {settings.biometricEnabled ? "Biometric on" : "Biometric off"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Lock app now"
            accessibilityRole="button"
            onPress={lockApp}
            style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
          >
            <Ionicons color={colors.white} name="lock-closed" size={16} />
            <Text style={styles.smallButtonText}>Lock now</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Ionicons color={colors.textPrimary} name="phone-portrait" size={20} />
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>Local saving</Text>
            <Text style={styles.rowText}>Transactions, categories, and security settings are saved on this phone.</Text>
          </View>
        </View>
        <View style={styles.separator} />
        <View style={styles.row}>
          <Ionicons color={colors.textSecondary} name="notifications" size={20} />
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>Payment detection</Text>
            <Text style={styles.rowText}>Manual capture works in Expo Go. Automatic Android notification reading needs a custom build.</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Test Detection</Text>
        <Text style={styles.rowText}>Type a mock notification to test the parsing logic.</Text>
        <View style={styles.formRow}>
          <TextInput
            accessibilityLabel="Mock notification text"
            onChangeText={setTestText}
            placeholder="e.g. Paid ₹500 to Starbucks"
            placeholderTextColor={colors.textDisabled}
            style={styles.input}
            value={testText}
          />
          <Pressable
            accessibilityLabel="Simulate notification"
            accessibilityRole="button"
            onPress={() => {
              simulateNotification(testText);
              showMessage("Mock payment processed!");
            }}
            style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
          >
            <Ionicons color={colors.white} name="flash" size={16} />
            <Text style={styles.smallButtonText}>Test</Text>
          </Pressable>
        </View>
        <View style={styles.separator} />
        <View style={styles.row}>
          <Ionicons color={colors.textSecondary} name="information-circle-outline" size={20} />
          <View style={styles.rowBody}>
            <Text style={styles.rowText}>Try: "Paid ₹120 to Starbucks" or "Sent ₹2500 to Amazon"</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Alerts</Text>
        {notifications.length === 0 ? (
          <Text style={styles.rowText}>No budget alerts right now.</Text>
        ) : (
          notifications.map((notification) => (
            <Text key={notification} style={styles.notification}>
              • {notification}
            </Text>
          ))
        )}
      </View>

      <Pressable
        accessibilityLabel="Clear all data"
        accessibilityRole="button"
        onPress={handleReset}
        style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
      >
        <Ionicons color={colors.textPrimary} name="refresh" size={18} />
        <Text style={styles.resetText}>Clear all data</Text>
      </Pressable>

      {message ? <Text style={styles.successText}>{message}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  content: {
    gap: spacing.xl,
    padding: spacing.xl,
    paddingBottom: 120,
    paddingTop: spacing["3xl"]
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    letterSpacing: 0
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    marginTop: spacing.xs
  },
  grid: {
    flexDirection: "row",
    gap: spacing.sm
  },
  stat: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    gap: spacing.xs,
    minHeight: 88,
    padding: spacing.md
  },
  meta: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  value: {
    color: colors.textPrimary,
    fontFamily: fontFamily.monoBold,
    fontSize: fontSize.lg,
    letterSpacing: 0
  },
  card: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  cardTitle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.lg,
    letterSpacing: 0
  },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm
  },
  rowBody: {
    flex: 1,
    gap: spacing.xxs
  },
  rowTitle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  rowText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0,
    lineHeight: 18
  },
  formRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs
  },
  fieldGroup: {
    gap: spacing.xs
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    letterSpacing: 0
  },
  currencyBadge: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.md,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  currencyText: {
    color: colors.textPrimary,
    fontFamily: fontFamily.monoBold,
    fontSize: fontSize.body
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    minHeight: 44,
    minWidth: 0,
    paddingHorizontal: spacing.sm
  },
  smallButton: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md
  },
  smallButtonText: {
    color: colors.white,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  toggle: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderColor: colors.borderSubtle,
    borderRadius: radius.full,
    borderWidth: 1,
    flex: 1,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.sm
  },
  toggleActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  toggleText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  toggleTextActive: {
    color: colors.white
  },
  separator: {
    backgroundColor: colors.borderSubtle,
    height: 1,
    marginVertical: spacing.md
  },
  notification: {
    color: colors.textPrimary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    lineHeight: 22
  },
  resetButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md
  },
  pressed: {
    opacity: 0.76
  },
  resetText: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  successText: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  }
});
