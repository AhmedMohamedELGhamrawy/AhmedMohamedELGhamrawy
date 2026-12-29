package com.elghamrawy.abtal;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.File;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean arabic, ttsReady;
    private MediaRecorder recorder;
    private MediaPlayer player;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Native"); // only the bundled page is ever loaded
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onResume() {
        super.onResume();
        startTts(); // again on every return, so a voice installed meanwhile is noticed
        Store.schedule(this, false);
        Telegram.flush(this);
        js("window.refresh && refresh()");
    }

    @Override protected void onPause() {
        stopRecording(false);
        super.onPause();
    }

    @Override protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (player != null) player.release();
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    private void startTts() {
        if (tts != null) tts.shutdown();
        ttsReady = false;
        tts = new TextToSpeech(this, status -> runOnUiThread(() -> {
            arabic = status == TextToSpeech.SUCCESS && tts != null
                    && tts.setLanguage(new Locale("ar")) >= TextToSpeech.LANG_AVAILABLE;
            if (arabic) tts.setSpeechRate(0.9f);
            ttsReady = true;
            js("window.refresh && refresh()");
        }));
    }

    private void open(Intent i) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            js("window.toast && toast('الشاشة دي مش موجودة على جهازك')");
        }
    }

    private void stopRecording(boolean keep) {
        if (recorder == null) return;
        boolean ok = true;
        try { recorder.stop(); } catch (RuntimeException e) { ok = false; }
        recorder.release();
        recorder = null;
        File tmp = new File(getCacheDir(), "rec.m4a");
        if (!(keep && ok && tmp.renameTo(Store.voice(this, recordingKid)))) { tmp.delete(); ok = false; }
        js("window.onRecorded && onRecorded(" + ok + ")");
    }

    private String recordingKid = "";

    private class Bridge {
        @JavascriptInterface public String load() {
            return Store.prefs(MainActivity.this).getString("state", "");
        }

        @JavascriptInterface public void save(String json, boolean reschedule) {
            Store.prefs(MainActivity.this).edit().putString("state", json).apply();
            if (reschedule) Store.schedule(MainActivity.this, true);
        }

        @JavascriptInterface public String status() {
            try {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                boolean notif = Build.VERSION.SDK_INT < 33 || checkSelfPermission(
                        Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
                return new JSONObject()
                        .put("arabic", arabic || !ttsReady)
                        .put("battery", pm.isIgnoringBatteryOptimizations(getPackageName()))
                        .put("notif", notif)
                        .put("next", Store.prefs(MainActivity.this).getLong("next", 0)).toString();
            } catch (org.json.JSONException e) {
                return "{}";
            }
        }

        @JavascriptInterface public void say(String text) {
            runOnUiThread(() -> {
                if (arabic && tts != null) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ui");
            });
        }

        @JavascriptInterface public void testCall() {
            Intent i = new Intent(MainActivity.this, CallService.class);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        }

        @JavascriptInterface public boolean hasVoice(String kid) {
            return Store.voice(MainActivity.this, kid).exists();
        }

        @JavascriptInterface public void record(String kid) {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 2);
                    js("onRecorded(null)");
                    return;
                }
                stopRecording(false);
                recordingKid = kid;
                try {
                    recorder = new MediaRecorder();
                    recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
                    recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
                    recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
                    recorder.setAudioSamplingRate(44100);
                    recorder.setAudioEncodingBitRate(96000);
                    recorder.setMaxDuration(15000);
                    recorder.setOnInfoListener((m, what, extra) -> {
                        if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) stopRecording(true);
                    });
                    recorder.setOutputFile(new File(getCacheDir(), "rec.m4a").getPath());
                    recorder.prepare();
                    recorder.start();
                } catch (Exception e) {
                    if (recorder != null) recorder.release();
                    recorder = null;
                    js("onRecorded(false)");
                }
            });
        }

        @JavascriptInterface public void stopRecord() { runOnUiThread(() -> stopRecording(true)); }

        @JavascriptInterface public void playVoice(String kid) {
            runOnUiThread(() -> {
                if (player != null) player.release();
                player = MediaPlayer.create(MainActivity.this, Uri.fromFile(Store.voice(MainActivity.this, kid)));
                if (player != null) player.start();
            });
        }

        @JavascriptInterface public void deleteVoice(String kid) {
            Store.voice(MainActivity.this, kid).delete();
        }

        @JavascriptInterface public void notifyParent(String text) { Telegram.send(MainActivity.this, text); }

        @JavascriptInterface public void linkTelegram(String token) {
            Telegram.link(token, (ok, v) -> js("onLinked(" + ok + "," + JSONObject.quote(v) + ")"));
        }

        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> open(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                    .setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "ابعت التقرير")));
        }

        @JavascriptInterface public void askNotif() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
                }
            });
        }

        @SuppressLint("BatteryLife")
        @JavascriptInterface public void askBattery() {
            runOnUiThread(() -> open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface public void installArabic() {
            runOnUiThread(() -> open(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)));
        }
    }
}
