import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { BottomNav } from "@/components/navigation/BottomNav";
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
  const { addTransaction, deleteTransaction } = useMoneyStore();

  return (
    <View style={styles.container}>
      <Tab.Navigator
        tabBar={(props) => (
          <BottomNav
            {...props}
            onAdd={() => setModalVisible(true)}
            addVisible={!modalVisible}
          />
        )}
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          unmountOnBlur: false, // Preserve tab screens so state & scroll are retained
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Analysis" component={AnalysisScreen} />
        <Tab.Screen name="Explore" component={CategoriesScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>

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
