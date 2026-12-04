package pl.oskar.rosyjski;

import android.app.Activity;
import android.view.*;
import android.webkit.JavascriptInterface;

/* 8.5 – częstotliwość odświeżania ekranu: najwyższa, jaką ma ekran (np. 144 Hz), albo 60 Hz dla oszczędzania baterii */
public class Hz {
  final Activity a;
  public Hz(Activity a) { this.a = a; }

  static Display disp(Activity a) { return a.getWindowManager().getDefaultDisplay(); }

  static Display.Mode pick(Display d, boolean max) {
    Display.Mode cur = d.getMode(), best = null;
    for (Display.Mode m : d.getSupportedModes()) {
      if (m.getPhysicalWidth() != cur.getPhysicalWidth() || m.getPhysicalHeight() != cur.getPhysicalHeight()) continue;
      if (best == null) { best = m; continue; }
      if (max ? m.getRefreshRate() > best.getRefreshRate()
              : Math.abs(m.getRefreshRate() - 60f) < Math.abs(best.getRefreshRate() - 60f)) best = m;
    }
    return best == null ? cur : best;
  }

  @JavascriptInterface public void set(final boolean max) {
    a.runOnUiThread(new Runnable() { public void run() {
      try {
        Display.Mode m = pick(disp(a), max);
        Window w = a.getWindow();
        WindowManager.LayoutParams lp = w.getAttributes();
        lp.preferredDisplayModeId = m.getModeId();
        lp.preferredRefreshRate = m.getRefreshRate();
        w.setAttributes(lp);
      } catch (Throwable t) {}
    }});
  }
  /* najwyższa częstotliwość ekranu w obecnej rozdzielczości */
  @JavascriptInterface public int max() { try { return Math.round(pick(disp(a), true).getRefreshRate()); } catch (Throwable t) { return 60; } }
  /* częstotliwość w tej chwili */
  @JavascriptInterface public int now() { try { return Math.round(disp(a).getRefreshRate()); } catch (Throwable t) { return 60; } }
}
