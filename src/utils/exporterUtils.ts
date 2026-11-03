import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { Alert, Platform } from "react-native";
import { Transaction, Category } from "@/state/MoneyStore";

export type ExportFormat = "CSV" | "TXT";

export type ExportDataResult = {
  content: string;
  preview: string;
  fileName: string;
  fileSizeKB: string;
  totalCount: number;
  dateRange: {
    earliest: string;
    latest: string;
  };
};

export const generateExportData = (
  transactions: Transaction[],
  categories: Category[],
  format: ExportFormat
): ExportDataResult => {
  const getCat = (id: string) => categories.find(c => c.id === id);

  let content = "";
  const timestamp = new Date().getTime();
  let fileName = `Pico_Export_${timestamp}`;

  if (transactions.length === 0) {
    return {
      content: "",
      preview: "No transactions recorded yet.",
      fileName: fileName + (format === "CSV" ? ".csv" : ".txt"),
      fileSizeKB: "0 KB",
      totalCount: 0,
      dateRange: { earliest: "N/A", latest: "N/A" }
    };
  }

  // Sort by timestamp
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const formatDateLabel = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return ts;
    }
  };

  const earliest = formatDateLabel(sorted[0].timestamp);
  const latest = formatDateLabel(sorted[sorted.length - 1].timestamp);

  if (format === "CSV") {
    fileName += ".csv";
    content = "Date,Merchant,Category,Icon,Amount,Reason,Payment App\n";
    sorted.forEach(t => {
      const cat = getCat(t.categoryId);
      const catName = cat?.name || "Other";
      const catIcon = cat?.emoji || "pricetag";

      content += `"${t.timestamp}","${t.merchant.replace(/"/g, '""')}","${catName}","${catIcon}",${t.amount},"${(t.reason || "").replace(/"/g, '""')}","${t.paymentApp}"\n`;
    });
  } else {
    fileName += ".txt";
    sorted.forEach(t => {
      const cat = getCat(t.categoryId);
      const catName = cat?.name || "Other";
      const catIcon = cat?.emoji || "pricetag";
      content += `${t.timestamp} | ${t.merchant} | ${catIcon} ${catName} | ₹${t.amount} | ${t.paymentApp}\n`;
    });
  }

  const lines = content.split("\n");
  const preview = lines.slice(0, 8).join("\n") + (lines.length > 8 ? "\n..." : "");
  const fileSizeKB = (new Blob([content]).size / 1024).toFixed(1) + " KB";

  return {
    content,
    preview,
    fileName,
    fileSizeKB,
    totalCount: transactions.length,
    dateRange: { earliest, latest }
  };
};

export const saveExportToDevice = async (
  content: string,
  fileName: string,
  format: ExportFormat
) => {
  try {
    const mimeType = format === "CSV" ? "text/csv" : "text/plain";
    if (Platform.OS === "android" && FileSystem.StorageAccessFramework) {
      const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permissions.granted) {
        const uri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          mimeType
        );
        await FileSystem.writeAsStringAsync(uri, content, { encoding: "utf8" });
        Alert.alert("File Saved", `Saved successfully as ${fileName}`);
        return true;
      }
      return false;
    } else {
      const fileUri = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(fileUri, content, { encoding: "utf8" });
      Alert.alert("File Saved", `Saved to app directory: ${fileName}`);
      return true;
    }
  } catch (error) {
    console.error("Save error:", error);
    const fileUri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(fileUri, content, { encoding: "utf8" });
    Alert.alert("File Saved", `Saved to storage: ${fileName}`);
    return true;
  }
};

export const saveAndShareExport = async (
  content: string,
  fileName: string
) => {
  try {
    const fileUri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(fileUri, content, { encoding: "utf8" });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri);
    } else {
      Alert.alert("Export Saved", `File saved to ${fileUri}`);
    }
  } catch (error) {
    Alert.alert("Export Error", "Could not save file.");
    console.error(error);
  }
};

export const exportTransactions = async (
  transactions: Transaction[],
  categories: Category[],
  format: ExportFormat
) => {
  if (transactions.length === 0) {
    Alert.alert("Empty Registry", "No transactions to export.");
    return;
  }
  const data = generateExportData(transactions, categories, format);
  await saveAndShareExport(data.content, data.fileName);
};
