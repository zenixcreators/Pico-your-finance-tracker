import React, { useState, useMemo, useEffect } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Modal,
  Dimensions,
  Platform,
  InteractionManager,
  ActivityIndicator
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  useReducedMotion
} from "react-native-reanimated";
import { useIsFocused } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { getSectionEntering } from "@/animations/motion";

import { CategoryAmountDisplay } from "@/components/ui/CategoryAmountDisplay";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen, StaggeredRow } from "@/components/ui/AnimatedScreen";
import { CategoryRowProgressBar } from "@/components/ui/CategoryRowProgressBar";
import { AddCategoryModal } from "@/components/modals/AddCategoryModal";
import { FloatingAddButton } from "@/components/navigation/FloatingAddButton";
import { Category, useMoneyStore } from "@/state/MoneyStore";
import { colors, darkColors, withOpacity } from "@/theme/colors";
import { layout, radius, spacing } from "@/theme/spacing";
import { fontFamily } from "@/theme/typography";
import { ICON_LIBRARY, POPULAR_ICONS } from "@/theme/icons";

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_COLUMNS = 5;

type IconItemProps = {
  name: string;
  selected: boolean;
  onSelect: (name: string) => void;
  onToggleFavorite: (name: string) => void;
  isFavorite: boolean;
};

