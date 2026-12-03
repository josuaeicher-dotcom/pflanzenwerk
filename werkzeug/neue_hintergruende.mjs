// Schreibt 20 weitere Hintergründe (Nr. 31–50) als SVG nach <repo>/hintergrund/. Gleicher Aufbau wie werkzeug/hintergruende.py.
// Aufruf: node werkzeug/neue_hintergruende.mjs <repo> [<repo2> ...]
import fs from "fs"; import path from "path"; import { pathToFileURL } from "url";

/* [id, Name, dunkel (1) oder hell (0), Grundfarbe] – so wie AHG in aussehen.js */
export const NEU = [
  ["bambus", "Bambushain", 1, "#0e1f14"], ["ginkgo", "Ginkgo im Herbst", 0, "#f7f0d8"],
  ["efeu", "Efeuwand", 1, "#102016"], ["mohn", "Mohnfeld", 0, "#f6efe4"],
  ["mondgarten", "Mondnacht im Garten", 1, "#0b1424"], ["blumenwiese", "Blumenwiese", 0, "#eef5e6"],
  ["pilze", "Pilze im Moos", 1, "#17140f"], ["eukalyptus", "Eukalyptus", 0, "#eef2ee"],
  ["tautropfen", "Tautropfen", 1, "#0d221d"], ["aquarell", "Aquarell-Blätter", 0, "#f8f6f1"],
  ["palmen", "Palmen im Abendrot", 1, "#2a1420"], ["gartenplan", "Gartenplan", 0, "#e9eef3"],
  ["hortensien", "Hortensien", 1, "#141a33"], ["samen", "Samen und Kerne", 0, "#f2ebe0"],
  ["eichenlaub", "Eichenlaub", 1, "#1d1a10"], ["weinberg", "Weinberg", 0, "#f3eedf"],
  ["sukkulenten", "Sukkulenten von oben", 1, "#0f2226"], ["birken", "Birkenwald", 0, "#eef0ec"],
  ["glockenblumen", "Glockenblumen", 1, "#16142a"], ["zitronen", "Zitronenzweig", 0, "#fbf6e4"]
];

/* ---------- Hilfen */
const R = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const f = n => String(Math.round(n * 10) / 10);
const DEFS = '<filter id="b1" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="20"/></filter><filter id="b2" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter><filter id="b3" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="45"/></filter>';
const svg = (body, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 860" preserveAspectRatio="xMidYMid slice"><defs>${DEFS}${extra}</defs>${body}</svg>`;
const grund = c => `<rect width="1280" height="860" fill="${c}"/>`;
const glow = (cx, cy, r, c, o = .6) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c}" opacity="${o}" filter="url(#b3)"/>`;
const pick = (r, a) => a[Math.floor(r() * a.length)];
const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
const bezW = (p, t) => { const a = bez(p, Math.max(0, t - .01)), b = bez(p, Math.min(1, t + .01)); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
const bezD = p => `M${f(p[0][0])} ${f(p[0][1])}C${p.slice(1).map(q => f(q[0]) + " " + f(q[1])).join(" ")}`;
/* Punkt nicht mitten auf der Seite (dort steht der Text): Ellipse in der Mitte meiden */
const rand = (x, y, k = 1) => ((x - 640) / 520) ** 2 + ((y - 430) / 330) ** 2 > k;
const blatt = (x, y, l, rot, c, o, ader = "rgba(255,255,255,.18)") => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})" opacity="${o}"><path d="M0 0Q${f(l * .5)} ${f(-l * .22)} ${f(l)} 0Q${f(l * .5)} ${f(l * .22)} 0 0Z" fill="${c}"/><path d="M${f(l * .05)} 0L${f(l * .92)} 0" stroke="${ader}" stroke-width="1.5"/></g>`;
const gras = (r, n, y0, hMin, hMax, farben, breit = [2, 5], o = .85) => { let s = ""; for (let i = 0; i < n; i++) { const x = r() * 1300 - 10, h = hMin + r() * (hMax - hMin), b = (r() - .5) * 120; s += `<path d="M${f(x)} ${y0}Q${f(x + b * .3)} ${f(y0 - h * .6)} ${f(x + b)} ${f(y0 - h)}" stroke="${pick(r, farben)}" stroke-width="${f(breit[0] + r() * (breit[1] - breit[0]))}" fill="none" stroke-linecap="round" opacity="${o}"/>`; } return s; };

