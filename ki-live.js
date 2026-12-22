/* KI-Übersicht live: holt die Seite jede Minute neu (nur wenn sie sichtbar ist) und tauscht die Teile mit data-live aus.
   Dazwischen zählen Uhrzeiten und Countdowns jede Sekunde mit. Ohne dieses Skript bleibt die Seite einfach stehend. */
(() => {
  const TAKT = 60000;
  let an = true, zuletzt = Date.now(), naechst = Date.now() + TAKT, laeuft = false, fehler = false;
  const dauer = ms => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + " s";
    const m = Math.floor(s / 60);
    if (m < 60) return m + " Min." + (m < 10 && s % 60 ? " " + (s % 60) + " s" : "");
    const h = Math.floor(m / 60);
    if (h >= 36) { const d = Math.round(h / 24); return d + (d === 1 ? " Tag" : " Tagen"); }
    return h + " Std." + (m % 60 ? " " + (m % 60) + " Min." : "");
  };
  function ticken() {
    const n = Date.now();
    document.querySelectorAll("[data-bis]").forEach(el => {
      const t = +el.dataset.bis; if (!t) return;
      if (!el.dataset.orig) { el.dataset.orig = el.textContent; el.title = el.textContent; }
      el.textContent = t > n ? "in " + dauer(t - n) : "jetzt";
    });
    const s = document.querySelector("#live [data-seit]");
    if (s) s.textContent = n - zuletzt < 5000 ? "gerade eben" : "vor " + dauer(n - zuletzt);
    const w = document.getElementById("liveNaechst");
    if (w) w.textContent = !an ? "angehalten" : fehler ? "keine Verbindung, neuer Versuch in " + dauer(naechst - n) : laeuft ? "lädt …" : "neu in " + dauer(naechst - n);
  }
  function binden() {
    const live = document.getElementById("live"), k = document.getElementById("liveKnopf");
    if (live) { live.classList.toggle("live-aus", !an); live.classList.toggle("live-fehler", fehler); }
    if (!k) return;
    k.hidden = false; k.setAttribute("aria-pressed", String(!an)); k.textContent = an ? "Anhalten" : "Weiter";
    k.onclick = () => { an = !an; if (an) { naechst = Date.now(); holen(); } binden(); ticken(); };
  }
  async function holen() {
    if (laeuft || !an || document.hidden) return;
    laeuft = true; ticken();
    try {
      const r = await fetch(location.pathname + location.search, { headers: { accept: "text/html" }, cache: "no-store", credentials: "same-origin" });
      if (!r.ok) throw new Error(String(r.status));
      const doc = new DOMParser().parseFromString(await r.text(), "text/html");
      const alt = {};
      document.querySelectorAll("#live [data-k]").forEach(e => { const w = e.querySelector(".kpi-w"); if (w) alt[e.dataset.k] = w.textContent; });
      /* aufgeklappte Teile bleiben offen, der Fokus auf einem Knopf oder Link bleibt, wo er ist */
      const offen = [...document.querySelectorAll("[data-live] details[open][id]")].map(d => d.id), fokus = document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-live]") ? document.activeElement : null;
      const fokusWeg = fokus && (fokus.id ? "#" + CSS.escape(fokus.id) : fokus.tagName === "SUMMARY" && fokus.parentNode.id ? "#" + CSS.escape(fokus.parentNode.id) + ">summary" : fokus.getAttribute("href") ? 'a[href="' + CSS.escape(fokus.getAttribute("href")) + '"]' : "");
      document.querySelectorAll("[data-live]").forEach(el => { const neu = el.id && doc.getElementById(el.id); if (neu) el.replaceWith(document.importNode(neu, true)); });
      offen.forEach(id => { const d = document.getElementById(id); if (d) d.open = true; });
      if (fokusWeg) { const f = document.querySelector("[data-live] " + fokusWeg); if (f) f.focus({ preventScroll: true }); }
      document.querySelectorAll("#live [data-k]").forEach(e => {
        const w = e.querySelector(".kpi-w");
        if (w && alt[e.dataset.k] != null && alt[e.dataset.k] !== w.textContent) { e.classList.add("neu"); setTimeout(() => e.classList.remove("neu"), 2600); }
      });
      zuletzt = Date.now(); fehler = false;
    } catch (e) { fehler = true; }
    finally { laeuft = false; naechst = Date.now() + TAKT; binden(); ticken(); }
  }
  /* Sprung zu einem zugeklappten Teil («Die KIs», «Mehr Zahlen» …): aufklappen */
  function aufklappen() {
    let el = null; try { el = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) {}
    if (!el) return;
    let zu = false; for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) if (!d.open) { d.open = true; zu = true; }
    if (zu) el.scrollIntoView();
  }
  addEventListener("hashchange", aufklappen);
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) setTimeout(aufklappen, 0); });
  aufklappen();
  setInterval(() => { ticken(); if (an && !laeuft && Date.now() >= naechst) holen(); }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && an && Date.now() >= naechst - TAKT / 2) holen(); });
  binden(); ticken();
})();
