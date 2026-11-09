package com.pico.app;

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
    public void setTodayWidgetData(String jsonPayload) {
        Context context = reactContext.getApplicationContext();
        SharedPreferences prefs = context.getSharedPreferences("PicoTodayWidgetData", Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString("todayPayload", jsonPayload);
        editor.apply();

        Intent intent = new Intent(context, TodayWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        ComponentName thisWidget = new ComponentName(context, TodayWidgetProvider.class);
        int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(thisWidget);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(intent);
    }
}
