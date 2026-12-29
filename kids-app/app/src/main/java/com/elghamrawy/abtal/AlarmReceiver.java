package com.elghamrawy.abtal;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import java.util.Calendar;

public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        Store.schedule(c, true);
        if (!Planner.inWindow(Store.state(c), Calendar.getInstance())) return;
        try {
            Intent call = new Intent(c, CallService.class);
            if (android.os.Build.VERSION.SDK_INT >= 26) c.startForegroundService(call);
            else c.startService(call);
        } catch (RuntimeException e) {
            // Android 12+ refuses this only when exact alarms are not allowed.
            Log.w("abtal", "Could not start the call", e);
        }
    }

}
