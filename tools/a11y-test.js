/* a11y-test.js — accessibility regression test (PageSpeed A11y 91 -> 95+ round)
   Chalayein: node tools/a11y-test.js
chk("index.html: hero ab static hai — slider dots/controls nahi (aria complexity kam)", !/id="hero-dots"/.test(html) && !/id="hero-prev"/.test(html));
          (2) food-tabs ke buttons role=tab / aria-selected / aria-controls, panel role=tabpanel
          (3) dish name h3 hai (h4 nahi) -> heading order h2 -> h3
          (4) index.html me role="tablist" sirf food-tabs par hai, parallax band h2 hai */
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");

function makeEl(id) {
  const el = {
    id: id || "", tagName: "DIV", children: [], style: {}, dataset: {}, handlers: {}, attrs: {},
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      toggle(c, on) { if (on === undefined) on = !this._s.has(c); on ? this._s.add(c) : this._s.delete(c); return on; },
      contains(c) { return this._s.has(c); },
    },
    value: "", textContent: "", innerHTML: "", hidden: false, className: "", type: "", tabIndex: -1,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : -1; if (i >= 0) this.children.splice(i, 0, c); else this.children.unshift(c); return c; },
    addEventListener(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; },
    focus() {}, click() {}, remove() {}, scrollIntoView() {}, scrollBy() {},
    scrollLeft: 0, clientWidth: 1200,
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
    scrollTop: 0, scrollHeight: 0, offsetWidth: 100, scrollWidth: 100,
  };
  Object.defineProperty(el, "parentElement", { get() { if (!this._p) this._p = makeEl((this.id || "el") + "-parent"); return this._p; } });
  Object.defineProperty(el, "firstChild", { get() { return this.children[0] || null; } });
  return el;
}

const ids = {};
const byId = (id) => (ids[id] = ids[id] || makeEl(id));
byId("testi-track").children.push(makeEl("t-card-1"), makeEl("t-card-2"), makeEl("t-card-3"));
const heroSlides = [makeEl("slide-1"), makeEl("slide-2"), makeEl("slide-3")];

const document = {
  documentElement: { lang: "en", style: {} },
  body: makeEl("body"), head: makeEl("head"), readyState: "complete",
  getElementById: byId,
  querySelector: (sel) => (sel.startsWith("#") ? byId(sel.slice(1)) : makeEl(sel)),
  querySelectorAll: (sel) => (sel === ".hero-slide" ? heroSlides : []),
  createElement: (t) => { const e = makeEl(); e.tagName = String(t).toUpperCase(); return e; },
  addEventListener() {}, dispatchEvent() {},
};

const sandbox = {
  window: {}, document, console,
  setTimeout: (fn) => { fn(); return 0; }, clearTimeout: () => {},
  setInterval: () => 0, clearInterval: () => {}, requestAnimationFrame: () => 0,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  fetch: () => Promise.resolve({ ok: true, json: () => ({ ok: true }) }),
  encodeURIComponent, decodeURIComponent, Date, Math, JSON, Promise, AbortController, URL,
  performance: { now: () => 0 },
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  navigator: { language: "en-IN", userAgent: "node-test" },
  CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
  IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
};
sandbox.addEventListener = () => {};
sandbox.removeEventListener = () => {};
sandbox.open = () => null;
sandbox.scrollTo = () => {};
sandbox.scrollY = 0;
sandbox.innerWidth = 1280;
sandbox.innerHeight = 800;
sandbox.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["assets/js/menu.js", "assets/js/knowledge.js", "assets/js/app.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sandbox, { filename: f });
}

let pass = 0; const results = [];
const chk = (name, ok) => { results.push([name, !!ok]); if (ok) pass++; };

/* ---- food tabs ARIA ---- */
const tabsWrap = byId("food-tabs"), bodyWrap = byId("food-tabs-body");
const tabBtns = tabsWrap.children;
chk("food-tabs: kam se kam 6 tab buttons render hue", tabBtns.length >= 6);
chk("food-tabs: har button par role=tab", tabBtns.length > 0 && tabBtns.every((b) => b.getAttribute("role") === "tab"));
chk("food-tabs: har button par aria-selected", tabBtns.every((b) => ["true", "false"].includes(b.getAttribute("aria-selected"))));
chk("food-tabs: sirf ek button aria-selected=true", tabBtns.filter((b) => b.getAttribute("aria-selected") === "true").length === 1);
chk("food-tabs: har button par aria-controls", tabBtns.every((b) => !!b.getAttribute("aria-controls")));
chk("food-tabs: button type=button", tabBtns.every((b) => b.type === "button"));
const panel = bodyWrap.children[0];
chk("menu panel: role=tabpanel", panel && panel.getAttribute("role") === "tabpanel");
chk("menu panel: aria-labelledby tab button se match", panel && panel.getAttribute("aria-labelledby") === "tab-btn-" + panel.id);
chk("menu panel: tabindex=0 (keyboard focus)", panel && panel.tabIndex === 0);
/* v32.8: menu ab uniform compact rows — koi badi featured card nahi */
const panelHtml = (() => { const walk = (el) => { let s = (el && el.innerHTML ? el.innerHTML : "") + " " + (el && el.className ? el.className : ""); for (const c of (el && el.children) || []) s += walk(c); return s; }; return walk(panel); })();
chk("menu: koi featured/dish card nahi — sab items compact rows me", !/class="dish"|food-featured/.test(panelHtml) && /menu-list/.test(panelHtml));

