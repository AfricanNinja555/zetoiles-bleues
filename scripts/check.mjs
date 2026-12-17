import {readFileSync, existsSync} from "node:fs";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {runInNewContext} from "node:vm";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const check=p=>{if(!existsSync(resolve(root,p)))throw new Error("Fichier absent : "+p);};
const worlds=runInNewContext(read("worlds.js")+"\nworlds");
if(worlds.length!==6||new Set(worlds.map(w=>w.id)).size!==6)throw new Error("Six univers uniques sont attendus.");
for(const w of worlds){check(w.poster);check(w.video);}
for(const p of ["index.html","style.css","app.js","assets/ciel-2x.webp","fonts/Manrope_400Regular.ttf","fonts/Manrope_700Bold.ttf"])check(p);
for(const [file,pattern] of [["index.html",/(?:src|href)="([^"]+)"/g],["style.css",/url\("([^"]+)"\)/g]]){
  for(const [,p] of read(file).matchAll(pattern))if(!p.startsWith("#")&&!p.includes("://"))check(p.split(/[?#]/)[0]);
}
new Function(read("app.js"));
console.log("Site vérifié : six univers, médias et fichiers statiques présents.");

