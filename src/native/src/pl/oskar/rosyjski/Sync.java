package pl.oskar.rosyjski;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.security.SecureRandom;
import org.json.JSONObject;

/* 8.38 – synchronizacja z Google Drive.
   Logowanie: przeglądarka systemowa + przekierowanie na 127.0.0.1 (OAuth dla aplikacji instalowanych, z PKCE).
   Token odświeżania zostaje w pamięci aplikacji, więc logujesz się raz. JS pyta: login()/req(), potem co chwilę state():
   1 – trwa, 2 – gotowe (take() zwraca wynik), 3 – błąd (take() zwraca opis). */
public class Sync {
  static final String PREF = "slovo_sync", AUTH = "https://accounts.google.com/o/oauth2/v2/auth", TOKEN = "https://oauth2.googleapis.com/token",
      SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  static volatile int st = 0;
  static volatile String res = null;
  static String acc = null;
  static long accExp = 0;
  final Activity a;

  public Sync(Activity a) { this.a = a; }

  SharedPreferences p() { return a.getSharedPreferences(PREF, 0); }

  @JavascriptInterface public int state() { return st; }
  @JavascriptInterface public String take() { String r = res; res = null; st = 0; return r == null ? "" : r; }
  @JavascriptInterface public boolean linked() { return p().getString("rt", null) != null; }
  @JavascriptInterface public void logout() { p().edit().remove("rt").apply(); acc = null; accExp = 0; }

