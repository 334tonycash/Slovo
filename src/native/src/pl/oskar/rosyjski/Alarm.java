package pl.oskar.rosyjski;

import android.content.*;

public class Alarm extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String a = i == null ? null : i.getAction();
    if (Notif.ACT.equals(a)) Notif.fire(c, i.getLongExtra("t", 0));
    else Notif.schedule(c);
  }
}
