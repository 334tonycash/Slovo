package pl.oskar.rosyjski;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.webkit.JavascriptInterface;
import org.json.*;

/* 7.12 – przypomnienia o nauce. Teksty układa aplikacja (JS) i zapisuje tu listę na najbliższe dni;
   Android budzi Alarm o każdej godzinie z listy i pokazuje powiadomienie, jeśli zadania dnia nie są zrobione. */
public class Notif {
  static final String PREF = "slovo_przyp", CH = "slovo_przyp", ACT = "pl.oskar.rosyjski.PRZYP";
  static volatile boolean fg = false;
  final Activity a;

  public Notif(Activity a) { this.a = a; }

  static SharedPreferences p(Context c) { return c.getSharedPreferences(PREF, 0); }

  @JavascriptInterface public void setReminders(String json) {
    p(a).edit().putString("list", json == null ? "[]" : json).apply();
    schedule(a.getApplicationContext());
  }
  @JavascriptInterface public void setEnabled(boolean on) {
    p(a).edit().putBoolean("on", on).apply();
    schedule(a.getApplicationContext());
  }
  @JavascriptInterface public void setDayDone(String day) { p(a).edit().putString("done", day).apply(); }
  @JavascriptInterface public void foreground(boolean on) { fg = on; }

  /* 1 – powiadomienia dozwolone, 0 – zablokowane */
  @JavascriptInterface public int perm() {
    try {
      NotificationManager nm = (NotificationManager) a.getSystemService(Context.NOTIFICATION_SERVICE);
      if (!nm.areNotificationsEnabled()) return 0;
      if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) return 0;
      return 1;
    } catch (Throwable t) { return 1; }
  }
  /* pyta o zgodę; jeśli system już nie pokaże okna – otwiera ustawienia powiadomień aplikacji */
  @JavascriptInterface public void ask(final boolean orSettings) {
    a.runOnUiThread(new Runnable() { public void run() {
      try {
        SharedPreferences sp = p(a);
        boolean asked = sp.getBoolean("asked", false);
        if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0
            && (!asked || a.shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS"))) {
          sp.edit().putBoolean("asked", true).apply();
          a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77);
        } else if (orSettings) openSettings();
      } catch (Throwable t) {}
    }});
  }
  @JavascriptInterface public void openSettings() {
    try {
      Intent i = new Intent("android.settings.APP_NOTIFICATION_SETTINGS");
      i.putExtra("android.provider.extra.APP_PACKAGE", a.getPackageName());
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      a.startActivity(i);
    } catch (Throwable t) {}
  }
  @JavascriptInterface public void test(String title, String body) { show(a.getApplicationContext(), title, body, 9); }

  /* adres startowy: po stuknięciu powiadomienia od razu „Na dziś” */
  public static String url(Activity a) {
    String u = "file:///android_asset/www/index.html";
    try { Intent i = a.getIntent(); if (i != null && "nadzis".equals(i.getStringExtra("go"))) u += "?go=nadzis"; } catch (Throwable t) {}
    return u;
  }

  /* 8.33: własny dźwięk Slovo. Dźwięku kanału nie da się zmienić po utworzeniu, więc każdy dźwięk ma swój kanał,
     a pozostałe (i stary kanał bez dźwięku) są usuwane – w ustawieniach systemu zostaje jeden kanał „Przypomnienia o nauce”. */
  static final String[] SND = {"dzwonek", "marimba", "struna"};
  static String snd(Context c) { String v = p(c).getString("snd", "dzwonek"); for (String x : SND) if (x.equals(v)) return v; return "dzwonek"; }
  @JavascriptInterface public void setSound(String v) { p(a).edit().putString("snd", v).apply(); }

  static String channel(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    String s = snd(c), id = "slovo_" + s;
    try { nm.deleteNotificationChannel(CH); for (String x : SND) if (!x.equals(s)) nm.deleteNotificationChannel("slovo_" + x); } catch (Throwable t) {}
    NotificationChannel ch = new NotificationChannel(id, "Przypomnienia o nauce", NotificationManager.IMPORTANCE_DEFAULT);
    ch.setDescription("Zadania dnia, przysłowia i ciekawostki o wybranych godzinach");
    try {
      ch.setSound(android.net.Uri.parse("android.resource://" + c.getPackageName() + "/raw/slovo_" + s),
          new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
              .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    } catch (Throwable t) {}
    nm.createNotificationChannel(ch);
    return id;
  }

  static void show(Context c, String title, String body, int id) {
    try {
      String chId = channel(c);
      Intent open = new Intent(c, MainActivity.class);
      open.putExtra("go", "nadzis");
      open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
      PendingIntent pi = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      int ic = c.getResources().getIdentifier("ic_notif", "drawable", c.getPackageName());
      if (ic == 0) ic = c.getResources().getIdentifier("ic_launcher", "mipmap", c.getPackageName());
      Notification n = new Notification.Builder(c, chId)
          .setSmallIcon(ic).setContentTitle(title).setContentText(body)
          .setStyle(new Notification.BigTextStyle().bigText(body))
          .setColor(0xFF2747B8).setContentIntent(pi).setAutoCancel(true).setShowWhen(true).build();
      ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, n);
    } catch (Throwable t) {}
  }

  /* ustawia budzik na najbliższą godzinę z listy */
  static void schedule(Context c) {
    try {
      AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      Intent i = new Intent(c, Alarm.class); i.setAction(ACT);
      PendingIntent pi0 = PendingIntent.getBroadcast(c, 2, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      am.cancel(pi0);
      SharedPreferences sp = p(c);
      if (!sp.getBoolean("on", true)) return;
      JSONArray l = new JSONArray(sp.getString("list", "[]"));
      long now = System.currentTimeMillis(), best = 0;
      for (int k = 0; k < l.length(); k++) {
        JSONObject o = l.optJSONObject(k); if (o == null) continue;
        long t = o.optLong("t");
        if (t > now + 1000 && (best == 0 || t < best)) best = t;
      }
      if (best == 0) return;
      Intent j = new Intent(c, Alarm.class); j.setAction(ACT); j.putExtra("t", best);
      PendingIntent pi = PendingIntent.getBroadcast(c, 2, j, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      /* 8.36: zwykły budzik (bez uprawnień do dokładnych alarmów, których Play Protect nie lubi w aplikacjach spoza sklepu);
         Android może go przesunąć o kilka minut, żeby oszczędzać baterię */
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best, pi);
    } catch (Throwable t) {}
  }

  /* budzik zadzwonił: pokazuje wpis z tej godziny (o ile dzień nie jest zrobiony) i ustawia następny */
  static void fire(Context c, long t) {
    try {
      SharedPreferences sp = p(c);
      if (sp.getBoolean("on", true) && !fg) {
        JSONArray l = new JSONArray(sp.getString("list", "[]"));
        long now = System.currentTimeMillis();
        JSONObject hit = null;
        for (int k = 0; k < l.length(); k++) {
          JSONObject o = l.optJSONObject(k); if (o == null) continue;
          long ot = o.optLong("t");
          if ((t > 0 && ot == t) || (t <= 0 && ot <= now && now - ot < 30 * 60 * 1000L)) { hit = o; break; }
        }
        /* spóźniony budzik (telefon wyłączony) – starsze niż 2 godziny pomijamy */
        if (hit != null && now - hit.optLong("t") < 2 * 3600 * 1000L) {
          String d = hit.optString("d");
          if (d == null || !d.equals(sp.getString("done", ""))) show(c, hit.optString("ti"), hit.optString("b"), 1);
        }
      }
    } catch (Throwable e) {}
    schedule(c);
  }
}
