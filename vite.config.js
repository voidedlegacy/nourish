import { defineConfig } from "vite";
import { readdirSync, writeFileSync } from "node:fs";
export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      onLog(level, log, handler) {
        if (log.code !== "MODULE_LEVEL_DIRECTIVE") handler(level, log);
      },
    },
  },
  plugins: [
    {
      name: "offline",
      apply: "build",
      closeBundle() {
        const files = [
          "./",
          ...readdirSync("dist", { recursive: true, withFileTypes: true })
            .filter((f) => f.isFile() && f.name !== "sw.js")
            .map(
              (f) =>
                "." +
                f.parentPath.split("/dist").at(-1).replace(/^dist/, "") +
                "/" +
                f.name,
            ),
        ];
        writeFileSync(
          "dist/sw.js",
          `
 const key='nourish-${Date.now()}'
 self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting())))
 self.addEventListener('activate',e=>e.waitUntil(Promise.all([clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nourish-')&&k!==key).map(k=>caches.delete(k))))])))
 self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin&&e.request.method==='GET')e.respondWith(caches.open(key).then(async c=>(await c.match(e.request,{ignoreSearch:true,ignoreVary:true}))||fetch(e.request)))
 })`,
        );
      },
    },
  ],
});