/* ---------- 20 Hintergründe */
const BG = {
  bambus() {
    const r = R(31); let s = grund("#0e1f14") + glow(900, 200, 380, "#2f6b45", .55) + glow(200, 700, 300, "#1d4a30", .5);
    const halm = (x, w, c, o, bl) => { let g = `<g opacity="${o}"${bl ? ` filter="url(#b${bl})"` : ""}><rect x="${x}" y="-20" width="${w}" height="900" rx="${f(w / 2)}" fill="${c}"/>`;
      for (let y = 60 + r() * 80; y < 860; y += 150 + r() * 60) g += `<rect x="${x - 2}" y="${f(y)}" width="${w + 4}" height="6" rx="3" fill="#0a170f" opacity=".55"/><rect x="${f(x + w * .2)}" y="${f(y + 10)}" width="${f(w * .15)}" height="46" fill="#fff" opacity=".08"/>`;
      return g + "</g>"; };
    const H = [[60, 38, "#2d5e3a", .45, 2], [180, 26, "#3d7a4a", .8], [330, 44, "#356b42", .9], [470, 22, "#2a5534", .4, 2], [860, 30, "#3d7a4a", .85], [1000, 46, "#2f6740", .9], [1140, 28, "#2a5534", .55, 2], [1225, 36, "#356b42", .8]];
    H.forEach(h => s += halm(...h));
    const X = [180, 330, 860, 1000, 1225];
    for (let i = 0; i < 52; i++) { const x = X[i % 5] + 14, y = 30 + r() * 800, rechts = r() < .5; s += blatt(x, y, 90 + r() * 120, (rechts ? 1 : -1) * (12 + r() * 45) + (rechts ? 0 : 180), r() < .5 ? "#4f9a5e" : "#3b7d4b", f(.55 + r() * .4)); }
    return svg(s);
  },
  ginkgo() {
    const r = R(32); let s = grund("#f7f0d8") + glow(250, 150, 320, "#ffffff", .7) + glow(1100, 760, 300, "#f1d98a", .45);
    const fl = (x, y, k, rot, c, o) => { let v = ""; for (let i = -5; i <= 5; i++) { const a = (i / 5) * 58 * Math.PI / 180; v += `<path d="M0 -55L${f(Math.sin(a) * 118)} ${f(-55 - Math.cos(a) * 82)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.3"/>`; }
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k)})" opacity="${o}"><path d="M0 0L0 -55" stroke="#8a7a3a" stroke-width="3"/><path d="M-3 -55Q-70 -62 -84 -128Q-44 -172 -7 -150L0 -132L7 -150Q44 -172 84 -128Q70 -62 3 -55Z" fill="${c}"/>${v}</g>`; };
    for (let i = 0, n = 0; i < 400 && n < 34; i++) { const x = r() * 1280, y = r() * 860; if (!rand(x, y, .8)) continue; n++; s += fl(x, y, .55 + r() * .75, r() * 360, pick(r, ["#e3b23c", "#d9a12a", "#ecc552", "#a9b84a", "#c7c25a"]), f(.7 + r() * .25)); }
    return svg(s);
  },
  efeu() {
    const r = R(33); let s = grund("#102016") + glow(1000, 120, 360, "#24533a", .5) + glow(200, 760, 340, "#1c4530", .5);
    const V = [[[-40, 120], [260, 40], [380, 320], [620, -40]], [[1320, 80], [1040, 260], [1220, 520], [900, 900]], [[-40, 700], [240, 560], [420, 860], [700, 900]], [[1320, 760], [1100, 640], [980, 900], [760, 880]], [[300, -40], [180, 200], [-20, 260], [-40, 480]]];
    const EF = (() => { const P = [[-90, 46], [-55, 27], [-20, 40], [10, 26], [40, 30], [90, 20], [140, 30], [170, 26], [200, 40], [235, 27]]; return "M" + P.map(([w, l]) => f(Math.cos(w * Math.PI / 180) * l) + " " + f(Math.sin(w * Math.PI / 180) * l)).join("L") + "Z"; })();
    const ef = (k, rot, c) => `<g transform="rotate(${f(rot)}) scale(${f(k)})"><path d="${EF}" fill="${c}" stroke="${c}" stroke-width="16" stroke-linejoin="round"/><path d="M0 36L0 -40M0 0L34 -22M0 0L-34 -22M0 8L36 18M0 8L-36 18" stroke="#fff" stroke-opacity=".16" stroke-width="2"/></g>`;
    V.forEach(p => { s += `<path d="${bezD(p)}" stroke="#3a2e1c" stroke-width="5" fill="none" opacity=".8"/>`;
      for (let t = .03; t < 1; t += .055) { const [x, y] = bez(p, t), w = bezW(p, t), seite = (Math.round(t / .055) % 2 ? 1 : -1);
        s += `<g transform="translate(${f(x)} ${f(y)})" opacity="${f(.65 + r() * .35)}"><path d="M0 0L${f(Math.cos((w + 90 * seite) * Math.PI / 180) * 26)} ${f(Math.sin((w + 90 * seite) * Math.PI / 180) * 26)}" stroke="#3a2e1c" stroke-width="3"/><g transform="translate(${f(Math.cos((w + 90 * seite) * Math.PI / 180) * 50)} ${f(Math.sin((w + 90 * seite) * Math.PI / 180) * 50)})">${ef(.8 + r() * .6, w + 90 * seite + 90, pick(r, ["#2f6b3a", "#3f8048", "#24552e", "#4d8f52"]))}</g></g>`; } });
    return svg(s);
  },
  mohn() {
    const r = R(34); let s = grund("#f6efe4") + glow(980, 140, 340, "#ffd9a8", .6) + glow(200, 120, 260, "#ffffff", .7);
    s += gras(r, 140, 870, 90, 330, ["#8fa865", "#7a9455", "#a3b878", "#6e8a4c"], [2, 4], .75);
    const blume = (x, y, k, bl) => { const rot = r() * 360; let p = ""; for (let i = 0; i < 4; i++) { const a = (rot + i * 90) * Math.PI / 180; p += `<circle cx="${f(Math.cos(a) * 26)}" cy="${f(Math.sin(a) * 26)}" r="38" fill="${pick(r, ["#d9432f", "#e85a3c", "#c8372a"])}" opacity=".93"/>`; }
      let st = ""; for (let i = 0; i < 10; i++) { const a = i * 36 * Math.PI / 180; st += `<path d="M0 0L${f(Math.cos(a) * 15)} ${f(Math.sin(a) * 15)}" stroke="#5b3b4a" stroke-width="2"/>`; }
      return `<g${bl ? ' filter="url(#b2)"' : ""}><path d="M${f(x)} 880Q${f(x + (r() - .5) * 80)} ${f((880 + y) / 2)} ${f(x)} ${f(y)}" stroke="#6f8a4a" stroke-width="${f(3 * k)}" fill="none"/><g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${p}<circle r="13" fill="#2a1a1a"/>${st}<circle r="6" fill="#3d2a3a"/></g></g>`; };
    const B = [[90, 560, 1.5], [230, 650, 1.2], [60, 760, 1.1], [1150, 520, 1.6], [1010, 640, 1.25], [1220, 720, 1.1], [380, 720, .9], [880, 740, .95], [520, 560, .55, 1], [700, 540, .5, 1], [320, 520, .6, 1], [960, 500, .55, 1], [800, 610, .7], [140, 440, .8]];
    B.forEach(([x, y, k, bl]) => s += blume(x, y, k, bl));
    return svg(s);
  },
  mondgarten() {
    const r = R(35); let s = grund("#0b1424") + glow(1010, 190, 320, "#f3ecd2", .3) + `<circle cx="1010" cy="190" r="86" fill="#f3ecd2" opacity=".92"/><circle cx="985" cy="170" r="14" fill="#d9d0b0" opacity=".5"/><circle cx="1040" cy="215" r="20" fill="#d9d0b0" opacity=".4"/>`;
    for (let i = 0; i < 90; i++) { const x = r() * 1280, y = r() * 480; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(.8 + r() * 1.8)}" fill="#fff" opacity="${f(.25 + r() * .6)}"/>`; }
    s += gras(r, 170, 870, 60, 300, ["#060c16", "#0a1420", "#0d1a22"], [3, 7], 1);
    const lauch = (x, h, k) => { let d = ""; for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, l = 26 * k * Math.sqrt(r()); d += `<circle cx="${f(x + Math.cos(a) * l)}" cy="${f(860 - h + Math.sin(a) * l)}" r="${f(3.5 * k)}" fill="#0a121c"/>`; } return `<path d="M${f(x)} 870L${f(x)} ${f(860 - h)}" stroke="#0a121c" stroke-width="${f(3 * k)}"/>` + d; };
    [[120, 420, 1.3], [210, 330, 1], [1160, 380, 1.2], [1240, 300, .9], [80, 260, .8], [1080, 260, .8]].forEach(a => s += lauch(...a));
    for (let i = 0; i < 18; i++) { const x = r() * 1280, y = 520 + r() * 300; if (!rand(x, y)) continue; s += `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#e8f08a" opacity=".9"/><circle cx="${f(x)}" cy="${f(y)}" r="14" fill="#e8f08a" opacity=".35" filter="url(#b2)"/>`; }
    return svg(s);
  },
  blumenwiese() {
    const r = R(36); let s = grund("#eef5e6") + glow(640, 80, 420, "#d4e8f7", .7) + glow(1150, 200, 260, "#ffffff", .6);
    s += gras(r, 150, 870, 60, 360, ["#a7c78a", "#93b877", "#b8d39a", "#7fa868"], [2, 4], .7);
    const gaensebl = k => { let p = ""; for (let i = 0; i < 12; i++) p += `<ellipse cx="0" cy="${f(-11 * k)}" rx="${f(3.4 * k)}" ry="${f(9 * k)}" fill="#fff" transform="rotate(${i * 30})"/>`; return p + `<circle r="${f(5 * k)}" fill="#f2c230"/>`; };
    const korn = k => { let p = ""; for (let i = 0; i < 8; i++) p += `<path d="M0 0L${f(-3 * k)} ${f(-13 * k)}L0 ${f(-16 * k)}L${f(3 * k)} ${f(-13 * k)}Z" fill="#5b7fd6" transform="rotate(${i * 45})"/>`; return p + `<circle r="${f(3 * k)}" fill="#3a4f9a"/>`; };
    const hahnenf = k => { let p = ""; for (let i = 0; i < 5; i++) p += `<circle cx="0" cy="${f(-6 * k)}" r="${f(6 * k)}" fill="#f5d22e" transform="rotate(${i * 72})"/>`; return p + `<circle r="${f(3 * k)}" fill="#e0a81e"/>`; };
    const klee = k => `<circle r="${f(9 * k)}" fill="#d98ab4"/><circle r="${f(5 * k)}" fill="#e9b3cf"/>`;
    for (let i = 0; i < 120; i++) { const y = 560 + Math.pow(r(), .7) * 300, x = r() * 1280, k = .5 + (y - 560) / 300 * 1.1; if (!rand(x, y, .55)) continue;
      s += `<path d="M${f(x)} ${f(y)}L${f(x + (r() - .5) * 10)} 870" stroke="#7fa868" stroke-width="${f(1.2 * k)}"/><g transform="translate(${f(x)} ${f(y)})">${[gaensebl, korn, hahnenf, klee][Math.floor(r() * 4)](k)}</g>`; }
    return svg(s);
  },
  pilze() {
    const r = R(37); let s = grund("#17140f") + glow(320, 660, 340, "#6b5a2e", .45) + glow(1050, 160, 300, "#2c3a20", .5);
    for (let i = 0; i < 520; i++) { const x = r() * 1280, y = 690 + r() * 180; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + r() * 7)}" fill="${pick(r, ["#3d5a24", "#4f6f2c", "#2f4a1c", "#5e7f34"])}" opacity="${f(.5 + r() * .5)}"/>`; }
    const pilz = (x, y, k, hut, punkte, bl) => { let d = ""; if (punkte) for (let i = 0; i < 6; i++) d += `<circle cx="${f(-48 + i * 19)}" cy="${f(-128 + Math.abs(i - 2.5) * 6 - (i % 2) * 14)}" r="${f(4 + r() * 4)}" fill="#f4ecd8"/>`;
      return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})"${bl ? ' filter="url(#b2)" opacity=".6"' : ""}><path d="M-14 0Q-20 -60 -10 -110L10 -110Q20 -60 14 0Z" fill="#e8dcc4"/><path d="M-12 -74Q0 -66 12 -74" stroke="#cbbd9f" stroke-width="5" fill="none"/><path d="M-72 -102Q0 -196 72 -102Q0 -90 -72 -102Z" fill="${hut}"/>${d}</g>`; };
    [[140, 790, 1.3, "#b8342a", 1], [250, 805, .8, "#b8342a", 1], [60, 800, .7, "#9a6a3a"], [1130, 790, 1.2, "#9a6a3a"], [1230, 810, .8, "#a8793f"], [1030, 815, .6, "#b8342a", 1], [460, 760, .45, "#9a6a3a", 0, 1], [840, 770, .5, "#a8793f", 0, 1]].forEach(a => s += pilz(...a));
    for (let i = 0; i < 40; i++) { const x = r() * 1280, y = r() * 700; if (!rand(x, y)) continue; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + r() * 2)}" fill="#f3e6b0" opacity="${f(.2 + r() * .5)}"/>`; }
    return svg(s);
  },
  eukalyptus() {
    const r = R(38); let s = grund("#eef2ee") + glow(640, 430, 380, "#ffffff", .7) + glow(1150, 120, 260, "#dbe7e0", .7);
    const Z = [[[-30, 60], [220, 120], [300, 260], [520, 300]], [[-30, 520], [180, 470], [260, 640], [420, 900]], [[1310, 90], [1100, 160], [1040, 300], [800, 360]], [[1310, 600], [1120, 560], [1060, 740], [900, 900]], [[600, -30], [560, 90], [420, 110], [300, -20]]];
    Z.forEach(p => { s += `<path d="${bezD(p)}" stroke="#8a7f6a" stroke-width="4" fill="none" opacity=".75"/>`;
      for (let t = .05; t < 1; t += .07) { const [x, y] = bez(p, t), w = bezW(p, t); for (const seite of [-1, 1]) { const a = (w + 70 * seite) * Math.PI / 180, l = 34 + r() * 8;
        s += `<g transform="translate(${f(x + Math.cos(a) * l)} ${f(y + Math.sin(a) * l)})"><path d="M${f(-Math.cos(a) * l * .7)} ${f(-Math.sin(a) * l * .7)}L0 0" stroke="#8a9a8a" stroke-width="2"/><ellipse rx="${f(26 + r() * 10)}" ry="${f(22 + r() * 8)}" fill="${pick(r, ["#9bb5a6", "#86a596", "#b3c9bc", "#7d9b8c"])}" stroke="#6f8a7c" stroke-opacity=".5" stroke-width="1.5" opacity=".92"/></g>`; } } });
    return svg(s);
  },
  tautropfen() {
    const r = R(39); let s = grund("#0d221d") + glow(640, 430, 420, "#1f5244", .5);
    const ex = '<radialGradient id="dr" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".45" stop-color="#bfe8d8" stop-opacity=".18"/><stop offset="1" stop-color="#062019" stop-opacity=".55"/></radialGradient>';
    s += `<g filter="url(#b1)" opacity=".8"><path d="M-200 900C200 500 700 300 1480 -60L1480 300C900 560 500 760 300 960Z" fill="#2c7a58"/></g>`;
    s += `<path d="M-120 960C260 560 760 330 1420 -40" stroke="#4fae86" stroke-width="5" opacity=".35" fill="none"/>`;
    for (let i = 0; i < 16; i++) { const t = (i + .5) / 16, x = -120 + t * 1540, y = 960 - t * 1000; s += `<path d="M${f(x)} ${f(y)}q${f(80 + r() * 60)} ${f(30 + r() * 40)} ${f(220 + r() * 60)} ${f(140 + r() * 40)}" stroke="#4fae86" stroke-width="2" opacity=".22" fill="none"/>`; }
    for (let i = 0, n = 0; i < 300 && n < 46; i++) { const x = r() * 1280, y = r() * 860; if (!rand(x, y, .9)) continue; n++; const k = 5 + Math.pow(r(), 2.5) * 38;
      s += `<circle cx="${f(x + k * .25)}" cy="${f(y + k * .3)}" r="${f(k)}" fill="#04140f" opacity=".35" filter="url(#b2)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(k)}" fill="url(#dr)" stroke="#d8fff0" stroke-opacity=".25"/><ellipse cx="${f(x - k * .35)}" cy="${f(y - k * .4)}" rx="${f(k * .22)}" ry="${f(k * .14)}" fill="#fff" opacity=".75" transform="rotate(-30 ${f(x - k * .35)} ${f(y - k * .4)})"/>`; }
    return svg(s, ex);
  },
  aquarell() {
    const r = R(40); let s = grund("#f8f6f1");
    const F = ["#8fbf9f", "#6fa88a", "#a9cbb0", "#7fb3ad", "#c9d9a0", "#e6b8a2"];
    for (let i = 0, n = 0; i < 400 && n < 44; i++) { const x = r() * 1380 - 50, y = r() * 960 - 50; if (!rand(x, y, .75)) continue; n++; const l = 90 + r() * 220, rot = r() * 360, c = pick(r, F);
      s += `<g filter="url(#b2)">${blatt(x, y, l, rot, c, f(.25 + r() * .25), "rgba(255,255,255,0)")}</g>`;
      if (r() < .45) s += `<g transform="translate(${f(x + 8)} ${f(y - 6)}) rotate(${f(rot)})" opacity=".5"><path d="M0 0Q${f(l * .5)} ${f(-l * .22)} ${f(l)} 0Q${f(l * .5)} ${f(l * .22)} 0 0Z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M0 0L${f(l * .9)} 0" stroke="${c}" stroke-width="1"/></g>`; }
    for (let i = 0; i < 30; i++) { const x = r() * 1280, y = r() * 860; if (!rand(x, y)) continue; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + r() * 6)}" fill="${pick(r, F)}" opacity=".35"/>`; }
    return svg(s);
  },
  palmen() {
    const r = R(41);
    const ex = '<linearGradient id="hm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241433"/><stop offset=".45" stop-color="#7a3348"/><stop offset=".75" stop-color="#e8874a"/><stop offset="1" stop-color="#f6c66a"/></linearGradient>';
    let s = `<rect width="1280" height="860" fill="url(#hm)"/>` + glow(640, 640, 260, "#ffd27a", .8) + `<circle cx="640" cy="650" r="110" fill="#ffd98a" opacity=".85"/>`;
    for (let i = 0; i < 40; i++) s += `<circle cx="${f(r() * 1280)}" cy="${f(r() * 260)}" r="${f(.8 + r() * 1.4)}" fill="#fff" opacity="${f(.2 + r() * .5)}"/>`;
    s += `<path d="M0 760C220 720 420 750 640 735S1060 720 1280 750V860H0Z" fill="#1a0a14"/>`;
    const palme = (x, h, neig, k) => { const top = [x + neig, 860 - h]; let g = `<path d="M${x} 870Q${f(x + neig * .2)} ${f(860 - h * .5)} ${f(top[0])} ${f(top[1])}" stroke="#12070f" stroke-width="${f(20 * k)}" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < 9; i++) { const a = (-170 + i * 22 + (r() - .5) * 10) * Math.PI / 180, L = (150 + r() * 70) * k, ex2 = top[0] + Math.cos(a) * L, ey = top[1] + Math.sin(a) * L * .6 + L * .35;
        const cx = top[0] + Math.cos(a) * L * .55, cy = top[1] + Math.sin(a) * L * .55 - 20 * k; g += `<path d="M${f(top[0])} ${f(top[1])}Q${f(cx)} ${f(cy)} ${f(ex2)} ${f(ey)}" stroke="#12070f" stroke-width="${f(5 * k)}" fill="none"/>`;
        for (let t = .15; t < 1; t += .09) { const px = (1 - t) * (1 - t) * top[0] + 2 * (1 - t) * t * cx + t * t * ex2, py = (1 - t) * (1 - t) * top[1] + 2 * (1 - t) * t * cy + t * t * ey, l2 = (1 - t * .7) * 34 * k;
          g += `<path d="M${f(px)} ${f(py)}l${f(-l2 * .3)} ${f(l2)}M${f(px)} ${f(py)}l${f(l2 * .3)} ${f(l2)}" stroke="#12070f" stroke-width="${f(3 * k)}"/>`; } }
      return g; };
    s += palme(150, 640, 60, 1.15) + palme(300, 470, -40, .85) + palme(1120, 600, -70, 1.05) + palme(1000, 380, 30, .7);
    return svg(s, ex);
  },
  gartenplan() {
    const r = R(42); let s = grund("#e9eef3");
    for (let x = 0; x <= 1280; x += 40) s += `<path d="M${x} 0V860" stroke="${x % 200 ? "#d3dce6" : "#b8c6d4"}" stroke-width="1"/>`;
    for (let y = 0; y <= 860; y += 40) s += `<path d="M0 ${y}H1280" stroke="${y % 200 ? "#d3dce6" : "#b8c6d4"}" stroke-width="1"/>`;
    const L = "#4f6f8f";
    [[40, 40, 280, 160], [960, 60, 280, 120], [40, 640, 200, 180], [1000, 600, 240, 220]].forEach(([x, y, w, h]) => { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${L}" fill-opacity=".06" stroke="${L}" stroke-width="2"/>`;
      for (let yy = y + 30; yy < y + h - 10; yy += 30) for (let xx = x + 26; xx < x + w - 10; xx += 34) s += `<circle cx="${xx}" cy="${yy}" r="7" fill="none" stroke="${L}" stroke-opacity=".55" stroke-width="1.4"/>`; });
    [[420, 120, 70], [140, 380, 90], [1130, 380, 100], [840, 760, 60], [560, 790, 40]].forEach(([x, y, rr]) => s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${L}" fill-opacity=".05" stroke="${L}" stroke-width="1.8" stroke-dasharray="8 6"/><path d="M${x - 10} ${y}H${x + 10}M${x} ${y - 10}V${y + 10}" stroke="${L}" stroke-width="2"/>`);
    s += `<path d="M640 870C620 700 700 600 640 470S560 220 700 -10" stroke="${L}" stroke-width="2" fill="none"/><path d="M700 870C680 700 760 600 700 470S620 220 760 -10" stroke="${L}" stroke-width="2" fill="none" opacity=".9"/>`;
    for (let i = 0; i < 14; i++) { const x = 300 + r() * 120, y = 560 + r() * 200; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(10 + r() * 14)}" fill="#7fa868" fill-opacity=".18" stroke="#5f8a4c" stroke-width="1.3"/>`; }
    s += `<g transform="translate(1190 790)" stroke="${L}" stroke-width="2" fill="none"><circle r="34"/><path d="M0 -44L10 0L0 -8L-10 0Z" fill="${L}"/></g><path d="M40 600H240M40 592V608M240 592V608" stroke="${L}" stroke-width="2"/>`;
    return svg(s);
  },
  hortensien() {
    const r = R(43); let s = grund("#141a33") + glow(220, 220, 320, "#2f3f80", .55) + glow(1080, 680, 340, "#3a2f70", .5);
    const P = [["#6f8fd6", "#8aa6e8", "#5b78c4", "#a9bdf0"], ["#9b7ad0", "#b08fe0", "#7f62b8", "#c7b0ee"], ["#d68ab4", "#e6a6c8", "#b86b98", "#f0c4dc"]];
    const dolde = (cx, cy, R0, pal) => { let g = ""; for (let i = 0; i < 4; i++) { const a = r() * 6.28; g += blatt(cx + Math.cos(a) * R0 * .9, cy + Math.sin(a) * R0 * .9, R0 * 1.3, a * 180 / Math.PI, "#1f3a2a", .85, "rgba(255,255,255,.1)"); }
      for (let i = 0; i < Math.round(R0 * .3); i++) { const a = r() * 6.28, d = R0 * Math.sqrt(r()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, k = .7 + r() * .5, c = pick(r, pal), rot = r() * 90;
        g += `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k * 1.3)})" d="M0 0C-8 -6 -8 -16 0 -18C8 -16 8 -6 0 0C6 -8 16 -8 18 0C16 8 6 8 0 0C8 6 8 16 0 18C-8 16 -8 6 0 0C-6 8 -16 8 -18 0C-16 -8 -6 -8 0 0Z" fill="${c}"/>`; } return g; };
    [[110, 120, 150, P[0]], [1180, 110, 130, P[1]], [80, 760, 160, P[1]], [1170, 760, 170, P[0]], [1250, 430, 100, P[2]], [30, 440, 90, P[2]]].forEach(a => s += dolde(...a));
    return svg(s);
  },
  samen() {
    const r = R(44); let s = grund("#f2ebe0") + glow(640, 430, 420, "#fffaf0", .7);
    const sonne = () => `<ellipse rx="9" ry="20" fill="#3a3530"/><path d="M-4 -16V16M3 -17V17" stroke="#e8e1d2" stroke-width="1.6" opacity=".8"/>`;
    const kuerbis = () => `<path d="M0 -22Q16 -18 15 4Q12 22 0 24Q-12 22 -15 4Q-16 -18 0 -22Z" fill="#e8dcb5" stroke="#cdbd8f" stroke-width="2"/>`;
    const bohne = c => `<path d="M-20 -6Q-18 -16 -4 -14Q4 -8 12 -14Q24 -12 22 2Q18 14 0 12Q-20 12 -20 -6Z" fill="${c}"/><ellipse cx="-2" cy="-10" rx="4" ry="2" fill="#fff" opacity=".35"/>`;
    const linse = () => `<circle r="7" fill="#b5893f"/><circle cx="-2" cy="-2" r="3" fill="#d4ab5e" opacity=".6"/>`;
    const fluegel = () => `<path d="M0 0Q30 -14 70 -8Q50 6 0 6Z" fill="#c9a66b" opacity=".85"/><circle r="7" fill="#8a6a3a"/>`;
    const T = [sonne, kuerbis, () => bohne("#8a3b2f"), () => bohne("#c9b48a"), linse, fluegel];
    for (let i = 0, n = 0; i < 900 && n < 120; i++) { const x = r() * 1280, y = r() * 860; if (!rand(x, y, .8)) continue; n++; const k = .8 + r() * .9, rot = r() * 360;
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k)})"><g transform="translate(3 4)" opacity=".18" filter="url(#b2)"><ellipse rx="16" ry="18" fill="#5a4a30"/></g>${pick(r, T)()}</g>`; }
    return svg(s);
  },
  eichenlaub() {
    const r = R(45); let s = grund("#1d1a10") + glow(1000, 200, 340, "#4a3a18", .55) + glow(240, 700, 320, "#3a3214", .5);
    /* Eichenblatt aus Ellipsen zusammengesetzt: schmaler Körper und runde Lappen links und rechts */
    const eiche = (L, c) => { let g = `<ellipse cx="0" cy="${f(-L * .5)}" rx="${f(L * .14)}" ry="${f(L * .5)}"/>`;
      for (let i = 0; i < 4; i++) { const t = .24 + i * .17, w = L * .17 * Math.sin(Math.PI * t) + L * .04, rr = L * (.11 - i * .012); for (const s of [-1, 1]) g += `<circle cx="${f(s * w)}" cy="${f(-t * L + s * L * .03)}" r="${f(rr)}"/>`; }
      g += `<circle cx="0" cy="${f(-L * .96)}" r="${f(L * .07)}"/>`;
      return `<g fill="${c}">${g}</g><path d="M0 18L0 ${f(-L * .95)}" stroke="#000" stroke-opacity=".25" stroke-width="2.5"/>${[0, 1, 2, 3].map(i => { const t = .24 + i * .17; return `<path d="M0 ${f(-t * L + L * .06)}L${f(-L * .17)} ${f(-t * L)}M0 ${f(-t * L + L * .06)}L${f(L * .17)} ${f(-t * L)}" stroke="#000" stroke-opacity=".15" stroke-width="1.5"/>`; }).join("")}`; };
    const eichel = () => `<ellipse cx="0" cy="8" rx="11" ry="15" fill="#a87b3a"/><path d="M-13 0Q0 -16 13 0Q0 4 -13 0Z" fill="#5b4320"/><path d="M0 -10V-18" stroke="#5b4320" stroke-width="3"/>`;
    for (let i = 0, n = 0; i < 400 && n < 30; i++) { const x = r() * 1280, y = r() * 860; if (!rand(x, y, .85)) continue; n++;
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r() * 360)}) scale(${f(.6 + r() * .7)})" opacity="${f(.65 + r() * .35)}">${eiche(170, pick(r, ["#8a5a22", "#a8742c", "#6f6a2a", "#5c4a1c", "#b3862f"]))}</g>`;
      if (r() < .3) s += `<g transform="translate(${f(x + 40)} ${f(y + 30)}) rotate(${f(r() * 60 - 30)}) scale(1.2)">${eichel()}</g>`; }
    return svg(s);
  },
  weinberg() {
    const r = R(46); let s = grund("#f3eedf") + glow(1040, 150, 300, "#ffe2a8", .7) + `<circle cx="1040" cy="150" r="60" fill="#fbe0a0" opacity=".8"/>`;
    const H = [["#d7dcb0", 360], ["#bfcb94", 470], ["#a3b67e", 590], ["#879f66", 720]];
    H.forEach(([c, y], k) => { const d = `M0 ${y}C220 ${y - 70} 420 ${y - 10} 640 ${y - 50}S1040 ${y - 110} 1280 ${y - 30}`; s += `<path d="${d}V860H0Z" fill="${c}"/>`;
      for (let j = 1; j <= 6; j++) s += `<path d="M0 ${y + j * 26 * (k + 1) * .45}C220 ${y - 70 + j * 26 * (k + 1) * .45} 420 ${y - 10 + j * 26 * (k + 1) * .45} 640 ${y - 50 + j * 26 * (k + 1) * .45}S1040 ${y - 110 + j * 26 * (k + 1) * .45} 1280 ${y - 30 + j * 26 * (k + 1) * .45}" stroke="#5d7444" stroke-opacity="${f(.25 + k * .12)}" stroke-width="${f(2 + k * 1.5)}" stroke-dasharray="${f(2 + k * 2)} ${f(8 + k * 4)}" stroke-linecap="round" fill="none"/>`; });
    for (const [x, y, k] of [[180, 300, .8], [210, 296, .7], [900, 265, .9], [935, 262, .75]]) s += `<path d="M${x} ${y}Q${x - 10 * k} ${y - 40 * k} ${x} ${y - 90 * k}Q${x + 10 * k} ${y - 40 * k} ${x} ${y}Z" fill="#4f6b3a" opacity=".8"/>`;
    s += `<g transform="translate(560 318)" opacity=".8"><rect x="-26" y="-22" width="52" height="30" fill="#efe3c8"/><path d="M-32 -20L0 -44L32 -20Z" fill="#b5634a"/></g>`;
    return svg(s);
  },
  sukkulenten() {
    const r = R(47); let s = grund("#0f2226");
    for (let i = 0; i < 260; i++) s += `<circle cx="${f(r() * 1280)}" cy="${f(r() * 860)}" r="${f(1 + r() * 3)}" fill="${pick(r, ["#2a3c3e", "#344a4c", "#1f3234"])}" opacity=".8"/>`;
    const rosette = (cx, cy, R0, pal, spitze) => { let g = ""; const L = 5; for (let k = 0; k < L; k++) { const n = 12 - k, len = R0 * (1 - k / L * .85), w = len * .3, off = r() * 30, c = pal[Math.min(pal.length - 1, k)];
      for (let i = 0; i < n; i++) g += `<path d="M0 0Q${f(w)} ${f(-len * .55)} 0 ${f(-len)}Q${f(-w)} ${f(-len * .55)} 0 0Z" fill="${c}" stroke="${spitze || "#0b1c1e"}" stroke-opacity="${spitze ? ".5" : ".35"}" stroke-width="1.5" transform="rotate(${f(i * 360 / n + off)})"/>`; }
      return `<g transform="translate(${f(cx)} ${f(cy)})">${g}<circle r="${f(R0 * .06)}" fill="${pal[pal.length - 1]}"/></g>`; };
    const G = [["#3f6f68", "#4f8278", "#62958a", "#78a99c", "#8fbcae", "#a9d0c2"], ["#5b6f8a", "#6c809a", "#8091aa", "#95a5bc", "#abb9cc", "#c3cfdd"], ["#4a6b3a", "#5a7f46", "#6c9354", "#82a866", "#9bbd7c", "#b7d29a"]];
    [[120, 130, 150, G[0], "#d9889a"], [1160, 140, 140, G[1]], [70, 720, 170, G[2]], [1180, 730, 190, G[0], "#d9889a"], [300, 820, 100, G[1]], [960, 820, 90, G[2]], [380, 40, 80, G[2]], [880, 50, 90, G[0]], [1260, 430, 90, G[2]], [20, 430, 80, G[1]]].forEach(a => s += rosette(...a));
    return svg(s);
  },
  birken() {
    const r = R(48); let s = grund("#eef0ec") + glow(640, 200, 420, "#f8fbe8", .8);
    const stamm = (x, w, o, bl) => { let g = `<g opacity="${o}"${bl ? ' filter="url(#b2)"' : ""}><rect x="${x}" y="-20" width="${w}" height="900" fill="#f7f7f2" stroke="#d5d8d0" stroke-width="2"/>`;
      for (let y = 0; y < 860; y += 26 + r() * 40) { const lw = w * (.3 + r() * .5), lx = x + (r() < .5 ? 0 : w - lw); g += `<path d="M${f(lx)} ${f(y)}q${f(lw / 2)} ${f(-4 - r() * 4)} ${f(lw)} 0q${f(-lw / 2)} ${f(4 + r() * 4)} ${f(-lw)} 0Z" fill="#2a2a28" opacity="${f(.55 + r() * .4)}"/>`; }
      return g + "</g>"; };
    [[60, 34, .45, 1], [150, 58, .95], [290, 30, .5, 1], [400, 22, .35, 1], [880, 26, .4, 1], [990, 50, .9], [1120, 36, .55, 1], [1215, 62, .95]].forEach(a => s += stamm(...a));
    for (let i = 0; i < 260; i++) { const x = r() * 1280, y = Math.pow(r(), 1.6) * 360; if (!rand(x, y, .7)) continue; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(5 + r() * 6)}" ry="${f(3 + r() * 4)}" fill="${pick(r, ["#a6c76a", "#bcd67e", "#8fb455", "#d2e39a"])}" opacity="${f(.5 + r() * .45)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`; }
    s += gras(r, 90, 870, 30, 120, ["#b9cf96", "#a3bf80", "#c9dbaa"], [2, 3], .7);
    return svg(s);
  },
  glockenblumen() {
    const r = R(49); let s = grund("#16142a") + glow(1000, 160, 340, "#3a3a78", .5) + glow(220, 720, 300, "#2a2058", .5);
    s += gras(r, 120, 870, 50, 230, ["#1f3a2e", "#26443a", "#183026"], [3, 6], .9);
    const glocke = c => `<path d="M-14 0Q-16 26 0 30Q16 26 14 0Z" fill="${c}"/><path d="M-14 26Q-20 34 -18 40Q-10 34 -6 36Q0 44 6 36Q10 34 18 40Q20 34 14 26Z" fill="${c}"/><path d="M0 2V30" stroke="#fff" stroke-opacity=".15" stroke-width="2"/>`;
    const stiel = (x0, h, beug, k) => { const p = [[x0, 870], [x0, 870 - h * .6], [x0 + beug * .6, 870 - h], [x0 + beug, 870 - h * .9]]; let g = `<path d="${bezD(p)}" stroke="#2f5a44" stroke-width="${f(3 * k)}" fill="none"/>`;
      for (let t = .45; t <= 1; t += .11) { const [x, y] = bez(p, t); g += `<path d="M${f(x)} ${f(y)}q${f(beug > 0 ? 8 : -8)} 4 ${f(beug > 0 ? 12 : -12)} 16" stroke="#2f5a44" stroke-width="${f(2 * k)}" fill="none"/><g transform="translate(${f(x + (beug > 0 ? 12 : -12))} ${f(y + 16)}) scale(${f(k)})">${glocke(pick(r, ["#7f6ad6", "#9a84e6", "#6a55c2", "#b49cf0"]))}</g>`; }
      return g; };
    [[90, 520, 140, 1.3], [200, 400, 120, 1], [40, 330, 90, .8], [1190, 540, -150, 1.3], [1080, 420, -110, 1], [1250, 330, -80, .8], [330, 260, 60, .7], [950, 280, -70, .75]].forEach(a => s += stiel(...a));
    return svg(s);
  },
  zitronen() {
    const r = R(50); let s = grund("#fbf6e4") + glow(640, 430, 420, "#fffdf2", .8) + glow(1100, 700, 300, "#f6e6a8", .5);
    const Z = [[[-30, 100], [200, 60], [330, 200], [520, 160]], [[150, -30], [170, 120], [60, 240], [-30, 330]], [[1310, 760], [1080, 800], [960, 680], [760, 720]], [[1150, 890], [1120, 760], [1230, 650], [1310, 560]], [[1310, 120], [1180, 150], [1120, 40], [1000, -20]]];
    const zitrone = (x, y, rot) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="46" ry="34" fill="#f2d23c"/><ellipse cx="44" rx="9" ry="7" fill="#f2d23c"/><ellipse cx="-44" rx="6" ry="5" fill="#e8c52e"/><path d="M-40 10Q0 40 40 10Q0 30 -40 10Z" fill="#d9b52a" opacity=".6"/><ellipse cx="-14" cy="-14" rx="16" ry="8" fill="#fff" opacity=".35"/></g>`;
    const bluete = (x, y) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 72, 144, 216, 288].map(w => `<ellipse cy="-11" rx="6" ry="11" fill="#fff" stroke="#e9dcc8" transform="rotate(${w})"/>`).join("")}<circle r="4" fill="#f0c94a"/></g>`;
    Z.forEach((p, zi) => { s += `<path d="${bezD(p)}" stroke="#6b5a3a" stroke-width="5" fill="none"/>`;
      for (let t = .06; t < 1; t += .08) { const [x, y] = bez(p, t), w = bezW(p, t), seite = Math.round(t / .08) % 2 ? 1 : -1; s += blatt(x, y, 80 + r() * 40, w + 50 * seite, pick(r, ["#4f7f3a", "#5f9446", "#3f6b30"]), f(.85 + r() * .15), "rgba(255,255,255,.3)"); }
      const [x, y] = bez(p, .55); s += `<path d="M${f(x)} ${f(y)}l0 30" stroke="#6b5a3a" stroke-width="3"/>` + zitrone(x, y + 64, r() * 40 - 20);
      if (zi % 2) { const [bx, by] = bez(p, .85); s += bluete(bx, by + 18); } });
    return svg(s);
  }
};

/* ---------- schreiben */
const repos = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href ? process.argv.slice(2) : [];
if (repos.length) {
  const fehlt = NEU.filter(([id]) => !BG[id]); if (fehlt.length) { console.error("kein Zeichner für", fehlt.map(x => x[0])); process.exit(1); }
  for (const repo of repos) { const dir = path.join(repo, "hintergrund"); fs.mkdirSync(dir, { recursive: true });
    for (const [id] of NEU) { const t = BG[id](); fs.writeFileSync(path.join(dir, id + ".svg"), t); }
    console.log("ok", repo, NEU.length, "Hintergründe"); }
}
