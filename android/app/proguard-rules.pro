# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Manifest Components
-keep class com.pico.app.MainActivity { *; }
-keep class com.pico.app.MainApplication { *; }

# Pico App Widgets
-keep class com.pico.app.PicoWidgetModule { *; }
-keep class com.pico.app.PicoWidgetPackage { *; }
-keep class com.pico.app.TodayWidgetProvider { *; }

# react-native-android-notification-listener (Service & Headless Task)
-keep class com.lesimoes.androidnotificationlistener.** { *; }

# Notifee
-keep class io.invertase.notifee.** { *; }

# Expo Secure Store
-keep class expo.modules.securestore.** { *; }

# Expo Local Authentication
-keep class expo.modules.localauthentication.** { *; }

# Expo Crypto
-keep class expo.modules.crypto.** { *; }

# MLKit Text Recognition
-keep class com.google.mlkit.vision.text.** { *; }
-keep class com.google.android.gms.vision.text.** { *; }
-keep class net.infinitered.reactnativemlkit.** { *; }
