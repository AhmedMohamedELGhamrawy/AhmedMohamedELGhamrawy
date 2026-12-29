package com.elghamrawy.abtal;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Optional messages to the parent's phone. Unsent ones wait in an outbox and are retried. */
final class Telegram {
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();
    private Telegram() {}

    interface Result { void done(boolean ok, String value); }

    static void send(Context context, String text) {
        Context c = context.getApplicationContext();
        IO.execute(() -> {
            if (config(c).optString("chat").isEmpty()) return;
            JSONArray box = outbox(c);
            box.put(text);
            while (box.length() > 100) box.remove(0);
            save(c, box);
            drain(c);
        });
    }

    static void flush(Context context) {
        Context c = context.getApplicationContext();
        IO.execute(() -> drain(c));
    }

    /** Finds the chat of whoever last messaged the bot. */
    static void link(String token, Result r) {
        IO.execute(() -> {
            try {
                JSONArray a = new JSONObject(call(token, "getUpdates", null)).getJSONArray("result");
                for (int i = a.length() - 1; i >= 0; i--) {
                    JSONObject m = a.getJSONObject(i).optJSONObject("message");
                    if (m != null) {
                        r.done(true, String.valueOf(m.getJSONObject("chat").getLong("id")));
                        return;
                    }
                }
                r.done(false, "empty");
            } catch (IOException | JSONException e) {
                r.done(false, "error");
            }
        });
    }

    private static void drain(Context c) {
        JSONObject cfg = config(c);
        String token = cfg.optString("token"), chat = cfg.optString("chat");
        JSONArray box = outbox(c);
        if (token.isEmpty() || chat.isEmpty()) return;
        try {
            while (box.length() > 0) {
                call(token, "sendMessage", new JSONObject().put("chat_id", chat).put("text", box.getString(0)));
                box.remove(0);
                save(c, box);
            }
        } catch (IOException | JSONException ignored) { /* stays in the outbox */ }
    }

    private static JSONObject config(Context c) {
        JSONObject s = Store.state(c).optJSONObject("settings");
        JSONObject t = s == null ? null : s.optJSONObject("tg");
        return t == null ? new JSONObject() : t;
    }

    private static JSONArray outbox(Context c) {
        try {
            return new JSONArray(Store.prefs(c).getString("outbox", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static void save(Context c, JSONArray box) {
        Store.prefs(c).edit().putString("outbox", box.toString()).apply();
    }

    private static String call(String token, String method, JSONObject body) throws IOException {
        if (!token.matches("[0-9]+:[A-Za-z0-9_-]+")) throw new IOException("bad token");
        HttpURLConnection h = (HttpURLConnection)
                new URL("https://api.telegram.org/bot" + token + "/" + method).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(15000);
            if (body != null) {
                h.setDoOutput(true);
                h.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                h.getOutputStream().write(body.toString().getBytes("UTF-8"));
            }
            if (h.getResponseCode() != 200) throw new IOException("HTTP " + h.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            try (InputStream in = h.getInputStream()) {
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            }
            return out.toString("UTF-8");
        } finally {
            h.disconnect();
        }
    }
}
