import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, Alert, Modal, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";

import { useMoneyStore, Transaction } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { layout, radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ImportWizardModal } from "@/components/modals/ImportWizardModal";
import { extractTransactionsFromText } from "@/utils/importerUtils";
import { recognizeImageText } from "@/utils/ocr";

export function ImportHistoryScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { importSessions, undoImportSession } = useMoneyStore();

  const [wizardConfig, setWizardConfig] = useState<{
    visible: boolean;
    initialStep?: "SOURCE" | "PASTE" | "PREVIEW";
    initialFileName?: string;
    initialTransactions?: Partial<Transaction>[];
    initialSourceType?: "CSV" | "Text" | "Excel" | "Image Scan";
  }>({
    visible: false,
  });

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

  const handlePickScreenshot = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      const file = result.assets[0];

      const { text } = await recognizeImageText(file.uri);
      const parsed = extractTransactionsFromText(text, [], "Image Scan");

      if (parsed.candidates.length === 0) {
        const reason = parsed.skipped[0]?.reason || "No debit transaction could be identified.";
        Alert.alert("Could not read payment", `${reason} Please use a clearer screenshot or enter the payment manually.`);
        return;
      }

      const extractedTransactions: Partial<Transaction>[] = parsed.candidates.map((candidate) => ({
        id: candidate.id,
        merchant: candidate.merchant,
        amount: candidate.amount,
        timestamp: candidate.timestamp,
        categoryId: candidate.categoryId,
        paymentApp: candidate.paymentApp,
        reason: candidate.reasons.length > 0 ? candidate.reasons.join(" · ") : "OCR scan",
        source: "Image Scan",
        status: candidate.status === "needs_review" ? "pending" : candidate.status,
        utr: candidate.referenceId,
      }));

      setWizardConfig({
        visible: true,
        initialStep: "PREVIEW",
        initialFileName: file.name,
        initialTransactions: extractedTransactions,
        initialSourceType: "Image Scan"
      });
    } catch (err: any) {
      console.error("Pick screenshot error:", err);
      Alert.alert("Error", "Could not analyze selected screenshot.");
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionInfo}>
        <View style={styles.iconBox}>
          <Ionicons
            name={item.sourceType === "CSV" ? "document-text" : item.sourceType === "Image Scan" ? "image" : "clipboard"}
            size={20}
            color={colors.primary}
          />
        </View>
        <View style={styles.sessionTextGroup}>
          <Text style={styles.fileName}>{item.fileName}</Text>
          <Text style={styles.sessionMeta}>
            {item.transactionCount} {item.transactionCount === 1 ? "transaction" : "transactions"} · {new Date(item.timestamp).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </Text>
        </View>
      </View>
      <Pressable
        onPress={() => handleUndo(item.id, item.transactionCount)}
        style={({ pressed }) => [styles.undoBtn, pressed && { opacity: 0.8 }]}
      >
        <Ionicons name="trash-outline" size={18} color={colors.negative} />
      </Pressable>
    </View>
  );

  const topPadding = Math.max(insets.top, 24) + 8;
  const bottomPadding = layout.navHeight + Math.max(insets.bottom, 16) + 32;

  return (
    <View style={styles.screen}>

      {/* Layer 1: Full-Screen Edge-to-Edge Background Image */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <Image
          source={require("../../assets/ImportWizardbg.png")}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
      </View>

      {/* Layer 2: Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Import History</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Layer 3: Main Content (Centered Primary Card + Scrollable History Below) */}
      <FlatList
        data={importSessions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Animated.View
            entering={FadeInDown.duration(300)}
            style={styles.unifiedCard}
          >
            {/* Title & Description */}
            <View style={styles.cardHeroHeader}>
              <Text style={styles.cardHeroTitle}>Import transactions</Text>
              <Text style={styles.cardHeroSubText}>
                Bring your transactions into one place.{"\n"}Choose a method below.
              </Text>
            </View>

            {/* Option 1: Scan payment screenshot */}
            <Pressable
              onPress={handlePickScreenshot}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodRow, pressed && styles.methodRowPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(251, 188, 4, 0.12)' }]}>
                <Ionicons name="image-outline" size={24} color="#FBBC04" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Scan payment screenshot</Text>
                <Text style={styles.methodSub}>
                  Extract receipt details from Google Pay, PhonePe, or Paytm.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            <View style={styles.innerRowDivider} />

            {/* Option 2: Paste SMS or text logs */}
            <Pressable
              onPress={() => setWizardConfig({ visible: true, initialStep: "PASTE" })}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodRow, pressed && styles.methodRowPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(52, 168, 83, 0.12)' }]}>
                <Ionicons name="chatbox-outline" size={24} color="#34A853" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Paste SMS or text logs</Text>
                <Text style={styles.methodSub}>
                  Parse bank transaction alerts or copied messages.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            <View style={styles.innerRowDivider} />

            {/* Option 3: Bank CSV statements */}
            <Pressable
              onPress={() => setWizardConfig({ visible: true, initialStep: "SOURCE" })}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodRow, pressed && styles.methodRowPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(66, 133, 244, 0.12)' }]}>
                <Ionicons name="document-text-outline" size={24} color="#1A73E8" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Bank CSV statements</Text>
                <Text style={styles.methodSub}>
                  Upload .csv statement files from your bank or app.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Privacy message */}
            <View style={styles.shieldPill}>
              <View style={styles.shieldIconWrapper}>
                <Ionicons name="shield-checkmark" size={20} color="#1A73E8" />
              </View>
              <View style={styles.shieldMeta}>
                <Text style={styles.shieldTitle}>Your data stays on your device.</Text>
                <Text style={styles.shieldSub}>Files and text logs are processed locally.</Text>
              </View>
            </View>

            {/* Section Title for Recently Imported */}
            <View style={styles.historySectionHeader}>
              <Text style={styles.historySectionTitle}>Recently imported</Text>
            </View>
          </Animated.View>
        }
        ListEmptyComponent={
          <View style={styles.emptyHistoryState}>
            <Text style={styles.emptyHistoryText}>No past import sessions yet.</Text>
          </View>
        }
      />

      <Modal
        visible={wizardConfig.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setWizardConfig({ visible: false })}
      >
        <ImportWizardModal
          onClose={() => setWizardConfig({ visible: false })}
          initialStep={wizardConfig.initialStep}
          initialFileName={wizardConfig.initialFileName}
          initialTransactions={wizardConfig.initialTransactions}
          initialSourceType={wizardConfig.initialSourceType}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F8F9FA',
    flex: 1,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: '100%',
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: spacing.sm,
    zIndex: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 38,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 100, // Vertically centers the main import card below top floating artwork
  },
  sessionCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  sessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionTextGroup: {
    flex: 1,
  },
  fileName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  sessionMeta: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  undoBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: withOpacity(colors.negative, 0.1),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Main Content White Card */
  unifiedCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: 16,
  },
  cardHeroHeader: {
    alignItems: 'center',
    gap: 6,
    paddingBottom: 16,
  },
  cardHeroTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cardHeroSubText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 14,
  },
  methodRowPressed: {
    opacity: 0.7,
  },
  methodIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodMeta: {
    flex: 1,
    gap: 2,
  },
  methodTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  methodSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  innerRowDivider: {
    height: 1,
    backgroundColor: '#E8EAED',
    opacity: 0.8,
  },
  shieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#E8F0FE',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
  },
  shieldIconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldMeta: {
    flex: 1,
    gap: 2,
  },
  shieldTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    fontWeight: '600',
    color: '#1A73E8',
  },
  shieldSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.textSecondary,
  },
  historySectionHeader: {
    marginTop: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  historySectionTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  emptyHistoryState: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyHistoryText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
