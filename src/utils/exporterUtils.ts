import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { Alert } from "react-native";
import { Transaction, Category } from "@/state/MoneyStore";

export const exportTransactions = async (
    transactions: Transaction[],
    categories: Category[],
    format: "CSV" | "TXT"
) => {
  if (transactions.length === 0) {
    Alert.alert("Empty Registry", "No transactions to export.");
    return;
  }

  const getCat = (id: string) => categories.find(c => c.id === id);

  try {
    let content = "";
    let fileName = `Pico_Export_${new Date().getTime()}`;

    if (format === "CSV") {
      fileName += ".csv";
      content = "Date,Merchant,Category,Icon,Amount,Reason,Payment App\n";
      transactions.forEach(t => {
        const cat = getCat(t.categoryId);
        const catName = cat?.name || "Other";
        const catIcon = cat?.emoji || "pricetag";

        content += `"${t.timestamp}","${t.merchant.replace(/"/g, '""')}","${catName}","${catIcon}",${t.amount},"${(t.reason || "").replace(/"/g, '""')}","${t.paymentApp}"\n`;
      });
    } else {
      fileName += ".txt";
      transactions.forEach(t => {
        const cat = getCat(t.categoryId);
        const catName = cat?.name || "Other";
        const catIcon = cat?.emoji || "pricetag";
        content += `${t.timestamp} | ${t.merchant} | ${catIcon} ${catName} | ₹${t.amount} | ${t.paymentApp}\n`;
      });
    }

    const fileUri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(fileUri, content, { encoding: "utf8" });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri);
    } else {
      Alert.alert("Export Error", "Sharing is not available on this device.");
    }
  } catch (error) {
    Alert.alert("Export Failed", "Could not generate file.");
    console.error(error);
  }
};
