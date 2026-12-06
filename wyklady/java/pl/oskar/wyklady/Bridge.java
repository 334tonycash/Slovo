package pl.oskar.wyklady;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import java.io.File;
import java.io.FileDescriptor;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;

/** Funkcje Androida dostępne w JavaScripcie jako window.Android. */
public class Bridge {
    private final MainActivity a;
    private PowerManager.WakeLock awake;

    Bridge(MainActivity a) {
        this.a = a;
    }

    // ---------- wygląd ----------

    /** Motyw: ciemny/jasny i palety Material You z tapety (Android 12+). */
    @JavascriptInterface
    public String theme() {
        StringBuilder sb = new StringBuilder("{\"dark\":").append(a.isDark());
        sb.append(",\"top\":").append(a.insetTop).append(",\"bottom\":").append(a.insetBottom);
        if (Build.VERSION.SDK_INT >= 31) {
            int[] shades = {0, 10, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000};
            String[] names = {"accent1", "accent2", "accent3", "neutral1", "neutral2"};
            String[] keys = {"a1", "a2", "a3", "n1", "n2"};
            sb.append(",\"pal\":{");
            for (int n = 0; n < names.length; n++) {
                if (n > 0) sb.append(',');
                sb.append('"').append(keys[n]).append("\":[");
                for (int k = 0; k < shades.length; k++) {
                    int id = a.getResources().getIdentifier("system_" + names[n] + "_" + shades[k], "color", "android");
                    int c = id == 0 ? 0 : a.getColor(id);
                    if (k > 0) sb.append(',');
                    sb.append('"').append(String.format("%06x", c & 0xffffff)).append('"');
                }
                sb.append(']');
            }
            sb.append('}');
        }
        return sb.append('}').toString();
    }

    // ---------- trwałe znaczniki (zapis natychmiastowy, przetrwa awarię strony) ----------

    @JavascriptInterface
    public String prefGet(String k) {
        return a.getSharedPreferences("wy", MainActivity.MODE_PRIVATE).getString("js:" + k, "");
    }

    @JavascriptInterface
    public void prefSet(String k, String v) {
        a.getSharedPreferences("wy", MainActivity.MODE_PRIVATE).edit().putString("js:" + k, v).commit();
    }

