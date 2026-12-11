/* v33 owner-CMS integration test:
   1) stub Apps Script (GAS) server  :8799  — content/setcontent/upload
   2) real server.js                 :8788  — CMS_URL=stub, OWNER_PASSWORD=test
   3) API checks: public GET, login→PUT round-trip, upload proxy, cache fallback
   4) puppeteer: site SMM_API=stub-backend se hydrate (menu override + gallery swap),
      aur CMS dead ho to bundle menu fallback.
   Run: NODE_PATH=/tmp/node_modules node tools/cms-test.js */
"use strict";
const http = require("http");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

let pass = 0, fail = 0;
const chk = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " | " + name); ok ? pass++ : fail++; };

/* ---------- stub GAS ---------- */
let STORE = { menu: null, gallery: null, updatedAt: "" };
const gas = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const u = new URL(req.url, "http://x");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET" && u.searchParams.get("action") === "content") {
      return res.end(JSON.stringify({ ok: true, menu: STORE.menu, gallery: STORE.gallery, updatedAt: STORE.updatedAt }));
    }
    if (req.method === "POST") {
      let b = {}; try { b = JSON.parse(raw); } catch (e) { return res.end(JSON.stringify({ ok: false, error: "bad-json" })); }
      if (b.token !== "test-gas-token") return res.end(JSON.stringify({ ok: false, error: "bad-token" }));
      if (b.action === "setcontent") {
        STORE.menu = b.menu; STORE.gallery = b.gallery; STORE.updatedAt = new Date().toISOString();
        return res.end(JSON.stringify({ ok: true, updatedAt: STORE.updatedAt }));
      }
      if (b.action === "upload") {
        if ((b.dataUrl || "") === "data:image/png;base64,SU5WQUxJRF9SRVNQT05TRQ==") {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          return res.end("<html><body>Drive permission denied</body></html>");
        }
        if (!/^data:image\/(png|jpe?g|webp);base64,/.test(b.dataUrl || "")) return res.end(JSON.stringify({ ok: false, error: "bad-image" }));
        return res.end(JSON.stringify({ ok: true, url: "https://lh3.googleusercontent.com/d/STUBFILEID", id: "STUBFILEID" }));
      }
    }
    res.end(JSON.stringify({ ok: false, error: "not-found" }));
  });
});

