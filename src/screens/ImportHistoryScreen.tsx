import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, Alert, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { ImportWizardModal } from "@/components/modals/ImportWizardModal";

export function ImportHistoryScreen({ onBack }: { onBack: () => void }) {
  const { importSessions, undoImportSession } = useMoneyStore();
  const [wizardVisible, setWizardVisible] = useState(false);

  const handleUndo = (sessionId: string, count: number) => {
    Alert.alert(
      "Undo Import",
      `This will delete all ${count} transactions from this session. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Undo",
          style: "destructive",
          onPress: () => undoImportSession(sessionId)
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionInfo}>
        <View style={styles.iconBox}>
          <Ionicons
            name={item.sourceType === "CSV" ? "document-text" : "clipboard"}
            size={20}
            color={colors.primary}
          />
        </View>
        <View>
          <Text style={styles.fileName}>{item.fileName}</Text>
          <Text style={styles.sessionMeta}>
            {item.transactionCount} transactions • {new Date(item.timestamp).toLocaleDateString()}
          </Text>
        </View>
      </View>
      <Pressable
        onPress={() => handleUndo(item.id, item.transactionCount)}
        style={styles.undoBtn}
      >
        <Ionicons name="trash-outline" size={18} color={colors.negative} />
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <NothingBackground />
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Import History</Text>
        <Pressable onPress={() => setWizardVisible(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={colors.white} />
        </Pressable>
      </View>

      <FlatList
        data={importSessions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="cloud-upload-outline" size={48} color={colors.textDisabled} />
            <Text style={styles.emptyText}>No imports yet</Text>
            <Text style={styles.emptySubText}>Import your transaction history from CSV or text.</Text>
          </View>
        }
      />

      <Modal
        visible={wizardVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setWizardVisible(false)}
      >
        <ImportWizardModal onClose={() => setWizardVisible(false)} />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.md
  },
  sessionCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  sessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center'
  },
  fileName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary
  },
  sessionMeta: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2
  },
  undoBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: withOpacity(colors.negative, 0.1),
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyState: {
    paddingTop: 80,
    alignItems: 'center',
    gap: spacing.md
  },
  emptyText: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.textPrimary,
  },
  emptySubText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing["2xl"]
  }
});
