/* Tempo mit 4-facher CPU-Drosselung: alt (git HEAD) gegen neu. node perf.js <ordner-mit-index.html> */
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
(async () => {
  const dir = process.argv[2]; const out = [];
  const b = await chromium.launch();
  for (let run = 0; run < 5; run++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 860 }, serviceWorkers: "block" });
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.route("**/*", r => { const u = new URL(r.request().url()); if (u.origin === "https://p.test") { const f = path.join(dir, u.pathname === "/" ? "index.html" : u.pathname); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); } return r.abort(); });
    const t0 = Date.now(); await page.goto("https://p.test/", { waitUntil: "load" }); await page.waitForSelector("#list .p"); const load = Date.now() - t0;
    const m = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; const fcp = performance.getEntriesByName("first-contentful-paint")[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), fcp: fcp ? Math.round(fcp.startTime) : -1 }; });
    const s0 = Date.now(); await page.fill("#q", "rosa"); await page.waitForFunction(() => document.querySelectorAll("#list .p").length < 50); const search = Date.now() - s0;
    await page.fill("#q", ""); await page.waitForTimeout(500);
    const o0 = Date.now(); await page.locator("#list .p .head").nth(3).click(); await page.waitForSelector("#list .p.open .det dl"); const open = Date.now() - o0;
    out.push({ load, ...m, search, open }); await ctx.close();
  }
  await b.close();
  const med = k => { const a = out.map(x => x[k]).sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
  console.log(JSON.stringify({ dir, load: med("load"), dcl: med("dcl"), fcp: med("fcp"), search: med("search"), open: med("open") }));
})();
