package android.app;
import android.content.*;
public class Activity extends Context{
 public static final int RESULT_OK=-1;
 public Intent getIntent(){return null;}
 public final void runOnUiThread(Runnable r){}
 public final void requestPermissions(String[] p,int c){}
 public boolean shouldShowRequestPermissionRationale(String p){return false;}
 protected void onCreate(android.os.Bundle b){}
 protected void onActivityResult(int a,int b,Intent d){}
 public void startActivityForResult(Intent i,int c){}
 public void finish(){}
 public void overridePendingTransition(int a,int b){}
 public ContentResolver getContentResolver(){return null;}
 public android.view.Window getWindow(){return null;}
 public android.view.WindowManager getWindowManager(){return null;}
 public SharedPreferences getSharedPreferences(String n,int m){return null;}
 public Object getSystemService(String n){return null;}
 public String getPackageName(){return null;}
 public android.content.res.Resources getResources(){return null;}
 public void startActivity(Intent i){}
 public Context getApplicationContext(){return null;}
}
