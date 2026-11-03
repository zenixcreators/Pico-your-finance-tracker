import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useMoneyStore, Transaction, ImportSession } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import {
  autoDetectColumns,
  processCsvRowsToCandidates,
  extractTransactionsFromText,
  isDuplicate,
  ColumnMapping,
  UnifiedImportCandidate
} from "@/utils/importerUtils";

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { parse, ParseResult } from "papaparse";

type Step = "SOURCE" | "MAPPING" | "PREVIEW" | "RESULT" | "PASTE";

type ImportWizardModalProps = {
  onClose: () => void;
  initialStep?: Step;
  initialTransactions?: Partial<Transaction>[];
  initialFileName?: string;
  initialSourceType?: "CSV" | "Text" | "Excel" | "Image Scan";
};

function candidateToTransaction(candidate: UnifiedImportCandidate): Partial<Transaction> {
  return {
    id: candidate.id,
    merchant: candidate.merchant,
    amount: candidate.amount,
    timestamp: candidate.timestamp,
    categoryId: candidate.categoryId,
    paymentApp: candidate.paymentApp,
    reason: candidate.reasons.length > 0 ? candidate.reasons.join(" · ") : "Imported transaction",
    source: candidate.sourceType,
    status: candidate.status === "needs_review" ? "pending" : candidate.status,
    reasons: candidate.reasons,
    confidence: candidate.confidence,
    utr: candidate.referenceId,
    possibleDuplicateOf: candidate.possibleDuplicateOf,
  };
}

