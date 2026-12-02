/* Offline-Speicher: Die Seite wird beim ersten Besuch gespeichert und funktioniert danach auch ohne Internet.
   Mit Internet wird immer zuerst die neuste Version geholt, damit Änderungen sofort ankommen. */
const CACHE = "pflanzen-v73";
/* Internet-Fotos für unterwegs (Knopf «Fotos für unterwegs»): bleiben bei neuen Versionen erhalten */
const FOTO = "pk-fotos";

const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.ico", "./favicon.svg", "./favicon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTO).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  /* KI-Übersicht und KI-Antworten (/api/) nie im Offline-Speicher ablegen: immer frisch vom Server */
  if (new URL(e.request.url).origin === location.origin && new URL(e.request.url).pathname.startsWith("/api/")) return;
  /* Lerndokus als Word/PDF nicht im Offline-Speicher ablegen (gross, werden nur ab und zu heruntergeladen) */
  if (new URL(e.request.url).origin === location.origin && /^\/pflanzenwerk\/.*\.(docx|pdf)$/.test(new URL(e.request.url).pathname)) return;
  if (new URL(e.request.url).origin !== location.origin) {
    /* Fotos von anderen Seiten: zuerst die gespeicherte Kopie (für unterwegs), sonst normal laden */
    if (e.request.destination !== "image") return;
    e.respondWith(caches.open(FOTO).then(c => c.match(e.request.url, { ignoreVary: true })).then(m => m || fetch(e.request)).catch(() => fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && new URL(e.request.url).origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match("./index.html")))
  );
});
