import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { PaymentCaptureModal } from "@/components/modals/PaymentCaptureModal";
import { AnalysisScreen } from "@/screens/AnalysisScreen";
import { CategoriesScreen } from "@/screens/CategoriesScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { ProfileScreen } from "@/screens/ProfileScreen";
import { useMoneyStore } from "@/state/MoneyStore";
import { colors } from "@/theme/colors";
import { radius, spacing } from "@/theme/spacing";
import { fontFamily, fontSize } from "@/theme/typography";

type TabParamList = {
  Home: undefined;
  Analysis: undefined;
  Add: undefined;
  Categories: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderText}>Tap the center button to add a transaction.</Text>
    </View>
  );
}

function TabLabel({ focused, label }: { focused: boolean; label: string }) {
  if (!focused) {
    return null;
  }

  return <Text style={styles.tabLabel}>{label}</Text>;
}

function DockIcon({
  color,
  focused,
  name
}: {
  color: string;
  focused: boolean;
  name: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={[styles.iconCapsule, focused && styles.iconCapsuleActive]}>
      <Ionicons color={focused ? colors.white : color} name={name} size={20} />
    </View>
  );
}

function AddIcon() {
  return (
    <View style={styles.addShadow}>
      <LinearGradient
        colors={[colors.ink, colors.grayLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.addCircle}
      >
        <Ionicons color={colors.white} name="add" size={30} />
      </LinearGradient>
    </View>
  );
}

export function BottomTabNavigator() {
  const [modalVisible, setModalVisible] = useState(false);
  const { addTransaction } = useMoneyStore();

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarBackground: () => <BlurView intensity={72} tint="light" style={styles.tabBarBlur} />,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.textPrimary,
          tabBarInactiveTintColor: colors.textDisabled,
          tabBarIconStyle: styles.tabIcon,
          tabBarLabelPosition: "below-icon",
          tabBarStyle: styles.tabBar,
          tabBarItemStyle: styles.tabItem
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarAccessibilityLabel: "Home tab",
            tabBarIcon: ({ color, focused }) => <DockIcon color={color} focused={focused} name="home" />,
            tabBarLabel: ({ focused }) => <TabLabel focused={focused} label="Home" />
          }}
        />
        <Tab.Screen
          name="Analysis"
          component={AnalysisScreen}
          options={{
            tabBarAccessibilityLabel: "Analysis tab",
            tabBarIcon: ({ color, focused }) => <DockIcon color={color} focused={focused} name="bar-chart" />,
            tabBarLabel: ({ focused }) => <TabLabel focused={focused} label="Analysis" />
          }}
        />
        <Tab.Screen
          name="Add"
          children={() => <PlaceholderScreen title="Add" />}
          listeners={{
            tabPress: (event) => {
              event.preventDefault();
              setModalVisible(true);
            }
          }}
          options={{
            tabBarAccessibilityLabel: "Add transaction tab",
            tabBarButton: (props) => (
              <Pressable
                accessibilityLabel="Add transaction"
                accessibilityRole="button"
                onPress={props.onPress}
                style={styles.addButton}
              >
                <AddIcon />
              </Pressable>
            ),
            tabBarLabel: () => null
          }}
        />
        <Tab.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{
            tabBarAccessibilityLabel: "Categories tab",
            tabBarIcon: ({ color, focused }) => <DockIcon color={color} focused={focused} name="pricetag" />,
            tabBarLabel: ({ focused }) => <TabLabel focused={focused} label="Categories" />
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarAccessibilityLabel: "Profile tab",
            tabBarIcon: ({ color, focused }) => <DockIcon color={color} focused={focused} name="person" />,
            tabBarLabel: ({ focused }) => <TabLabel focused={focused} label="Profile" />
          }}
        />
      </Tab.Navigator>

      <PaymentCaptureModal
        onClose={() => setModalVisible(false)}
        onSave={(payload) => addTransaction(payload)}
        visible={modalVisible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.glassSoft,
    borderColor: colors.borderSubtle,
    borderRadius: radius.full,
    borderTopWidth: 1,
    borderWidth: 1,
    bottom: spacing.lg,
    elevation: 12,
    height: 76,
    left: spacing.lg,
    paddingBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
    position: "absolute",
    right: spacing.lg,
    shadowColor: colors.glassShadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.16,
    shadowRadius: 28
  },
  tabBarBlur: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.full,
    overflow: "hidden"
  },
  tabItem: {
    borderRadius: radius.full,
    minHeight: 60,
    paddingTop: spacing.xxs
  },
  tabIcon: {
    marginTop: spacing.xxs
  },
  iconCapsule: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 34,
    justifyContent: "center",
    width: 44
  },
  iconCapsuleActive: {
    backgroundColor: colors.ink,
    shadowColor: colors.glassShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 12
  },
  tabLabel: {
    color: colors.textPrimary,
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.caption,
    letterSpacing: 0,
    marginTop: 2
  },
  addButton: {
    alignItems: "center",
    justifyContent: "center",
    top: -22
  },
  addShadow: {
    shadowColor: colors.glassShadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 20
  },
  addCircle: {
    alignItems: "center",
    borderColor: colors.white,
    borderWidth: 2,
    borderRadius: radius.full,
    height: 62,
    justifyContent: "center",
    width: 62
  },
  placeholder: {
    alignItems: "center",
    backgroundColor: colors.bgBase,
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl
  },
  placeholderTitle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    letterSpacing: 0
  },
  placeholderText: {
    color: colors.textSecondary,
    fontFamily: fontFamily.body,
    fontSize: fontSize.body,
    letterSpacing: 0,
    marginTop: spacing.xs
  }
});