const IconItem = React.memo(({ name, selected, onSelect, onToggleFavorite, isFavorite }: IconItemProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const handleLongPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onToggleFavorite(name);
  };

  return (
    <Pressable
      onPress={() => onSelect(name)}
      onLongPress={handleLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={({ pressed }) => [
        styles.iconOption,
        selected && styles.iconOptionSelected,
        pressed && styles.iconOptionPressed
      ]}
    >
      <Animated.View style={[styles.iconInner, animatedStyle]}>
        <Ionicons
          name={name as any}
          size={22}
          color={selected ? colors.primary : colors.textPrimary}
        />
        {isFavorite && !selected && <View style={styles.favoriteIndicator} />}
        {selected && (
          <View style={styles.checkIndicator}>
            <Ionicons name="checkmark" size={10} color={colors.primary} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
});

export function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const isDark = false;
  const focusKey = isFocused ? "focused" : "unfocused";
  const {
    addCategory,
    categoryBreakdown,
    categories,
    deleteCategory,
    updateCategory,
    settings,
    addRecentIcon,
    toggleFavoriteIcon
  } = useMoneyStore();

  const currencySymbol = settings?.currency || "₹";

  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedIconName, setSelectedIconName] = useState("pricetag");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [isPickerReady, setIsReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (showIconPicker) {
      const task = InteractionManager.runAfterInteractions(() => {
        setIsReady(true);
      });
      return () => task.cancel();
    } else {
      setIsReady(false);
    }
  }, [showIconPicker]);

  const spendByCategory = useMemo(
    () => new Map(categoryBreakdown.map((category) => [category.id, category.amount])),
    [categoryBreakdown]
  );

  const sumCategoryBudgets = useMemo(
    () => categories.reduce((sum, c) => sum + (c.monthlyBudget || 0), 0),
    [categories]
  );

  const effectiveMonthlyBudget = settings.monthlyBudget > 0
    ? settings.monthlyBudget
    : sumCategoryBudgets;

  const totalSpent = useMemo(
    () => Array.from(spendByCategory.values()).reduce((sum, amt) => sum + amt, 0),
    [spendByCategory]
  );

  const budgetRatio = effectiveMonthlyBudget > 0 ? Math.min(100, (totalSpent / effectiveMonthlyBudget) * 100) : 0;
  const isTotalOver = effectiveMonthlyBudget > 0 && totalSpent > effectiveMonthlyBudget;

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const spentA = spendByCategory.get(a.id) ?? 0;
      const spentB = spendByCategory.get(b.id) ?? 0;
      return spentB - spentA;
    });
  }, [categories, spendByCategory]);

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setSelectedIconName("pricetag");
    setShowAddModal(true);
  };

  const handleStartEditing = (category: Category) => {
    setEditingCategory(category);
    setSelectedIconName(category.emoji || "pricetag");
    setShowAddModal(true);
  };

  const handleSaveCategory = (name: string, icon: string, budget: number, color?: string) => {
    if (editingCategory) {
      updateCategory(editingCategory.id, { name, emoji: icon, monthlyBudget: budget, color });
    } else {
      addCategory({ name, emoji: icon, monthlyBudget: budget, color });
    }
    setEditingCategory(null);
  };

  const handleDelete = (id: string, categoryName: string) => {
    Alert.alert("Delete category", `Permanently remove "${categoryName}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteCategory(id) }
    ]);
  };

  const filteredIcons = useMemo(() => {
    const query = searchQuery.toLowerCase();
    if (!query) return ICON_LIBRARY;

    return ICON_LIBRARY.map(cat => ({
      ...cat,
      icons: cat.icons.filter(icon =>
        icon.toLowerCase().includes(query) ||
        cat.title.toLowerCase().includes(query)
      )
    })).filter(cat => cat.icons.length > 0);
  }, [searchQuery]);

  const renderPickerSection = (title: string, icons: string[]) => (
    <View key={title} style={styles.pickerSection}>
      <Text style={styles.pickerSectionLabel}>{title}</Text>
      <View style={styles.iconGrid}>
        {icons.map((icon) => (
          <IconItem
            key={icon}
            name={icon}
            selected={selectedIconName === icon}
            isFavorite={settings.favoriteIcons?.includes(icon)}
            onSelect={(selected) => {
              setSelectedIconName(selected);
              addRecentIcon(selected);
              if (Platform.OS !== 'web') {
                Haptics.selectionAsync();
              }
              setShowIconPicker(false);
            }}
            onToggleFavorite={toggleFavoriteIcon}
          />
        ))}
      </View>
    </View>
  );

  const topPadding = Math.max(insets.top, 24) + 12;
  const bottomPadding = layout.navHeight + Math.max(insets.bottom, 16) + 120;

  return (
    <View style={styles.screen}>
      <View style={styles.backgroundClip} pointerEvents="none">
        <NothingBackground tabName="Explore" />
        <LinearGradient
          colors={["transparent", isDark ? darkColors.bgBase : colors.bgBase]}
          style={styles.gradientOverlay}
        />
      </View>

      <AnimatedScreen>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Title Header */}
          <Animated.View
            key={`${focusKey}-sec-0`}
            style={styles.header}
            entering={reduceMotion ? undefined : getSectionEntering(0)}
          >
            <Text style={styles.title}>Categories</Text>
          </Animated.View>

          {/* Monthly Budget Summary Card */}
          {effectiveMonthlyBudget > 0 && (
            <Animated.View
              key={`${focusKey}-sec-summary`}
              style={styles.overviewCard}
              entering={reduceMotion ? undefined : getSectionEntering(1)}
            >
              <View style={styles.overviewHeader}>
                <View style={styles.overviewTitleRow}>
                  <Ionicons name="wallet-outline" size={18} color={colors.primary} />
                  <Text style={styles.overviewTitle}>Monthly budget overview</Text>
                </View>
                <Text style={[styles.overviewStatusText, { color: isTotalOver ? colors.negative : colors.textSecondary }]}>
                  {isTotalOver
                    ? `Exceeded by ${currencySymbol}${(totalSpent - effectiveMonthlyBudget).toLocaleString()}`
                    : `${currencySymbol}${(effectiveMonthlyBudget - totalSpent).toLocaleString()} left`}
                </Text>
              </View>

              <View style={styles.overviewDataRow}>
                <CategoryAmountDisplay amount={totalSpent} currencySymbol={currencySymbol} />
                <Text style={styles.overviewBudgetTotal}>
                  of {currencySymbol}{effectiveMonthlyBudget.toLocaleString()}
                </Text>
              </View>

              <View style={styles.overviewTrack}>
                <View
                  style={[
                    styles.overviewFill,
                    {
                      width: `${budgetRatio}%`,
                      backgroundColor: isTotalOver ? colors.negative : colors.primary,
                    },
                  ]}
                />
              </View>
            </Animated.View>
          )}

          {/* Category List Card Container */}
          <Animated.View
            key={`${focusKey}-sec-1`}
            style={styles.list}
            entering={reduceMotion ? undefined : getSectionEntering(2)}
          >
            {sortedCategories.map((item, index) => {
              const spentAmount = spendByCategory.get(item.id) ?? 0;
              const budgetAmount = item.monthlyBudget || 0;
              const ratio = budgetAmount > 0 ? spentAmount / budgetAmount : 0;
              const isOver = budgetAmount > 0 && spentAmount > budgetAmount;

              return (
                <StaggeredRow key={item.id} index={index}>
                  <Pressable
                    onPress={() => handleStartEditing(item)}
                    onLongPress={() => handleDelete(item.id, item.name)}
                    android_ripple={{ color: 'rgba(26, 115, 232, 0.08)' }}
                    style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  >
                    <View style={styles.rowMain}>
                      <View style={[styles.rowIcon, { backgroundColor: withOpacity(item.color || colors.primary, 0.12) }]}>
                        <Ionicons name={item.emoji as any} size={20} color={item.color || colors.primary} />
                      </View>

                      <View style={styles.rowTextContainer}>
                        <View style={styles.titleRow}>
                          <Text style={styles.rowName} numberOfLines={1}>{item.name}</Text>
                          <CategoryAmountDisplay amount={spentAmount} currencySymbol={currencySymbol} />
                        </View>

                        <View style={styles.statusRow}>
                          {budgetAmount <= 0 ? (
                            <Text style={styles.rowBudget}>
                              {currencySymbol}{spentAmount.toLocaleString()} spent
                            </Text>
                          ) : isOver ? (
                            <View style={styles.badgeDanger}>
                              <Text style={styles.badgeDangerText}>
                                Over by {currencySymbol}{(spentAmount - budgetAmount).toLocaleString()}
                              </Text>
                            </View>
                          ) : (
                            <Text style={styles.rowBudget}>
                              {currencySymbol}{(budgetAmount - spentAmount).toLocaleString()} left · {Math.round(ratio * 100)}%
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>

                    {/* 6px Progress Bar */}
                    <CategoryRowProgressBar spent={spentAmount} budget={item.monthlyBudget} />
                  </Pressable>
                  {index < sortedCategories.length - 1 && <View style={styles.separator} />}
                </StaggeredRow>
              );
            })}
          </Animated.View>
        </ScrollView>
      </AnimatedScreen>

      {/* Floating Add Category FAB */}
      <FloatingAddButton
        onPress={handleOpenAddModal}
        visible={!showAddModal && !showIconPicker}
        label="Add category"
        variant="primary"
      />

      {/* Add / Edit Category Bottom Sheet Modal */}
      <AddCategoryModal
        visible={showAddModal}
        category={editingCategory}
        selectedIconName={selectedIconName}
        onClose={() => setShowAddModal(false)}
        onOpenIconPicker={() => setShowIconPicker(true)}
        onSave={handleSaveCategory}
      />

      {/* Icon Library Modal */}
      <Modal
        visible={showIconPicker}
        transparent
        animationType="none"
        onRequestClose={() => setShowIconPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(150)}
            style={StyleSheet.absoluteFill}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowIconPicker(false)} />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.duration(250).damping(30).mass(0.8).stiffness(150)}
            exiting={SlideOutDown.duration(150)}
            style={styles.modalContent}
          >
            <View style={styles.modalHeader}>
               <Text style={styles.modalTitle}>Select icon</Text>
               <Pressable onPress={() => setShowIconPicker(false)} style={styles.modalClose}>
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
               </Pressable>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search" size={18} color={colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search icons..."
                placeholderTextColor={colors.textDisabled}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.pickerScroll}
              keyboardShouldPersistTaps="handled"
            >
                {!isPickerReady ? (
                  <View style={styles.loadingLibrary}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : (
                  <>
                    {searchQuery === "" && (
                      <>
                        {settings.favoriteIcons?.length > 0 && renderPickerSection("Favorites", settings.favoriteIcons)}
                        {settings.recentIcons?.length > 0 && renderPickerSection("Recently used", settings.recentIcons)}
                        {renderPickerSection("Popular", POPULAR_ICONS)}
                      </>
                    )}

                    {filteredIcons.map((cat) => renderPickerSection(cat.title, cat.icons))}

                    {filteredIcons.length === 0 && (
                      <View style={styles.emptyResults}>
                        <Text style={styles.emptyResultsText}>No icons found.</Text>
                      </View>
                    )}
                  </>
                )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.bgBase,
    flex: 1,
  },
  backgroundClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  header: {
    marginBottom: 2,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '500',
    color: colors.textPrimary,
  },

  /* Monthly Overview Card */
  overviewCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.xs,
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  overviewTitle: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  overviewStatusText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
  },
  overviewDataRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  overviewBudgetTotal: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  overviewTrack: {
    height: 6,
    backgroundColor: colors.bgMuted,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  overviewFill: {
    height: '100%',
    borderRadius: radius.full,
  },

  /* List Card Container */
  list: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
  },

  /* Category Row Styles */
  row: {
    minHeight: 84,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  rowPressed: {
    backgroundColor: colors.bgElevated,
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowName: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 15,
    fontWeight: "500",
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  rowBudget: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.textSecondary,
  },
  badgeDanger: {
    backgroundColor: 'rgba(217, 48, 37, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeDangerText: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    color: colors.negative,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginHorizontal: spacing.md,
  },

  /* Modal Overlay Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: spacing.xl,
    height: '85%',
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgSurface,
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    height: 48,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: spacing.lg,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: fontFamily.body,
    color: colors.textPrimary,
  },
  pickerScroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 60,
  },
  pickerSection: {
    marginBottom: spacing.xl,
  },
  pickerSectionLabel: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconOption: {
    width: (SCREEN_WIDTH - spacing.xl * 2 - 10 * (GRID_COLUMNS - 1)) / GRID_COLUMNS,
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOptionSelected: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  iconOptionPressed: {
    opacity: 0.7,
  },
  iconInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  favoriteIndicator: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  checkIndicator: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  emptyResults: {
    paddingVertical: spacing["3xl"],
    alignItems: 'center',
  },
  emptyResultsText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  loadingLibrary: {
    paddingVertical: spacing["3xl"],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
