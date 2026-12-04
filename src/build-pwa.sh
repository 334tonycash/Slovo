#!/bin/sh
# Składa wersję na GitHub Pages (płaska struktura – wszystkie pliki w katalogu głównym): build/Slovo-GitHub.zip
set -e
cd "$(dirname "$0")"
rm -rf build/pwa && mkdir -p build/pwa
cp www/*.js www/index.html build/pwa/
cp www/data/* www/topics/* www/fonts/* build/pwa/
for f in www/audio/kultura/*.mp3; do cp "$f" "build/pwa/audio-$(basename "$f")"; done
cp pwa/icons/* build/pwa/
cp pwa/legal/*.html build/pwa/
for f in www/bg/*.webp; do cp "$f" "build/pwa/bg-$(basename "$f")"; done
python3 - <<'PY'
import os,json,hashlib,re
root="build/pwa"
p=os.path.join(root,"index.html");s=open(p).read()
s=re.sub(r'(src|href)="(data|topics)/',r'\1="',s);s=s.replace("url(fonts/","url(")
head="""<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Slovo">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" href="icon-192.png">
"""
s=s.replace("</head>",head+"</head>",1)
s=s.replace("<script>Rosyjski.start();</script>",'<script>Rosyjski.start();if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{r.update();document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update()})}).catch(()=>{});</script>',1)
assert 'serviceWorker' in s and 'manifest' in s and 'src="topics/' not in s
open(p,"w").write(s)
a=os.path.join(root,"app.js");t=open(a).read();assert 'const BG_DIR="bg/"' in t;open(a,"w").write(t.replace('const BG_DIR="bg/"','const BG_DIR="bg-"'))
k=os.path.join(root,"kultura.js");t=open(k).read();t=re.sub(r'audio/kultura/','audio-',t);open(k,"w").write(t)
man={"name":"Slovo – rosyjski","short_name":"Slovo","lang":"pl","start_url":"./index.html","scope":"./","display":"standalone","orientation":"any",
 "background_color":"#0A0D18","theme_color":"#0A0D18",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
json.dump(man,open(os.path.join(root,"manifest.webmanifest"),"w"),ensure_ascii=False,indent=1)
PY
node tools/minify.js build/pwa
python3 - <<'PY'
import os,json,hashlib
root="build/pwa"
files=sorted(f for f in os.listdir(root) if f!="sw.js" and not f.endswith(".txt"))
h=hashlib.sha1("".join(files).encode()+b"".join(open(os.path.join(root,f),"rb").read() for f in files)).hexdigest()[:10]
sw=open("pwa/sw.tpl").read().replace("%HASH%",h).replace("%FILES%",json.dumps(["./"]+files,ensure_ascii=False))
open(os.path.join(root,"sw.js"),"w").write(sw)
print(len(files),"plików, cache",h)
PY
(cd build/pwa && rm -f ../Slovo-GitHub.zip && zip -qr ../Slovo-GitHub.zip .)
echo "Gotowe: build/Slovo-GitHub.zip"
