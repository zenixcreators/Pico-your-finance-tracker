import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { BottomNav } from "@/components/navigation/BottomNav";
import { FloatingAddButton } from "@/components/navigation/FloatingAddButton";
import { PaymentCaptureModal } from "@/components/modals/PaymentCaptureModal";
import { AnalysisScreen } from "@/screens/AnalysisScreen";
import { CategoriesScreen } from "@/screens/CategoriesScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { ProfileScreen } from "@/screens/ProfileScreen";
import { useMoneyStore } from "@/state/MoneyStore";

export type TabParamList = {
  Home: undefined;
  Analysis: undefined;
  Explore: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

export function BottomTabNavigator() {
  const [modalVisible, setModalVisible] = useState(false);
  const [currentTab, setCurrentTab] = useState<keyof TabParamList>("Home");
  const { addTransaction, deleteTransaction } = useMoneyStore();

  const showFAB = (currentTab === "Home") && !modalVisible;

  return (
    <View style={styles.container}>
      <Tab.Navigator
        tabBar={(props) => <BottomNav {...props} />}
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          unmountOnBlur: false, // Preserve tab screens so state & scroll are retained
        }}
        screenListeners={{
          state: (e) => {
            const routes = e.data.state.routes;
            const index = e.data.state.index;
            const name = routes[index]?.name as keyof TabParamList;
            if (name) {
              setCurrentTab(name);
            }
          },
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Analysis" component={AnalysisScreen} />
        <Tab.Screen name="Explore" component={CategoriesScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>

      {/* Floating Add Button (FAB) shown on Home and Explore screens */}
      <FloatingAddButton
        onPress={() => setModalVisible(true)}
        visible={showFAB}
      />

      <PaymentCaptureModal
        onClose={() => setModalVisible(false)}
        onSave={(payload) => addTransaction(payload)}
        onDelete={(id) => deleteTransaction(id)}
        visible={modalVisible}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
