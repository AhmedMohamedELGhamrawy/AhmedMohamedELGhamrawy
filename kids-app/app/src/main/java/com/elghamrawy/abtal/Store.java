package com.elghamrawy.abtal;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.Calendar;

/** Saved state and the alarm. The web UI owns "state"; native code owns the other keys. */
final class Store {
    private Store() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("abtal", Context.MODE_PRIVATE);
    }

    static JSONObject state(Context c) {
        try {
            return new JSONObject(prefs(c).getString("state", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static File voice(Context c, String kidId) {
        return new File(c.getFilesDir(), "voice_" + kidId.replaceAll("[^A-Za-z0-9]", "") + ".m4a");
    }

    /** restart=false keeps an already planned call, so opening the app does not postpone it. */
    static void schedule(Context c, boolean restart) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        JSONObject state = state(c);
        if (!Planner.enabled(state)) {
            am.cancel(pi);
            prefs(c).edit().remove("next").apply();
            return;
        }
        long next = prefs(c).getLong("next", 0);
        if (restart || next <= System.currentTimeMillis()) {
            next = Planner.nextCall(state, Calendar.getInstance());
            prefs(c).edit().putLong("next", next).apply();
        }
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
        } else {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
        }
    }
}
