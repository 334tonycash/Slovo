package android.graphics;
public class Bitmap{public enum CompressFormat{JPEG,PNG,WEBP}
 public int getWidth(){return 0;} public int getHeight(){return 0;} public void recycle(){}
 public boolean compress(CompressFormat f,int q,java.io.OutputStream o){return false;}
 public static Bitmap createBitmap(Bitmap s,int x,int y,int w,int h,Matrix m,boolean f){return null;}
 public static Bitmap createScaledBitmap(Bitmap s,int w,int h,boolean f){return null;}}
