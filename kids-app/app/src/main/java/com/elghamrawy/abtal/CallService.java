package com.elghamrawy.abtal;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.io.File;
import java.util.ArrayDeque;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Calls each child in turn: chime, the parent's recording if there is one, then the spoken task. */
public class CallService extends Service {
    private static final AudioAttributes AUDIO = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ArrayDeque<Planner.Line> queue = new ArrayDeque<>();
    private TextToSpeech tts;
    private boolean canSpeak, running;
    private MediaPlayer player;
    private ToneGenerator tone;
    private PowerManager.WakeLock lock;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Calendar now = Calendar.getInstance();
        SharedPreferences p = Store.prefs(this);
        String today = Planner.dayKey(now);
        int turn = p.getInt("turn", 0);
        List<Planner.Line> lines = Planner.lines(Store.state(this), now,
                !today.equals(p.getString("lastDay", "")), turn);
        showNotification(lines);
        if (running) return START_NOT_STICKY;
        if (lines.isEmpty()) { stopSelf(); return START_NOT_STICKY; }
        running = true;
        p.edit().putInt("turn", turn + 1).putString("lastDay", today).apply();
        queue.addAll(lines);

        lock = ((PowerManager) getSystemService(POWER_SERVICE))
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "abtal:call");
        lock.acquire(180_000);
        main.postDelayed(this::stopSelf, 170_000);
        Telegram.flush(this);

        tts = new TextToSpeech(this, status -> main.post(() -> {
            if (!running || tts == null) return;
            canSpeak = status == TextToSpeech.SUCCESS
                    && tts.setLanguage(new Locale("ar")) >= TextToSpeech.LANG_AVAILABLE;
            if (canSpeak) {
                tts.setAudioAttributes(AUDIO);
                tts.setSpeechRate(0.9f);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) { main.postDelayed(CallService.this::next, 900); }
                    @Override public void onError(String id) { main.post(CallService.this::next); }
                });
            }
            next();
        }));
        return START_NOT_STICKY;
    }

    private void next() {
        if (!running) return;
        Planner.Line line = queue.poll();
        if (line == null) { stopSelf(); return; }
        try {
            if (tone == null) tone = new ToneGenerator(AudioManager.STREAM_ALARM, 80);
            tone.startTone(ToneGenerator.TONE_PROP_BEEP2, 400);
        } catch (RuntimeException ignored) { /* the chime is optional */ }
        main.postDelayed(() -> playVoice(line), 700);
    }

    private void playVoice(Planner.Line line) {
        if (!running) return;
        File f = Store.voice(this, line.kidId);
        if (!f.exists()) { speak(line); return; }
        try {
            releasePlayer();
            player = new MediaPlayer();
            player.setAudioAttributes(AUDIO);
            player.setDataSource(f.getPath());
            player.setOnCompletionListener(m -> speak(line));
            player.setOnErrorListener((m, a, b) -> { speak(line); return true; });
            player.prepare();
            player.start();
        } catch (Exception e) {
            speak(line);
        }
    }

    private void speak(Planner.Line line) {
        if (!running) return;
        if (!canSpeak || tts.speak(line.text, TextToSpeech.QUEUE_FLUSH, null, line.kidId) != TextToSpeech.SUCCESS) {
            main.postDelayed(this::next, 500);
        }
    }

    private void showNotification(List<Planner.Line> lines) {
        StringBuilder b = new StringBuilder();
        for (Planner.Line l : lines) b.append(b.length() > 0 ? "\n" : "").append(l.text);
        String text = b.length() == 0 ? "مفيش مهام دلوقتي" : b.toString();
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("calls", "نداء المهام", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            nm.createNotificationChannel(ch);
            n = new Notification.Builder(this, "calls");
        } else {
            n = new Notification.Builder(this);
        }
        n.setSmallIcon(R.drawable.ic_star).setContentTitle("يلا يا أبطال!")
         .setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
         .setContentIntent(PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class),
                 PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(1, n.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(1, n.build());
        }
    }

    private void releasePlayer() {
        if (player != null) { player.release(); player = null; }
    }

    @Override public void onDestroy() {
        running = false;
        main.removeCallbacksAndMessages(null);
        releasePlayer();
        if (tone != null) tone.release();
        if (tts != null) { tts.shutdown(); tts = null; }
        if (lock != null && lock.isHeld()) lock.release();
        super.onDestroy();
    }
}
