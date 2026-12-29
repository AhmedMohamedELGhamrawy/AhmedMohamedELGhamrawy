package com.elghamrawy.abtal;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlarmManager;
import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.os.Looper;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlarmManager;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 34})
public class AndroidTest {
    private Application app;

    @Before public void setUp() {
        app = RuntimeEnvironment.getApplication();
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
    }

    private void state(String on) {
        Store.prefs(app).edit().putString("state", "{\"kids\":[{\"id\":\"a\",\"name\":\"سامي\",\"g\":\"m\","
                + "\"tasks\":[{\"id\":\"1\",\"t\":\"القراءة\",\"p\":2}]}],\"log\":{},\"settings\":{\"on\":" + on
                + ",\"every\":60,\"from\":\"00:00\",\"to\":\"23:59\"}}").commit();
    }

    private int alarms() {
        return shadowOf((AlarmManager) app.getSystemService(Context.ALARM_SERVICE)).getScheduledAlarms().size();
    }

    @Test public void opensOnFreshInstall() {
        Robolectric.buildActivity(MainActivity.class).setup().pause().stop().destroy();
        assertEquals(0, alarms());
    }

    @Test public void alarmPlansNextAndStartsCall() {
        state("true");
        new AlarmReceiver().onReceive(app, new Intent());
        assertEquals(1, alarms());
        assertEquals(CallService.class.getName(),
                shadowOf(app).getNextStartedService().getComponent().getClassName());
        long next = Store.prefs(app).getLong("next", 0);
        Store.schedule(app, false);
        assertEquals("opening the app keeps the planned call", next, Store.prefs(app).getLong("next", 0));
        state("false");
        Store.schedule(app, true);
        assertEquals(0, alarms());
    }

    @Test public void callRunsAndShowsNotification() {
        state("true");
        ServiceController<CallService> c = Robolectric.buildService(CallService.class).create().startCommand(0, 1);
        shadowOf(Looper.getMainLooper()).idle();
        assertNotNull(shadowOf(c.get()).getLastForegroundNotification());
        assertEquals(1, Store.prefs(app).getInt("turn", 0));
        c.destroy();
    }
}
