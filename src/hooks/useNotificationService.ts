import { useEffect } from "react";
import { useMoneyStore } from "@/state/MoneyStore";
import { parseNotification } from "@/utils/notificationParser";

/**
 * NOTE: For this to work automatically, you must:
 * 1. Install: npm install react-native-android-notification-listener
 * 2. Create a Development Build (not Expo Go)
 * 3. Grant "Notification Access" in Android Settings
 */
export function useNotificationService() {
  const { addTransactionFromNotification } = useMoneyStore();

  useEffect(() => {
    // This is where the native listener would go.
    // Example implementation for when you move to a custom build:

    /*
    import RNAndroidNotificationListener from 'react-native-android-notification-listener';

    const handler = (notification) => {
      const parsed = parseNotification(notification.text, notification.app);
      if (parsed) {
        addTransactionFromNotification(parsed);
      }
    };

    RNAndroidNotificationListener.onNotificationReceived(handler);
    */

    // FOR TESTING IN EXPO GO:
    // This was a simulation. It is now disabled to prevent duplicate transactions.
    /*
    const timer = setTimeout(() => {
      const testNotification = "Paid ₹450 to Starbucks";
      const parsed = parseNotification(testNotification, "GPay");
      if (parsed) {
        addTransactionFromNotification(parsed);
        console.log("SIMULATED: Added transaction from notification");
      }
    }, 5000);
    return () => clearTimeout(timer);
    */
  }, [addTransactionFromNotification]);
}
