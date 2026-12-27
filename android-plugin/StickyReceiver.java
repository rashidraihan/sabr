package com.rashidraihan.sabr;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Hourly pinned habit notifications. One notification per habit, replaced each hour. */
public class StickyReceiver extends BroadcastReceiver {
    private static final String PREFS = "sabr_sticky";
    private static final String TAG = "sticky";

    @Override
    public void onReceive(Context c, Intent intent) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        long last = p.getLong("last", now);
        try {
            JSONArray items = new JSONArray(p.getString("items", "[]"));
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                JSONArray times = item.getJSONArray("times");
                for (int j = 0; j < times.length(); j++) {
                    long t = times.getLong(j);
                    // Skip stale hours (for example after the phone was off overnight).
                    if (t > last && t <= now && now - t < 3600000L) {
                        show(c, item.getInt("id"), item.getString("title"));
                        break;
                    }
                }
            }
        } catch (JSONException ignored) {}
        p.edit().putLong("last", now).apply();
        arm(c);
    }

    static void replace(Context c, String json) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        try {
            JSONArray next = new JSONArray(json);
            Set<Integer> keep = new HashSet<>();
            for (int i = 0; i < next.length(); i++) {
                JSONObject item = next.getJSONObject(i);
                if (!item.getBoolean("quiet")) keep.add(item.getInt("id"));
            }
            JSONArray old = new JSONArray(p.getString("items", "[]"));
            for (int i = 0; i < old.length(); i++) {
                int id = old.getJSONObject(i).getInt("id");
                if (!keep.contains(id)) nm.cancel(TAG, id);
            }
        } catch (JSONException ignored) {}
        p.edit().putString("items", json).putLong("last", System.currentTimeMillis()).apply();
        arm(c);
    }

    /** One alarm for the earliest upcoming hour; firing it arms the next. */
    private static void arm(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        long soonest = Long.MAX_VALUE;
        try {
            JSONArray items = new JSONArray(p.getString("items", "[]"));
            for (int i = 0; i < items.length(); i++) {
                JSONArray times = items.getJSONObject(i).getJSONArray("times");
                for (int j = 0; j < times.length(); j++) {
                    long t = times.getLong(j);
                    if (t > now) {
                        soonest = Math.min(soonest, t);
                        break;
                    }
                }
            }
        } catch (JSONException ignored) {}
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, new Intent(c, StickyReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        am.cancel(pi);
        if (soonest != Long.MAX_VALUE) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, soonest, pi);
    }

    private static void show(Context c, int id, String title) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(
                    TAG, "Sticky reminders", NotificationManager.IMPORTANCE_DEFAULT));
        }
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(TAG, id, new NotificationCompat.Builder(c, TAG)
                .setSmallIcon(R.drawable.ic_stat_sabr)
                .setColor(0xFF1D9E75)
                .setContentTitle(title)
                .setContentText("Not checked in yet today. Tap to open.")
                .setContentIntent(open)
                .setOngoing(true)
                .build());
    }
}
