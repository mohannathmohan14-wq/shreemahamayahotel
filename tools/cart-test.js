/* cart-test.js — food cart unit tests (VM me app.js chalakar).
   Usage: node tools/cart-test.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.join(__dirname, "..");
let pass = 0; const results = [];
const chk = (n, ok) => { results.push([n, !!ok]); if (ok) pass++; };

function makeEl(id) {
  const el = {
    id: id || "", tagName: "DIV", children: [], style: {}, dataset: {}, handlers: {}, attrs: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, on) { if (on === undefined) on = !this._s.has(c); on ? this._s.add(c) : this._s.delete(c); return on; }, contains(c) { return this._s.has(c); } },
    value: "", textContent: "", innerHTML: "", hidden: false, className: "", type: "", tabIndex: -1,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c, r) { this.children.push(c); return c; },
    addEventListener(t2, fn) { (this.handlers[t2] = this.handlers[t2] || []).push(fn); },
    querySelector() { return null; }, querySelectorAll() { return []; }, focus() {}, click() {}, remove() {}, scrollIntoView() {}, scrollBy() {},
    scrollLeft: 0, clientWidth: 1200, scrollTop: 0, scrollHeight: 0, offsetWidth: 100, scrollWidth: 100, offsetHeight: 100,
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
  };
  Object.defineProperty(el, "parentElement", { get() { if (!this._p) this._p = makeEl(el.id + "-p"); return this._p; } });
  Object.defineProperty(el, "firstChild", { get() { return this.children[0] || null; } });
  return el;
}
const ids = {}; const byId = (id) => (ids[id] = ids[id] || makeEl(id));
const store = {};
const doc = {
  documentElement: { lang: "en", style: {} }, body: makeEl("body"), head: makeEl("head"), readyState: "complete",
  getElementById: (id) => (["testi-track", "testi-dots"].includes(id) ? null : byId(id)),
  querySelector: (sel) => (sel === ".hero" ? null : makeEl(sel)),
  querySelectorAll: () => [],
  createElement: (t2) => { const e = makeEl(); e.tagName = String(t2).toUpperCase(); return e; },
  addEventListener() {}, dispatchEvent() {},
};
const sb = {
  window: {}, document: doc, console: { log() {}, warn() {}, error() {} },
  setTimeout: (fn) => { try { fn(); } catch (e) {} return 0; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  requestAnimationFrame: () => 0,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  fetch: () => Promise.resolve({ ok: true, json: () => ({ ok: true }) }),
  encodeURIComponent, decodeURIComponent, Date, Math, JSON, Promise, AbortController, URL,
  performance: { now: () => 0 }, getComputedStyle: () => ({ getPropertyValue: () => "" }),
  navigator: { language: "en-IN", userAgent: "node-cart" },
  CustomEvent: class { constructor(t2, o) { this.type = t2; this.detail = o && o.detail; } },
  IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
};
sb.addEventListener = () => {}; sb.removeEventListener = () => {}; sb.open = () => null; sb.scrollTo = () => {}; sb.scrollY = 0;
sb.innerWidth = 390; sb.innerHeight = 844;
sb.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
sb.window = sb;
/* owner-editable menu ka chhota sample ( asli menu.js runtime par load hota hai browser me) */
sb.MENU = {
  "tab-test": {
    title: { en: "Test", hi: "टेस्ट" }, halfExtra: 10,
    featured: [{ name: { en: "Test Paneer", hi: "टेस्ट पनीर" }, price: "₹100" }],
    list: [{ name: { en: "Test Dal", hi: "टेस्ट दाल" }, price: "₹50" }],
  },
  "tab-nothalf": { title: { en: "NoHalf", hi: "नोहाफ" }, list: [{ name: { en: "Chai", hi: "चाय" }, price: "₹20" }] },
};
vm.createContext(sb);
for (const f of ["assets/js/menu.js", "assets/js/knowledge.js", "assets/js/app.src.js"]) {
  try { vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sb, { filename: f }); } catch (e) { console.log("VM ERR in " + f + ": " + e.message); console.log((e.stack || "").split("\n").slice(1, 4).join("\n")); process.exit(1); }
}
/* menu.js window.MENU ko override kar deta hai — sample wapas lagao aur render dobara */
sb.MENU = sb.window.MENU = {
  "tab-test": {
    title: { en: "Test", hi: "टेस्ट" }, halfExtra: 10,
    featured: [{ name: { en: "Test Paneer", hi: "टेस्ट पनीर" }, price: "₹100" }],
    list: [{ name: { en: "Test Dal", hi: "टेस्ट दाल" }, price: "₹50" }],
  },
};
/* renderMenu dobara chalao (app.js me function global hai) */
vm.runInContext("renderMenu()", sb);

