/* Kandidaten einer Pflanze ordnen: Topf, Gewächshaus, Gärtnerei, Verkauf zuerst; alte Buchseiten, Zeichnungen, Schädlinge usw. weg. __blattK(von, n) zeigt n Pflanzen. */
(() => {
  const WEG = /catalog|cyclop|encyclop|\bannual\b|magazine|review|botanical (register|cabinet|magazine)|illustrat|illustr\.|blanco|köhler|stamp|painting|herbarium|\bplate\b|microform|curtis|flora von|\bmap\b|karte|diagram|drawing|engraving|\b1[6-9]\d\d\b.*\(\d{8,}\)|\(\d{9,}\)\.jpe?g$|seed(s|ling tray)? (packet|catalog)|pollen|mildew|virus|botrytis|\brust\b|aphid|thrip|whitefl|caterpillar|butterfl|hummingbird|sunbird|\bbee\b|honeybee|bumblebee|hoverfl|\bmoth\b|spider|beetle|lizard|\bcat\b|\bdog\b|MHNT|herbier|muséum|museum specimen|coin|logo|cake|food|dish|wine|tea\b/i;
  const f = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]/g, ' ');
  window.__ordne = p => {
    const namen = p.n.map(f), gatt = [...new Set(p.n.filter(x => /^[A-Z]/.test(x)).map(x => f(x).split(' ')[0]).concat(f(p.la).split(' ')[0]))];
    const L = (window.__H[p.la] || []).map(x => {
      const alles = f(x.t + ' ' + x.d + ' ' + x.c), t = f(x.t + ' ' + x.d); if (WEG.test(x.t + ' ' + x.d) || WEG.test(x.c.replace(/seeds?/gi, '')) && /illustr|BHL|catalog|1[89]\d\d books/i.test(x.c)) return null;
      let s = 0; if (namen.some(n => alles.includes(n))) s += 4; else if (gatt.some(g => alles.includes(g))) s += 2; else return null;
      if (/k:.*(pot|greenhouse|nurser|market|sale|shop|garden cent|production)/i.test(x.q)) s += 6; else if (/K:/.test(x.q)) s += 2;
      if (/nursery|"garden center"/.test(x.q)) s += 2; if (/greenhouse/.test(x.q)) s += 2; if (/potted/.test(x.q)) s += 2; if (/\bpot\b/.test(x.q)) s += 1; if (/market/.test(x.q)) s += 2;
      if (/greenhouse|glasshouse|nurser(y|ies)|garden cent(er|re)|gartnerei|gewachshaus|gartencenter|im topf|\bin pots?\b|potted|flower market|blumenmarkt|for sale|cut flowers?|tray|plug|hanging basket|topfpflanze|jungpflanze/.test(t)) s += 4;
      if (/\dzz\.jpe?g$/i.test(x.t) || /starr/i.test(x.t)) s += 1; if (x.w < 900) s -= 1; if (/wild|habitat|national park|mountain|berg|alp/.test(t)) s -= 3;
      return { ...x, s };
    }).filter(Boolean).sort((a, b) => b.s - a.s);
    const wer = {}, stamm = {}, vorn = [], hinten = []; for (const x of L) { const st = f(x.t).replace(/[\d()]+|zz|\.jpe?g/g, '').trim(); wer[x.a] = (wer[x.a] || 0) + 1; stamm[st] = (stamm[st] || 0) + 1; (wer[x.a] > 5 || stamm[st] > 2 ? hinten : vorn).push(x); }
    return vorn.concat(hinten);
  };
  window.__blattK = async (von, n = 8, seite = 0, je = 12) => { const P = window.__N.slice(von, von + n).filter(p => window.__H[p.la]); window.__O = window.__O || {};
    const Z = P.map(p => { const L = window.__O[p.la] = window.__O[p.la] || window.__ordne(p); return { t: `${window.__N.indexOf(p)} ${p.la} · ${p.de} · ${p.typ} · ${L.length} Bilder`, p: L.slice(seite * je, seite * je + je).map((x, i) => ({ u: x.u.replace(/\/\d+px-/, '/250px-'), n: seite * je + i })) }; });
    return await window.__blatt(Z, { w: 120, h: 117 }); };
})();
