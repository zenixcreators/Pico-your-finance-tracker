package com.pico.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class TodayWidgetProvider extends AppWidgetProvider {

    public static final boolean IDLE_ANIMATION_ENABLED = true;

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        ComponentName thisWidget = new ComponentName(context, TodayWidgetProvider.class);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(thisWidget);
        if (appWidgetIds != null && appWidgetIds.length > 0) {
            onUpdate(context, appWidgetManager, appWidgetIds);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        onUpdate(context, appWidgetManager, new int[]{appWidgetId});
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        boolean isPowerSave = pm != null && pm.isPowerSaveMode();
        boolean shouldAnimate = IDLE_ANIMATION_ENABLED && !isPowerSave;

        SharedPreferences prefs = context.getSharedPreferences("PicoTodayWidgetData", Context.MODE_PRIVATE);
        String jsonStr = prefs.getString("todayPayload", null);

        String todayDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(new Date());

        double spent = 0;
        double limit = 0;
        String amountText = "₹0";
        String leftText = "";
        boolean hideAmounts = false;
        boolean appLocked = false;
        String dateKey = "";

        if (jsonStr != null) {
            try {
                JSONObject payload = new JSONObject(jsonStr);
                dateKey = payload.optString("dateKey", "");
                spent = payload.optDouble("spent", 0);
                limit = payload.optDouble("limit", 0);
                amountText = payload.optString("amountText", "₹0");
                leftText = payload.optString("leftText", "");
                hideAmounts = payload.optBoolean("hideAmounts", false);
                appLocked = payload.optBoolean("appLocked", false);
            } catch (Exception ignored) {}
        }

        // Day Rollover: If stored dateKey is not today's local date, reset spent to 0
        if (!todayDateKey.equals(dateKey)) {
            spent = 0;
            amountText = "₹0";
            if (limit > 0) {
                leftText = amountText.replaceAll("\\d+", "") + Math.round(limit) + " left today";
            } else {
                leftText = "";
            }
        }

        int state; // 1: happy, 2: unsure, 3: over, 4: private, 5: no limit
        if (hideAmounts || appLocked) {
            state = 4;
        } else if (limit <= 0) {
            state = 5;
        } else {
            double ratio = spent / limit;
            if (ratio < 0.5) {
                state = 1;
            } else if (ratio <= 1.0) {
                state = 2;
            } else {
                state = 3;
            }
        }

        for (int appWidgetId : appWidgetIds) {
            Bundle options = appWidgetManager.getAppWidgetOptions(appWidgetId);
            int minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 180);
            int minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180);

            int layoutTier; // 0: compact, 1: standard, 2: expanded
            if (minWidth < 155 || minHeight < 155) {
                layoutTier = 0; // Compact
            } else if (minWidth >= 210 && minHeight >= 210) {
                layoutTier = 2; // Expanded
            } else {
                layoutTier = 1; // Standard
            }

            int layoutId;
            if (shouldAnimate) {
                if (layoutTier == 0) layoutId = R.layout.today_widget_compact;
                else if (layoutTier == 2) layoutId = R.layout.today_widget_expanded;
                else layoutId = R.layout.today_widget;
            } else {
                if (layoutTier == 0) layoutId = R.layout.today_widget_compact_static;
                else if (layoutTier == 2) layoutId = R.layout.today_widget_expanded_static;
                else layoutId = R.layout.today_widget_static;
            }

            RemoteViews views = new RemoteViews(context.getPackageName(), layoutId);

            // Open App Deep Link
            Intent appIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("pico://home"));
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getActivity(context, appWidgetId, appIntent, flags);
            views.setOnClickPendingIntent(R.id.today_widget_root, pendingIntent);

            // Header & Chip
            int percent = limit > 0 ? (int) Math.round((spent / limit) * 100) : 0;
            String chipText;
            if (state == 4) {
                chipText = "Hidden";
            } else if (state == 5) {
                chipText = "No limit";
            } else {
                chipText = percent + "% used";
            }
            views.setTextViewText(R.id.today_chip_text, chipText);

            // Amount Text
            if (state == 4) {
                views.setTextViewText(R.id.today_amount_text, "••••");
            } else {
                views.setTextViewText(R.id.today_amount_text, amountText);
            }

            // Message Section
            String stateLine = "";
            if (state == 1) stateLine = "On track, nice";
            else if (state == 2) stateLine = "Hmm, past halfway";
            else if (state == 3) stateLine = "Over your limit";

            if (state == 4) {
                if (shouldAnimate) {
                    views.setViewVisibility(R.id.today_message_flipper, View.GONE);
                    views.setViewVisibility(R.id.today_message_static_text, View.VISIBLE);
                }
                views.setTextViewText(R.id.today_message_static_text, "Amounts hidden");
            } else if (state == 5) {
                if (shouldAnimate) {
                    views.setViewVisibility(R.id.today_message_flipper, View.GONE);
                    views.setViewVisibility(R.id.today_message_static_text, View.VISIBLE);
                }
                views.setTextViewText(R.id.today_message_static_text, "Set a daily limit");
            } else {
                if (shouldAnimate) {
                    views.setViewVisibility(R.id.today_message_flipper, View.VISIBLE);
                    views.setViewVisibility(R.id.today_message_static_text, View.GONE);
                    views.setTextViewText(R.id.msg_line_1, leftText);
                    views.setTextViewText(R.id.msg_line_2, stateLine);
                    views.setTextViewText(R.id.msg_line_3, "Tap to view today");
                } else {
                    views.setTextViewText(R.id.today_message_static_text, leftText);
                }
            }

            // Accessibility Content Description
            String contentDesc;
            if (state == 4) {
                contentDesc = "Today: Amounts hidden";
            } else if (state == 5) {
                contentDesc = "Today: " + amountText + " spent, no daily limit set";
            } else {
                contentDesc = "Today: " + amountText + " spent, " + percent + " percent of your daily limit";
            }
            views.setContentDescription(R.id.today_widget_root, contentDesc);

            // Draw Ring Arc Canvas
            int ringSizeDp = layoutTier == 0 ? 90 : layoutTier == 2 ? 170 : 112;
            Bitmap ringBitmap = createRingBitmap(context, ringSizeDp, state, spent, limit);
            views.setImageViewBitmap(R.id.today_ring_image, ringBitmap);

            // Set Cat View State
            if (shouldAnimate) {
                views.setViewVisibility(R.id.cat_flipper_happy, state == 1 ? View.VISIBLE : View.GONE);
                views.setViewVisibility(R.id.cat_flipper_unsure, state == 2 ? View.VISIBLE : View.GONE);
                views.setViewVisibility(R.id.cat_flipper_over, state == 3 ? View.VISIBLE : View.GONE);
                views.setViewVisibility(R.id.cat_image_private, state == 4 ? View.VISIBLE : View.GONE);
                views.setViewVisibility(R.id.cat_image_nolimit, state == 5 ? View.VISIBLE : View.GONE);
            } else {
                int catRes;
                if (state == 1) catRes = R.drawable.cat_happy_frame_0;
                else if (state == 2) catRes = R.drawable.cat_unsure_frame_0;
                else if (state == 3) catRes = R.drawable.cat_over_frame_0;
                else if (state == 4) catRes = R.drawable.cat_private;
                else catRes = R.drawable.cat_nolimit;

                views.setImageViewResource(R.id.today_ring_image + 1, catRes); // today_cat_image_static
                views.setImageViewResource(R.id.today_cat_image_static, catRes);
            }

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }

    private Bitmap createRingBitmap(Context context, int sizeDp, int state, double spent, double limit) {
        float density = context.getResources().getDisplayMetrics().density;
        int px = Math.round(sizeDp * density * 2.5f); // 2.5x scale crisp rendering
        if (px <= 0) px = 300;

        Bitmap bitmap = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float strokeWidth = (9.0f / 120.0f) * px;
        float halfStroke = strokeWidth / 2.0f;
        RectF rect = new RectF(halfStroke + 2, halfStroke + 2, px - halfStroke - 2, px - halfStroke - 2);

        Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        trackPaint.setStyle(Paint.Style.STROKE);
        trackPaint.setStrokeCap(Paint.Cap.ROUND);
        trackPaint.setStrokeWidth(strokeWidth);
        trackPaint.setColor(ContextCompat.getColor(context, R.color.today_widget_ring_track));

        // Draw track
        canvas.drawArc(rect, -90, 360, false, trackPaint);

        // Draw progress arc or 0% dot if state 1, 2, or 3
        if ((state == 1 || state == 2 || state == 3) && limit > 0) {
            Paint progressPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            progressPaint.setStyle(Paint.Style.STROKE);
            progressPaint.setStrokeCap(Paint.Cap.ROUND);
            progressPaint.setStrokeWidth(strokeWidth);

            double p = spent / limit;
            int arcColor;
            if (p < 0.5) {
                arcColor = ContextCompat.getColor(context, R.color.today_widget_ring_green);
            } else if (p <= 1.0) {
                arcColor = ContextCompat.getColor(context, R.color.today_widget_ring_amber);
            } else {
                arcColor = ContextCompat.getColor(context, R.color.today_widget_ring_red);
            }
            progressPaint.setColor(arcColor);

            if (spent > 0) {
                float sweepAngle = (float) (Math.min(p, 1.0) * 360.0);
                if (p > 1.0) {
                    sweepAngle = 360.0f;
                }
                canvas.drawArc(rect, -90, sweepAngle, false, progressPaint);
            } else {
                // spent == 0 and limit > 0: draw small green dot at 12 o'clock start point
                float dotX = px / 2.0f;
                float dotY = halfStroke + 2.0f;
                Paint dotPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
                dotPaint.setStyle(Paint.Style.FILL);
                dotPaint.setColor(ContextCompat.getColor(context, R.color.today_widget_ring_green));
                canvas.drawCircle(dotX, dotY, halfStroke, dotPaint);
            }
        }

        return bitmap;
    }
}
