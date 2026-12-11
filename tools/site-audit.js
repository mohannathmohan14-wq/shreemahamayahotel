/* site-audit.js — poore site ka structural/SEO/i18n/asset/runtime audit.
   Usage: node tools/site-audit.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.join(__dirname, "..");
let pass = 0; const results = [];
const chk = (n, ok) => { results.push([n, !!ok]); if (ok) pass++; };

const pages = ["index.html", "rooms/index.html", "restaurant/index.html", "location/index.html", "contact/index.html", "404.html"];
const html = {}; for (const p of pages) html[p] = fs.readFileSync(path.join(root, p), "utf8");
const appSrc = fs.readFileSync(path.join(root, "assets/js/app.src.js"), "utf8");

/* ---- 1: duplicate ids ---- */
for (const p of pages) {
  const ids = [...html[p].matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
  chk(p + ": koi duplicate id nahi", dup.length === 0);
}

/* ---- 2: heading order (ek h1, level-skip nahi) ---- */
for (const p of pages) {
  const hs = [...html[p].matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  const h1s = hs.filter((x) => x === 1).length;
  let skip = false;
  for (let i = 1; i < hs.length; i++) if (hs[i] > hs[i - 1] + 1) skip = true;
  chk(p + ": exactly ek h1 + heading levels bina skip", h1s === 1 && !skip);
}

/* ---- 3: images — alt + width/height ---- */
for (const p of pages) {
  const imgs = [...html[p].matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((s) => !s.includes("data:image/svg"));
  const noAlt = imgs.filter((s) => !/alt="[^"]*"/.test(s) && !/aria-hidden="true"/.test(s));
  const noWh = imgs.filter((s) => !/width="\d+"/.test(s) || !/height="\d+"/.test(s));
  chk(p + ": har img par alt (" + imgs.length + " imgs)", noAlt.length === 0);
  chk(p + ": har img par width+height (CLS-safe)", noWh.length === 0);
}

/* ---- 4: buttons/links ka accessible name ---- */
for (const p of pages) {
  const btns = [...html[p].matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) => m[0]);
  const nameless = btns.filter((b) => !/aria-label="[^"]+"/.test(b) && !/data-i18n="[^"]+"/.test(b) && !/data-icon="[^"]+"/.test(b) && !/<span[^>]*>[^<]+<\/span>/.test(b) && !/>\s*[^\s<]/.test(b.replace(/<button[^>]*>/, "")));
  chk(p + ": har button par accessible name", nameless.length === 0);
}

/* ---- 5: i18n coverage ---- */
const m = appSrc.match(/const STRINGS = \{[\s\S]*?\n\};/);
const STR = m ? m[0] : appSrc;
const keys = new Set([...STR.matchAll(/^\s{2,4}"([^"]+)":\s*\{/gm)].map((x) => x[1]));
for (const p of pages) {
  const used = [...html[p].matchAll(/data-i18n="([^"]+)"/g)].map((x) => x[1]);
  const missing = [...new Set(used)].filter((k) => !keys.has(k));
  chk(p + ": saare data-i18n keys STRINGS me (" + new Set(used).size + " keys)", missing.length === 0);
}
const jsKeys = [...appSrc.matchAll(/\bt\("([^"]+)"\)/g)].map((x) => x[1]);
const missJs = [...new Set(jsKeys)].filter((k) => !keys.has(k) && !k.includes("+") && !k.includes('"'));
chk("app.src.js: saare t() keys STRINGS me", missJs.length === 0);
/* har STRINGS key me en+hi dono */
const badLang = [...STR.matchAll(/"([^"]+)":\s*\{([^}]*)\}/g)].filter((x) => !/en:/.test(x[2]) || !/hi:/.test(x[2])).map((x) => x[1]);
chk("STRINGS: har key me en+hi dono maujood", badLang.length === 0);

/* ---- 6: JSON-LD parse ---- */
for (const p of pages) {
  const lds = [...html[p].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => x[1]);
  let ok = true;
  for (const ld of lds) { try { JSON.parse(ld); } catch (e) { ok = false; } }
  chk(p + ": JSON-LD blocks valid JSON (" + lds.length + ")", ok && lds.length >= 0);
}

/* ---- 7: asset refs resolve ---- */
for (const p of pages) {
  const refs = [...html[p].matchAll(/(?:src|href)="(assets\/[^"?]+|images\/[^"?]+|fonts\/[^"?]+|manifest\.webmanifest)"/g)].map((x) => x[1]);
  const missing = [...new Set(refs)].filter((r) => !fs.existsSync(path.join(root, r)));
  chk(p + ": saare local asset refs disk par (" + new Set(refs).size + ")", missing.length === 0);
}
/* srcset refs bhi */
const ssRefs = [...html["index.html"].matchAll(/(?:srcset|data-srcset|imagesrcset)="([^"]+)"/g)].flatMap((x) => x[1].split(",").map((s) => s.trim().split(" ")[0])).filter((s) => s.startsWith("images/"));
const ssMissing = [...new Set(ssRefs)].filter((r) => !fs.existsSync(path.join(root, r)));
chk("index.html: saare srcset images disk par (" + new Set(ssRefs).size + ")", ssMissing.length === 0);
const fabMatch = html["index.html"].match(/<a class="fab fab-wa"[\s\S]*?<\/a>/);
const fabMarkup = fabMatch ? fabMatch[0] : "";
chk("floating WhatsApp CTA is open-ended, not room-booking specific", /aria-label="Chat with us on WhatsApp"/.test(fabMarkup) && /data-wa-en="[^"]*(?:general enquiry|general question|help me with my question)/i.test(fabMarkup) && !/data-wa-(?:en|hi)="[^"]*(?:book a room|kamra buk|कमरा बुक)/i.test(fabMarkup));
const amenCss = fs.readFileSync(path.join(root, "assets/css/style.src.css"), "utf8");
chk("amenities light background has dark heading/body/card text", /\.amenities \.section-head h2,\s*\.amenities \.amen h3,\s*\.amenities \.amen-cta strong \{ color: var\(--maroon-900\); \}/.test(amenCss) && /\.amenities \.amen p,\s*\.amenities \.amen-cta \{ color: var\(--ink-2\); \}/.test(amenCss));

/* ---- 8: SEO basics ---- */
for (const p of pages.slice(0, 5)) {
  chk(p + ": title + meta description + canonical", /<title>[^<]+<\/title>/.test(html[p]) && /name="description"/.test(html[p]) && /rel="canonical"/.test(html[p]));
}
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const smUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
const expect = ["https://shreemahamayahotelpallu.netlify.app/", "/rooms/", "/restaurant/", "/location/", "/contact/"].map((u) => u.startsWith("http") ? u : "https://shreemahamayahotelpallu.netlify.app" + u);
chk("sitemap.xml: saare 5 pages listed", expect.every((u) => smUrls.includes(u)));
const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
chk("robots.txt: sitemap pointer sahi", /sitemap:.*sitemap\.xml/i.test(robots));
chk("_redirects + _headers + 404.html maujood", fs.existsSync(path.join(root, "_redirects")) && fs.existsSync(path.join(root, "_headers")) && fs.existsSync(path.join(root, "404.html")));
chk("_redirects: /docs /tools /server public block", /\/docs\/\*.*404/.test(fs.readFileSync(path.join(root, "_redirects"), "utf8")));

/* ---- 9: cache-bump consistency ---- */
const verRe = /(style\.css\?v=(\d+)|app\.js\?v=(\d+)|agent\.js\?v=(\d+))/g;
const vers = {};
for (const p of pages.slice(0, 5)) for (const mm of html[p].matchAll(verRe)) vers[p + ":" + mm[1].split("?")[0]] = mm[1].split("v=")[1];
const byFile = {};
for (const k of Object.keys(vers)) { const f = k.split(":")[1]; (byFile[f] = byFile[f] || new Set()).add(vers[k]); }
chk("saare pages par ek jaisa ?v= (style/app/agent)", Object.values(byFile).every((s) => s.size === 1));

/* ---- 10: subpage VM smoke — null-heavy DOM, koi crash nahi ---- */
function makeEl(id) {
  const el = {
    id: id || "", tagName: "DIV", children: [], style: {}, dataset: {}, handlers: {}, attrs: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, on) { if (on === undefined) on = !this._s.has(c); on ? this._s.add(c) : this._s.delete(c); return on; }, contains(c) { return this._s.has(c); } },
    value: "", textContent: "", innerHTML: "", hidden: false, className: "", type: "", tabIndex: -1,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c, r) { this.children.push(c); return c; },
    addEventListener(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; }, focus() {}, click() {}, remove() {}, scrollIntoView() {}, scrollBy() {},
    scrollLeft: 0, clientWidth: 1200, scrollTop: 0, scrollHeight: 0, offsetWidth: 100, scrollWidth: 100,
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
  };
  Object.defineProperty(el, "parentElement", { get() { if (!this._p) this._p = makeEl(el.id + "-p"); return this._p; } });
  Object.defineProperty(el, "firstChild", { get() { return this.children[0] || null; } });
  return el;
}
let vmErr = null;
try {
  const ids = {}; const byId = (id) => (ids[id] = ids[id] || makeEl(id));
  /* real subpage ke static ids + agent.js ke injected ids — baaki sab null (jaise asli DOM me) */
  const roomsHtml = fs.readFileSync(path.join(root, "rooms/index.html"), "utf8");
  const agentSrc = fs.readFileSync(path.join(root, "assets/js/agent.src.js"), "utf8");
  const known = new Set([...roomsHtml.matchAll(/ id="([^"]+)"/g)].map((x) => x[1])
    .concat([...agentSrc.matchAll(/id="([^"]+)"/g)].map((x) => x[1])));
  const realById = byId;
  var byId2 = (id) => (known.has(id) ? realById(id) : null);
  const doc = {
    documentElement: { lang: "en", style: {} }, body: makeEl("body"), head: makeEl("head"), readyState: "complete",
    getElementById: byId2,
    querySelector: (sel) => (/^\.hero/.test(sel) ? null : makeEl(sel)), querySelectorAll: () => [],
    createElement: (t) => { const e = makeEl(); e.tagName = String(t).toUpperCase(); return e; },
    addEventListener() {}, dispatchEvent() {},
  };
  const sb = {
    window: {}, document: doc, console: { log() {}, warn() {}, error() {} },
    setTimeout: (fn) => { try { fn(); } catch (e) { vmErr = vmErr || e; } return 0; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: () => Promise.resolve({ ok: true, json: () => ({ ok: true }) }),
    encodeURIComponent, decodeURIComponent, Date, Math, JSON, Promise, AbortController, URL,
    performance: { now: () => 0 }, getComputedStyle: () => ({ getPropertyValue: () => "" }),
    navigator: { language: "en-IN", userAgent: "node-audit" },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
  };
  sb.addEventListener = (t, fn) => { if (t === "load") { try { fn(); } catch (e) { vmErr = vmErr || e; } } };
  sb.removeEventListener = () => {}; sb.open = () => null; sb.scrollTo = () => {}; sb.scrollY = 0;
  sb.innerWidth = 390; sb.innerHeight = 844;
  sb.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  sb.window = sb;
  vm.createContext(sb);
  for (const f of ["assets/js/menu.js", "assets/js/knowledge.js", "assets/js/app.js", "assets/js/agent.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sb, { filename: f });
  }
} catch (e) { vmErr = e; }
chk("subpage-style DOM par menu+knowledge+app+agent crash-free chalte hain", !vmErr);
if (vmErr) console.log("VM ERROR: " + vmErr.message);

for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
console.log("\n" + pass + "/" + results.length + " site-audit checks passed");
process.exit(pass === results.length ? 0 : 1);
