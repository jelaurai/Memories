import { copyFileSync } from "node:fs";
copyFileSync("LICENSE", "dist/LICENSE.txt");
import { readdirSync, writeFileSync } from "node:fs";
const assets = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => f.parentPath.slice(4) + "/" + f.name),
];
writeFileSync(
  "dist/sw.js",
  `
const name='memories-v1-${crypto.randomUUID()}'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(assets)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('memories-v1-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin===location.origin&&e.request.method==='GET')e.respondWith(caches.open(name).then(c=>c.match(e.request.mode==='navigate' && url.pathname!=='/galerie.html'?'/':e.request,{ignoreVary:true})).then(r=>r||fetch(e.request)))
})
`,
);
