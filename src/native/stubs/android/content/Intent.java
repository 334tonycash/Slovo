package android.content;
public class Intent{
 public static final int FLAG_ACTIVITY_NEW_TASK=0x10000000,FLAG_ACTIVITY_CLEAR_TASK=0x8000,FLAG_ACTIVITY_NO_ANIMATION=0x10000;
 public static final String ACTION_GET_CONTENT="android.intent.action.GET_CONTENT",CATEGORY_OPENABLE="android.intent.category.OPENABLE";
 public static final String ACTION_OPEN_DOCUMENT="android.intent.action.OPEN_DOCUMENT",ACTION_CREATE_DOCUMENT="android.intent.action.CREATE_DOCUMENT",EXTRA_TITLE="android.intent.extra.TITLE";
 public Intent setType(String t){return this;}
 public Intent addCategory(String c){return this;}
 public android.net.Uri getData(){return null;}
 public static final String ACTION_VIEW="android.intent.action.VIEW";
 public Intent(String a,android.net.Uri u){}
 public Intent(){} public Intent(String a){} public Intent(Context c,Class<?> k){}
 public String getAction(){return null;}
 public Intent setAction(String a){return this;}
 public Intent putExtra(String k,String v){return this;}
 public Intent putExtra(String k,long v){return this;}
 public String getStringExtra(String k){return null;}
 public long getLongExtra(String k,long d){return 0;}
 public Intent addFlags(int f){return this;}
}
