import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useReducedMotion,
} from "react-native-reanimated";

import { CategoryRowProgressBar } from "@/components/ui/CategoryRowProgressBar";
import { useMoneyStore, Category } from "@/state/MoneyStore";
import { categoryColors, colors, withOpacity } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import {
  validateCategoryName,
  parseCategoryBudget,
} from "@/utils/categoryValidation";

type AddCategoryModalProps = {
  category?: Category | null;
  visible: boolean;
  onClose: () => void;
  onOpenIconPicker: () => void;
  selectedIconName: string;
  onSave: (name: string, icon: string, budget: number, color?: string) => void;
};

const DEFAULT_ICONS = [
  "pricetag",
  "cart",
  "restaurant",
  "car",
  "fitness",
  "medical",
  "briefcase",
  "card",
  "home",
  "film",
];

export function AddCategoryModal({
  category,
  visible,
  onClose,
  onOpenIconPicker,
  selectedIconName,
  onSave,
}: AddCategoryModalProps) {
  const { categories, settings } = useMoneyStore();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const currencySymbol = settings?.currency || "₹";
  const scrollRef = useRef<ScrollView>(null);

  const [nameInput, setNameInput] = useState("");
  const [budgetInput, setBudgetInput] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("pricetag");
  const [selectedColor, setSelectedColor] = useState<string>("#4285F4");
  const [nameFocused, setNameFocused] = useState(false);
  const [budgetFocused, setBudgetFocused] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Keyboard height listener for edge-to-edge Android and iOS
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        const height = e.endCoordinates.height;
        const screenY = e.endCoordinates.screenY;

        // Only set keyboardHeight if height > 80 and screenY < windowHeight
        if (height > 80 && screenY < windowHeight) {
          setKeyboardHeight(height);
        } else {
          setKeyboardHeight(0);
        }
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [windowHeight]);

  // Reset keyboardHeight when modal closes
  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
    }
  }, [visible]);

  // Default color selection (next unused color in palette)
  const defaultUnusedColor = useMemo(() => {
    return (
      categoryColors.find(
        (color) =>
          !categories.some(
            (cat) => cat.color.toLowerCase() === color.toLowerCase()
          )
      ) || categoryColors[0]
    );
  }, [categories]);

  useEffect(() => {
    if (visible) {
      if (category) {
        setNameInput(category.name || "");
        setBudgetInput(category.monthlyBudget ? String(category.monthlyBudget) : "");
        setSelectedIcon(category.emoji || selectedIconName || "pricetag");
        setSelectedColor(category.color || categoryColors[0]);
      } else {
        setNameInput("");
        setBudgetInput("");
        setSelectedIcon(selectedIconName || "pricetag");
        setSelectedColor(defaultUnusedColor);
      }
    }
  }, [category, visible, selectedIconName, defaultUnusedColor]);

  // Validation
  const validation = useMemo(() => {
    return validateCategoryName(nameInput, categories, category?.id);
  }, [nameInput, categories, category]);

  const { rawDigits: cleanBudgetDigits, numericBudget } = useMemo(() => {
    return parseCategoryBudget(budgetInput);
  }, [budgetInput]);

  const canSave = validation.isValid;

  const handleSave = async () => {
    if (!canSave) return;
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
        () => undefined
      );
    }
    onSave(validation.trimmedName, selectedIcon, numericBudget, selectedColor);
    onClose();
  };

  if (!visible) return null;

  const previewName = validation.trimmedName || "Category name";

  const isKeyboardActive = keyboardHeight > 0;
  const cardBottomPadding = isKeyboardActive
    ? 16
    : Math.max(insets.bottom, 24) + 8;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.modalContainer}>
        {/* Backdrop Scrim */}
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(180)}
          exiting={reduceMotion ? undefined : FadeOut.duration(120)}
          style={StyleSheet.absoluteFill}
        >
          <Pressable style={styles.backdrop} onPress={onClose} />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.avoidingView}
        >
          <Animated.View
            entering={reduceMotion ? undefined : SlideInDown.duration(240).damping(26).stiffness(200)}
            exiting={reduceMotion ? undefined : SlideOutDown.duration(180)}
            style={[
              styles.sheetCard,
              { paddingBottom: cardBottomPadding },
              isKeyboardActive && Platform.OS === "android"
                ? { marginBottom: keyboardHeight }
                : { marginBottom: 0 },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.handleBar} />

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>
                {category ? "Edit category" : "New category"}
              </Text>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            {/* Form Scroll Body with Add Button in Content Flow */}
            <ScrollView
              ref={scrollRef}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              style={styles.scrollBody}
            >
              {/* 1. Live Preview Card */}
              <View style={styles.previewCard}>
                <View style={styles.previewHeader}>
                  <View
                    style={[
                      styles.previewIconBox,
                      { backgroundColor: withOpacity(selectedColor, 0.13) },
                    ]}
                  >
                    <Ionicons
                      name={selectedIcon as any}
                      size={20}
                      color={selectedColor}
                    />
                  </View>
                  <View style={styles.previewMeta}>
                    <Text
                      style={[
                        styles.previewName,
                        !validation.trimmedName && styles.placeholderName,
                      ]}
                      numberOfLines={1}
                    >
                      {previewName}
                    </Text>
                    <Text style={styles.previewSubtitle}>
                      {numericBudget > 0
                        ? `₹0 of ${currencySymbol}${numericBudget.toLocaleString("en-IN")}`
                        : "No budget set"}
                    </Text>
                  </View>
                </View>

                {/* 6px Progress Bar shown only when budget exists */}
                {numericBudget > 0 && (
                  <View style={styles.previewProgressWrap}>
                    <CategoryRowProgressBar spent={0} budget={numericBudget} />
                  </View>
                )}
              </View>

              {/* 2. Name Field */}
              <View style={styles.section}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={[
                    styles.pillInput,
                    nameFocused && styles.inputFocused,
                    !!validation.error && styles.inputError,
                  ]}
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder="Category name"
                  placeholderTextColor={colors.textDisabled}
                  maxLength={20}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => {
                    setNameFocused(false);
                  }}
                  autoFocus={!category}
                />
                {validation.error ? (
                  <Text style={styles.errorText}>{validation.error}</Text>
                ) : null}
              </View>

              {/* 3. Horizontally Scrolling Icons Row */}
              <View style={styles.sectionNoGap}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.iconsScroll}
                >
                  {DEFAULT_ICONS.map((icon) => {
                    const isSelected = selectedIcon === icon;
                    return (
                      <Pressable
                        key={icon}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => undefined);
                          setSelectedIcon(icon);
                        }}
                        style={[
                          styles.iconTile,
                          isSelected && styles.iconTileSelected,
                        ]}
                      >
                        <Ionicons
                          name={icon as any}
                          size={18}
                          color={isSelected ? colors.primary : colors.textSecondary}
                        />
                      </Pressable>
                    );
                  })}

                  {/* Final "More" Tile */}
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      onOpenIconPicker();
                    }}
                    style={styles.iconTile}
                  >
                    <Ionicons name="grid-outline" size={18} color={colors.textSecondary} />
                  </Pressable>
                </ScrollView>
              </View>

              {/* 4. Color Palette Dots Row */}
              <View style={styles.sectionNoGap}>
                <View style={styles.colorDotsRow}>
                  {categoryColors.slice(0, 6).map((color) => {
                    const isSelected =
                      selectedColor.toLowerCase() === color.toLowerCase();

                    return (
                      <Pressable
                        key={color}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => undefined);
                          setSelectedColor(color);
                        }}
                        style={[
                          styles.colorDot,
                          { backgroundColor: color },
                        ]}
                      >
                        {isSelected && (
                          <Ionicons name="checkmark" size={12} color={colors.white} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* 5. Monthly Budget Field (Optional) */}
              <View style={styles.section}>
                <Text style={styles.label}>Monthly budget (optional)</Text>
                <View
                  style={[
                    styles.budgetPillRow,
                    budgetFocused && styles.inputFocused,
                  ]}
                >
                  <Text style={styles.currencyPrefix}>{currencySymbol}</Text>
                  <TextInput
                    style={styles.budgetInput}
                    value={cleanBudgetDigits}
                    onChangeText={setBudgetInput}
                    placeholder="0"
                    placeholderTextColor={colors.textDisabled}
                    keyboardType="number-pad"
                    maxLength={7}
                    onFocus={() => {
                      setBudgetFocused(true);
                      setTimeout(() => {
                        scrollRef.current?.scrollToEnd({ animated: true });
                      }, 100);
                    }}
                    onBlur={() => {
                      setBudgetFocused(false);
                    }}
                  />
                </View>
              </View>

              {/* 6. Primary Add / Save Button IN SCROLL CONTENT FLOW */}
              <View style={styles.buttonSection}>
                <Pressable
                  onPress={handleSave}
                  disabled={!canSave}
                  android_ripple={{ color: "rgba(255, 255, 255, 0.2)", borderless: false }}
                  style={({ pressed }) => [
                    styles.addButton,
                    !canSave && styles.addButtonDisabled,
                    pressed && canSave && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.addButtonText,
                      !canSave && styles.addButtonTextDisabled,
                    ]}
                  >
                    {category ? "Save changes" : "Add category"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>

            {/* Solid White Sheet Bottom Extension (Covers 100% of physical screen bottom below sheet) */}
            <View style={styles.sheetBottomExtension} />
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(32, 33, 36, 0.32)",
  },
  avoidingView: {
    width: "100%",
    justifyContent: "flex-end",
  },
  sheetCard: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 10,
    maxHeight: "92%",
    flexDirection: "column",
    position: "relative",
  },
  sheetBottomExtension: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -300,
    height: 300,
    backgroundColor: colors.bgSurface,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderMedium,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollBody: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 12,
  },
  previewCard: {
    backgroundColor: colors.bgBase,
    borderRadius: 20,
    padding: 12,
    gap: 8,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  previewMeta: {
    flex: 1,
  },
  previewName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  placeholderName: {
    color: colors.textDisabled,
  },
  previewSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  previewProgressWrap: {
    marginTop: 2,
  },
  section: {
    gap: 6,
  },
  sectionNoGap: {
    marginVertical: 2,
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  pillInput: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 16,
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  inputFocused: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  inputError: {
    borderColor: colors.negative,
  },
  errorText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.negative,
    marginTop: 2,
    marginLeft: 12,
  },
  iconsScroll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  iconTileSelected: {
    backgroundColor: colors.primaryContainer,
    borderWidth: 0,
  },
  colorDotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 4,
  },
  colorDot: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  budgetPillRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 16,
  },
  currencyPrefix: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.primary,
    marginRight: 6,
  },
  budgetInput: {
    flex: 1,
    height: "100%",
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  buttonSection: {
    marginTop: 16,
  },
  addButton: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonDisabled: {
    backgroundColor: colors.bgMuted,
  },
  addButtonText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    color: colors.white,
  },
  addButtonTextDisabled: {
    color: colors.textDisabled,
  },
  pressed: {
    opacity: 0.88,
  },
});
