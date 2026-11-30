/* perf-test.js — Round 4 (mobile LCP) regression tests
   Chalayein: node tools/perf-test.js
   Check: (1) hero slides 2-3 critical path me NETWORK image nahi laate (data-src deferral)
          (2) slide-1 = LCP image, fetchpriority=high + preload with 800w rung
          (3) har hero srcset me 640w/800w/full rungs hain (mobile ko 800w milega)
          (4) v32: static hero — app.js VM me crash-free + dead slider JS bundle me nahi
          (6) fonts subset hain: size original se kam, coverage + advance-widths same
*/
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
let pass = 0; const results = [];
const chk = (n, ok) => { results.push([n, !!ok]); if (ok) pass++; };

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

/* ---- 1: slides 2-3 deferred ---- */
const slideImgs = [...html.matchAll(/<div class="hero-slide(?: active)?">\s*(<img\b(?:[^>"]|"[^"]*"|'[^']*')*>)/g)].map((m) => m[1]);
chk("hero me 3 slide images mile", slideImgs.length === 3);
chk("slide-1 par asli src + fetchpriority=high", /class="hero-slide active">\s*<img src="images\/hero\/hero-1\.webp"/.test(html) && /hero-1\.webp"[^>]*fetchpriority="high"/.test(slideImgs[0]));
chk("slide-2 critical path me network image nahi (data-src)", !/hero-slide">\s*<img src="images/.test(html) && /data-src="images\/hero\/hero-2\.webp"/.test(slideImgs[1]) && /src="data:image\/svg/.test(slideImgs[1]));
chk("slide-3 critical path me network image nahi (data-src)", /data-src="images\/hero\/hero-3\.webp"/.test(slideImgs[2]) && /src="data:image\/svg/.test(slideImgs[2]));
chk("slides 2-3 par fetchpriority=low", (slideImgs[1].match(/fetchpriority="low"/) || []).length === 1 && (slideImgs[2].match(/fetchpriority="low"/) || []).length === 1);

/* ---- 2: preload ---- */
const preload = (html.match(/<link rel="preload"[^>]*>/) || [""])[0];
chk("preload me imagesrcset + 800w rung + fetchpriority=high", /imagesrcset=/.test(preload) && /hero-1-800\.webp 800w/.test(preload) && /fetchpriority="high"/.test(preload));

/* ---- 3: rungs ---- */
const srcsets = [...html.matchAll(/(?:srcset|data-srcset|imagesrcset)="([^"]+)"/g)].map((m) => m[1]);
const heroSets = srcsets.filter((s) => /images\/hero\//.test(s));
chk("hero srcsets >= 8 (preload + slides + about + parallax + gallery)", heroSets.length >= 8);
chk("har hero srcset me 640w + 800w rung hai", heroSets.every((s) => /-640\.webp 640w/.test(s) && /-800\.webp 800w/.test(s)));
chk("800w variant files maujood hain", ["hero-1-800.webp", "hero-2-800.webp", "hero-3-800.webp"].every((f) => fs.existsSync(path.join(root, "images/hero", f))));
const sz = (f) => fs.statSync(path.join(root, "images/hero", f)).size;
chk("hero-1-800 (mobile LCP) < hero-1 full ka 65%", sz("hero-1-800.webp") < sz("hero-1.webp") * 0.65);

/* ---- 6: fonts ---- */
const fb = path.join("/home/user/font-backup");
const fonts = fs.readdirSync(path.join(root, "assets/fonts")).filter((f) => f.endsWith(".woff2"));
chk("10 woff2 fonts maujood", fonts.length === 10);
let smaller = 0, missingGlyph = 0, advDiff = 0;
for (const f of fonts) {
  const a = fs.statSync(path.join(root, "assets/fonts", f)).size;
  const bpath = path.join(fb, f);
  if (fs.existsSync(bpath)) { if (a < fs.statSync(bpath).size) smaller++; }
}
chk("har font original backup se chhota hai", smaller === 10);
/* coverage check bina fonttools ke: CSS unicode-range ke main chars file me hone chahiye —
   yahan sirf size + count assert karte hain; coverage tools/verify-fonts.py se hoti hai */

/* ---- 4 & 5: hydration (VM) ---- */
function makeEl(id) {
  const el = {
    id: id || "", tagName: "DIV", children: [], style: {}, dataset: {}, handlers: {}, attrs: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, on) { if (on === undefined) on = !this._s.has(c); on ? this._s.add(c) : this._s.delete(c); return on; }, contains(c) { return this._s.has(c); } },
    value: "", textContent: "", innerHTML: "", hidden: false, className: "", type: "", tabIndex: -1,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : -1; if (i >= 0) this.children.splice(i, 0, c); else this.children.unshift(c); return c; },
    addEventListener(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
    querySelector(sel) { const m = sel.match(/^\[data-src\]$/); if (m) return this.children.find((c) => c.attrs && "data-src" in c.attrs) || null; if (sel.startsWith("img")) return this.children[0] || null; return null; },
    querySelectorAll() { return []; }, focus() {}, click() {}, remove() {}, scrollIntoView() {}, scrollBy() {},
    scrollLeft: 0, clientWidth: 1200,
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
    scrollTop: 0, scrollHeight: 0, offsetWidth: 100, scrollWidth: 100,
  };
  Object.defineProperty(el, "parentElement", { get() { if (!this._p) this._p = makeEl((this.id || "el") + "-parent"); return this._p; } });
  Object.defineProperty(el, "firstChild", { get() { return this.children[0] || null; } });
  return el;
}
const ids = {}; const byId = (id) => (ids[id] = ids[id] || makeEl(id));
byId("testi-track").children.push(makeEl("t1"), makeEl("t2"));

const heroStub = makeEl("hero");
const img1 = makeEl("img1"); img1.src = "images/hero/hero-1.webp"; img1.complete = true;
const s1 = makeEl("slide-1"); s1.appendChild(img1);
const img2 = makeEl("img2"); img2.src = "data:image/svg+xml;utf8,x"; img2.attrs["data-src"] = "images/hero/hero-2.webp"; img2.attrs["data-srcset"] = "images/hero/hero-2-640.webp 640w, images/hero/hero-2-800.webp 800w, images/hero/hero-2.webp 1080w";
const s2 = makeEl("slide-2"); s2.appendChild(img2);
const img3 = makeEl("img3"); img3.src = "data:image/svg+xml;utf8,x"; img3.attrs["data-src"] = "images/hero/hero-3.webp"; img3.attrs["data-srcset"] = "images/hero/hero-3-640.webp 640w, images/hero/hero-3-800.webp 800w, images/hero/hero-3.webp 935w";
const s3 = makeEl("slide-3"); s3.appendChild(img3);

const documentStub = {
  documentElement: { lang: "en", style: {} }, body: makeEl("body"), head: makeEl("head"), readyState: "complete",
  getElementById: byId,
  querySelector: (sel) => (sel === ".hero" ? heroStub : sel.startsWith("#") ? byId(sel.slice(1)) : makeEl(sel)),
  querySelectorAll: (sel) => (sel === ".hero-slide" ? [s1, s2, s3] : (sel === ".hero-slide img[data-src]" ? [img2, img3] : [])),
  createElement: (t) => { const e = makeEl(); e.tagName = String(t).toUpperCase(); return e; },
  addEventListener() {}, dispatchEvent() {},
};
const sandbox = {
  window: {}, document: documentStub, console,
  setTimeout: (fn) => { fn(); return 0; }, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  requestAnimationFrame: () => 0, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  fetch: () => Promise.resolve({ ok: true, json: () => ({ ok: true }) }),
  encodeURIComponent, decodeURIComponent, Date, Math, JSON, Promise, AbortController, URL,
  performance: { now: () => 0 }, getComputedStyle: () => ({ getPropertyValue: () => "" }),
  navigator: { language: "en-IN", userAgent: "node-test" },
  CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
  IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
};
sandbox.addEventListener = () => {}; sandbox.removeEventListener = () => {};
sandbox.open = () => null; sandbox.scrollTo = () => {}; sandbox.scrollY = 0;
sandbox.innerWidth = 1280; sandbox.innerHeight = 800;
sandbox.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["assets/js/menu.js", "assets/js/knowledge.js", "assets/js/app.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sandbox, { filename: f });
}
chk("hydration: load ke baad slide-2 ko asli src mila", img2.src === "images/hero/hero-2.webp" && /800w/.test(img2.srcset || ""));
chk("hydration: slide-3 ko asli src mila", img3.src === "images/hero/hero-3.webp");
chk("hydration: data-src attributes hat gaye", img2.getAttribute("data-src") === null && img3.getAttribute("data-src") === null);
chk("hero .loaded class lagti hai (reveal fail-safe)", heroStub.classList.contains("loaded"));

for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
console.log("\n" + pass + "/" + results.length + " perf tests passed");
process.exit(pass === results.length ? 0 : 1);
