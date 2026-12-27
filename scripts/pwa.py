"""Generate a manifest, PNG icons and a versioned, allowlisted service worker."""
import hashlib
import json
import struct
import zlib

GENERATED = ("manifest.webmanifest", "icon-192.png", "icon-512.png", "sw.js")
REGISTRATION = "pwa-register.mjs"

def png(size):
    # High-contrast journal icon, with artwork inside the maskable safe area.
    def pixel(x, y):
        u, v = x / size, y / size
        if .29 <= u <= .71 and .25 <= v <= .75:
            if .35 <= u <= .65 and any(abs(v-line)<.018 for line in (.39,.50,.61)):
                return bytes((22,78,99))
            return bytes((240,249,255))
        return bytes((22,78,99))
    raw = b"".join(b"\x00" + b"".join(pixel(x,y) for x in range(size)) for y in range(size))
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data)&0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB",size,size,8,2,0,0,0))
            + chunk(b"IDAT",zlib.compress(raw)) + chunk(b"IEND",b""))

def generate(output, assets):
    manifest = {
        "id": "./mental-state-journal", "name": "Mental State — Local Journal", "short_name": "Mental State",
        "start_url": "./", "scope": "./", "display": "standalone",
        "theme_color": "#164e63", "background_color": "#f1f5f9",
        "icons": [{"src": f"icon-{size}.png", "sizes": f"{size}x{size}", "type":"image/png", "purpose":"any maskable"} for size in (192,512)],
    }
    (output / "manifest.webmanifest").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
    for size in (192,512):
        (output / f"icon-{size}.png").write_bytes(png(size))
    names = sorted(set(assets) | set(GENERATED) - {"sw.js"})
    digest = hashlib.sha256()
    for name in names:
        digest.update(name.encode())
        digest.update((output / name).read_bytes())
    # Include worker logic in the revision so logic-only changes get their own cache.
    digest.update(WORKER.encode())
    worker = WORKER.replace("__VERSION__",digest.hexdigest()[:20]).replace("__ASSETS__",json.dumps(names))
    (output / "sw.js").write_text(worker,encoding="utf-8")

WORKER = """'use strict';
const PREFIX = 'mental-state-offline:' + self.registration.scope + ':';
const CACHE = PREFIX + '__VERSION__';
const INDEX = new URL('index.html', self.registration.scope).href;
const ROOT = new URL(self.registration.scope).href;
const ASSETS = new Set(__ASSETS__.map(name => new URL(name, ROOT).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...ASSETS].map(url => new Request(url,{cache:'reload',credentials:'omit'})));
  })());
  // Do not skipWaiting: an open old client must retain its complete version.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const key of await caches.keys()) if(key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(url.origin!==new URL(ROOT).origin || url.search) return;
  url.hash='';
  const key=url.href===ROOT?INDEX:url.href;
  if(!ASSETS.has(key)) return; // Never intercept account routes, APIs or arbitrary files.
  event.respondWith((async()=>{
    const cached=await (await caches.open(CACHE)).match(key);
    return cached || new Response('Offline app files unavailable. Go online and reload.',{status:503});
  })());
});
"""