const C = sb.SMM_CART;
chk("SMM_CART API maujood", C && typeof C.add === "function" && typeof C.msg === "function");

/* pills render hue? featured card + list li */
const bodyWrap = byId("food-tabs-body");
const panel = bodyWrap.children[bodyWrap.children.length - 1];
const ul = panel.children[0];
const row0 = ul.children[0];   /* featured-origin item, ab compact row */
const row1 = ul.children[1];   /* list-origin item */
chk("row 0 (featured-origin) me Full pill ₹100", /data-size="full" data-price="100"/.test(row0.innerHTML));
chk("row 0 me Half pill ₹60 (100/2+10)", /data-size="half" data-price="60"/.test(row0.innerHTML));
chk("row 1 (list-origin) me Half pill ₹35 (50/2+10)", /data-size="half" data-price="35"/.test(row1.innerHTML));
chk("sab rows ek jaisi menu-list me (koi dish card nahi)", panel.children.length === 1 && !/class="dish"/.test(panel.innerHTML));

/* cart ops */
C.add("Test Paneer", "टेस्ट पनीर", "full", 100);
C.add("Test Paneer", "टेस्ट पनीर", "full", 100);
chk("same item 2 baar add → qty 2, ek line", C.count() === 2 && C.items().length === 1);
C.add("Test Dal", "टेस्ट दाल", "half", 35);
chk("half alag line + total 235", C.items().length === 2 && C.total() === 235);
C.step("Test Dal", "half", -1);
chk("step -1 → qty 0 par line remove", C.items().length === 1 && C.count() === 2);
const orderNo = "SMM-261130-ABCDEFGHJK";
const msg = C.msg("Ravi Sharma", "9876543210", orderNo, "takeaway");
const dineMsg = C.msg("Ravi Sharma", "9876543210", orderNo, "dinein");
chk("msg me unique order number heading", msg.includes("🆔 ORDER NO: " + orderNo));
chk("WhatsApp me Takeaway / Parcel choice hai", /ORDER TYPE: Takeaway \/ Parcel ले जाएँगे/.test(msg));
chk("WhatsApp me Dine-in choice ka sahi label hai", /ORDER TYPE: Dine-in \/ यहीं बैठकर खाएँगे/.test(dineMsg));
chk("msg me naam + number lead", /👤 Ravi Sharma/.test(msg) && /📞 9876543210/.test(msg));
chk("msg me line: (Full) x2 = ₹200", /\(Full\) x2 = ₹200/.test(msg));
chk("handover instruction me wahi order no", /use this Order No\. when handing over/.test(msg));
chk("msg me TOTAL ₹200 + Cash/UPI note", /TOTAL: ₹200/.test(msg) && /Cash \/ UPI/.test(msg));
chk("msg me koi fake confirmation nahi", !/confirm(ed)?\s+order|order.*successful/i.test(msg));
C.clear();
chk("clear ke baad cart khali", C.count() === 0 && C.total() === 0);
chk("localStorage me cart persist hua tha", "mm-cart" in store);

for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
console.log("\n" + pass + "/" + results.length + " cart tests passed");
process.exit(pass === results.length ? 0 : 1);
