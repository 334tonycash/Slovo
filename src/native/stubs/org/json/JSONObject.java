package org.json;
public class JSONObject{public JSONObject(){} public JSONObject(String s) throws JSONException{}
 public long optLong(String k){return 0;} public long optLong(String k,long d){return 0;} public String optString(String k){return null;} public String optString(String k,String d){return null;}
 public JSONObject put(String k,int v) throws JSONException{return this;} public JSONObject put(String k,Object v) throws JSONException{return this;}}
