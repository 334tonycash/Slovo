package pl.oskar.rosyjski;

import android.app.Activity;
import android.content.Intent;
import android.graphics.*;
import android.media.ExifInterface;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;

/* 8.4 – wybór zdjęcia z galerii na tło. JS woła pick(), potem co chwilę state(): 1 – trwa, 2 – gotowe (take()), 3 – anulowano/błąd.
   8.28 – pickFile(): wybór pliku tekstowego (take() zwraca treść), saveFile()/saveData(): systemowe „Zapisz jako” (take() zwraca "ok"). */
public class Pick {
  static volatile int st = 0;
  static volatile String res = null, outName = null, outMime = null;
  static volatile byte[] outBytes = null;
  final Activity a;

  public Pick(Activity a) { this.a = a; }

  @JavascriptInterface public void pick() { go("img"); }
  @JavascriptInterface public void pickFile() { go("open"); }
  @JavascriptInterface public void saveFile(String name, String text) {
    try { save(name, "application/json", text.getBytes("UTF-8")); } catch (Throwable t) { st = 3; }
  }
  /* 8.28 – zapis obrazu (np. obecnego tła): dane w base64, z prefiksem data: albo bez */
  @JavascriptInterface public void saveData(String name, String mime, String b64) {
    try { int c = b64.indexOf(','); save(name, mime, Base64.decode(c >= 0 ? b64.substring(c + 1) : b64, Base64.DEFAULT)); } catch (Throwable t) { st = 3; }
  }
  void save(String name, String mime, byte[] b) { outName = name; outMime = mime; outBytes = b; go("save"); }

  void go(final String m) {
    st = 1; res = null;
    a.runOnUiThread(new Runnable() { public void run() {
      try {
        Intent i = new Intent(a, PickActivity.class);
        i.putExtra("m", m);
        i.addFlags(Intent.FLAG_ACTIVITY_NO_ANIMATION);
        a.startActivity(i);
      } catch (Throwable t) { st = 3; }
    }});
  }
  @JavascriptInterface public int state() { return st; }
  @JavascriptInterface public String take() { String r = res; res = null; st = 0; return r == null ? "" : r; }

  /* dekoduje, obraca wg EXIF, zmniejsza do 1100 px i koduje jako JPEG (data URL) */
  static void process(byte[] b) {
    try {
      BitmapFactory.Options o = new BitmapFactory.Options();
      o.inJustDecodeBounds = true;
      BitmapFactory.decodeByteArray(b, 0, b.length, o);
      int mx = Math.max(o.outWidth, o.outHeight), s = 1;
      if (mx <= 0) { st = 3; return; }
      while (mx / (s * 2) >= 1100) s *= 2;
      BitmapFactory.Options o2 = new BitmapFactory.Options();
      o2.inSampleSize = s;
      Bitmap bm = BitmapFactory.decodeByteArray(b, 0, b.length, o2);
      if (bm == null) { st = 3; return; }
      int rot = 0;
      try {
        int or = new ExifInterface(new ByteArrayInputStream(b)).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
        if (or == ExifInterface.ORIENTATION_ROTATE_90) rot = 90;
        else if (or == ExifInterface.ORIENTATION_ROTATE_180) rot = 180;
        else if (or == ExifInterface.ORIENTATION_ROTATE_270) rot = 270;
      } catch (Throwable t) {}
      int w = bm.getWidth(), h = bm.getHeight();
      float sc = Math.min(1f, 1100f / Math.max(w, h));
      if (sc < 1f) { Bitmap x = Bitmap.createScaledBitmap(bm, Math.max(1, Math.round(w * sc)), Math.max(1, Math.round(h * sc)), true); if (x != bm) bm.recycle(); bm = x; }
      if (rot != 0) { Matrix m = new Matrix(); m.postRotate(rot); Bitmap x = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true); if (x != bm) bm.recycle(); bm = x; }
      ByteArrayOutputStream bo = new ByteArrayOutputStream();
      bm.compress(Bitmap.CompressFormat.JPEG, 82, bo);
      bm.recycle();
      res = "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
      st = 2;
    } catch (Throwable t) { st = 3; }
  }
}