/* ---------- helpers ---------- */
const B = "http://127.0.0.1:8788";
const j = (r) => r.json();
async function login() {
  const r = await fetch(B + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "test-pass" }) });
  return (await r.json()).token;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => gas.listen(8799, "127.0.0.1", r));
  const dataDir = "/tmp/smm-cms-test";
  fs.rmSync(dataDir, { recursive: true, force: true });
  const srv = spawn("node", [path.join(__dirname, "../server/server.js")], {
    env: Object.assign({}, process.env, { PORT: "8788", OWNER_PASSWORD: "test-pass", CMS_URL: "http://127.0.0.1:8799/exec", CMS_TOKEN: "test-gas-token", DATA_DIR: dataDir, ALLOWED_ORIGIN: "http://127.0.0.1:8000" }),
    stdio: ["ignore", "pipe", "pipe"],
  });
  await sleep(900);

  try {
    /* 1 — public GET, CMS khali */
    let r = await fetch(B + "/api/content");
    let d = await j(r);
    chk("GET /api/content public, khali CMS par menu=null", r.status === 200 && d.ok && d.menu === null && d.gallery === null);

    /* 2 — bina login PUT blocked */
    r = await fetch(B + "/api/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ menu: { x: 1 }, gallery: [] }) });
    chk("PUT /api/content bina token par 401", r.status === 401);

    /* 3 — login + PUT round-trip */
    const token = await login();
    chk("owner login token milta hai", !!token);
    let rs = await fetch(B + "/api/admin/seed-menu", { headers: { Authorization: "Bearer " + token } });
    let ds = await rs.json();
    chk("seed-menu: poora menu milta hai (snapshot-preferred)", rs.status === 200 && ds.ok && !!ds.menu["tab-paneer"] && Object.keys(ds.menu).length >= 10);
    chk("seed-menu: badge/special tag snapshot se sahi aata hai", !!(ds.menu["tab-paneer"].featured || []).some((i) => i.badge));
    rs = await fetch(B + "/api/admin/seed-menu");
    chk("seed-menu bina token par 401", rs.status === 401);
    const MENU = { "tab-test": { title: { en: "Test Tab", hi: "टेस्ट" }, halfExtra: 10, featured: [{ name: { en: "CMS Paneer", hi: "सीएमएस पनीर" }, price: "₹300", badge: true }], list: [{ name: { en: "CMS Dal", hi: "सीएमएस दाल" }, price: "₹120" }] } };
    const GAL = [
      { section: "gallery", url: "https://lh3.googleusercontent.com/d/STUB1", alt: "CMS photo", cap: "CMS Cap" },
      { section: "hero", url: "https://lh3.googleusercontent.com/d/STUBH1", alt: "CMS hero one", cap: "Hero one" },
      { section: "hero", url: "https://lh3.googleusercontent.com/d/STUBH2", alt: "CMS hero two", cap: "Hero two" },
      { section: "room-standard", url: "https://lh3.googleusercontent.com/d/STUBR1", alt: "CMS standard room", cap: "Standard room" },
    ];
    r = await fetch(B + "/api/content", { method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ menu: MENU, gallery: GAL }) });
    d = await j(r);
    chk("PUT save hota hai (GAS setcontent proxy)", r.status === 200 && d.ok && !!d.updatedAt);

    /* 4 — GET ab content deta hai (cache invalidate hua) */
    r = await fetch(B + "/api/content");
    d = await j(r);
    chk("GET ke baad menu+poora section-tagged photo array wapas milta hai", d.ok && d.menu && d.menu["tab-test"] && d.gallery.length === GAL.length && d.gallery.some((g) => g.section === "hero") && d.gallery.some((g) => g.section === "room-standard"));

    /* 5 — galat shape reject */
    r = await fetch(B + "/api/content", { method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ menu: [1, 2], gallery: [] }) });
    chk("array menu reject (400 bad-menu)", r.status === 400);

    /* 6 — upload proxy */
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    r = await fetch(B + "/api/upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ dataUrl: png }) });
    d = await j(r);
    chk("POST /api/upload → Drive-style url", r.status === 200 && d.ok && /lh3\.googleusercontent\.com\/d\//.test(d.url));
    r = await fetch(B + "/api/upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ dataUrl: "data:text/html;base64,xx" }) });
    chk("non-image upload reject", r.status === 400);
    r = await fetch(B + "/api/upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ dataUrl: "data:image/png;base64,SU5WQUxJRF9SRVNQT05TRQ==" }) });
    d = await j(r);
    chk("non-JSON Apps Script error returns a useful diagnostic, not unknown", r.status === 502 && d.error === "cms-invalid-response" && /Drive permission denied/.test(d.detail || ""));

    /* 7 — GAS down → cache fallback */
    gas.close(); await sleep(200);
    r = await fetch(B + "/api/content");
    d = await j(r);
    chk("GAS band ho to cache se content milta hai", d.ok && d.menu && d.menu["tab-test"]);

    /* 8 — puppeteer: site CMS se hydrate */
    const puppeteer = require("puppeteer");
    const browser = await puppeteer.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.evaluateOnNewDocument((base) => { window.SMM_API = base; }, B);
    await page.goto("http://127.0.0.1:8000/#dining", { waitUntil: "networkidle2" });
    await sleep(1500);
    const txt = await page.evaluate(() => document.getElementById("food-tabs-body").textContent);
    chk("site par CMS menu hydrate hua (CMS Paneer dikha)", /CMS Paneer/.test(txt) && /CMS Dal/.test(txt));
    chk("bundle menu override hua (Kadhai Paneer nahi)", !/Kadhai Paneer/.test(txt));
    const gfig = await page.evaluate(() => {
      const f = document.querySelector(".gallery .masonry figure.g-item");
      return f ? { src: f.querySelector("img").src, cap: f.querySelector(".cap").textContent, n: document.querySelectorAll(".gallery .masonry figure").length } : null;
    });
    chk("gallery CMS photo se swap hui (1 figure, cap set)", !!gfig && gfig.n === 1 && /STUB1/.test(gfig.src) && gfig.cap === "CMS Cap");
    const heroState = await page.evaluate(() => ({
      count: document.querySelectorAll(".hero-slides .hero-slide").length,
      srcs: [...document.querySelectorAll(".hero-slides .hero-slide img")].map((im) => im.getAttribute("src")),
      dots: document.querySelectorAll("#hero-dots button").length,
      active: [...document.querySelectorAll(".hero-slides .hero-slide")].findIndex((s) => s.classList.contains("active")),
      priority: document.querySelector(".hero-slides .hero-slide img")?.getAttribute("fetchpriority"),
    }));
    chk("hero slider CMS photos/order/dots hydrate correctly", heroState.count === 2 && heroState.srcs[0]?.includes("STUBH1") && heroState.srcs[1]?.includes("STUBH2") && heroState.dots === 2 && heroState.active === 0 && heroState.priority === "high");
    const roomState = await page.evaluate(() => {
      const standard = document.querySelector('[data-room-key="standard"]');
      const deluxe = document.querySelector('[data-room-key="deluxe"]');
      const family = document.querySelector('[data-room-key="family"]');
      return {
        standard: standard ? { count: standard.querySelectorAll(".room-slide").length, data: JSON.parse(standard.dataset.imgs || "[]") } : null,
        deluxe: deluxe ? deluxe.querySelectorAll(".room-slide").length : 0,
        family: family ? family.querySelectorAll(".room-slide").length : 0,
      };
    });
    chk("standard room CMS photo hydrates while other room fallbacks remain", !!roomState.standard && roomState.standard.count === 1 && /STUBR1/.test(roomState.standard.data[0].src) && roomState.deluxe === 3 && roomState.family === 3);
    await page.setViewport({ width: 320, height: 844 }); await sleep(100);
    const mobileWidth = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, room: document.querySelector('[data-room-key="standard"]')?.getBoundingClientRect().width }));
    chk("CMS-driven photos fit the narrow mobile layout without horizontal overflow", mobileWidth.document === mobileWidth.viewport && mobileWidth.room <= mobileWidth.viewport);
    await page.setViewport({ width: 390, height: 844 });
    /* CMS room photo still opens in the room lightbox */
    await page.click("[data-room-key=standard] .room-media"); await sleep(400);
    const roomLightbox = await page.evaluate(() => document.getElementById("lb-stage-img")?.src || "");
    chk("CMS room photo lightbox opens with managed image", /STUBR1/.test(roomLightbox));
    await page.click("#lb-close"); await sleep(100);
    /* lightbox naye figure par kaam karta hai */
    await page.evaluate(() => document.querySelector(".gallery .masonry figure.g-item").scrollIntoView({ behavior: "instant" }));
    await sleep(300);
    await page.click(".gallery .masonry figure.g-item img");
    await sleep(400);
    const lbOpen = await page.evaluate(() => { const l = document.getElementById("lightbox"); return l && !l.classList.contains("hidden") && getComputedStyle(l).display !== "none"; });
    chk("CMS photo par lightbox khulta hai", !!lbOpen);
    await browser.close();

    /* 9 — fallback: CMS dead + no cache → bundle menu */
    const srv2env = Object.assign({}, process.env, { PORT: "8789", OWNER_PASSWORD: "test-pass", CMS_URL: "http://127.0.0.1:8799/exec", CMS_TOKEN: "test-gas-token", DATA_DIR: "/tmp/smm-cms-test2", ALLOWED_ORIGIN: "" });
    fs.rmSync("/tmp/smm-cms-test2", { recursive: true, force: true });
    const srv2 = spawn("node", [path.join(__dirname, "../server/server.js")], { env: srv2env, stdio: ["ignore", "pipe", "pipe"] });
    await sleep(800);
    const browser2 = await puppeteer.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page2 = await browser2.newPage();
    await page2.setViewport({ width: 390, height: 844 });
    await page2.evaluateOnNewDocument(() => { window.SMM_API = "http://127.0.0.1:8789"; });
    await page2.goto("http://127.0.0.1:8000/#dining", { waitUntil: "networkidle2" });
    await sleep(1500);
    const txt2 = await page2.evaluate(() => document.getElementById("food-tabs-body").textContent);
    chk("CMS+cache dono dead → bundle menu fallback (Kadhai Paneer)", /Kadhai Paneer/.test(txt2));
    const fallbackPhotos = await page2.evaluate(() => ({
      hero: document.querySelectorAll(".hero-slides .hero-slide").length,
      firstHero: document.querySelector(".hero-slides .hero-slide img")?.getAttribute("src"),
      standard: JSON.parse(document.querySelector('[data-room-key="standard"]')?.dataset.imgs || "[]"),
      standardSlides: document.querySelectorAll('[data-room-key="standard"] .room-slide').length,
    }));
    chk("CMS unavailable → original static hero and room photos remain", fallbackPhotos.hero === 3 && /images\/hero\/hero-1\.webp/.test(fallbackPhotos.firstHero || "") && fallbackPhotos.standardSlides === 2 && /images\/rooms\/room-standard\.webp/.test(fallbackPhotos.standard[0]?.src || ""));
    await browser2.close();
    srv2.kill();
  } catch (e) {
    console.log("ERROR:", e.message);
    fail++;
  } finally {
    srv.kill();
    try { gas.close(); } catch (e) {}
  }
  console.log(`\n${pass}/${pass + fail} cms integration checks passed`);
  process.exit(fail ? 1 : 0);
})();
