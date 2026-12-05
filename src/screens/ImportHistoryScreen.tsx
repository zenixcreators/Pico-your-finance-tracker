import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, Alert, Modal, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { layout, radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ImportWizardModal } from "@/components/modals/ImportWizardModal";

export function ImportHistoryScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { importSessions, undoImportSession } = useMoneyStore();

  const [wizardConfig, setWizardConfig] = useState<{
    visible: boolean;
    initialStep?: "SCAN" | "PASTE" | "FILE";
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
              <Text style={styles.cardHeroTitle}>Import expenses</Text>
              <Text style={styles.cardHeroSubText}>
                Bring your expenses into one place.{"\n"}Choose a method below.
              </Text>
            </View>

            {/* Option 1: Scan payment screenshot */}
            <Pressable
              onPress={() => setWizardConfig({ visible: true, initialStep: "SCAN" })}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodCard, pressed && styles.methodCardPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(251, 188, 4, 0.12)' }]}>
                <Ionicons name="image-outline" size={22} color="#FBBC04" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Scan payment screenshot</Text>
                <Text style={styles.methodSub}>
                  Extract receipt details from Google Pay, PhonePe, or Paytm.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Option 2: Paste SMS or text logs */}
            <Pressable
              onPress={() => setWizardConfig({ visible: true, initialStep: "PASTE" })}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodCard, pressed && styles.methodCardPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(52, 168, 83, 0.12)' }]}>
                <Ionicons name="chatbox-outline" size={22} color="#34A853" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Paste SMS or text logs</Text>
                <Text style={styles.methodSub}>
                  Parse bank transaction alerts or copied messages.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Option 3: Bank statement file */}
            <Pressable
              onPress={() => setWizardConfig({ visible: true, initialStep: "FILE" })}
              android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
              style={({ pressed }) => [styles.methodCard, pressed && styles.methodCardPressed]}
            >
              <View style={[styles.methodIconBox, { backgroundColor: 'rgba(66, 133, 244, 0.12)' }]}>
                <Ionicons name="document-text-outline" size={22} color="#1A73E8" />
              </View>
              <View style={styles.methodMeta}>
                <Text style={styles.methodTitle}>Bank statement file (CSV / TXT)</Text>
                <Text style={styles.methodSub}>
                  Select .csv statement file directly from your device.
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
        statusBarTranslucent
        onRequestClose={() => setWizardConfig({ visible: false })}
      >
        <ImportWizardModal
          onClose={() => setWizardConfig({ visible: false })}
          initialStep={wizardConfig.initialStep}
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
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.bgSurfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 14,
    marginVertical: 4,
  },
  methodCardPressed: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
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
