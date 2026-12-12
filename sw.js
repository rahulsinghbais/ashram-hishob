// आश्रम हिशोब नमुना: opens without internet after the first visit.
const CACHE = "ashram-hishob-v1";
const FILES = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
// Keep the Marathi fonts too. If they cannot be fetched, the phone's own font is used.
const fonts = async c => {
  const html = await (await c.match("./")).text();
  const css = html.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0].replace(/&amp;/g, "&");
  const r = await fetch(css);
  await c.put(css, r.clone());
  const blocks = (await r.text()).split("/*").filter(b => /^ (devanagari|latin) \*/.test(b));
  await Promise.all([...new Set(blocks.join().match(/https:\/\/fonts\.gstatic\.com[^)]+/g))].map(u => c.add(u)));
};
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => fonts(c).catch(() => {}))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  // Only this app's old caches: other apps may share this address.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ashram-hishob-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
const stored = q => caches.open(CACHE).then(c => c.match(q, { ignoreVary: true }));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith("http")) return;
  if (e.request.url.includes("//fonts.")) { e.respondWith(stored(e.request).then(r => r || fetch(e.request))); return; }
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => stored(e.request).then(r => r || (e.request.mode === "navigate" ? stored("./") : Response.error()))));
});
