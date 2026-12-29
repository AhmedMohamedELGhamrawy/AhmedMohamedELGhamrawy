package com.elghamrawy.abtal;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Pure logic: when to call next, and what to say. No Android classes, so it is unit tested. */
final class Planner {
    private Planner() {}

    static final class Line {
        final String kidId, text;
        Line(String kidId, String text) { this.kidId = kidId; this.text = text; }
    }

    static String dayKey(Calendar c) {
        return String.format(Locale.US, "%04d-%02d-%02d",
                c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    static int minutes(String hhmm, int fallback) {
        try {
            String[] p = hhmm.split(":");
            return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        } catch (RuntimeException e) {
            return fallback;
        }
    }

    private static int nowMinutes(Calendar c) {
        return c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
    }

    static boolean enabled(JSONObject state) {
        JSONObject s = state.optJSONObject("settings");
        JSONArray kids = state.optJSONArray("kids");
        return s != null && s.optBoolean("on", true) && kids != null && kids.length() > 0;
    }

    static boolean inWindow(JSONObject state, Calendar now) {
        JSONObject s = state.optJSONObject("settings");
        if (s == null) return false;
        int m = nowMinutes(now);
        return m >= minutes(s.optString("from"), 540) && m <= minutes(s.optString("to"), 1260);
    }

    /** Next call time after now: one interval later, or the next day's (or today's) start time. */
    static long nextCall(JSONObject state, Calendar now) {
        JSONObject s = state.optJSONObject("settings");
        if (s == null) s = new JSONObject();
        int from = minutes(s.optString("from"), 540);
        int to = minutes(s.optString("to"), 1260);
        int every = Math.max(10, s.optInt("every", 60));

        Calendar start = (Calendar) now.clone();
        start.set(Calendar.HOUR_OF_DAY, from / 60);
        start.set(Calendar.MINUTE, from % 60);
        start.set(Calendar.SECOND, 0);
        start.set(Calendar.MILLISECOND, 0);
        if (now.before(start)) return start.getTimeInMillis();

        Calendar next = (Calendar) now.clone();
        next.add(Calendar.MINUTE, every);
        boolean sameDay = dayKey(next).equals(dayKey(now));
        if (sameDay && nowMinutes(next) <= to) return next.getTimeInMillis();

        start.add(Calendar.DAY_OF_MONTH, 1);
        return start.getTimeInMillis();
    }

    static List<Line> lines(JSONObject state, Calendar now, boolean firstToday, int turn) {
        List<Line> out = new ArrayList<>();
        JSONArray kids = state.optJSONArray("kids");
        if (kids == null) return out;
        String day = dayKey(now);
        JSONObject s = state.optJSONObject("settings");
        int from = minutes(s == null ? "" : s.optString("from"), 540);
        boolean morning = firstToday && nowMinutes(now) - from <= 90 && nowMinutes(now) < 12 * 60;

        for (int i = 0; i < kids.length(); i++) {
            JSONObject kid = kids.optJSONObject(i);
            if (kid == null) continue;
            String name = kid.optString("name");
            boolean f = "f".equals(kid.optString("g"));
            JSONArray ideas = state.optJSONArray("ideas");
            List<JSONObject> pending = pending(state, kid, day);
            StringBuilder b = new StringBuilder();
            if (morning) {
                b.append("صباح الخير يا ").append(name).append("! ")
                 .append(f ? "يلا اصحي يا بطلة، يوم جديد مستنيكي. " : "يلا اصحى يا بطل، يوم جديد مستنيك. ");
            } else {
                b.append("يا ").append(name).append("! ");
            }
            if (!pending.isEmpty()) {
                JSONObject t = pending.get(Math.floorMod(turn, pending.size()));
                b.append(f ? "باقي عليكي " : "باقي عليك ")
                 .append(count(pending.size(), "مهمة واحدة", "مهمتين", "مهام", "مهمة")).append(". ")
                 .append(f ? "إيه رأيك تبدئي بـ: " : "إيه رأيك تبدأ بـ: ")
                 .append(t.optString("t")).append("؟ ")
                 .append(f ? "ولما تخلصي، دوسي خلصت، واكسبي " : "ولما تخلص، دوس خلصت، واكسب ")
                 .append(count(t.optInt("p", 1), "نجمة", "نجمتين", "نجوم", "نجمة")).append("!");
            } else if (ideas != null && ideas.length() > 0) {
                JSONObject idea = ideas.optJSONObject(Math.floorMod(turn + i, ideas.length()));
                b.append(f ? "برافو عليكي، مفيش مهام باقية. تحبي تجربي حاجة جديدة؟ "
                           : "برافو عليك، مفيش مهام باقية. تحب تجرب حاجة جديدة؟ ")
                 .append(idea == null ? "" : idea.optString("t")).append("!");
            } else {
                continue;
            }
            out.add(new Line(kid.optString("id"), b.toString()));
        }
        return out;
    }

    private static List<JSONObject> pending(JSONObject state, JSONObject kid, String day) {
        JSONObject log = state.optJSONObject("log");
        JSONObject dayLog = log == null ? null : log.optJSONObject(day);
        JSONObject done = dayLog == null ? null : dayLog.optJSONObject(kid.optString("id"));
        JSONObject extra = kid.optJSONObject("extra");
        List<JSONObject> out = new ArrayList<>();
        JSONArray[] lists = {kid.optJSONArray("tasks"), extra == null ? null : extra.optJSONArray(day)};
        for (JSONArray list : lists) {
            if (list == null) continue;
            for (int i = 0; i < list.length(); i++) {
                JSONObject t = list.optJSONObject(i);
                if (t != null && (done == null || !done.has(t.optString("id")))) out.add(t);
            }
        }
        return out;
    }

    static String count(int n, String one, String two, String few, String many) {
        if (n == 1) return one;
        if (n == 2) return two;
        return n + " " + (n >= 3 && n <= 10 ? few : many);
    }
}