    /** Raport z poprzedniej awarii (i usuwa go). */
    @JavascriptInterface
    public String crashLog() {
        File f = new File(a.getFilesDir(), "crash.txt");
        if (!f.exists()) return "";
        try {
            byte[] b = new byte[(int) Math.min(f.length(), 20000)];
            try (FileInputStream in = new FileInputStream(f)) {
                int n = in.read(b);
                f.delete();
                return n > 0 ? new String(b, 0, n, "UTF-8") : "";
            }
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void copyText(String t) {
        android.content.ClipboardManager cm = (android.content.ClipboardManager) a.getSystemService(MainActivity.CLIPBOARD_SERVICE);
        cm.setPrimaryClip(android.content.ClipData.newPlainText("Wykłady", t));
    }

    /** Pamięć RAM telefonu w MB (duży model potrzebuje jej dużo). */
    @JavascriptInterface
    public double ramMB() {
        android.app.ActivityManager am = (android.app.ActivityManager) a.getSystemService(MainActivity.ACTIVITY_SERVICE);
        android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
        am.getMemoryInfo(mi);
        return mi.totalMem / 1048576.0;
    }

    @JavascriptInterface
    public void vibrate(int ms) {
        Vibrator v = (Vibrator) a.getSystemService(MainActivity.VIBRATOR_SERVICE);
        if (v != null) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
    }

    // ---------- nagrywanie ----------

    @JavascriptInterface
    public boolean hasMic() {
        return a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    @JavascriptInterface
    public void askMic() {
        a.runOnUiThread(new Runnable() {
            public void run() {
                a.askPermissions();
            }
        });
    }

    @JavascriptInterface
    public boolean recStart(String id) {
        if (!hasMic() || RecService.running || RecService.starting) return false;
        RecService.id = id;
        RecService.samples = 0;
        RecService.error = "";
        RecService.starting = true;
        a.startForegroundService(new Intent(a, RecService.class).putExtra("id", id));
        return true;
    }

    @JavascriptInterface
    public void recPause(boolean p) {
        if (RecService.paused != p) a.startService(new Intent(a, RecService.class).setAction("pause"));
    }

    @JavascriptInterface
    public void recStop() {
        if (RecService.running) a.startService(new Intent(a, RecService.class).setAction("stop"));
    }

    @JavascriptInterface
    public String recState() {
        return "{\"id\":\"" + RecService.id + "\",\"running\":" + (RecService.running || RecService.starting) + ",\"paused\":" + RecService.paused
                + ",\"samples\":" + RecService.samples + ",\"level\":" + RecService.level
                + ",\"error\":\"" + RecService.error.replace("\\", "").replace("\"", "'") + "\"}";
    }

    // ---------- dźwięk z pliku ----------

    @JavascriptInterface
    public double pcmSize(String id) {
        return RecService.file(a.getFilesDir(), id).length() / 2;
    }

    /** Fragment nagrania (próbki 16-bit LE) jako base64. */
    @JavascriptInterface
    public String pcmRead(String id, double from, double count) {
        File f = RecService.file(a.getFilesDir(), id);
        try (RandomAccessFile r = new RandomAccessFile(f, "r")) {
            long start = (long) from * 2;
            int len = (int) Math.max(0, Math.min((long) count * 2, r.length() - start));
            byte[] b = new byte[len];
            r.seek(start);
            r.readFully(b);
            return Base64.encodeToString(b, Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void pcmDelete(String id) {
        RecService.file(a.getFilesDir(), id).delete();
        m4a(id).delete();
    }

    /** Ile miejsca zajmują nagrania (bajty). */
    @JavascriptInterface
    public double recBytes() {
        long s = 0;
        File[] fs = new File(a.getFilesDir(), "rec").listFiles();
        if (fs != null) for (File f : fs) s += f.length();
        return s;
    }

    private File m4a(String id) {
        return new File(RecService.file(a.getFilesDir(), id).getParentFile(), id + ".m4a");
    }

    /** Po transkrypcji: PCM → AAC (m4a), surowy plik usuwany – ok. 7 razy mniej miejsca. */
    @JavascriptInterface
    public void compress(final String id, final String cb) {
        new Thread(new Runnable() {
            public void run() {
                File pcm = RecService.file(a.getFilesDir(), id);
                File out = m4a(id);
                boolean ok = false;
                try {
                    if (pcm.length() > 0) {
                        try (RandomAccessFile f = new RandomAccessFile(out, "rw")) {
                            f.setLength(0);
                            encode(pcm, f.getFD());
                        }
                        pcm.delete();
                    }
                    ok = out.length() > 0;
                } catch (Exception e) {
                    out.delete();
                }
                a.js("window.__cb&&__cb(" + q(cb) + "," + ok + ")");
            }
        }, "aac").start();
    }

    // ---------- pliki dla użytkownika ----------

    private Uri newDownload(String name, String mime) {
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Wykłady");
        return a.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
    }

    /** Zapisuje plik w Pobrane/Wykłady, zwraca adres content:// (pusty przy błędzie). */
    @JavascriptInterface
    public String saveFile(String name, String mime, String b64) {
        try {
            Uri u = newDownload(name, mime);
            try (OutputStream o = a.getContentResolver().openOutputStream(u)) {
                o.write(Base64.decode(b64, Base64.DEFAULT));
            }
            return u.toString();
        } catch (Exception e) {
            return "";
        }
    }

    /** Nagranie do Pobrane/Wykłady (m4a); wynik przez __cb(cb, uri). */
    @JavascriptInterface
    public void exportAudio(final String id, final String name, final String cb) {
        new Thread(new Runnable() {
            public void run() {
                String res = "";
                Uri u = null;
                ContentResolver cr = a.getContentResolver();
                try {
                    u = newDownload(name, "audio/mp4");
                    File m = m4a(id);
                    if (m.length() > 0) {
                        try (InputStream in = new FileInputStream(m); OutputStream o = cr.openOutputStream(u)) {
                            byte[] b = new byte[65536];
                            int n;
                            while ((n = in.read(b)) > 0) o.write(b, 0, n);
                        }
                    } else {
                        try (ParcelFileDescriptor pfd = cr.openFileDescriptor(u, "rw")) {
                            encode(RecService.file(a.getFilesDir(), id), pfd.getFileDescriptor());
                        }
                    }
                    res = u.toString();
                } catch (Exception e) {
                    if (u != null) cr.delete(u, null, null);
                }
                a.js("window.__cb&&__cb(" + q(cb) + "," + q(res) + ")");
            }
        }, "export").start();
    }

    @JavascriptInterface
    public void openUri(String uri, String mime) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(uri), mime)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            a.startActivity(i);
        } catch (Exception e) {
            a.js("window.__toast&&__toast('Brak aplikacji, która otworzy ten plik')");
        }
    }

    @JavascriptInterface
    public void shareUri(String uri, String mime, String title) {
        Intent s = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
                .putExtra(Intent.EXTRA_SUBJECT, title).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        a.startActivity(Intent.createChooser(s, title).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** Procesor nie zasypia przy zgaszonym ekranie, dopóki trwa transkrypcja. */
    @JavascriptInterface
    public void keepAwake(boolean on) {
        synchronized (this) {
            if (on) {
                if (awake == null) {
                    PowerManager pm = (PowerManager) a.getSystemService(MainActivity.POWER_SERVICE);
                    awake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "wyklady:asr");
                }
                if (!awake.isHeld()) awake.acquire(3 * 3600 * 1000L);
            } else if (awake != null && awake.isHeld()) {
                awake.release();
            }
        }
    }

    private static String q(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    /** PCM 16 kHz mono → AAC-LC w kontenerze MP4. */
    static void encode(File pcm, FileDescriptor out) throws Exception {
        MediaFormat fmt = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, RecService.SR, 1);
        fmt.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
        fmt.setInteger(MediaFormat.KEY_BIT_RATE, 32000);
        fmt.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16384);
        MediaCodec c = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
        c.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        c.start();
        MediaMuxer mux = new MediaMuxer(out, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        int track = -1;
        boolean inDone = false, outDone = false;
        long read = 0;
        byte[] b = new byte[8192];
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        try (FileInputStream in = new FileInputStream(pcm)) {
            while (!outDone) {
                if (!inDone) {
                    int ix = c.dequeueInputBuffer(10000);
                    if (ix >= 0) {
                        ByteBuffer buf = c.getInputBuffer(ix);
                        buf.clear();
                        int n = in.read(b, 0, Math.min(b.length, buf.remaining()));
                        long pts = read / 2 * 1000000L / RecService.SR;
                        if (n <= 0) {
                            c.queueInputBuffer(ix, 0, 0, pts, MediaCodec.BUFFER_FLAG_END_OF_STREAM);
                            inDone = true;
                        } else {
                            buf.put(b, 0, n);
                            read += n;
                            c.queueInputBuffer(ix, 0, n, pts, 0);
                        }
                    }
                }
                int ox = c.dequeueOutputBuffer(info, 10000);
                if (ox == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    track = mux.addTrack(c.getOutputFormat());
                    mux.start();
                } else if (ox >= 0) {
                    ByteBuffer ob = c.getOutputBuffer(ox);
                    if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) info.size = 0;
                    if (info.size > 0 && track >= 0) {
                        ob.position(info.offset);
                        ob.limit(info.offset + info.size);
                        mux.writeSampleData(track, ob, info);
                    }
                    c.releaseOutputBuffer(ox, false);
                    if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) outDone = true;
                }
            }
        } finally {
            c.stop();
            c.release();
            if (track >= 0) mux.stop();
            mux.release();
        }
    }
}
