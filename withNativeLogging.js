const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

module.exports = function withNativeLogging(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const file = path.join(
        config.modRequest.projectRoot,
        "node_modules/react-native-android-notification-listener/android/src/main/java/com/lesimoes/androidnotificationlistener/RNAndroidNotificationListener.java"
      );

      if (!fs.existsSync(file)) {
        console.warn("Could not find RNAndroidNotificationListener.java to patch");
        return config;
      }

      let content = fs.readFileSync(file, "utf8");

      // Add imports
      if (!content.includes("java.io.FileOutputStream")) {
        content = content.replace(
          "import android.util.Log;",
          "import android.util.Log;\n import java.io.FileOutputStream;\nimport java.io.File;\nimport java.util.Date;\nimport java.text.SimpleDateFormat;\nimport java.util.Locale;"
        );
      }

      // Add helper method to write to file
      if (!content.includes("private void writeToLogFile")) {
        const writeMethod = `
    private void writeToLogFile(String message) {
        try {
            File dir = getFilesDir();
            File logFile = new File(dir, "diag_logs.txt");
            String timestamp = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(new Date());
            String logLine = "[" + timestamp + "] " + message + "\\n";
            FileOutputStream fos = new FileOutputStream(logFile, true);
            fos.write(logLine.getBytes());
            fos.close();
            Log.d("DIAG_LOG", logLine);
        } catch (Exception e) {
            Log.e("DIAG_LOG", "Error writing to log file", e);
        }
    }
`;
        content = content.replace(
          "public class RNAndroidNotificationListener extends NotificationListenerService {",
          "public class RNAndroidNotificationListener extends NotificationListenerService {" + writeMethod
        );
      }

      // Patch onNotificationPosted with diagnostic logging and exception catching
      if (!content.includes("writeToLogFile(\"Notification from: \" + sbn.getPackageName());")) {
        content = content.replace(
          "public void onNotificationPosted(StatusBarNotification sbn) {",
          "public void onNotificationPosted(StatusBarNotification sbn) {\n        writeToLogFile(\"Notification from: \" + sbn.getPackageName());"
        );
      }

      if (!content.includes("Failed to start headless service")) {
        content = content.replace(
          /HeadlessJsTaskService\.acquireWakeLockNow\(context\);\s*\r?\n\s*context\.startService\(serviceIntent\);/,
          `try {
            HeadlessJsTaskService.acquireWakeLockNow(context);
            context.startService(serviceIntent);
        } catch (Exception e) {
            writeToLogFile("Failed to start headless service: " + e.getMessage());
            Log.e(TAG, "Failed to start headless service", e);
        }`
        );
      }

      // Add onListenerConnected (handles both CRLF and LF)
      if (!content.includes("public void onListenerConnected()")) {
        const connectedMethod = `
    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        writeToLogFile("Service connected successfully");
    }
`;
        content = content.replace(
          /@Override\s*\r?\n\s*public void onNotificationRemoved\(StatusBarNotification sbn\) \{\}/,
          connectedMethod + "\n    @Override\n    public void onNotificationRemoved(StatusBarNotification sbn) {}"
        );
      }

      fs.writeFileSync(file, content);
      return config;
    },
  ]);
};
