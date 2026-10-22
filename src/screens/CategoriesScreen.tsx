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
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { CategoryAmountDisplay } from "@/components/ui/CategoryAmountDisplay";
import { NothingBackground } from "@/components/ui/NothingBackground";
import { AnimatedScreen, StaggeredRow } from "@/components/ui/AnimatedScreen";
import { CategoryRowProgressBar } from "@/components/ui/CategoryRowProgressBar";
import { AddCategoryModal } from "@/components/modals/AddCategoryModal";
import { FloatingAddButton } from "@/components/navigation/FloatingAddButton";
import { Category, useMoneyStore } from "@/state/MoneyStore";
import { colors, withOpacity } from "@/theme/colors";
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

  const spendByCategory = new Map(categoryBreakdown.map((category) => [category.id, category.amount]));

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
  const bottomPadding = layout.navHeight + Math.max(insets.bottom, 16) + 120; // Extra padding so category list scrolls above nav bar & FAB

  return (
    <View style={styles.screen}>
      <NothingBackground tabName="Explore" />
      <AnimatedScreen>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Title Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Categories</Text>
          </View>

          {/* Category List Card Container */}
          <View style={styles.list}>
            {categories.map((item, index) => {
              const spentAmount = spendByCategory.get(item.id) ?? 0;
              const budgetAmount = item.monthlyBudget || 0;
              const ratio = budgetAmount > 0 ? spentAmount / budgetAmount : 0;

              // Status text & color logic
              let subtitleText = "";
              let subtitleColor: string = colors.textSecondary; // #5F6368

              if (budgetAmount <= 0) {
                subtitleText = `${currencySymbol}${spentAmount.toLocaleString()} spent`;
              } else if (ratio >= 1.0) {
                const overAmount = spentAmount - budgetAmount;
                subtitleText = `Over by ${currencySymbol}${overAmount.toLocaleString()}`;
                subtitleColor = colors.negative; // #D93025
              } else if (ratio >= 0.8) {
                const remaining = budgetAmount - spentAmount;
                subtitleText = `${currencySymbol}${remaining.toLocaleString()} left`;
                subtitleColor = colors.textWarning; // #B06000
              } else {
                const formattedSpent = `${currencySymbol}${spentAmount.toLocaleString()}`;
                const formattedBudget = `${currencySymbol}${budgetAmount.toLocaleString()}`;
                subtitleText = `${formattedSpent} of ${formattedBudget}`;
                subtitleColor = colors.textSecondary; // #5F6368
              }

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
                        <Text style={[styles.rowBudget, { color: subtitleColor }]}>{subtitleText}</Text>
                      </View>
                    </View>

                    {/* Full-width 6px Progress Bar 8px below subtitle */}
                    <CategoryRowProgressBar spent={spentAmount} budget={item.monthlyBudget} />
                  </Pressable>
                  {index < categories.length - 1 && <View style={styles.separator} />}
                </StaggeredRow>
              );
            })}
          </View>
        </ScrollView>
      </AnimatedScreen>

      {/* Single Extended FAB (Filled #1A73E8, white "+" icon, white "Add category" label, radius 16, height 56) */}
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
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },
  header: {
    marginBottom: 4,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 24, // 24px Medium title
    fontWeight: '500',
    color: colors.textPrimary,
  },

  /* List Card Container */
  list: {
    backgroundColor: colors.bgSurface, // White fill
    borderRadius: radius.card,         // Radius 24
    borderWidth: 1,
    borderColor: colors.borderSubtle,  // 1px #DADCE0
    overflow: 'hidden',
  },

  /* Category Row Styles (Target height ~96-100px) */
  row: {
    minHeight: 96,
    paddingVertical: 12, // Equal 12px top and bottom padding
    paddingHorizontal: 16,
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
    width: 40,
    height: 40,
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
  rowBudget: {
    fontFamily: fontFamily.body,
    fontSize: 13, // 13px Roboto Regular
    fontWeight: "400",
    marginTop: 2,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
    marginHorizontal: 16,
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