export function ImportWizardModal({
  onClose,
  initialStep = "SOURCE",
  initialTransactions = [],
  initialFileName = "",
  initialSourceType = "CSV",
}: ImportWizardModalProps) {
  const insets = useSafeAreaInsets();
  const { transactions, importTransactions, undoImportSession } = useMoneyStore();

  const [step, setStep] = useState<Step>(initialStep);
  const [sourceType, setSourceType] = useState<"CSV" | "Text" | "Excel" | "Image Scan">(initialSourceType);
  const [fileName, setFileName] = useState(initialFileName);
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);

  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: null, merchant: null, amount: null, debit: null, credit: null, category: null, notes: null, paymentApp: null
  });

  const [parsedTransactions, setParsedTransactions] = useState<Partial<Transaction>[]>(initialTransactions);
  const [skippedItems, setSkippedItems] = useState<{ rawText: string; reason: string }[]>([]);
  const [importSummary, setImportSummary] = useState({ id: "", imported: 0, skipped: 0, dups: 0 });

  const pickDocument = async (type: "CSV" | "Excel") => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: type === "CSV" ? ["text/csv", "text/comma-separated-values", "application/csv", "*/*"] : ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "*/*"],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];

      if (type === "CSV" && !file.name.toLowerCase().endsWith(".csv")) {
          Alert.alert("Invalid File", "Please select a valid CSV file.");
          return;
      }

      setFileName(file.name);
      setLoading(true);

      if (type === "CSV") {
        const content = await FileSystem.readAsStringAsync(file.uri);
        parse<Record<string, string>>(content, {
          header: true,
          skipEmptyLines: true,
          complete: (results: ParseResult<Record<string, string>>) => {
            if (results.data.length === 0) {
              Alert.alert("Empty File", "No transactions found in this file.");
              setLoading(false);
              return;
            }
            setHeaders(results.meta.fields || []);
            setRows(results.data);
            setMapping(autoDetectColumns(results.meta.fields || []));
            setSourceType("CSV");
            setStep("MAPPING");
            setLoading(false);
          },
          error: (err: Error) => {
            Alert.alert("Parse Error", "Unable to parse this CSV file: " + err.message);
            setLoading(false);
          }
        });
      } else {
        Alert.alert("Coming Soon", "Excel direct import is being finalized. Please use CSV for now.");
        setLoading(false);
      }
    } catch (err: any) {
      console.error("Pick Error:", err);
      Alert.alert("Error", `An error occurred: ${err.message || 'Unknown error'}`);
      setLoading(false);
    }
  };

  const handlePasteProcess = () => {
    if (!rawText.trim()) return;
    setLoading(true);

    requestAnimationFrame(() => {
      const rawLines = rawText.split("\n").map(l => l.trim()).filter(l => l.length > 0);

      // Rule 1: Go to MAPPING only if >=2 columns AND >=70% of non-blank rows have same col count
      const parsedMatrix = rawLines.map(l =>
        l.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, "").trim())
      );
      const firstColCount = parsedMatrix.length > 0 ? parsedMatrix[0].length : 0;

      const isStructuredCsv = firstColCount >= 2 && (
        parsedMatrix.filter(row => row.length === firstColCount).length / parsedMatrix.length >= 0.7
      );

      if (isStructuredCsv) {
        parse<Record<string, string>>(rawText.trim(), {
          header: true,
          skipEmptyLines: true,
          transformHeader: (h) => h.trim(),
          complete: (results) => {
            setHeaders(results.meta.fields || []);
            setRows(results.data);
            setMapping(autoDetectColumns(results.meta.fields || []));
            setSourceType("Text");
            setStep("MAPPING");
            setLoading(false);
          }
        });
      } else {
        const result = extractTransactionsFromText(rawText, transactions, "Text");
        setParsedTransactions(result.candidates.map(candidateToTransaction));
        setSkippedItems(result.skipped);
        setSourceType("Text");
        setFileName("Pasted Content");
        setStep("PREVIEW");
        setLoading(false);
      }
    });
  };

  const applyMapping = () => {
    if (!mapping.date || !mapping.merchant || (!mapping.amount && !mapping.debit)) {
        Alert.alert("Missing Mapping", "Please map Date, Merchant, and either Debit or Amount.");
        return;
    }

    const result = processCsvRowsToCandidates(rows, mapping, transactions);
    setParsedTransactions(result.candidates.map(candidateToTransaction));
    setSkippedItems(result.skipped);
    setStep("PREVIEW");
  };

  const handleFinalImport = () => {
    const sessionId = `session-${Date.now()}`;
    const duplicateItems = parsedTransactions.filter(tx => isDuplicate(transactions, tx));
    const dups = duplicateItems.length;
    const validTransactions = parsedTransactions.filter((tx) => {
      const timestampValid = Boolean(tx.timestamp && !isNaN(new Date(tx.timestamp).getTime()));
      return Number(tx.amount) > 0 && timestampValid;
    });
    const toImport = validTransactions
      .filter((tx) => !isDuplicate(transactions, tx))
      .map(tx => ({
        ...tx,
        importSessionId: sessionId,
        source: sourceType
      } as Transaction));

    if (toImport.length === 0) {
      Alert.alert("Nothing to import", dups > 0 ? "All detected transactions are already in Pico." : "No valid debit transactions were found.");
      return;
    }

    const session: ImportSession = {
        id: sessionId,
        timestamp: new Date().toISOString(),
        fileName: fileName || (sourceType === "Text" ? "Pasted Text" : sourceType === "Image Scan" ? "Scanned Image" : "CSV Import"),
        transactionCount: toImport.length,
        sourceType
    };

    importTransactions(toImport, session);
    setImportSummary({ id: sessionId, imported: toImport.length, skipped: skippedItems.length, dups });
    setStep("RESULT");
  };

  const renderSourceStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Import Method</Text>
      <Text style={styles.stepSub}>Select how you'd like to bring in your transactions.</Text>

      <View style={styles.sourceList}>
        <Pressable
          onPress={() => pickDocument("CSV")}
          android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
          style={({ pressed }) => [styles.methodItem, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.methodIcon}>
            <Ionicons name="document-text-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>CSV File</Text>
            <Text style={styles.methodSub}>Import .csv document from device</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => pickDocument("Excel")}
          android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
          style={({ pressed }) => [styles.methodItem, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.methodIcon}>
            <Ionicons name="grid-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Excel File</Text>
            <Text style={styles.methodSub}>Import .xlsx spreadsheet</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => setStep("PASTE")}
          android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
          style={({ pressed }) => [styles.methodItem, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.methodIcon}>
            <Ionicons name="clipboard-outline" size={22} color={colors.textSecondary} />
          </View>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Paste Text</Text>
            <Text style={styles.methodSub}>Paste transaction lines manually</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Reading file...</Text>
        </View>
      )}
    </View>
  );

  const renderPasteStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Paste Data</Text>
      <Text style={styles.stepSub}>Paste one payment per line, for example: Swiggy 245 on 20-Oct-2026.</Text>

      <TextInput
        multiline
        style={styles.textArea}
        value={rawText}
        onChangeText={setRawText}
        placeholder={"Swiggy 245 on 20-Oct-2026\nUber 180 on 20-Oct-2026"}
        placeholderTextColor={colors.textDisabled}
      />

      <View style={styles.actionRow}>
        <Pressable onPress={() => setStep("SOURCE")} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Back</Text>
        </Pressable>
        <Pressable onPress={handlePasteProcess} style={styles.primaryBtnSmall}>
            {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryBtnText}>Analyze</Text>}
        </Pressable>
      </View>
    </View>
  );

  const renderMappingStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Map Columns</Text>
      <Text style={styles.stepSub}>Match your CSV headers to Pico fields.</Text>

      <ScrollView style={styles.mappingList}>
        {(Object.keys(mapping) as Array<keyof ColumnMapping>).map(key => (
          <View key={key} style={styles.mappingRow}>
            <Text style={styles.mappingLabel}>{key.toUpperCase()}</Text>
            <View style={styles.pickerRow}>
                <Pressable
                  onPress={() => setMapping({...mapping, [key]: null})}
                  style={[styles.chip, mapping[key] === null && styles.chipActive]}
                >
                  <Text style={[styles.chipText, mapping[key] === null && styles.chipTextActive]}>None</Text>
                </Pressable>
                {headers.map(h => (
                    <Pressable
                        key={h}
                        onPress={() => setMapping({...mapping, [key]: h})}
                        style={[styles.chip, mapping[key] === h && styles.chipActive]}
                    >
                        <Text style={[styles.chipText, mapping[key] === h && styles.chipTextActive]}>{h}</Text>
                    </Pressable>
                ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <Pressable onPress={applyMapping} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Preview Import</Text>
      </Pressable>
    </View>
  );

  const renderPreviewStep = () => {
    const detectedMonthText = (() => {
      if (parsedTransactions.length === 0) return null;
      const months = Array.from(new Set(parsedTransactions.map(t => {
        const d = t.timestamp ? new Date(t.timestamp) : new Date();
        return `${d.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`;
      }))).filter(Boolean);

      if (months.length === 1) {
        return `This transaction will be added to ${months[0]} because that is the detected transaction month.`;
      } else if (months.length > 1) {
        return `Transactions will be added to their detected months (${months.join(", ")}).`;
      }
      return null;
    })();

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepTitle}>Review & Confirm</Text>
        <Text style={styles.stepSub}>Found {parsedTransactions.length} {parsedTransactions.length === 1 ? "transaction" : "transactions"}. Tap name to edit if needed.</Text>

        {detectedMonthText && (
          <View style={styles.detectedMonthBanner}>
            <Ionicons name="calendar-outline" size={16} color={colors.primary} />
            <Text style={styles.detectedMonthBannerText}>{detectedMonthText}</Text>
          </View>
        )}

        <FlatList
          data={parsedTransactions}
          keyExtractor={(item) => item.id!}
          renderItem={({ item }) => {
              const isDup = isDuplicate(transactions, item);
              return (
                  <View style={[styles.previewRow, isDup && styles.previewRowDup]}>
                      <View style={styles.previewLead}>
                          <TextInput
                            style={styles.previewMerchantInput}
                            value={item.merchant}
                            onChangeText={(newMerchant) => {
                              setParsedTransactions(prev => prev.map(t => t.id === item.id ? { ...t, merchant: newMerchant } : t));
                            }}
                            placeholder="Merchant name"
                            placeholderTextColor={colors.textDisabled}
                          />
                          <Text style={styles.previewDate}>
                            {new Date(item.timestamp!).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                            {item.reason ? ` · ${item.reason}` : ""}
                          </Text>
                      </View>
                      <View style={styles.previewEnd}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                            <Text style={styles.previewAmount}>₹</Text>
                            <TextInput
                              style={styles.previewAmountInput}
                              value={item.amount ? String(item.amount) : ""}
                              onChangeText={(newAmountStr) => {
                                const num = parseFloat(newAmountStr.replace(/[^\d.]/g, ""));
                                setParsedTransactions(prev => prev.map(t => t.id === item.id ? { ...t, amount: isNaN(num) ? 0 : num } : t));
                              }}
                              keyboardType="numeric"
                              placeholder="0"
                              placeholderTextColor={colors.textDisabled}
                            />
                          </View>
                          {isDup && <Text style={styles.dupBadge}>DUPLICATE</Text>}
                      </View>
                  </View>
              );
          }}
          ListFooterComponent={
            skippedItems.length > 0 ? (
              <View style={styles.skippedSection}>
                <Text style={styles.skippedSectionTitle}>Skipped ({skippedItems.length})</Text>
                {skippedItems.map((item, idx) => (
                  <View key={idx} style={styles.skippedRow}>
                    <View style={styles.skippedLead}>
                      <Text style={styles.skippedText} numberOfLines={1}>{item.rawText}</Text>
                      <Text style={styles.skippedReason}>{item.reason}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null
          }
          style={styles.previewList}
        />

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => {
              if (sourceType === "Text" && rawText.length > 0) {
                setStep("PASTE");
              } else if (headers.length > 0) {
                setStep("MAPPING");
              } else {
                setStep("SOURCE");
              }
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Back</Text>
          </Pressable>
          <Pressable onPress={handleFinalImport} style={styles.primaryBtnSmall}>
            <Text style={styles.primaryBtnText}>Confirm Import</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderResultStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.successIcon}>
        <Ionicons name="checkmark-circle" size={72} color={colors.positive} />
      </View>
      <Text style={styles.stepTitle}>Import Complete</Text>
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Transactions Added</Text>
            <Text style={styles.summaryVal}>{importSummary.imported}</Text>
        </View>
        <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Duplicates Detected</Text>
            <Text style={[styles.summaryVal, { color: colors.negative }]}>{importSummary.dups}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <Pressable
            onPress={() => {
                undoImportSession(importSummary.id);
                setStep("SOURCE");
            }}
            style={styles.secondaryBtn}
        >
            <Text style={styles.secondaryBtnText}>Undo</Text>
        </Pressable>
        <Pressable onPress={onClose} style={styles.primaryBtnSmall}>
            <Text style={styles.primaryBtnText}>Done</Text>
        </Pressable>
      </View>
    </View>
  );

  const topPadding = Math.max(insets.top, 16) + 8;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <Text style={styles.headerTitle}>Import Wizard</Text>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        {step === "SOURCE" && renderSourceStep()}
        {step === "PASTE" && renderPasteStep()}
        {step === "MAPPING" && renderMappingStep()}
        {step === "PREVIEW" && renderPreviewStep()}
        {step === "RESULT" && renderResultStep()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgBase
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.bgSurface
  },
  headerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: spacing.md
  },
  stepContainer: {
    flex: 1,
    gap: spacing.md
  },
  stepTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '500',
    color: colors.textPrimary
  },
  stepSub: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.xs
  },
  detectedMonthBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 4,
  },
  detectedMonthBannerText: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 16,
  },
  sourceList: {
    gap: spacing.sm
  },
  methodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center'
  },
  methodContent: {
    flex: 1,
    gap: 2
  },
  methodTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary
  },
  methodSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: withOpacity(colors.bgBase, 0.8),
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    zIndex: 100
  },
  loadingText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  textArea: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textPrimary,
    textAlignVertical: 'top'
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnSmall: {
    flex: 1,
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.white,
  },
  mappingList: {
    flex: 1
  },
  mappingRow: {
    gap: spacing.xs,
    marginBottom: spacing.lg
  },
  mappingLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle
  },
  chipActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary
  },
  chipText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary
  },
  chipTextActive: {
    color: colors.primary,
    fontFamily: fontFamily.bodyMedium
  },
  previewList: {
    flex: 1
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle
  },
  previewRowDup: {
    opacity: 0.5
  },
  previewLead: {
    flex: 1,
    gap: 2
  },
  previewMerchant: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary
  },
  previewMerchantInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  previewDate: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary
  },
  previewEnd: {
    alignItems: 'flex-end',
    gap: 4
  },
  previewAmount: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary
  },
  previewAmountInput: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 0,
    paddingHorizontal: 0,
    minWidth: 40,
    textAlign: "right",
  },
  dupBadge: {
    fontSize: 10,
    fontFamily: fontFamily.bodyMedium,
    color: colors.negative,
    backgroundColor: withOpacity(colors.negative, 0.1),
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill
  },
  skippedSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: spacing.xs,
  },
  skippedSectionTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  skippedRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  skippedLead: {
    gap: 2,
  },
  skippedText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  skippedReason: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.negative,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryContainer,
  },
  secondaryBtnText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.primary,
  },
  successIcon: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 10
  },
  summaryCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
    marginBottom: spacing.lg
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary
  },
  summaryVal: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 16,
    color: colors.textPrimary
  }
});