  static String b64(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP); }
  static String enc(String s) { try { return URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; } }

  void done(String r) { res = r; st = 2; }
  void fail(String e) { res = e; st = 3; }

  @JavascriptInterface public void login(final String cid, final String sec) {
    st = 1; res = null;
    new Thread(new Runnable() { public void run() {
      ServerSocket ss = null;
      try {
        byte[] rnd = new byte[32]; new SecureRandom().nextBytes(rnd);
        String ver = b64(rnd), chal = b64(MessageDigest.getInstance("SHA-256").digest(ver.getBytes("US-ASCII")));
        byte[] sb = new byte[16]; new SecureRandom().nextBytes(sb); String state = b64(sb);
        ss = new ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"));
        ss.setSoTimeout(5 * 60 * 1000);
        String redir = "http://127.0.0.1:" + ss.getLocalPort();
        final String url = AUTH + "?client_id=" + enc(cid) + "&redirect_uri=" + enc(redir) + "&response_type=code&scope=" + enc(SCOPE)
            + "&code_challenge=" + chal + "&code_challenge_method=S256&state=" + state + "&access_type=offline&prompt=consent";
        a.runOnUiThread(new Runnable() { public void run() {
          try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); a.startActivity(i); }
          catch (Throwable t) { fail("brak przeglądarki"); }
        }});
        String code = null, err = null;
        while (code == null && err == null) {
          Socket s = ss.accept();
          try {
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
            String line = in.readLine();
            String q = line != null && line.startsWith("GET ") ? line.split(" ")[1] : "";
            int qi = q.indexOf('?');
            String qs = qi >= 0 ? q.substring(qi + 1) : "";
            String c = null, e = null, stt = null;
            for (String kv : qs.split("&")) {
              int k = kv.indexOf('='); if (k < 0) continue;
              String n = kv.substring(0, k), v = URLDecoder.decode(kv.substring(k + 1), "UTF-8");
              if (n.equals("code")) c = v; else if (n.equals("error")) e = v; else if (n.equals("state")) stt = v;
            }
            boolean real = c != null || e != null;
            if (real && !state.equals(stt)) { e = "zły stan"; c = null; }
            String back = "intent://#Intent;package=" + a.getPackageName() + ";end";
            String html = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style='font-family:sans-serif;background:#0A0D18;color:#fff;text-align:center;padding:48px 20px'>"
                + "<h2>" + (c != null ? "Połączono ze Slovo ✓" : "Nie udało się połączyć") + "</h2>"
                + "<p style='color:#aab'>" + (c != null ? "Możesz wrócić do aplikacji." : "Wróć do aplikacji i spróbuj jeszcze raz.") + "</p>"
                + "<p><a href='" + back + "' style='display:inline-block;margin-top:16px;padding:14px 22px;border-radius:14px;background:#3B6FE0;color:#fff;text-decoration:none'>Wróć do Slovo</a></p>"
                + "<script>setTimeout(function(){location.href='" + back + "'},600)</script></body>";
            byte[] hb = html.getBytes("UTF-8");
            OutputStream o = s.getOutputStream();
            o.write(("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + hb.length + "\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
            o.write(hb); o.flush();
            if (real) { code = c; err = e; }
          } finally { try { s.close(); } catch (Throwable t) {} }
        }
        if (code == null) { fail(err == null ? "anulowano" : err); return; }
        JSONObject j = post(TOKEN, "code=" + enc(code) + "&client_id=" + enc(cid) + "&client_secret=" + enc(sec) + "&redirect_uri=" + enc(redir)
            + "&grant_type=authorization_code&code_verifier=" + ver);
        String rt = j.optString("refresh_token", null);
        if (rt == null || rt.length() == 0) { fail(j.optString("error_description", j.optString("error", "brak tokenu"))); return; }
        p().edit().putString("rt", rt).putString("cid", cid).putString("sec", sec).apply();
        acc = j.optString("access_token", null); accExp = System.currentTimeMillis() + j.optLong("expires_in", 3600) * 1000L;
        done("ok");
      } catch (SocketTimeoutException t) { fail("czas minął");
      } catch (Throwable t) { fail(String.valueOf(t.getMessage()));
      } finally { try { if (ss != null) ss.close(); } catch (Throwable t) {} }
    }}).start();
  }

  static JSONObject post(String u, String form) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
    c.setRequestMethod("POST"); c.setDoOutput(true); c.setConnectTimeout(15000); c.setReadTimeout(20000);
    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
    OutputStream o = c.getOutputStream(); o.write(form.getBytes("UTF-8")); o.close();
    return new JSONObject(read(c));
  }
  static String read(HttpURLConnection c) throws IOException {
    InputStream in = c.getResponseCode() >= 400 ? c.getErrorStream() : c.getInputStream();
    if (in == null) return "";
    ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
    while ((n = in.read(b)) > 0) bo.write(b, 0, n);
    in.close();
    return bo.toString("UTF-8");
  }

  /* ważny token dostępu (odświeżany z tokenu odświeżania) albo null */
  String access() throws Exception {
    if (acc != null && System.currentTimeMillis() < accExp - 60000) return acc;
    SharedPreferences sp = p(); String rt = sp.getString("rt", null); if (rt == null) return null;
    JSONObject j = post(TOKEN, "refresh_token=" + enc(rt) + "&client_id=" + enc(sp.getString("cid", "")) + "&client_secret=" + enc(sp.getString("sec", ""))
        + "&grant_type=refresh_token");
    acc = j.optString("access_token", null);
    if (acc == null || acc.length() == 0) { acc = null; if ("invalid_grant".equals(j.optString("error"))) logout(); return null; }
    accExp = System.currentTimeMillis() + j.optLong("expires_in", 3600) * 1000L;
    return acc;
  }

  /* zapytanie do Google Drive; wynik: {"s":kod,"t":"treść"} */
  @JavascriptInterface public void req(final String method, final String url, final String body, final String ctype) {
    st = 1; res = null;
    new Thread(new Runnable() { public void run() {
      try {
        String tok = access();
        if (tok == null) { done(new JSONObject().put("s", 401).put("t", "").toString()); return; }
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        boolean patch = "PATCH".equals(method);
        c.setRequestMethod(patch ? "POST" : method);
        if (patch) c.setRequestProperty("X-HTTP-Method-Override", "PATCH");
        c.setConnectTimeout(15000); c.setReadTimeout(30000);
        c.setRequestProperty("Authorization", "Bearer " + tok);
        if (body != null && body.length() > 0) {
          c.setDoOutput(true);
          if (ctype != null && ctype.length() > 0) c.setRequestProperty("Content-Type", ctype);
          OutputStream o = c.getOutputStream(); o.write(body.getBytes("UTF-8")); o.close();
        }
        int code = c.getResponseCode();
        if (code == 401) { acc = null; accExp = 0; }
        done(new JSONObject().put("s", code).put("t", read(c)).toString());
      } catch (Throwable t) {
        try { done(new JSONObject().put("s", 0).put("t", String.valueOf(t.getMessage())).toString()); } catch (Throwable t2) { fail("błąd"); }
      }
    }}).start();
  }
}
