/* Offline-Speicher: Die Seite wird beim ersten Besuch gespeichert und funktioniert danach auch ohne Internet.
   Mit Internet wird zuerst die neuste Version geholt; bei langsamem Netz startet nach 2 Sekunden die gespeicherte. */
const CACHE = "pflanzen-v104";
/* Internet-Fotos für unterwegs (Knopf «Fotos für unterwegs»): bleiben bei neuen Versionen erhalten */
const FOTO = "pk-fotos";

const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.ico", "./favicon.svg", "./favicon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTO).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  /* KI-Übersicht und KI-Antworten (/api/) nie im Offline-Speicher ablegen: immer frisch vom Server */
  if (new URL(e.request.url).origin === location.origin && new URL(e.request.url).pathname.startsWith("/api/")) return;
  /* Lerndokus sind privat (nur mit Anmeldung): nie im Offline-Speicher ablegen */
  if (new URL(e.request.url).origin === location.origin && /^\/pflanzenwerk\/(liste\.json$|[^/]+\/)/.test(new URL(e.request.url).pathname)) return;
  if (new URL(e.request.url).origin !== location.origin) {
    /* Fotos von anderen Seiten: zuerst die gespeicherte Kopie (für unterwegs), sonst normal laden */
    if (e.request.destination !== "image") return;
    e.respondWith(caches.open(FOTO).then(c => c.match(e.request.url, { ignoreVary: true })).then(m => m || fetch(e.request)).catch(() => fetch(e.request)));
    return;
  }
  /* Zuerst die neuste Version vom Netz. Dauert das länger als 2 Sekunden (schlechtes Netz, z. B. im Gewächshaus),
     startet sofort die gespeicherte Version; die neue wird im Hintergrund gespeichert und kommt beim nächsten Öffnen. */
  const netz = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  const gespeichert = () => caches.match(e.request).then(m => m || caches.match("./index.html"));
  e.waitUntil(netz.catch(() => {}));
  e.respondWith(new Promise(fertig => {
    let da = false;
    const geben = r => { if (!da && r) { da = true; fertig(r); } };
    const uhr = setTimeout(() => gespeichert().then(geben), 2000);
    netz.then(r => { clearTimeout(uhr); geben(r); })
      .catch(() => { clearTimeout(uhr); gespeichert().then(m => { if (!da) { da = true; fertig(m || Response.error()); } }); });
  }));
});
