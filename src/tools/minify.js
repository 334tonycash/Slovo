// 8.13 – zmniejszanie plików przy budowaniu (źródła w www/ zostają bez zmian).
// Użycie: node tools/minify.js <katalog>  – minifikuje wszystkie *.js (rekurencyjnie) i <style> w index.html
const fs=require('fs'),path=require('path');
const {minify}=require(require('path').resolve(process.env.TOOLS||require('path').resolve(__dirname,'../.tools'),'node_modules/terser'));
const dir=process.argv[2];if(!dir)throw new Error("podaj katalog");
const files=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);const st=fs.statSync(p);if(st.isDirectory())walk(p);else if(f.endsWith('.js')&&f!=='sw.js')files.push(p)}})(dir);
(async()=>{let before=0,after=0;
for(const f of files){const src=fs.readFileSync(f,'utf8');before+=Buffer.byteLength(src);
  const r=await minify(src,{compress:{passes:2},mangle:true,format:{comments:false,ascii_only:false},ecma:2020});
  if(!r.code)throw new Error("terser: "+f);const out=Buffer.byteLength(r.code)<Buffer.byteLength(src)?r.code:src;fs.writeFileSync(f,out);after+=Buffer.byteLength(out)}
const ix=path.join(dir,'index.html');if(fs.existsSync(ix)){let h=fs.readFileSync(ix,'utf8');before+=Buffer.byteLength(h);
  h=h.replace(/<style>([\s\S]*?)<\/style>/,(m,css)=>'<style>'+css.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.trim()).filter(Boolean).join('')+'</style>');
  fs.writeFileSync(ix,h);after+=Buffer.byteLength(h)}
console.log(`minify: ${files.length} plików JS + index.html: ${(before/1024).toFixed(0)} KB → ${(after/1024).toFixed(0)} KB`)})().catch(e=>{console.error(e);process.exit(1)});
