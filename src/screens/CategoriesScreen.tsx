import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AmountText } from "@/components/ui/AmountText";
import { Category, useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

export function CategoriesScreen() {
  const { addCategory, categoryBreakdown, categories, deleteCategory, updateCategory } = useMoneyStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [budget, setBudget] = useState("");

  const spendByCategory = new Map(categoryBreakdown.map((category) => [category.id, category.amount]));

  const clearForm = () => {
    setEditingId(null);
    setName("");
    setEmoji("");
    setBudget("");
  };

  const handleSave = () => {
    const monthlyBudget = Number(budget) || 0;
    if (editingId) {
      updateCategory(editingId, { name, emoji, monthlyBudget });
    } else {
      addCategory({ name, emoji, monthlyBudget });
    }
    clearForm();
  };

  const startEditing = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setEmoji(category.emoji);
    setBudget(String(category.monthlyBudget));
  };

  const handleDelete = (id: string, categoryName: string) => {
    Alert.alert("Delete category?", `${categoryName} transactions will move to your first category.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteCategory(id) }
    ]);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Categories</Text>

      <View style={styles.form}>
        <TextInput
          accessibilityLabel="Category emoji"
          maxLength={4}
          onChangeText={setEmoji}
          placeholder="Emoji"
          placeholderTextColor={colors.textDisabled}
          style={styles.emojiInput}
          value={emoji}
        />
        <TextInput
          accessibilityLabel="Category name"
          onChangeText={setName}
          placeholder="Category name"
          placeholderTextColor={colors.textDisabled}
          style={styles.input}
          value={name}
        />
        <TextInput
          accessibilityLabel="Monthly budget"
          keyboardType="numeric"
          onChangeText={setBudget}
          placeholder="Budget"
          placeholderTextColor={colors.textDisabled}
          style={styles.input}
          value={budget}
        />
        <Pressable
          accessibilityLabel={editingId ? "Save category" : "Add category"}
          accessibilityRole="button"
          disabled={name.trim().length < 2}
          onPress={handleSave}
          style={({ pressed }) => [
            styles.addButton,
            name.trim().length < 2 && styles.disabled,
            pressed && styles.pressed
          ]}
        >
          <Ionicons color={colors.white} name={editingId ? "checkmark" : "add"} size={20} />
          {editingId && <View style={styles.redDot} />}
        </Pressable>
        {editingId ? (
          <Pressable
            accessibilityLabel="Cancel category edit"
            accessibilityRole="button"
            onPress={clearForm}
            style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
          >
            <Ionicons color={colors.textSecondary} name="close" size={20} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.list}>
        {categories.length === 0 ? (
          <Text style={styles.emptyText}>No categories yet.</Text>
        ) : (
          categories.map((item) => {
            const amount = spendByCategory.get(item.id) ?? 0;

            return (
              <Pressable
                accessibilityLabel={`${item.name} category`}
                accessibilityRole="button"
                key={item.id}
                onLongPress={() => handleDelete(item.id, item.name)}
                onPress={() => startEditing(item)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.icon, { borderColor: item.color }]}>
                  <Text style={styles.emoji}>{item.emoji}</Text>
                </View>
                <View style={styles.body}>
                  <Text style={styles.name}>{item.name}</Text>
                  <View style={styles.budgetLine}>
                    <Text style={styles.meta}>Budget</Text>
                    <AmountText amount={item.monthlyBudget} color={colors.textSecondary} size="small" />
                  </View>
                </View>
                <AmountText amount={amount} size="small" />
              </Pressable>
            );
          })
        )}
      </View>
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
  form: {
    alignItems: "center",
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.lg,
    flexDirection: "row",
    gap: spacing.xs,
    padding: spacing.sm
  },
  emojiInput: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    color: colors.textPrimary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    height: 44,
    letterSpacing: 0,
    paddingHorizontal: spacing.sm,
    width: 62
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    height: 44,
    letterSpacing: 0,
    minWidth: 0,
    paddingHorizontal: spacing.sm
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    flexDirection: "row",
    gap: 4,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  redDot: {
    backgroundColor: "#FF0000",
    borderRadius: 2,
    height: 4,
    position: "absolute",
    right: 12,
    top: 12,
    width: 4
  },
  cancelButton: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  disabled: {
    opacity: 0.4
  },
  pressed: {
    opacity: 0.76
  },
  list: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: "hidden"
  },
  row: {
    alignItems: "center",
    borderBottomColor: colors.borderSubtle,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  icon: {
    alignItems: "center",
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  emoji: {
    fontSize: 20
  },
  body: {
    flex: 1,
    gap: spacing.xxs
  },
  name: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.body,
    letterSpacing: 0
  },
  budgetLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs
  },
  meta: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    letterSpacing: 0
  },
  emptyText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    padding: spacing.lg
  }
});
