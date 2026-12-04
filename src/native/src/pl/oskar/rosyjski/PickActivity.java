package pl.oskar.rosyjski;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import java.io.*;

/* przezroczysta aktywność: wybór zdjęcia (m=img), otwarcie pliku (m=open) albo „Zapisz jako” (m=save); wynik oddaje do Pick */
public class PickActivity extends Activity {
  String m = "img";

  @Override protected void onCreate(Bundle s) {
    super.onCreate(s);
    Intent in = getIntent();
    String x = in == null ? null : in.getStringExtra("m");
    if (x != null) m = x;
    if (s != null) return;
    try { startActivityForResult(intent(true), 7); }
    catch (Throwable t) {
      try { startActivityForResult(intent(false), 7); }
      catch (Throwable t2) { Pick.st = 3; end(); }
    }
  }

  Intent intent(boolean best) {
    Intent i;
    if (m.equals("save")) {
      i = new Intent(Intent.ACTION_CREATE_DOCUMENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(Pick.outMime == null ? "application/octet-stream" : Pick.outMime);
      i.putExtra(Intent.EXTRA_TITLE, Pick.outName == null ? "slovo.json" : Pick.outName);
    } else if (m.equals("open")) {
      i = new Intent(best ? Intent.ACTION_OPEN_DOCUMENT : Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
    } else if (best && Build.VERSION.SDK_INT >= 33) i = new Intent("android.provider.action.PICK_IMAGES");
    else { i = new Intent(Intent.ACTION_GET_CONTENT); i.setType("image/*"); if (best) i.addCategory(Intent.CATEGORY_OPENABLE); }
    return i;
  }

  void end() { finish(); overridePendingTransition(0, 0); }

  @Override protected void onActivityResult(int rq, int rc, Intent d) {
    Uri u = (rc == RESULT_OK && d != null) ? d.getData() : null;
    if (u == null) { Pick.st = 3; end(); return; }
    try {
      if (m.equals("save")) {
        OutputStream o = getContentResolver().openOutputStream(u);
        o.write(Pick.outBytes == null ? new byte[0] : Pick.outBytes);
        o.close();
        Pick.outBytes = null; Pick.res = "ok"; Pick.st = 2;
      } else {
        InputStream in = getContentResolver().openInputStream(u);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[65536]; int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        final byte[] b = bo.toByteArray();
        if (m.equals("open")) { Pick.res = new String(b, "UTF-8"); Pick.st = 2; }
        else new Thread(new Runnable() { public void run() { Pick.process(b); } }).start();
      }
    } catch (Throwable t) { Pick.st = 3; }
    end();
  }
}
