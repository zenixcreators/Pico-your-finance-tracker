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
import { Ionicons } from "@expo/vector-icons";

import { useMoneyStore, Transaction, ImportSession } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";
import {
  autoDetectColumns,
  parseAmount,
  parseDate,
  predictCategory,
  isDuplicate,
  ColumnMapping
} from "@/utils/importerUtils";

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { parse, ParseResult } from "papaparse";

type Step = "SOURCE" | "MAPPING" | "PREVIEW" | "RESULT" | "PASTE";

export function ImportWizardModal({ onClose }: { onClose: () => void }) {
  const { categories, transactions, importTransactions, undoImportSession } = useMoneyStore();

  const [step, setStep] = useState<Step>("SOURCE");
  const [sourceType, setSourceType] = useState<"CSV" | "Text" | "Excel">("CSV");
  const [fileName, setFileName] = useState("");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);

  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: null, merchant: null, amount: null, category: null, notes: null, paymentApp: null
  });

  const [parsedTransactions, setParsedTransactions] = useState<Partial<Transaction>[]>([]);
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
      parse<Record<string, string>>(rawText.trim(), {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.trim(),
        complete: (results) => {
          const hasStructuredData = results.data.length > 0 && results.meta.fields && results.meta.fields.length > 1;

          if (hasStructuredData) {
            setHeaders(results.meta.fields!);
            setRows(results.data);
            setMapping(autoDetectColumns(results.meta.fields!));
            setSourceType("Text");
            setStep("MAPPING");
            setLoading(false);
          } else {
            const lines = rawText.split("\n").map(l => l.trim()).filter(l => l);
            const txs: Partial<Transaction>[] = [];

            for (let i = 0; i < lines.length; i += 3) {
              const dateRaw = lines[i];
              const merchantRaw = lines[i+1];
              const amountRaw = lines[i+2];
              if (dateRaw && merchantRaw && amountRaw) {
                txs.push({
                  id: `import-${Date.now()}-${i}`,
                  merchant: merchantRaw,
                  amount: parseAmount(amountRaw),
                  timestamp: parseDate(dateRaw),
                  categoryId: predictCategory(merchantRaw),
                  paymentApp: "Pasted",
                });
              }
            }

            if (txs.length > 0) {
              setParsedTransactions(txs);
              setSourceType("Text");
              setFileName("Pasted Content");
              setStep("PREVIEW");
            } else {
              Alert.alert("Import Error", "Data format not recognized.");
            }
            setLoading(false);
          }
        },
        error: () => {
          Alert.alert("Error", "Analysis failed.");
          setLoading(false);
        }
      });
    });
  };

  const applyMapping = () => {
    if (!mapping.date || !mapping.merchant || !mapping.amount) {
        Alert.alert("Missing Mapping", "Please map at least Date, Merchant, and Amount.");
        return;
    }

    const txs = rows.map((row, i) => {
        const merchant = row[mapping.merchant!] || "Unknown";
        const catValue = mapping.category ? String(row[mapping.category]).toLowerCase().trim() : null;

        let categoryId = predictCategory(merchant);

        if (catValue && catValue !== "uncategorized" && catValue !== "other") {
            const found = categories.find(c =>
                c.id === catValue ||
                c.name.toLowerCase() === catValue
            );
            if (found) categoryId = found.id;
        }

        return {
            id: `import-${Date.now()}-${i}`,
            merchant,
            amount: parseAmount(row[mapping.amount!]),
            timestamp: parseDate(row[mapping.date!]),
            categoryId,
            paymentApp: mapping.paymentApp ? (row[mapping.paymentApp] || "Imported") : "Imported",
            reason: row[mapping.notes || ""] || "Imported log"
        };
    });

    setParsedTransactions(txs);
    setStep("PREVIEW");
  };

  const handleFinalImport = () => {
    const sessionId = `session-${Date.now()}`;
    const dups = parsedTransactions.filter(tx => isDuplicate(transactions, tx)).length;

    const toImport = parsedTransactions.map(tx => ({
        ...tx,
        importSessionId: sessionId,
        source: sourceType
    } as Transaction));

    const session: ImportSession = {
        id: sessionId,
        timestamp: new Date().toISOString(),
        fileName: fileName || (sourceType === "Text" ? "Pasted Text" : "CSV Import"),
        transactionCount: toImport.length,
        sourceType
    };

    importTransactions(toImport, session);
    setImportSummary({ id: sessionId, imported: toImport.length, skipped: 0, dups });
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
      <Text style={styles.stepSub}>Paste transactions (Date, Merchant, Amount per line).</Text>

      <TextInput
        multiline
        style={styles.textArea}
        value={rawText}
        onChangeText={setRawText}
        placeholder={"29 Jul\nZomato\n450\n28 Jul\nUber\n220"}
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
      <Text style={styles.stepSub}>Match your CSV headers to MoneyOS fields.</Text>

      <ScrollView style={styles.mappingList}>
        {(Object.keys(mapping) as Array<keyof ColumnMapping>).map(key => (
          <View key={key} style={styles.mappingRow}>
            <Text style={styles.mappingLabel}>{key.toUpperCase()}</Text>
            <View style={styles.pickerRow}>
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

  const renderPreviewStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Review & Confirm</Text>
      <Text style={styles.stepSub}>Found {parsedTransactions.length} transactions.</Text>

      <FlatList
        data={parsedTransactions}
        keyExtractor={(item) => item.id!}
        renderItem={({ item }) => {
            const isDup = isDuplicate(transactions, item);
            return (
                <View style={[styles.previewRow, isDup && styles.previewRowDup]}>
                    <View style={styles.previewLead}>
                        <Text style={styles.previewMerchant}>{item.merchant}</Text>
                        <Text style={styles.previewDate}>{new Date(item.timestamp!).toLocaleDateString()}</Text>
                    </View>
                    <View style={styles.previewEnd}>
                        <Text style={styles.previewAmount}>₹{item.amount?.toLocaleString()}</Text>
                        {isDup && <Text style={styles.dupBadge}>DUPLICATE</Text>}
                    </View>
                </View>
            );
        }}
        style={styles.previewList}
      />

      <View style={styles.actionRow}>
        <Pressable onPress={() => setStep(sourceType === "Text" ? "PASTE" : "MAPPING")} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Back</Text>
        </Pressable>
        <Pressable onPress={handleFinalImport} style={styles.primaryBtnSmall}>
            <Text style={styles.primaryBtnText}>Confirm Import</Text>
        </Pressable>
      </View>
    </View>
  );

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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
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
    padding: 4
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
  sourceList: {
    gap: spacing.sm
  },
  methodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.bgSurface,
    borderRadius: radius["2xl"],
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
  dupBadge: {
    fontSize: 10,
    fontFamily: fontFamily.bodyMedium,
    color: colors.negative,
    backgroundColor: withOpacity(colors.negative, 0.1),
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill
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
    borderRadius: radius["2xl"],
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