/* ---- v32: hero ab static hai (slider retired) — dots checks hataye ---- */

/* ---- static markup (index.html) ---- */
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
chk('index.html: hero-dots role="group" (tablist nahi)', /id="hero-dots" role="group"/.test(html) && !/id="hero-dots" role="tablist"/.test(html));
chk("index.html: slider controls par aria-label", /id="hero-prev"[^>]*aria-label="Previous slide"/.test(html) && /id="hero-next"[^>]*aria-label="Next slide"/.test(html));
chk('index.html: parallax band heading <h2> hai', /<h2 class="reveal" data-i18n="band\.title">/.test(html) && !/<h3 class="reveal" data-i18n="band\.title">/.test(html));
chk("index.html: hero-1 img par fetchpriority ek hi baar", (html.match(/fetchpriority="high"/g) || []).length === 2); /* preload + img */
chk('index.html: sirf food-tabs par role="tablist"', (html.match(/role="tablist"/g) || []).length === 1);

/* ---- CSS touch targets ---- */
const css = fs.readFileSync(path.join(root, "assets/css/style.css"), "utf8");
const testiDotRule = (css.match(/\.testi-dots button\{[^}]*\}/) || [""])[0];
const wh = (r) => { const w = /width:(\d+)px/.exec(r), h = /height:(\d+)px/.exec(r); return [w && +w[1], h && +h[1]]; };
const [tw, th] = wh(testiDotRule);
chk("CSS: testi dot hit-area >= 24px (touch target)", tw >= 24 && th >= 24);
const heroDotRule = (css.match(/\.hero-dots button\{[^}]*\}/) || [""])[0];
const [hw, hh] = wh(heroDotRule);
chk("CSS: hero dot hit-area >= 24px (touch target)", hw >= 24 && hh >= 24);
chk("CSS: hero dot width transition hata diya (composited only)", !/transition:[^;}]*width/.test(heroDotRule) && !/transition:all/.test(heroDotRule.replace(/\s/g, "")));
chk("CSS: chef-chip rule maujood hai (badge chip)", /\.chef-chip\{/.test(css));
chk("CSS: .parallax-band h2 rule maujood hai", /\.parallax-band h2/.test(css));
const roomDotRule = (css.match(/\.room-dots button\{[^}]*\}/) || [""])[0];
const [rw, rh] = wh(roomDotRule);
chk("CSS: room photo dot hit-area >= 24px (touch target)", rw >= 24 && rh >= 24);
chk("CSS: dots active states background-color use karte hain (background-clip safe)",
  !/\.room-dots button\.active\{[^}]*background:/.test(css) && !/\.testi-dots button\.active\{[^}]*background:/.test(css));
chk("CSS: footer links par padding hai (>=24px target)", /\.footer-links a\{[^}]*padding:4px 0/.test(css));

/* ---- responsive images (srcset) ---- */
const heroImgs = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0]).filter((s) => /images\/hero\//.test(s));
chk("index.html: har hero <img> par srcset hai (responsive)", heroImgs.length >= 5 && heroImgs.every((s) => /srcset=/.test(s)));
chk("index.html: About photos par sizes sahi", /sizes="\(max-width: 920px\) 82vw, 42vw"/.test(html) && /sizes="\(max-width: 920px\) 44vw, 22vw"/.test(html));
chk('index.html: parallax band bg par sizes="100vw"', /sizes="100vw"/.test(html));

/* ---- heading order (static + rendered) ---- */
const heads = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
let orderOk = true, prev = 0;
for (const h of heads) { if (prev && h > prev + 1) orderOk = false; prev = h; }
chk("index.html: heading levels skip nahi karte", orderOk);

for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
console.log("\n" + pass + "/" + results.length + " a11y tests passed");
process.exit(pass === results.length ? 0 : 1);
