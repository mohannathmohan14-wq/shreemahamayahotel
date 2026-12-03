/* v33 owner-CMS dashboard smoke test:
   - dashboard auth + menu edit/save/reload
   - section-seeded gallery/hero/room photos, scoped reorder/upload/save/reload
   Run: NODE_PATH=/tmp/node_modules node tools/admin-smoke.js */
"use strict";
const http = require("http");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
let STORE = { menu: null, gallery: null, updatedAt: "" };
const gas = http.createServer((req, res) => {
  let raw = ""; req.on("data", (c) => raw += c); req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    const u = new URL(req.url, "http://x");
    if (req.method === "GET" && u.searchParams.get("action") === "content") return res.end(JSON.stringify({ ok: true, ...STORE }));
    let b = {}; try { b = JSON.parse(raw); } catch (e) {}
    if (b.token !== "tok") return res.end(JSON.stringify({ ok: false, error: "bad-token" }));
    if (b.action === "setcontent") { STORE = { menu: b.menu, gallery: b.gallery, updatedAt: new Date().toISOString() }; return res.end(JSON.stringify({ ok: true, updatedAt: STORE.updatedAt })); }
    if (b.action === "upload") return res.end(JSON.stringify({ ok: true, url: "https://lh3.googleusercontent.com/d/SMOKE" }));
    res.end(JSON.stringify({ ok: false }));
  });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => gas.listen(8797, "127.0.0.1", r));
  fs.rmSync("/tmp/smm-admin-smoke", { recursive: true, force: true });
  const srv = spawn("node", [path.join(__dirname, "../server/server.js")], { env: Object.assign({}, process.env, { PORT: "8786", OWNER_PASSWORD: "pw", CMS_URL: "http://127.0.0.1:8797/exec", CMS_TOKEN: "tok", DATA_DIR: "/tmp/smm-admin-smoke", ALLOWED_ORIGIN: "http://127.0.0.1:8000" }), stdio: ["ignore", "pipe", "pipe"] });
  let browser;
  let ok = true;
  const log = (name, value) => { console.log((value ? "PASS" : "FAIL") + " | " + name); if (!value) ok = false; };
  try {
    await sleep(900);
    const puppeteer = require("puppeteer");
    browser = await puppeteer.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const p = await browser.newPage(); await p.setViewport({ width: 900, height: 1000 });
    await p.goto("http://127.0.0.1:8786/admin/", { waitUntil: "networkidle2" });
    await p.type("#pw", "pw"); await p.click("#login"); await sleep(1200);
    log("dashboard login + CMS card load", await p.evaluate(() => !document.querySelector("#dash").classList.contains("hidden") && !!document.querySelector("#cm-save")));
    log("CMS-empty notice and first-load current photo seeding", /CMS khali|Load ho gaya/i.test(await p.$eval("#cm-status", (e) => e.textContent)) && await p.$$eval("#gal-grid figure", (els) => els.length) === 12);
    log("photo section selector offers gallery, hero and three room sets", await p.$$eval("#gal-scope option", (els) => els.map((e) => e.value).join(",")) === "gallery,hero,room-standard,room-deluxe,room-family");

    /* New menu item round-trip */
    await p.click("#cm-add"); await sleep(200);
    let rows = await p.$$("#cm-rows .cmrow:not(.cmhead)");
    log("naya item row render hua", rows.length === 1);
    await p.evaluate(() => { const r = document.querySelector("#cm-rows .cmrow:not(.cmhead)"); r.querySelector('[data-f="en"]').value = "Smoke Dal"; r.querySelector('[data-f="hi"]').value = "स्मोक दाल"; r.querySelector('[data-f="price"]').value = "140"; });
    await p.click("#cm-save"); await sleep(900);
    log("menu + seeded photos save ho gaye", /Save ho gaya/.test(await p.$eval("#cm-status", (e) => e.textContent)) && Array.isArray(STORE.gallery) && STORE.gallery.length === 23);

    /* Scope to hero only; reorder and upload must not affect the other sets. */
    await p.click("#cmstab-gal");
    await p.$eval("#gal-scope", (e) => { e.value = "hero"; e.dispatchEvent(new Event("change", { bubbles: true })); });
    const before = await p.$$eval("#gal-grid figure img", (els) => els.map((e) => new URL(e.src).pathname));
    log("hero section shows only its 3 current slider photos", before.length === 3 && /hero-1\.webp/.test(before[0]));
    await p.click("#gal-grid figure:first-child [data-gdown]"); await sleep(100);
    const afterMove = await p.$$eval("#gal-grid figure img", (els) => els.map((e) => new URL(e.src).pathname));
    log("reorder moves a hero photo without changing section membership", afterMove.length === 3 && /hero-2\.webp/.test(afterMove[0]) && /hero-1\.webp/.test(afterMove[1]));
    const uploadInput = await p.$("#gal-file");
    await uploadInput.uploadFile(path.join(__dirname, "../images/hero/hero-1.webp"));
    await p.click("#gal-up");
    await p.waitForFunction(() => document.querySelectorAll("#gal-grid figure").length === 4, { timeout: 8000 });
    log("dashboard upload adds the new image to the selected hero section", await p.$eval("#gal-grid figure:last-child img", (e) => /SMOKE/.test(e.src)));
    await p.click("#cm-save"); await sleep(900);
    const savedHero = (STORE.gallery || []).filter((g) => g.section === "hero");
    log("save persists reordered hero set plus other photo sections", savedHero.length === 4 && /hero-2\.webp/.test(savedHero[0].url) && /SMOKE/.test(savedHero[3].url) && (STORE.gallery || []).some((g) => g.section === "room-standard") && (STORE.gallery || []).filter((g) => g.section === "gallery").length === 12);
    await p.click("#cm-reload"); await sleep(700);
    const afterReload = await p.$$eval("#gal-grid figure img", (els) => els.map((e) => new URL(e.src).pathname));
    log("reload restores the saved selected-section order and upload", afterReload.length === 4 && /hero-2\.webp/.test(afterReload[0]) && /SMOKE/.test(afterReload[3]));

    await p.click("#gal-grid figure:first-child [data-gdel]"); await sleep(100);
    const afterDelete = await p.$$eval("#gal-grid figure img", (els) => els.map((e) => new URL(e.src).pathname));
    log("remove action affects only the selected photo section", afterDelete.length === 3 && !afterDelete.some((src) => src.includes("hero-2.webp")));
    await p.click("#cm-save"); await sleep(900);
    const deletedHero = (STORE.gallery || []).filter((g) => g.section === "hero");
    log("photo removal persists while room and gallery sets stay saved", deletedHero.length === 3 && !deletedHero.some((g) => g.url.includes("hero-2.webp")) && (STORE.gallery || []).some((g) => g.section === "room-standard") && (STORE.gallery || []).filter((g) => g.section === "gallery").length === 12);
    await p.click("#cm-reload"); await sleep(700);
    const afterDeleteReload = await p.$$eval("#gal-grid figure img", (els) => els.map((e) => new URL(e.src).pathname));
    log("reload keeps the saved photo removal", afterDeleteReload.length === 3 && !afterDeleteReload.some((src) => src.includes("hero-2.webp")) && afterDeleteReload[2].includes("SMOKE"));

    /* Import and reload preserve the previous menu workflow. */
    await p.click("#cm-import"); await sleep(1500);
    const impRows = await p.evaluate(() => document.querySelectorAll("#cm-rows .cmrow:not(.cmhead)").length);
    const impTabs = await p.evaluate(() => document.querySelectorAll("#cm-tab option").length);
    log("import button poora site menu lata hai (12 tabs, rows bhari)", impTabs >= 10 && impRows >= 3 && /editor me aa gaya/.test(await p.$eval("#cm-status", (e) => e.textContent)));
    await p.click("#cmstab-menu"); await p.click("#cm-reload"); await sleep(700);
    const val = await p.evaluate(() => document.querySelector("#cm-rows .cmrow:not(.cmhead) [data-f=en]")?.value || "");
    log("reload par previously saved menu item wapas aaya", val === "Smoke Dal");
  } catch (e) {
    console.log("ERROR:", e.stack || e.message); ok = false;
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.kill(); gas.close();
  }
  console.log(ok ? "ADMIN SMOKE OK" : "ADMIN SMOKE FAIL"); process.exit(ok ? 0 : 1);
})();
