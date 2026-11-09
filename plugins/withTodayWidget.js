const {
  withAndroidManifest,
  withStringsXml,
  withDangerousMod,
  createRunOncePlugin
} = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function withWidgetFiles(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const widgetNativeDir = path.join(projectRoot, "widget-native");
      const androidMainDir = path.join(projectRoot, "android/app/src/main");

      // 1. Copy Java files
      const srcJavaDir = path.join(widgetNativeDir, "java");
      const destJavaDir = path.join(androidMainDir, "java/com/pico/app");
      copyDirRecursive(srcJavaDir, destJavaDir);

      // 2. Copy Res files (xml, layout, drawable, values)
      const srcResDir = path.join(widgetNativeDir, "res");
      const destResDir = path.join(androidMainDir, "res");
      copyDirRecursive(srcResDir, destResDir);

      // 3. Ensure MainApplication.kt registers PicoWidgetPackage
      const mainAppPath = path.join(destJavaDir, "MainApplication.kt");
      if (fs.existsSync(mainAppPath)) {
        let contents = fs.readFileSync(mainAppPath, "utf8");
        const pkgLine = "add(com.pico.app.PicoWidgetPackage())";
        if (!contents.includes(pkgLine)) {
          contents = contents.replace(
            /PackageList\(this\)\.packages\.apply\s*\{/,
            `PackageList(this).packages.apply {\n        ${pkgLine}`
          );
          fs.writeFileSync(mainAppPath, contents, "utf8");
        }
      }

      // 4. Ensure ProGuard keeps TodayWidgetProvider
      const proguardPath = path.join(projectRoot, "android/app/proguard-rules.pro");
      if (fs.existsSync(proguardPath)) {
        let proguard = fs.readFileSync(proguardPath, "utf8");
        const keepRule = "-keep class com.pico.app.TodayWidgetProvider { *; }";
        if (!proguard.includes(keepRule)) {
          proguard += `\n# Today Widget\n-keep class com.pico.app.PicoWidgetModule { *; }\n-keep class com.pico.app.PicoWidgetPackage { *; }\n${keepRule}\n`;
          fs.writeFileSync(proguardPath, proguard, "utf8");
        }
      }

      return config;
    }
  ]);
}

function withWidgetManifest(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;
    if (!manifest.application || manifest.application.length === 0) return config;

    const app = manifest.application[0];
    if (!app.receiver) {
      app.receiver = [];
    }

    const hasTodayReceiver = app.receiver.some(
      (r) => r.$ && r.$["android:name"] === ".TodayWidgetProvider"
    );

    if (!hasTodayReceiver) {
      app.receiver.push({
        $: {
          "android:name": ".TodayWidgetProvider",
          "android:label": "Today",
          "android:exported": "true"
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": "android.appwidget.action.APPWIDGET_UPDATE"
                }
              }
            ]
          }
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.appwidget.provider",
              "android:resource": "@xml/today_widget_info"
            }
          }
        ]
      });
    }

    return config;
  });
}

function withWidgetStrings(config) {
  return withStringsXml(config, (config) => {
    config.modResults = config.modResults || { resources: { string: [] } };
    const strings = config.modResults.resources.string || [];

    const hasDesc = strings.some((s) => s.$ && s.$.name === "today_widget_description");
    if (!hasDesc) {
      strings.push({
        $: { name: "today_widget_description" },
        _: "Today's spending, with Pico"
      });
      config.modResults.resources.string = strings;
    }

    return config;
  });
}

function withTodayWidget(config) {
  config = withWidgetFiles(config);
  config = withWidgetManifest(config);
  config = withWidgetStrings(config);
  return config;
}

module.exports = createRunOncePlugin(withTodayWidget, "withTodayWidget", "1.0.0");
