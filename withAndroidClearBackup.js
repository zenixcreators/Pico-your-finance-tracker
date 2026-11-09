const { withAndroidManifest } = require("@expo/config-plugins");

module.exports = function withAndroidClearBackup(config) {
  return withAndroidManifest(config, async (config) => {
    let androidManifest = config.modResults.manifest;

    if (!androidManifest.$["xmlns:tools"]) {
      androidManifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    }

    if (androidManifest.application && androidManifest.application.length > 0) {
      const app = androidManifest.application[0];
      app.$["android:allowBackup"] = "false";
      delete app.$["android:fullBackupContent"];
      delete app.$["android:dataExtractionRules"];
      app.$["tools:replace"] = "android:allowBackup";
    }

    return config;
  });
};
