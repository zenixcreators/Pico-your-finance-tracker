const { withAndroidManifest, withMainApplication, withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * CONFIG PLUGIN: PICO HOME SCREEN WIDGETS & REAL-TIME DATA BRIDGE
 */
function withAndroidWidgetFiles(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const resPath = path.join(projectRoot, "android/app/src/main/res");
      const packagePath = path.join(projectRoot, "android/app/src/main/java/com/pico/app");

      // 1. Copy Pico PNG Assets to Res Drawables (pico_<mood>.png)
      const drawableDir = path.join(resPath, "drawable");
      if (!fs.existsSync(drawableDir)) fs.mkdirSync(drawableDir, { recursive: true });

      const assetsPicoDir = path.join(projectRoot, "assets/pico");
      if (fs.existsSync(assetsPicoDir)) {
        const files = fs.readdirSync(assetsPicoDir);
        for (const file of files) {
          if (file.endsWith(".png")) {
            const moodName = path.basename(file, ".png").toLowerCase();
            const targetName = `pico_${moodName}.png`;
            fs.copyFileSync(
              path.join(assetsPicoDir, file),
              path.join(drawableDir, targetName)
            );
          }
        }
      }

      // 2. Create Layout XMLs
      const layoutDir = path.join(resPath, "layout");
      if (!fs.existsSync(layoutDir)) fs.mkdirSync(layoutDir, { recursive: true });

      // Telemetry Widget
      const widgetLayout = `<?xml version="1.0" encoding="utf-8"?>
<RelativeLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg"
    android:padding="16dp">

    <TextView
        android:id="@+id/widget_title"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="TODAY'S SPEND"
        android:textSize="10sp"
        android:textColor="#8E8E93"
        android:letterSpacing="0.1" />

    <TextView
        android:id="@+id/widget_amount"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_below="@id/widget_title"
        android:text="₹0.00"
        android:textSize="22sp"
        android:textStyle="bold"
        android:textColor="#161616"
        android:layout_marginTop="6dp" />
</RelativeLayout>`;
      fs.writeFileSync(path.join(layoutDir, "pico_widget.xml"), widgetLayout);

      // Quick Add Transaction Widget
      const addWidgetLayout = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/add_widget_container"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg"
    android:orientation="vertical"
    android:padding="14dp">

    <!-- Title Row -->
    <RelativeLayout
        android:id="@+id/add_widget_header_row"
        android:layout_width="match_parent"
        android:layout_height="wrap_content">

        <TextView
            android:id="@+id/add_widget_title"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_alignParentStart="true"
            android:layout_centerVertical="true"
            android:text="Add a quick expense"
            android:textColor="#202124"
            android:textSize="16sp"
            android:textStyle="bold" />

        <ImageView
            android:id="@+id/add_widget_history"
            android:layout_width="32dp"
            android:layout_height="32dp"
            android:layout_alignParentEnd="true"
            android:layout_centerVertical="true"
            android:src="@android:drawable/ic_menu_recent_history"
            android:contentDescription="History" />
    </RelativeLayout>

    <!-- Category Tiles Row -->
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1"
        android:orientation="horizontal"
        android:layout_marginTop="8dp"
        android:layout_marginBottom="8dp">

        <!-- Tile 1 -->
        <LinearLayout
            android:id="@+id/cat_tile_1"
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:orientation="vertical"
            android:gravity="center"
            android:background="@drawable/widget_bg"
            android:layout_marginEnd="4dp">
            <TextView
                android:id="@+id/cat_name_1"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Food"
                android:textColor="#202124"
                android:textSize="11sp"
                android:maxLines="1"
                android:ellipsize="end" />
        </LinearLayout>

        <!-- Tile 2 -->
        <LinearLayout
            android:id="@+id/cat_tile_2"
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:orientation="vertical"
            android:gravity="center"
            android:background="@drawable/widget_bg"
            android:layout_marginEnd="4dp">
            <TextView
                android:id="@+id/cat_name_2"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Shopping"
                android:textColor="#202124"
                android:textSize="11sp"
                android:maxLines="1"
                android:ellipsize="end" />
        </LinearLayout>

        <!-- Tile 3 -->
        <LinearLayout
            android:id="@+id/cat_tile_3"
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:orientation="vertical"
            android:gravity="center"
            android:background="@drawable/widget_bg"
            android:layout_marginEnd="4dp">
            <TextView
                android:id="@+id/cat_name_3"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Transport"
                android:textColor="#202124"
                android:textSize="11sp"
                android:maxLines="1"
                android:ellipsize="end" />
        </LinearLayout>

        <!-- Tile 4 -->
        <LinearLayout
            android:id="@+id/cat_tile_4"
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:orientation="vertical"
            android:gravity="center"
            android:background="@drawable/widget_bg"
            android:layout_marginEnd="4dp">
            <TextView
                android:id="@+id/cat_name_4"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Bills"
                android:textColor="#202124"
                android:textSize="11sp"
                android:maxLines="1"
                android:ellipsize="end" />
        </LinearLayout>

        <!-- More Tile -->
        <LinearLayout
            android:id="@+id/cat_tile_more"
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:orientation="vertical"
            android:gravity="center"
            android:background="@drawable/widget_bg">
            <TextView
                android:id="@+id/cat_name_more"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="More"
                android:textColor="#5F6368"
                android:textSize="11sp"
                android:maxLines="1"
                android:ellipsize="end" />
        </LinearLayout>
    </LinearLayout>

    <!-- Save Button -->
    <TextView
        android:id="@+id/add_widget_save_btn"
        android:layout_width="match_parent"
        android:layout_height="44dp"
        android:background="@drawable/widget_btn_blue"
        android:gravity="center"
        android:text="Add Expense"
        android:textColor="#FFFFFF"
        android:textSize="14sp"
        android:textStyle="bold" />
</LinearLayout>`;
      fs.writeFileSync(path.join(layoutDir, "pico_add_widget.xml"), addWidgetLayout);

      // Pico Medium 4x2 Budget Widget
      const budgetWidgetLayout = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg"
    android:orientation="horizontal"
    android:gravity="center_vertical"
    android:paddingHorizontal="16dp"
    android:paddingVertical="10dp">

    <!-- Left: Pico Character Avatar -->
    <ImageView
        android:id="@+id/widget_pico_image"
        android:layout_width="52dp"
        android:layout_height="52dp"
        android:contentDescription="Pico Character"
        android:scaleType="fitCenter"
        android:src="@drawable/pico_happy" />

    <!-- Right: Information Column -->
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:layout_marginStart="12dp"
        android:orientation="vertical">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="horizontal"
            android:gravity="center_vertical">

            <!-- Remaining Amount (Largest Text) -->
            <TextView
                android:id="@+id/widget_remaining_text"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="₹0 left"
                android:textColor="#202124"
                android:textSize="18sp"
                android:textStyle="bold" />

            <!-- Daily Target Label -->
            <TextView
                android:id="@+id/widget_target_text"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginStart="6dp"
                android:text="of ₹0 today"
                android:textColor="#5F6368"
                android:textSize="12sp" />
        </LinearLayout>

        <!-- Progress Bar Indicator -->
        <ProgressBar
            android:id="@+id/widget_progress_bar"
            style="?android:attr/progressBarStyleHorizontal"
            android:layout_width="match_parent"
            android:layout_height="5dp"
            android:layout_marginTop="4dp"
            android:layout_marginBottom="4dp"
            android:max="100"
            android:progress="0"
            android:progressDrawable="@drawable/widget_progress_blue" />

        <!-- Status Message Line -->
        <TextView
            android:id="@+id/widget_message_text"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:text="Smooth sailing today."
            android:textColor="#5F6368"
            android:textSize="11sp"
            android:maxLines="2"
            android:ellipsize="end" />
    </LinearLayout>
</LinearLayout>`;
      fs.writeFileSync(path.join(layoutDir, "pico_budget_widget.xml"), budgetWidgetLayout);

      // 3. Create Widget Info XMLs
      const xmlDir = path.join(resPath, "xml");
      if (!fs.existsSync(xmlDir)) fs.mkdirSync(xmlDir, { recursive: true });

      const widgetInfo = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="110dp"
    android:minHeight="40dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/pico_widget"
    android:previewLayout="@layout/pico_widget"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen">
</appwidget-provider>`;
      fs.writeFileSync(path.join(xmlDir, "pico_widget_info.xml"), widgetInfo);

      const addWidgetInfo = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="70dp"
    android:minHeight="70dp"
    android:updatePeriodMillis="86400000"
    android:initialLayout="@layout/pico_add_widget"
    android:previewLayout="@layout/pico_add_widget"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen">
</appwidget-provider>`;
      fs.writeFileSync(path.join(xmlDir, "pico_add_widget_info.xml"), addWidgetInfo);

      const budgetWidgetInfo = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="70dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/pico_budget_widget"
    android:previewLayout="@layout/pico_budget_widget"
    android:previewImage="@drawable/pico_happy"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen">
</appwidget-provider>`;
      fs.writeFileSync(path.join(xmlDir, "pico_budget_widget_info.xml"), budgetWidgetInfo);

      // 4. Create Drawables (light & night)
      const widgetBg = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="#FFFFFF" />
    <corners android:radius="24dp" />
    <stroke android:width="1dp" android:color="#DADCE0" />
</shape>`;
      fs.writeFileSync(path.join(drawableDir, "widget_bg.xml"), widgetBg);

      const progressBlue = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:id="@android:id/background">
        <shape><solid android:color="#E8F0FE"/><corners android:radius="3dp"/></shape>
    </item>
    <item android:id="@android:id/progress">
        <clip><shape><solid android:color="#1A73E8"/><corners android:radius="3dp"/></shape></clip>
    </item>
</layer-list>`;
      fs.writeFileSync(path.join(drawableDir, "widget_progress_blue.xml"), progressBlue);

      const progressAmber = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:id="@android:id/background">
        <shape><solid android:color="#FEF7E0"/><corners android:radius="3dp"/></shape>
    </item>
    <item android:id="@android:id/progress">
        <clip><shape><solid android:color="#F9AB00"/><corners android:radius="3dp"/></shape></clip>
    </item>
</layer-list>`;
      fs.writeFileSync(path.join(drawableDir, "widget_progress_amber.xml"), progressAmber);

      const progressRed = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:id="@android:id/background">
        <shape><solid android:color="#FCE8E6"/><corners android:radius="3dp"/></shape>
    </item>
    <item android:id="@android:id/progress">
        <clip><shape><solid android:color="#D93025"/><corners android:radius="3dp"/></shape></clip>
    </item>
</layer-list>`;
      fs.writeFileSync(path.join(drawableDir, "widget_progress_red.xml"), progressRed);

      const redCircleBg = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
    <solid android:color="#E11D48" />
</shape>`;
      fs.writeFileSync(path.join(drawableDir, "red_circle_bg.xml"), redCircleBg);

      // Clean up night drawables if any exist (Force Light Theme Only)
      const drawableNightDir = path.join(resPath, "drawable-night");
      if (fs.existsSync(path.join(drawableNightDir, "widget_bg.xml"))) {
        try { fs.unlinkSync(path.join(drawableNightDir, "widget_bg.xml")); } catch (e) {}
      }

      // 5. Create Java Providers & Bridge
      if (!fs.existsSync(packagePath)) fs.mkdirSync(packagePath, { recursive: true });

      const javaProvider = `package com.pico.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class PicoWidgetProvider extends AppWidgetProvider {

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        ComponentName thisWidget = new ComponentName(context, PicoWidgetProvider.class);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget);
        if (appWidgetIds != null && appWidgetIds.length > 0) {
            onUpdate(context, appWidgetManager, appWidgetIds);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("PicoWidgetData", Context.MODE_PRIVATE);
        String todaySpent = prefs.getString("todaySpent", "₹0.00");

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.pico_widget);
            views.setTextViewText(R.id.widget_amount, todaySpent);
            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
`;
      fs.writeFileSync(path.join(packagePath, "PicoWidgetProvider.java"), javaProvider);

      const widgetBtnBlue = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="#1A73E8" />
    <corners android:radius="100dp" />
</shape>`;
      fs.writeFileSync(path.join(drawableDir, "widget_btn_blue.xml"), widgetBtnBlue);

      const javaAddProvider = `package com.pico.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class PicoAddWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        SharedPreferences prefs = context.getSharedPreferences("PicoBudgetWidgetData", Context.MODE_PRIVATE);
        String jsonStr = prefs.getString("picoPayload", null);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.pico_add_widget);

            // Title and History button -> pico://history
            Intent historyIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("pico://history"));
            historyIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent piHistory = PendingIntent.getActivity(context, 300, historyIntent, flags);
            views.setOnClickPendingIntent(R.id.add_widget_header_row, piHistory);

            // More tile and Add Expense button -> pico://add
            Intent addIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("pico://add"));
            addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent piAdd = PendingIntent.getActivity(context, 200, addIntent, flags);
            views.setOnClickPendingIntent(R.id.cat_tile_more, piAdd);
            views.setOnClickPendingIntent(R.id.add_widget_save_btn, piAdd);

            // Category Tiles
            int[] tileIds = {R.id.cat_tile_1, R.id.cat_tile_2, R.id.cat_tile_3, R.id.cat_tile_4};
            int[] textIds = {R.id.cat_name_1, R.id.cat_name_2, R.id.cat_name_3, R.id.cat_name_4};

            if (jsonStr != null) {
                try {
                    JSONObject payload = new JSONObject(jsonStr);
                    JSONArray topCats = payload.optJSONArray("topWidgetCategories");
                    if (topCats != null) {
                        for (int i = 0; i < tileIds.length; i++) {
                            if (i < topCats.length()) {
                                JSONObject catObj = topCats.getJSONObject(i);
                                String catId = catObj.optString("id", "");
                                String catName = catObj.optString("name", "Category");

                                views.setTextViewText(textIds[i], catName);

                                Intent catIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("pico://add?category=" + Uri.encode(catId)));
                                catIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                                PendingIntent piCat = PendingIntent.getActivity(context, 100 + i, catIntent, flags);
                                views.setOnClickPendingIntent(tileIds[i], piCat);
                            } else {
                                views.setOnClickPendingIntent(tileIds[i], piAdd);
                            }
                        }
                    }
                } catch (Exception e) {
                    // Fallback
                }
            }

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
`;
      fs.writeFileSync(path.join(packagePath, "PicoAddWidgetProvider.java"), javaAddProvider);

      // PicoBudgetWidgetProvider.java
      const javaBudgetProvider = `package com.pico.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class PicoBudgetWidgetProvider extends AppWidgetProvider {

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        updateAllWidgets(context);
        scheduleMidnightAlarm(context);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateAllWidgets(context);
        scheduleMidnightAlarm(context);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        ComponentName thisWidget = new ComponentName(context, PicoBudgetWidgetProvider.class);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget);
        if (appWidgetIds == null || appWidgetIds.length == 0) return;

        SharedPreferences prefs = context.getSharedPreferences("PicoBudgetWidgetData", Context.MODE_PRIVATE);
        String jsonStr = prefs.getString("picoPayload", null);

        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault());
        String todayKey = sdf.format(new Date());

        int dayOfYear = Calendar.getInstance().get(Calendar.DAY_OF_YEAR);

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.pico_budget_widget);

            // Open App Intent
            Intent appIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("pico://home"));
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getActivity(context, 0, appIntent, flags);
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

            if (jsonStr == null) {
                // ERROR state fallback
                views.setTextViewText(R.id.widget_remaining_text, "MoneyOS");
                views.setTextViewText(R.id.widget_target_text, "");
                views.setTextViewText(R.id.widget_message_text, "Tap to open and sync");
                views.setImageViewResource(R.id.widget_pico_image, R.drawable.pico_confused);
                views.setProgressBar(R.id.widget_progress_bar, 100, 0, false);
                views.setContentDescription(R.id.widget_root, "Pico is confused. Tap to open and sync.");
                appWidgetManager.updateAppWidget(appWidgetId, views);
                continue;
            }

            try {
                JSONObject payload = new JSONObject(jsonStr);
                int dailyTarget = payload.optInt("dailyTarget", 0);
                boolean privacyMode = payload.optBoolean("privacyMode", false);
                boolean hasAnyTransactions = payload.optBoolean("hasAnyTransactions", false);
                int streak = payload.optInt("consecutiveDaysAtOrUnderTarget", 0);
                boolean prevMonthUnderBudget = payload.optBoolean("prevMonthUnderBudget", false);

                Calendar cal = Calendar.getInstance();
                boolean isFirstDayOfMonth = cal.get(Calendar.DAY_OF_MONTH) == 1;

                JSONObject dailyTotals = payload.optJSONObject("dailyTotals");
                double todaySpend = 0;
                if (dailyTotals != null && dailyTotals.has(todayKey)) {
                    todaySpend = dailyTotals.optDouble(todayKey, 0);
                }

                // Evaluate State & Mood
                String mood = "happy";
                String remainingStr = "";
                String targetStr = "";
                String messageStr = "";
                int progressPercent = 0;
                int progressDrawable = R.drawable.widget_progress_blue;

                if (!hasAnyTransactions && dailyTarget <= 0) {
                    mood = "curious";
                    remainingStr = "Welcome";
                    targetStr = "";
                    messageStr = "Let's set up your budget.";
                } else if (dailyTarget <= 0) {
                    mood = "curious";
                    remainingStr = "Pico is ready";
                    targetStr = "";
                    messageStr = "Set a daily target in settings.";
                } else {
                    double remaining = Math.max(0, dailyTarget - todaySpend);
                    double ratio = todaySpend / dailyTarget;
                    progressPercent = Math.min(100, (int) Math.round(ratio * 100));

                    if (ratio < 0.80) {
                        progressDrawable = R.drawable.widget_progress_blue;
                    } else if (ratio < 1.00) {
                        progressDrawable = R.drawable.widget_progress_amber;
                    } else {
                        progressDrawable = R.drawable.widget_progress_red;
                    }

                    if (privacyMode) {
                        remainingStr = "₹ ••••";
                        targetStr = "today";
                    } else {
                        remainingStr = "₹" + Math.round(remaining) + " left";
                        targetStr = "of ₹" + dailyTarget + " today";
                    }

                    if (streak >= 7 || (isFirstDayOfMonth && prevMonthUnderBudget)) {
                        mood = "celebrating";
                        messageStr = "Fantastic balance! Target mastered.";
                    } else if (ratio <= 1.00 && streak >= 3) {
                        mood = "proud";
                        messageStr = "On a roll! " + streak + "-day streak active.";
                    } else if (todaySpend <= 0) {
                        mood = "calm";
                        messageStr = "Zero spends today. Calm start.";
                    } else if (ratio <= 0.60) {
                        mood = "happy";
                        messageStr = "Great pace today. Plenty of room left.";
                    } else if (ratio <= 0.80) {
                        mood = "satisfied";
                        messageStr = "Good control today. Staying on target.";
                    } else if (ratio <= 1.00) {
                        mood = "worried";
                        messageStr = "Close to daily limit. Keep spends light.";
                    } else if (ratio <= 1.10) {
                        mood = "surprised";
                        messageStr = "Slightly above daily target.";
                    } else {
                        mood = "exhausted";
                        messageStr = "Over daily limit. Try to pause extra spends.";
                    }
                }

                // Asset image mapping
                int imgRes = context.getResources().getIdentifier("pico_" + mood, "drawable", context.getPackageName());
                if (imgRes == 0) imgRes = R.drawable.pico_happy;

                views.setImageViewResource(R.id.widget_pico_image, imgRes);
                views.setTextViewText(R.id.widget_remaining_text, remainingStr);
                views.setTextViewText(R.id.widget_target_text, targetStr);
                views.setTextViewText(R.id.widget_message_text, messageStr);
                views.setProgressBar(R.id.widget_progress_bar, 100, progressPercent, false);

                String contentDesc = "Pico is " + mood + ". " + remainingStr + " " + targetStr;
                views.setContentDescription(R.id.widget_root, contentDesc);

            } catch (Exception e) {
                views.setTextViewText(R.id.widget_remaining_text, "MoneyOS");
                views.setTextViewText(R.id.widget_message_text, "Tap to open app");
                views.setImageViewResource(R.id.widget_pico_image, R.drawable.pico_confused);
            }

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }

    private static void scheduleMidnightAlarm(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        Calendar nextMidnight = Calendar.getInstance();
        nextMidnight.set(Calendar.HOUR_OF_DAY, 0);
        nextMidnight.set(Calendar.MINUTE, 0);
        nextMidnight.set(Calendar.SECOND, 1);
        nextMidnight.add(Calendar.DAY_OF_MONTH, 1);

        Intent intent = new Intent(context, PicoBudgetWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent pi = PendingIntent.getBroadcast(context, 1001, intent, flags);
        alarmManager.setInexactRepeating(
            AlarmManager.RTC,
            nextMidnight.getTimeInMillis(),
            AlarmManager.INTERVAL_DAY,
            pi
        );
    }
}
`;
      fs.writeFileSync(path.join(packagePath, "PicoBudgetWidgetProvider.java"), javaBudgetProvider);

      // 6. Native Module Extension
      const javaModule = `package com.pico.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public class PicoWidgetModule extends ReactContextBaseJavaModule {
    private final ReactApplicationContext reactContext;

    public PicoWidgetModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @Override
    public String getName() {
        return "PicoWidgetModule";
    }

    @ReactMethod
    public void setWidgetData(String todaySpent) {
        Context context = reactContext.getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences("PicoWidgetData", Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString("todaySpent", todaySpent);
        editor.apply();

        Intent intent = new Intent(context, PicoWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        ComponentName thisWidget = new ComponentName(context, PicoWidgetProvider.class);
        int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(thisWidget);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(intent);
    }

    @ReactMethod
    public void setPicoPayload(String jsonPayload) {
        Context context = reactContext.getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences("PicoBudgetWidgetData", Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString("picoPayload", jsonPayload);
        editor.apply();

        Intent intent = new Intent(context, PicoBudgetWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        ComponentName thisWidget = new ComponentName(context, PicoBudgetWidgetProvider.class);
        int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(thisWidget);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(intent);
    }
}
`;
      fs.writeFileSync(path.join(packagePath, "PicoWidgetModule.java"), javaModule);

      // 7. Native Package
      const javaPackage = `package com.pico.app;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class PicoWidgetPackage implements ReactPackage {
    @Override
    public List<ViewManager> createViewManagers(ReactApplicationContext reactContext) {
        return Collections.emptyList();
    }

    @Override
    public List<NativeModule> createNativeModules(ReactApplicationContext reactContext) {
        List<NativeModule> modules = new ArrayList<>();
        modules.add(new PicoWidgetModule(reactContext));
        return modules;
    }
}
`;
      fs.writeFileSync(path.join(packagePath, "PicoWidgetPackage.java"), javaPackage);

      return config;
    },
  ]);
}

function withAndroidWidgetMainApp(config) {
  return withMainApplication(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes("PicoWidgetPackage()")) {
      if (contents.includes("PackageList(this).packages.apply {")) {
        contents = contents.replace(
          "PackageList(this).packages.apply {",
          "PackageList(this).packages.apply {\n        add(com.pico.app.PicoWidgetPackage())"
        );
      } else if (contents.includes("PackageList(this).packages")) {
        contents = contents.replace(
          "PackageList(this).packages",
          "PackageList(this).packages.toMutableList().apply { add(com.pico.app.PicoWidgetPackage()) }"
        );
      } else if (contents.includes("protected List<ReactPackage> getPackages() {")) {
        contents = contents.replace(
          "protected List<ReactPackage> getPackages() {",
          "protected List<ReactPackage> getPackages() {\n          List<ReactPackage> packages = new PackageList(this).getPackages();\n          packages.add(new com.pico.app.PicoWidgetPackage());\n          return packages;"
        );
      }
    }

    config.modResults.contents = contents;
    return config;
  });
}

function withAndroidWidgetManifest(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;
    if (!manifest.application || manifest.application.length === 0) {
      return config;
    }

    const app = manifest.application[0];
    if (!app.receiver) {
      app.receiver = [];
    }

    const receivers = [
      { name: ".PicoWidgetProvider", xml: "@xml/pico_widget_info", actions: ["android.appwidget.action.APPWIDGET_UPDATE"] },
      { name: ".PicoAddWidgetProvider", xml: "@xml/pico_add_widget_info", actions: ["android.appwidget.action.APPWIDGET_UPDATE"] },
      {
        name: ".PicoBudgetWidgetProvider",
        xml: "@xml/pico_budget_widget_info",
        actions: [
          "android.appwidget.action.APPWIDGET_UPDATE",
          "android.intent.action.DATE_CHANGED",
          "android.intent.action.TIMEZONE_CHANGED",
          "android.intent.action.TIME_SET",
          "android.intent.action.BOOT_COMPLETED"
        ]
      }
    ];

    for (const r of receivers) {
      const exists = app.receiver.some(
        (rec) => rec.$ && (rec.$["android:name"] === r.name || rec.$["android:name"] === `com.pico.app${r.name}`)
      );

      if (!exists) {
        app.receiver.push({
          $: {
            "android:name": r.name,
            "android:exported": "true",
          },
          "intent-filter": [
            {
              action: r.actions.map((act) => ({
                $: {
                  "android:name": act,
                },
              })),
            },
          ],
          "meta-data": [
            {
              $: {
                "android:name": "android.appwidget.provider",
                "android:resource": r.xml,
              },
            },
          ],
        });
      }
    }

    return config;
  });
}

module.exports = function withAndroidWidgets(config) {
  return withAndroidWidgetManifest(withAndroidWidgetMainApp(withAndroidWidgetFiles(config)));
};
