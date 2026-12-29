/* Offline-Speicher: Die Seite wird beim ersten Besuch gespeichert und funktioniert danach auch ohne Internet.
   Mit Internet wird zuerst die neuste Version geholt; bei langsamem Netz startet nach 2 Sekunden die gespeicherte. */
const CACHE = "pflanzen-v113";
/* Internet-Fotos für unterwegs (Knopf «Fotos für unterwegs»): bleiben bei neuen Versionen erhalten */
const FOTO = "pk-fotos";
/* Lern-Erinnerung: die Seite legt hier ab, wie viele Pflanzen an welchem Tag wieder dran sind (bleibt auf dem Gerät) */
const ERIN = "pk-erinnerung";

const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.ico", "./favicon.svg", "./favicon-192.png", "./katalog.json", "./kulturfotos.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTO && k !== ERIN).map(k => caches.delete(k))))); self.clients.claim(); });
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
  /* nur beim Öffnen der Seite selber darf die Startseite einspringen; ein Bild oder Programm, das noch fehlt, wartet auf das Netz */
  const gespeichert = () => caches.match(e.request).then(m => m || (e.request.mode === "navigate" ? caches.match("./index.html") : undefined));
  e.waitUntil(netz.catch(() => {}));
  e.respondWith(new Promise(fertig => {
    let da = false;
    const geben = r => { if (!da && r) { da = true; fertig(r); } };
    const uhr = setTimeout(() => gespeichert().then(geben), 2000);
    netz.then(r => { clearTimeout(uhr); geben(r); })
      .catch(() => { clearTimeout(uhr); gespeichert().then(m => { if (!da) { da = true; fertig(m || Response.error()); } }); });
  }));
});
/* Lern-Erinnerung: der Server schickt eine leere Nachricht, den Text schreibt das Gerät selber */
async function erinnerung() {
  let o = {}; try { const r = await (await caches.open(ERIN)).match("./erinnerung.json"); if (r) o = await r.json(); } catch (e) {}
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const d = new Date(), tag = iso(d), gestern = iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const F = o && o.dran && typeof o.dran === "object" ? o.dran : {}, letzt = Object.keys(F).sort().filter(k => k <= tag).pop(), n = Math.max(0, Math.floor(+F[letzt]) || 0);
  const pfl = n === 1 ? "1 Pflanze ist" : n + " Pflanzen sind";
  /* Serie: gestern gelernt, heute noch nicht. Dann steht zuerst, was auf dem Spiel steht. */
  const serie = o && o.serie && o.serie.bis === gestern ? Math.floor(+o.serie.n) || 0 : 0;
  const text = o.geuebt === tag ? (n ? `Heute hast du schon geübt. ${pfl} noch zum Auffrischen dran.` : "Heute hast du schon geübt. Es ist nichts mehr dran.")
    : serie > 1 ? `Du hast ${serie} Tage am Stück gelernt. Üb heute kurz, dann geht die Serie weiter.${n ? ` ${pfl} wieder dran.` : ""}`
    : n ? `${pfl} heute wieder dran.` : "Fünf Minuten üben reichen schon.";
  return self.registration.showNotification("Pflanzen lernen", { body: text, icon: "./icon-192.png", badge: "./icon-192.png", tag: "lernen", lang: "de-CH" });
}
self.addEventListener("push", e => e.waitUntil(erinnerung()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(L => {
    const c = L.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ auffrischen: 1 }); return c.focus(); }
    return self.clients.openWindow("./#auffrischen");
  }));
});
