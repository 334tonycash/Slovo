package android.content;
public abstract class Context{
 public static final String ALARM_SERVICE="alarm",NOTIFICATION_SERVICE="notification";
 public abstract SharedPreferences getSharedPreferences(String n,int m);
 public abstract Object getSystemService(String n);
 public abstract String getPackageName();
 public abstract android.content.res.Resources getResources();
 public abstract void startActivity(Intent i);
 public abstract Context getApplicationContext();
 public int checkSelfPermission(String p){return 0;}
}
