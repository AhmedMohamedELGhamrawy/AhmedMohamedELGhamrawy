package com.elghamrawy.abtal;

import static org.junit.Assert.*;

import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.List;

public class PlannerTest {
    private final JSONObject s;

    public PlannerTest() throws JSONException {
        s = new JSONObject("{kids:["
            + "{id:'a',name:'سامي',g:'m',tasks:[{id:'1',t:'ترتيب السرير',p:2},{id:'2',t:'القراءة',p:3}]},"
            + "{id:'b',name:'ليلى',g:'f',tasks:[{id:'3',t:'الرسم',p:1}],extra:{'2026-01-20':[{id:'x',t:'زرع نبتة',p:5}]}}],"
            + "ideas:[{t:'عمل طيارة ورق'}],log:{},settings:{on:true,every:60,from:'09:00',to:'21:00'}}");
    }

    private static Calendar at(int h, int m) { return new GregorianCalendar(2026, 0, 20, h, m); }

    private void next(Calendar now, int day, int h, int m) {
        assertEquals(new GregorianCalendar(2026, 0, day, h, m).getTimeInMillis(), Planner.nextCall(s, now));
    }

    @Test public void schedule() {
        next(at(7, 0), 20, 9, 0);
        next(at(9, 0), 20, 10, 0);
        next(at(20, 0), 20, 21, 0);
        next(at(20, 1), 21, 9, 0);
        next(at(23, 30), 21, 9, 0);
        assertTrue(Planner.inWindow(s, at(21, 0)));
        assertFalse(Planner.inWindow(s, at(22, 0)));
    }

    @Test public void morningIsGendered() {
        List<Planner.Line> l = Planner.lines(s, at(9, 0), true, 0);
        assertTrue(l.get(0).text, l.get(0).text.contains("اصحى يا بطل،"));
        assertTrue(l.get(1).text, l.get(1).text.contains("اصحي يا بطلة"));
        assertTrue(l.get(1).text, l.get(1).text.contains("مهمتين")); // today's extra task counts
    }

    @Test public void doneTasksAreSkippedThenIdeas() throws JSONException {
        s.put("log", new JSONObject("{'2026-01-20':{a:{'1':{s:'wait'}}}}"));
        String t = Planner.lines(s, at(15, 0), false, 0).get(0).text;
        assertTrue(t, t.contains("القراءة") && t.contains("3 نجوم") && !t.contains("اصحى"));
        s.put("log", new JSONObject("{'2026-01-20':{a:{'1':{s:'ok'},'2':{s:'wait'}}}}"));
        t = Planner.lines(s, at(15, 0), false, 0).get(0).text;
        assertTrue(t, t.contains("طيارة ورق"));
    }

    @Test public void emptyStateIsQuiet() {
        assertFalse(Planner.enabled(new JSONObject()));
        assertTrue(Planner.lines(new JSONObject(), at(9, 0), true, 0).isEmpty());
    }
}
