/* form-test.js — booking-form submit regression test
   Chalayein: node tools/form-test.js
   Check: (1) submit handler registered, (2) WhatsApp draft bina crash khule,
          (3) enquiry background me server (/api/enquiries) ko bhi jaye. */
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");

function makeEl(id) {
  const el = {
    id: id || "", children: [], style: {}, dataset: {}, handlers: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    value: "", textContent: "", innerHTML: "", hidden: false, className: "", attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(type, fn) { this.handlers[type] = fn; },
    querySelector(sel) { return this._q ? this._q(sel) : null; },
    querySelectorAll() { return []; },
    focus() {}, click() {},
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; },
    scrollTop: 0, scrollHeight: 0, offsetWidth: 100, scrollWidth: 100,
  };
  Object.defineProperty(el, "parentElement", { get() { if (!this._p) this._p = makeEl((this.id || "el") + "-parent"); return this._p; } });
  return el;
}

const ids = {};
const byId = (id) => (ids[id] = ids[id] || makeEl(id));

byId("testi-track").children.push(makeEl("t-card-1"), makeEl("t-card-2"));
const form = byId("booking-form");
const fields = {};
for (const fid of ["f-name", "f-phone", "f-checkin", "f-checkout", "f-guests", "f-rooms", "f-message"]) fields[fid] = makeEl(fid);
form._q = (sel) => fields[sel.replace("#", "")] || null;

let openedUrl = null;
const fetchCalls = [];
const document = {
  documentElement: { lang: "en", style: {} },
  body: makeEl("body"), head: makeEl("head"),
  readyState: "complete",
  getElementById: byId,
  querySelector: (sel) => (sel.startsWith("#") ? byId(sel.slice(1)) : makeEl(sel)),
  querySelectorAll: () => [],
  createElement: (t) => makeEl(t),
  addEventListener() {}, dispatchEvent() {},
};
const sandbox = {
  window: {}, document, console,
  setTimeout: (fn) => { fn(); return 0; }, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  requestAnimationFrame: () => 0,
  localStorage: { getItem: () => null, setItem() {} },
  fetch: (u, o) => { fetchCalls.push([String(u), o]); return Promise.resolve({ ok: true, json: () => ({ ok: true }) }); },
  encodeURIComponent, decodeURIComponent, Date, Math, JSON, Promise, AbortController, URL,
  performance: { now: () => 0 },
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  navigator: { language: "en-IN", userAgent: "node-test" },
  CustomEvent: class CustomEvent { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; } },
  IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
sandbox.window.innerWidth = 1200; sandbox.window.innerHeight = 800;
sandbox.window.addEventListener = () => {};
sandbox.window.open = (u) => { openedUrl = u; return { closed: false }; };
sandbox.window.scrollTo = () => {};
sandbox.window.location = { href: "https://x/", pathname: "/" };
sandbox.AGENT_CONFIG = { api: "https://api.test" };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "assets/js/app.js"), "utf8"), sandbox, { filename: "app.js" });

fields["f-name"].value = "Ram Sharma";
fields["f-phone"].value = "9876543210";
fields["f-checkin"].value = "2026-11-02";
fields["f-checkout"].value = "2026-11-03";
fields["f-guests"].value = "2";
fields["f-rooms"].value = "1";
fields["f-message"].value = "deluxe chahiye";

/* (4) purana hotel number (9950501306) kahin ship na ho — v26 phone-change guard */
const staleFiles = ["index.html", "assets/js/app.js", "assets/js/agent.js", "assets/js/knowledge.js"]
  .filter((f) => /9950501306|99505 01306|919950501306|91-99505-01306/.test(fs.readFileSync(path.join(root, f), "utf8")));
console.log((staleFiles.length === 0 ? "PASS" : "FAIL") + " | phone: purana number 9950501306 kahin nahi bacha" + (staleFiles.length ? " -> " + staleFiles.join(", ") : ""));
let pass = 0; const total = 6;
if (staleFiles.length === 0) pass++;
const h = form.handlers && form.handlers.submit;
console.log((h ? "PASS" : "FAIL") + " | form: submit handler registered"); if (h) pass++;
if (h) {
  h({ preventDefault() {}, target: form });
  const okWa = !!openedUrl && openedUrl.startsWith("https://wa.me/918107301306?text=") &&
    /Ram%20Sharma/.test(openedUrl) && /9876543210/.test(openedUrl) && /deluxe%20chahiye/.test(openedUrl);
  console.log((okWa ? "PASS" : "FAIL") + " | form: WhatsApp draft bina crash khulta hai"); if (okWa) pass++;
  const saved = fetchCalls.some(([u, o]) => u.includes("/api/enquiries") && o && o.method === "POST" && /web-form/.test(String(o.body)));
  console.log((saved ? "PASS" : "FAIL") + " | form: enquiry background me server (/api/enquiries) ko bhi"); if (saved) pass++;
}
/* (5) checkout <= checkin -> WhatsApp NAHI khulega, error dikhega */
if (h) {
  const before = openedUrl;
  fields["f-checkin"].value = "2026-11-05";
  fields["f-checkout"].value = "2026-11-05";
  h({ preventDefault() {}, target: form });
  const errTxt = String((ids["form-err"] || {}).textContent || "");
  const okOrder = openedUrl === before && /after check-in|cheak-in|चेक-इन के बाद/i.test(errTxt);
  console.log((okOrder ? "PASS" : "FAIL") + " | form: checkout check-in se pehle/barabar ho to block + error"); if (okOrder) pass++;
  /* (6) guests = 0 -> block */
  fields["f-checkout"].value = "2026-11-06";
  fields["f-guests"].value = "0";
  h({ preventDefault() {}, target: form });
  const errTxt2 = String((ids["form-err"] || {}).textContent || "");
  const okGuests = openedUrl === before && /guest|मेहमान/i.test(errTxt2);
  console.log((okGuests ? "PASS" : "FAIL") + " | form: guests 0 ho to block + error"); if (okGuests) pass++;
  fields["f-guests"].value = "2";
}
console.log(`\n${pass}/${total} tests passed`);
process.exit(pass === total ? 0 : 1);
