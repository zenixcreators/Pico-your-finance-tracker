const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const targetDir = path.join(rootDir, 'widget-native');

function copyFile(src, dest) {
  const destDir = path.dirname(dest);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  fs.copyFileSync(src, dest);
}

// 1. Copy Java files
copyFile(
  path.join(rootDir, 'android/app/src/main/java/com/pico/app/TodayWidgetProvider.java'),
  path.join(targetDir, 'java/TodayWidgetProvider.java')
);
copyFile(
  path.join(rootDir, 'android/app/src/main/java/com/pico/app/PicoWidgetModule.java'),
  path.join(targetDir, 'java/PicoWidgetModule.java')
);
copyFile(
  path.join(rootDir, 'android/app/src/main/java/com/pico/app/PicoWidgetPackage.java'),
  path.join(targetDir, 'java/PicoWidgetPackage.java')
);

// 2. Copy XML Info
copyFile(
  path.join(rootDir, 'android/app/src/main/res/xml/today_widget_info.xml'),
  path.join(targetDir, 'res/xml/today_widget_info.xml')
);

// 3. Copy Layouts
const layouts = [
  'today_widget.xml',
  'today_widget_compact.xml',
  'today_widget_expanded.xml',
  'today_widget_static.xml',
  'today_widget_compact_static.xml',
  'today_widget_expanded_static.xml'
];

layouts.forEach((f) => {
  copyFile(
    path.join(rootDir, 'android/app/src/main/res/layout', f),
    path.join(targetDir, 'res/layout', f)
  );
});

// 4. Copy Drawables
const drawablesDir = path.join(rootDir, 'android/app/src/main/res/drawable');
const drawables = fs.readdirSync(drawablesDir).filter(f => f.startsWith('today_') || f.startsWith('cat_'));

drawables.forEach((f) => {
  copyFile(
    path.join(drawablesDir, f),
    path.join(targetDir, 'res/drawable', f)
  );
});

// 5. Copy Colors
copyFile(
  path.join(rootDir, 'android/app/src/main/res/values/colors.xml'),
  path.join(targetDir, 'res/values/colors.xml')
);
copyFile(
  path.join(rootDir, 'android/app/src/main/res/values-night/colors.xml'),
  path.join(targetDir, 'res/values-night/colors.xml')
);
copyFile(
  path.join(rootDir, 'android/app/src/main/res/values-v31/colors.xml'),
  path.join(targetDir, 'res/values-v31/colors.xml')
);
copyFile(
  path.join(rootDir, 'android/app/src/main/res/values-night-v31/colors.xml'),
  path.join(targetDir, 'res/values-night-v31/colors.xml')
);

console.log("Widget native files copied to widget-native/ successfully!");
