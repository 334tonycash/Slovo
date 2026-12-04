package android.app;
public class AlarmManager{public static final int RTC_WAKEUP=0;
 public void setExactAndAllowWhileIdle(int t,long a,PendingIntent p){}
 public void setAndAllowWhileIdle(int t,long a,PendingIntent p){}
 public void setWindow(int t,long a,long w,PendingIntent p){}
 public boolean canScheduleExactAlarms(){return true;}
 public void cancel(PendingIntent p){}}
