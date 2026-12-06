package pl.oskar.wyklady;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.File;
import java.io.FileOutputStream;

/** Nagrywanie w tle (także przy zablokowanym ekranie): mikrofon 16 kHz mono → plik PCM 16-bit. */
public class RecService extends Service {
    static final int SR = 16000;
    static final String CH = "rec";

    static volatile String id = "";
    static volatile long samples;
    static volatile float level;
    static volatile boolean paused, running, starting;
    static volatile String error = "";

    private Thread thread;
    private PowerManager.WakeLock lock;
    private long shownAt;

    static File file(File dir, String id) {
        File d = new File(dir, "rec");
        d.mkdirs();
        return new File(d, id + ".pcm");
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String act = intent == null ? null : intent.getAction();
        if ("stop".equals(act)) {
            finish();
            return START_NOT_STICKY;
        }
        if ("pause".equals(act)) {
            paused = !paused;
            notifyState();
            return START_NOT_STICKY;
        }
        if (running || intent == null) return START_NOT_STICKY;
        id = intent.getStringExtra("id");
        paused = false;
        error = "";
        try {
            startForeground(1, build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        } catch (Exception e) {
            error = String.valueOf(e.getMessage());
            starting = false;
            stopSelf();
            return START_NOT_STICKY;
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "wyklady:rec");
        lock.acquire(6 * 3600 * 1000L);
        running = true;
        starting = false;
        final File f = file(getFilesDir(), id);
        samples = f.length() / 2;
        thread = new Thread(new Runnable() {
            public void run() {
                loop(f);
            }
        }, "rec");
        thread.start();
        return START_NOT_STICKY;
    }

    private void loop(File f) {
        int min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
        AudioRecord rec = null;
        FileOutputStream out = null;
        try {
            rec = new AudioRecord(MediaRecorder.AudioSource.MIC, SR, AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT, Math.max(min, SR * 2));
            if (rec.getState() != AudioRecord.STATE_INITIALIZED) throw new IllegalStateException("Mikrofon jest niedostępny");
            out = new FileOutputStream(f, true);
            rec.startRecording();
            short[] buf = new short[SR / 10];
            byte[] bytes = new byte[buf.length * 2];
            while (running) {
                int n = rec.read(buf, 0, buf.length);
                if (n <= 0) continue;
                if (paused) {
                    level = 0;
                    continue;
                }
                int peak = 0;
                for (int k = 0; k < n; k++) {
                    int v = buf[k];
                    if (v < 0) v = -v;
                    if (v > peak) peak = v;
                    bytes[2 * k] = (byte) buf[k];
                    bytes[2 * k + 1] = (byte) (buf[k] >> 8);
                }
                level = peak / 32768f;
                out.write(bytes, 0, n * 2);
                samples += n;
                long now = System.currentTimeMillis();
                if (now - shownAt > 15000) notifyState();
            }
        } catch (Exception e) {
            error = String.valueOf(e.getMessage());
            running = false;
        } finally {
            try { if (out != null) out.close(); } catch (Exception ignored) { }
            if (rec != null) {
                try { rec.stop(); } catch (Exception ignored) { }
                rec.release();
            }
            level = 0;
        }
        if (!error.isEmpty()) finish();
    }

    private void finish() {
        running = false;
        starting = false;
        Thread t = thread;
        if (t != null && t != Thread.currentThread()) {
            try { t.join(2000); } catch (InterruptedException ignored) { }
        }
        if (lock != null && lock.isHeld()) lock.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void notifyState() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.notify(1, build());
    }

    private Notification build() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm.getNotificationChannel(CH) == null) {
            NotificationChannel c = new NotificationChannel(CH, "Nagrywanie", NotificationManager.IMPORTANCE_LOW);
            c.setShowBadge(false);
            nm.createNotificationChannel(c);
        }
        shownAt = System.currentTimeMillis();
        long sec = samples / SR;
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent po = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent pp = PendingIntent.getService(this, 1, new Intent(this, RecService.class).setAction("pause"), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent ps = PendingIntent.getService(this, 2, new Intent(this, RecService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(this, CH)
                .setSmallIcon(getResources().getIdentifier("ic_stat_rec", "drawable", getPackageName()))
                .setContentTitle(paused ? "Pauza" : "Nagrywam wykład")
                .setContentIntent(po)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_SERVICE)
                .addAction(new Notification.Action.Builder(null, paused ? "Wznów" : "Pauza", pp).build())
                .addAction(new Notification.Action.Builder(null, "Zakończ", ps).build());
        if (paused) {
            b.setContentText(String.format("%d:%02d", sec / 60, sec % 60));
        } else {
            b.setUsesChronometer(true).setWhen(System.currentTimeMillis() - sec * 1000);
        }
        return b.build();
    }

    @Override
    public void onDestroy() {
        running = false;
        if (lock != null && lock.isHeld()) lock.release();
        super.onDestroy();
    }
}
