/* Chat agent ka regression + recommend-flow test:  node tools/agent-test.js  (project root se) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..");
const files = ["assets/js/knowledge.js", "assets/js/menu.js", "assets/js/agent.js"];
function makeEl() {
  const e = { children: [], textContent: "", value: "", hidden: false, className: "", style: {}, dataset: {},
    appendChild(c){this.children.push(c);return c;}, setAttribute(){}, getAttribute(){return null;}, addEventListener(){}, focus(){}, scrollTop:0, scrollHeight:0, querySelectorAll(){return [];} };
  let html = "";
  Object.defineProperty(e, "innerHTML", { get: () => html, set: (v) => { html = v; if (v === "") e.children.length = 0; } });
  let tc = null;
  Object.defineProperty(e, "textContent", { get: () => (tc !== null ? tc : e.children.map((c) => c.textContent).join("")), set: (v) => { tc = v; } });
  return e;
}
const ids = {};
const document = { documentElement: { lang: "en" }, body: makeEl(), createElement: (tag) => { const e = makeEl(); e.tagName = String(tag || "div").toUpperCase(); return e; },
  getElementById: (id) => (ids[id] = ids[id] || makeEl()), addEventListener: () => {}, dispatchEvent: () => {} };
const sandbox = { window: {}, document, console, setTimeout: (fn) => { fn(); return 0; }, clearTimeout: () => {}, setInterval: () => 0,
  fetch: () => Promise.resolve({ ok: false, json: () => ({}) }), encodeURIComponent, decodeURIComponent, Date, Math, JSON, Buffer };
sandbox.window = sandbox; vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), sandbox, { filename: f });
const msgs = ids["agent-msgs"];
const dump = () => msgs.children.map((c) => c.innerHTML).join(" | ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ask = (q, d) => { msgs.children.length = 0; sandbox.SMM_AGENT.handle(q, d); return dump(); };
const tick = () => new Promise((r) => setImmediate(r));

const tests = [
  ["check in time kya hai?", ["any time", "11:00"]],
  ["family room me kitne log ruk sakte hain", ["3–4", "200"]],
  ["payment kaise kar sakte hain?", ["Cash", "UPI"]],
  ["cancellation policy?", ["refund", "20–30"]],
  ["extra bed charge?", ["200"]],
  ["breakfast included in room rent?", ["not included", "6:00"]],
  ["kaun si id chahiye check in par?", ["Aadhaar", "Voter ID"]],
  ["pets allowed?", ["pets are allowed"]],
  ["home delivery karte ho?", ["No home delivery", "parcel"]],
  ["kitchen timing?", ["6:00 AM – 12:30 AM"]],
  ["jain food milta hai?", ["Jain food is available"]],
  ["driver room available?", ["not available"]],
  ["koi offer chal raha hai?", ["No confirmed offer"]],
  ["deluxe room ka rate?", ["1,200", "2–3", "per room"]],
  ["kya best hai khane me?", ["Paneer items or Masala items"]],
];
(async () => {
let pass = 0;
for (const [q, expect] of tests) {
  const out = ask(q);
  const ok = expect.every((e) => out.toLowerCase().includes(e.toLowerCase()));
  console.log((ok ? "PASS" : "FAIL") + " | " + q + (ok ? "" : "  → got: " + out.slice(0, 140)));
  if (ok) pass++;
}
/* lead-capture flow: naam + mobile → WhatsApp message me */
ask("REC:paneer", "Paneer items");               // pref → full step
ask("REC:full", "See complete menu");            // flow close (null)
ask("deluxe room ka rate?");                     // topic set hota hai
let l1 = ask("LEAD:start", "Send my enquiry");
const lead1 = /name/i.test(l1);
let l2 = ask("Ramesh Kumar");
const lead2 = /mobile/i.test(l2);
let l3 = ask("12345");
const leadBad = /10/.test(l3) && /number/i.test(l3);      // validation rokta hai
ask("9876543210"); await tick(); const l4 = dump();
const l4raw = msgs.children.map((c) => c.innerHTML).join(" | ");
const leadOk = /Ramesh Kumar/.test(l4) && /9876543210/.test(l4) && /wa\.me/.test(l4raw);
for (const [n, ok] of [["lead: name poochha", lead1], ["lead: phone poochha", lead2], ["lead: galat phone roka", leadBad], ["lead: WhatsApp msg me name+mobile", leadOk]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* recommend pref step: dish questions must NOT be hijacked */
ask("kya best khana hai?");
const d1 = ask("kadai paneer h kya");
const esc1 = /Kadhai Paneer/.test(d1) && /250/.test(d1) && !/most-loved|हिट डिशेस/.test(d1);
const d2 = ask("mater paneer milega kya");
const esc2 = /Matar Paneer/.test(d2) && /210/.test(d2);
const d3 = ask("hello ji");
ask("REC:full"); // close any open flow
for (const [n, ok] of [["rec-pref: dish query escapes to item card", esc1], ["rec-pref: matar paneer availability", esc2]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* room facility answers */
const f1 = ask("deluxe room me kya suvidha hai?");
const fac1 = /Deluxe/.test(f1) && /Air conditioning|एयर कंडीशनिंग/.test(f1) && /Balcony|बालकनी/.test(f1) && !/TV|Work desk/.test(f1);
const f2 = ask("sab rooms me kya facilities hain?");
const fac2 = /Standard/.test(f2) && /Deluxe/.test(f2) && /Family/.test(f2) && /200/.test(f2);
for (const [n, ok] of [["rooms: single room facilities", fac1], ["rooms: all-room facilities + extra bed", fac2]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* parcel/pack intent + precise order parsing */
const p1 = ask("khana pack krvana h ho jayga kya");
const packOk = /pack ho jayega|we'll pack|पैक हो जाएगा/.test(p1) && /Just write|लिख दीजिए/.test(p1);
ask("cancel"); // escape order flow
ask("order karna hai");
const p2 = ask("Kadai paneer 1/2 , matar paneer 1 or tawa roti 10");
const parseOk = /Kadhai Paneer \(half\) × 1/.test(p2) && /145/.test(p2) && /Matar Paneer × 1/.test(p2) && /Tawa Roti × 10/.test(p2) &&
  /475/.test(p2) && !/Shahi|Bhurji|Parantha|Malai|Palak|Mix/.test(p2);
ask("cancel");

/* vacancy: no backend → honest fallback, no invented numbers */
const v1 = ask("aaj room vacant hai kya?");
const vacOk = /24×7|24x7/.test(v1) && /call|कॉल/i.test(v1) && !/vacant:|खाली:/.test(v1);
const v2 = ask("wifi available hai kya?");
const wifiOk = /Wi-Fi|वाईफ़ाई/.test(v2);
for (const [n, ok] of [["vacancy: no backend → honest 24×7 fallback", vacOk], ["vacancy: 'wifi available' stays amenities", wifiOk]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* half portions: paneer +20, masala +10 */
ask("order karna hai");
const h1 = ask("2 kadhai paneer half aur 1 dal makhani half");
const halfOk = /Kadhai Paneer \(half\) × 2 — ₹290/.test(h1) && /Dal Makhani \(half\) × 1 — ₹85/.test(h1) && /375/.test(h1);
ask("cancel");
const h2 = ask("kadai paneer ka rate kya hai");
const halfRate = /250/.test(h2) && /145/.test(h2);
for (const [n, ok] of [["half: order me half qty+price (paneer +20, masala +10)", halfOk],
                       ["half: rate jawab me full/half dono", halfRate]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}
for (const [n, ok] of [["pack: 'khana pack krvana h' → confirm + order start", packOk],
                       ["order: 'kadai paneer 1/2, matar 1, roti 10' → exact cart ₹580", parseOk]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* simple order flow: likho → add → naam+mobile → WhatsApp */
ask("REC:full", "See complete menu");            // recommend flow close
const o1 = ask("order karna hai");
const ord1 = /2 थाली|2 thali/.test(o1);          // example ke saath simple ask
const o2 = ask("2 thali aur 1 kadhai paneer");
const ord2 = /× 2/.test(o2) && /530/.test(o2);   // 2*140 + 250
sandbox.SMM_AGENT.handle("1 lassi");             // clear mat karo: cart bubble in-place update hota hai
const o3 = dump();
const ord3 = /580/.test(o3);                     // +50
const o4 = ask("bas");
const ord4 = /name|नाम/i.test(o4) && /580/.test(o4);
ask("Ramesh 9876543210"); await tick();
const o5 = dump(); const o5raw = msgs.children.map((c) => c.innerHTML).join(" | ");
const ord5 = /Ramesh/.test(o5) && /9876543210/.test(o5) && /580/.test(o5) && /wa\.me/.test(o5raw);
for (const [n, ok] of [["order: simple ask + example", ord1], ["order: '2 thali aur 1 kadhai paneer' → ₹530", ord2], ["order: '1 lassi' add → ₹580", ord3], ["order: 'bas' → naam+mobile ask", ord4], ["order: final WA msg me name+mobile+total", ord5]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* recommend flow sequence */
ask("kya best hai khane me?");
let out = ask("REC:paneer", "Paneer items");
const seq1 = /Kadhai Paneer/.test(out) && /Palak Paneer/.test(out) && /Matar Paneer/.test(out);
out = ask("REC:full", "See complete menu");
const seq2 = /Thali/.test(out) && /Chai/.test(out) && (out.match(/•/g) || []).length >= 35;
ask("what do you recommend?");
out = ask("REC:masala", "Masala items");
const seq3 = /Cheese Tomato/.test(out) && /Kadhi/.test(out);
ask("kya best hai?", );           // fresh recommend flow
out = ask("REC:both", "Best of both");
const seq4 = /Paneer:/.test(out) && /Masala:/.test(out);
for (const [n, ok] of [["flow: paneer hits+full list", seq1], ["flow: complete menu (35 items)", seq2], ["flow: masala hits", seq3], ["flow: both", seq4]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}
const TOTAL = tests.length + 76;
/* booking flow: complete + instant draft even if backend hangs */
msgs.children.length = 0;
ask("room book karna hai");
await tick();
const chipsEl = ids["agent-chips"];
const chipsUi = chipsEl && chipsEl.children.length === 3 && chipsEl.children.every((c) => c.tagName === "BUTTON") &&
  !msgs.children.map((c) => c.innerHTML).join("").includes("href=\"undefined\"");
console.log((chipsUi ? "PASS" : "FAIL") + " | booking: room chips BUTTON hain (koi href=undefined nahi)"); if (chipsUi) pass++;
ask("ROOM:standard");
ask("26 Oct - 27 Oct, 2 log");
sandbox.fetch = () => new Promise(() => {});   // backend kabhi respond nahi karta
msgs.children.length = 0;
sandbox.SMM_AGENT.handle("Ram 6287981179");
const b1 = dump();
const bookOk = /Ram/.test(b1) && /6287981179/.test(b1) && /wa\.me/.test(msgs.children.map((c) => c.innerHTML).join(""));
sandbox.fetch = () => Promise.resolve({ ok: false, json: () => ({}) });
for (const [n, ok] of [["booking: mobile ke baad TURANT WhatsApp draft (backend hang ho tab bhi)", bookOk]]) {
  console.log((ok ? "PASS" : "FAIL") + " | " + n); if (ok) pass++;
}

/* vacancy: backend/apps-script se fresh counts */
sandbox.AGENT_CONFIG = { availabilityUrl: "mock://av" };
sandbox.fetch = () => Promise.resolve({ ok: true, json: () => ({ ok: true, availability: { updatedAt: new Date().toISOString(), source: "test", vacant: { standard: 4, deluxe: 0, family: 2 } } }) });
msgs.children.length = 0; sandbox.SMM_AGENT.handle("room vacant hai kya?");
await tick();
const v3 = dump();
const vacLive = /4 vacant|4 खाली/.test(v3) && /full|फुल/.test(v3) && /2 vacant|2 खाली/.test(v3);
console.log((vacLive ? "PASS" : "FAIL") + " | vacancy: live counts from configured source"); if (vacLive) pass++;
delete sandbox.AGENT_CONFIG;

/* vacancy merge: dashboard(api) fresh + bridge stale -> dashboard jeete */
sandbox.AGENT_CONFIG = { api: "https://api.mock", availabilityUrl: "mock://bridge" };
const staleIso = new Date(Date.now() - 30 * 3600 * 1000).toISOString();
const freshIso = new Date().toISOString();
sandbox.fetch = (u) => Promise.resolve({ ok: true, json: () => (String(u).indexOf("bridge") >= 0
  ? { ok: true, availability: { updatedAt: staleIso, source: "sheet", vacant: { standard: 9, deluxe: 9, family: 9 } } }
  : { ok: true, availability: { updatedAt: freshIso, source: "dashboard", vacant: { standard: 1, deluxe: 2, family: 3 } } }) });
msgs.children.length = 0; sandbox.SMM_AGENT.handle("rooms vacant h kya");
await tick();
const v4 = dump();
const merge1 = /1 vacant|1 खाली/.test(v4) && /2 vacant|2 खाली/.test(v4) && !/isn't updated|अपडेट नहीं/.test(v4);
console.log((merge1 ? "PASS" : "FAIL") + " | vacancy: dashboard fresh jeeta, bridge stale ignore"); if (merge1) pass++;
/* ulta: bridge fresh + dashboard stale -> bridge jeete */
sandbox.fetch = (u) => Promise.resolve({ ok: true, json: () => (String(u).indexOf("bridge") >= 0
  ? { ok: true, availability: { updatedAt: freshIso, source: "sheet", vacant: { standard: 4, deluxe: 4, family: 2 } } }
  : { ok: true, availability: { updatedAt: staleIso, source: "dashboard", vacant: { standard: 0, deluxe: 0, family: 0 } } }) });
msgs.children.length = 0; sandbox.SMM_AGENT.handle("vacancy?");
await tick();
const v5 = dump();
const merge2 = /4 vacant|4 खाली/.test(v5) && !/isn't updated|अपडेट नहीं/.test(v5);
console.log((merge2 ? "PASS" : "FAIL") + " | vacancy: bridge fresh jeeta, dashboard stale ignore"); if (merge2) pass++;
/* Hinglish menu phrase */
sandbox.fetch = () => Promise.resolve({ ok: false, json: () => ({}) });
msgs.children.length = 0; sandbox.SMM_AGENT.handle("khane me kya milega");
await tick();
const v6 = dump();
const hing = !/still learning|सीख रही/.test(v6);
console.log((hing ? "PASS" : "FAIL") + " | menu: 'khane me kya milega' menu answer deta hai"); if (hing) pass++;
delete sandbox.AGENT_CONFIG;

/* FAB: avatar image + chota label */
const fabHtml = document.body.children[0] ? document.body.children[0].innerHTML : "";
const fabOk = /maya-avatar\.webp/.test(fabHtml) && /agent-fab-label/.test(fabHtml) && /Hotel Assistance/.test(fabHtml);
console.log((fabOk ? "PASS" : "FAIL") + " | fab: avatar image + 'Hotel Assistance' label"); if (fabOk) pass++;

/* category answers: poori tab list */
sandbox.fetch = () => Promise.resolve({ ok: false, json: () => ({}) });
msgs.children.length = 0; sandbox.SMM_AGENT.handle("dahi raita");
await tick();
const c1 = dump();
const cat1 = /Veg Raita/.test(c1) && /Plain Dahi/.test(c1) && !/categories:/.test(c1);
console.log((cat1 ? "PASS" : "FAIL") + " | menu: 'dahi raita' poori Dahi & Raita category dikhata hai"); if (cat1) pass++;
msgs.children.length = 0; sandbox.SMM_AGENT.handle("fast food category me kya h");
await tick();
const c2 = dump();
const cat2 = /Onion Pakoda/.test(c2) && /Maggi/.test(c2) && !/categories:/.test(c2);
console.log((cat2 ? "PASS" : "FAIL") + " | menu: 'fast food category me kya h' poori Fast Food list"); if (cat2) pass++;

/* v27: naye tabs (owner menu list 10-11-2026) — Dal tab + Dahi half +₹5 */
msgs.children.length = 0; sandbox.SMM_AGENT.handle("dal");
await tick();
const c3 = dump();
const cat3 = /Dal Fry/.test(c3) && /Dal Makhani/.test(c3) && /85/.test(c3);
console.log((cat3 ? "PASS" : "FAIL") + " | menu v27: 'dal' naya Dal tab dikhata hai (Dal Makhani half ₹85)"); if (cat3) pass++;
msgs.children.length = 0; sandbox.SMM_AGENT.handle("dahi fry kya hai");
await tick();
const c4 = dump();
const cat4 = /Dahi Fry/.test(c4) && /70/.test(c4) && /40/.test(c4);
console.log((cat4 ? "PASS" : "FAIL") + " | menu v27: naya item Dahi Fry ₹70, half ₹40 (+₹5 rule)"); if (cat4) pass++;

/* order v20: category buttons -> item buttons -> cart remove */
msgs.children.length = 0;
ask("khana khana h");
await tick();
const oc = ids["agent-chips"];
const catBtns = oc.children.length >= 7 && oc.children.every((c) => c.tagName === "BUTTON") &&
  oc.children.map((c) => c.textContent).join("|").includes("Fast Food");
console.log((catBtns ? "PASS" : "FAIL") + " | order: 'khana khana h' -> saari categories BUTTONS"); if (catBtns) pass++;
sandbox.SMM_AGENT.handle("CAT:tab-paneer");
const ic = ids["agent-chips"].children.map((c) => c.textContent).join("|");
const itemBtns = /Kadhai Paneer/.test(ic) && /← Categories/.test(ic);
console.log((itemBtns ? "PASS" : "FAIL") + " | order: category tap -> item BUTTONS"); if (itemBtns) pass++;
sandbox.SMM_AGENT.handle("ADD:tab-paneer:0");
const cc1 = ids["agent-chips"].children.map((c) => c.textContent).join("|");
sandbox.SMM_AGENT.handle("REM:0");
const cc2 = ids["agent-chips"].children.map((c) => c.textContent).join("|");
const remOk = /Kadhai Paneer/.test(cc1) && /✕/.test(cc1) && /Cart is empty|कार्ट खाली/.test(dump()) && /Mahamaya Special/.test(cc2);
console.log((remOk ? "PASS" : "FAIL") + " | order: cart me ✕ remove button kaam karta hai"); if (remOk) pass++;

/* v21: full/half choice + quantity +/− */
sandbox.SMM_AGENT.handle("OPT:tab-paneer:0");
const q1 = dump() + ids["agent-chips"].children.map((c) => c.textContent).join("|");
const optOk = /Half ₹145/.test(q1) && /➕ Full ₹250/.test(q1);
console.log((optOk ? "PASS" : "FAIL") + " | order: item tap -> Full/Half choice buttons"); if (optOk) pass++;
sandbox.SMM_AGENT.handle("ADDH:tab-paneer:0:half");
const q2 = dump();
const halfAdd = /145/.test(q2) && /(half|हाफ)/.test(q2);
console.log((halfAdd ? "PASS" : "FAIL") + " | order: Half select -> cart me half price"); if (halfAdd) pass++;
sandbox.SMM_AGENT.handle("INC:0");
const q3 = dump();
sandbox.SMM_AGENT.handle("DEC:0");
const q4 = dump();
sandbox.SMM_AGENT.handle("DEC:0");
const q5 = dump();
const qtyOk = /290/.test(q3) && /145/.test(q4) && /Cart is empty|कार्ट खाली/.test(q5);
console.log((qtyOk ? "PASS" : "FAIL") + " | order: + / − se quantity badlti hai (0 par remove)"); if (qtyOk) pass++;

/* v28: owner-sketch stepper — har cart item = ek pill (− naam +) + alag ✕ round button */
sandbox.SMM_AGENT.handle("ADD:tab-paneer:0");
sandbox.SMM_AGENT.handle("ADD:tab-masala:0");
const stepEls = ids["agent-chips"].children.filter((c) => (c.className || "").includes("agent-step"));
const xBtns = ids["agent-chips"].children.filter((c) => (c.className || "").includes("agent-x"));
const st0 = stepEls[0] ? stepEls[0].children.map((b) => b.textContent).join("") : "";
const stepOk = stepEls.length === 2 && xBtns.length === 2 &&
  st0.charAt(0) === "−" && st0.slice(-1) === "+" && st0.includes("Kadhai Paneer") &&
  stepEls.every((s) => s.children.length === 3 && s.children[0].textContent === "−" && s.children[2].textContent === "+");
console.log((stepOk ? "PASS" : "FAIL") + " | cart v28: har item ek pill (− naam +) + alag ✕ button"); if (stepOk) pass++;
sandbox.SMM_AGENT.handle("REM:1");
sandbox.SMM_AGENT.handle("REM:0");

/* v22: qty taps = SAME bubble update (koi spam nahi) + flow me default chips nahi */
msgs.children.length = 0;
sandbox.SMM_AGENT.handle("order karna hai");
sandbox.SMM_AGENT.handle("ADDH:tab-roti:0:full");
const botCount = () => ids["agent-msgs"].children.filter((c) => /bot/.test(c.className)).length;
const nBefore = botCount();
sandbox.SMM_AGENT.handle("INC:0");
sandbox.SMM_AGENT.handle("INC:0");
const nAfter = botCount();
const sameBub = nAfter === nBefore && /× 3/.test(dump());
console.log((sameBub ? "PASS" : "FAIL") + " | order: + tap par wahi bubble update hota hai (spam nahi)"); if (sameBub) pass++;
const chipsNow = ids["agent-chips"].children.map((c) => c.textContent).join("|");
const noDef = !/Rooms & rates/.test(chipsNow) && /✕/.test(chipsNow);
console.log((noDef ? "PASS" : "FAIL") + " | order: flow ke beech default chips nahi aate"); if (noDef) pass++;

/* v25: asli chip wiring — INC tap par user echo NAHI, chips cart-chips hi rahein */
const userCount = () => ids["agent-msgs"].children.filter((c) => /user/.test(c.className)).length;
const uB = userCount();
const stepEl0 = ids["agent-chips"].children.find((c) => (c.className || "").includes("agent-step"));
const incChip = stepEl0 && stepEl0.children.find((b) => b.textContent === "+");
if (incChip && incChip.onclick) incChip.onclick();
const uA = userCount();
const chipsInc = ids["agent-chips"].children.map((c) => c.textContent).join("|");
const v25a = uA === uB && /✕/.test(chipsInc) && !/Rooms & rates/.test(chipsInc);
console.log((v25a ? "PASS" : "FAIL") + " | v25: + chip tap par user bubble spam nahi, cart chips barkarar"); if (v25a) pass++;

/* v25: ORD:done (name+mobile typing step) par chips khali — default chips nahi */
sandbox.SMM_AGENT.handle("ORD:done", "✅ Send order");
const v25b = ids["agent-chips"].children.length === 0;
console.log((v25b ? "PASS" : "FAIL") + " | v25: name+mobile step par chip row khali (default chips nahi)"); if (v25b) pass++;

/* v25: flow ke bahar chip-less turn par safety net default chips laga deta hai */
sandbox.SMM_AGENT.handle("Ramesh 9876543210");
sandbox.SMM_AGENT.handle("kadhai paneer me kya kya aata hai");
const chipsNet = ids["agent-chips"].children.map((c) => c.textContent).join("|");
const v25c = /Rooms & rates/.test(chipsNet);
console.log((v25c ? "PASS" : "FAIL") + " | v25: flow ke bahar chips safety net default chips deta hai"); if (v25c) pass++;


/* ================= v30: conversation-state + intent regression (owner spec 2026-11-12) ================= */
const lastBotHtml = () => { for (let i = msgs.children.length - 1; i >= 0; i--) if ((msgs.children[i].className || "").includes("bot")) return msgs.children[i].innerHTML; return ""; };
const V = (ok, name) => { console.log((ok ? "PASS" : "FAIL") + " | v30: " + name); if (ok) pass++; };

/* 1-2: pending room flow unrelated question ko hijack NAHI karta + pending note */
ask("ROOM:start"); await tick();
const v30hj = ask("Restaurant kab tak khula hai?"); await tick();
V(/restaurant is open|रेस्टोरेंट खुला/i.test(v30hj) && !/which room|कौन सा कमरा/i.test(v30hj), "room-flow pending ho to bhi hours ka sahi jawab (hijack nahi)");
V(/pending|continue/i.test(v30hj), "jawab ke saath pending-enquiry resume note");

/* 3: cancel parked flow */
const v30c1 = ask("cancel"); await tick();
V(/cancelled the room enquiry|कैंसल कर दी/i.test(v30c1), "parked flow par 'cancel' -> confirm cancellation");

/* 4-6: cancel words */
ask("ROOM:start"); const v30c2 = ask("chhodo"); await tick();
V(/cancelled|कैंसल/i.test(v30c2), "cancel word 'chhodo'");
ask("ROOM:start"); const v30c3 = ask("rehne do"); await tick();
V(/cancelled|कैंसल/i.test(v30c3), "cancel word 'rehne do'");
ask("ROOM:start"); const v30c4 = ask("exit"); await tick();
V(/cancelled|कैंसल/i.test(v30c4), "cancel word 'exit'");

/* 7: mid-flow cancel (room chunne ke baad) */
ask("ROOM:start"); ask("standard"); await tick();
const v30c5 = ask("cancel karo"); await tick();
V(/cancelled|कैंसल/i.test(v30c5), "room select karne ke baad 'cancel karo'");

/* 8: RESUME chip/code parked flow wapas lata hai */
ask("ROOM:start"); ask("wifi hai kya?"); await tick();
const v30rs = ask("RESUME"); await tick();
V(/which room|कौन सा कमरा/i.test(v30rs), "'RESUME' se parked room-enquiry wapas");

/* 9-10: human support intent (honest handover) */
const v30h1 = ask("Mujhe aadmi se baat karni hai"); await tick();
V(/AI assistant|लाइव human/i.test(v30h1) && /tel:\+918107301306/.test(lastBotHtml()) && /wa\.me/.test(lastBotHtml()), "human request -> call+WhatsApp buttons, koi jhootha 'agent joined' nahi");
const v30h2 = ask("manager ka number do"); await tick();
V(/AI assistant|स्टाफ़/i.test(v30h2) && /tel:/.test(lastBotHtml()), "'manager ka number do' bhi human intent");

/* 11-13: topic switching room-flow se */
ask("ROOM:start"); const v30s1 = ask("lassi ka rate kya hai"); await tick();
V(/Lassi/.test(v30s1) && /₹/.test(v30s1) && !/which room/i.test(v30s1), "room-flow -> lassi price");
const v30s2 = ask("aur sweet wali?"); await tick();
V(/Sweet Lassi/.test(v30s2), "follow-up 'aur sweet wali?' -> Sweet Lassi (context memory)");
const v30s3 = ask("room ka rate?"); await tick();
V(/1,000/.test(v30s3), "follow-up ke baad room pricing par switch");

/* 14-17: aur switches */
ask("ROOM:start"); const v30s4 = ask("google maps location bhejo"); await tick();
V(/maps\?q=|place_id/.test(lastBotHtml()), "room-flow -> Google Maps link");
ask("ROOM:start"); const v30s5 = ask("upi payment chalega?"); await tick();
V(/UPI/.test(v30s5), "room-flow -> UPI payment policy");
ask("ROOM:start"); const v30s6 = ask("wi-fi hai kya?"); await tick();
V(/Wi-Fi/.test(v30s6), "room-flow -> Wi-Fi amenity");
ask("ROOM:start"); const v30s7 = ask("parking available hai?"); await tick();
V(/parking/i.test(v30s7), "room-flow -> parking amenity");

/* 18-19: delivery/takeaway verified answers */
const v30d1 = ask("ghar delivery karte ho?"); await tick();
V(/no home delivery|होम डिलीवरी नहीं/i.test(v30d1), "home delivery = NO (verified)");
const v30d2 = ask("parcel mil jayega?"); await tick();
V(/pack|parcel|पैक|पार्सल/i.test(v30d2), "parcel/takeaway = YES");

/* 20-22: timings alag-alag */
const v30t1 = ask("resturant kab tak khula hai?"); await tick();
V(/6:00 AM – 12:30 AM|सुबह 6:00/.test(v30t1), "Hinglish 'resturant kab tak khula' -> restaurant hours");
const v30t2 = ask("kitchen timing?"); await tick();
V(/Kitchen|किचन/.test(v30t2), "kitchen timing alag line");
const v30t3 = ask("hotel 24 ghante khula rehta hai?"); await tick();
V(/24×7/.test(v30t3), "hotel/desk 24x7 line");

/* 23-25: misc intents + spelling */
const v30j1 = ask("jain food milta hai?"); await tick();
V(/jain|जैन/i.test(v30j1), "Jain food answer");
const v30ci = ask("check out time kya hai?"); await tick();
V(/11:00/.test(v30ci), "check-out 11:00 AM");
const v30sp = ask("resturant timing"); await tick();
V(/6:00 AM|सुबह 6/.test(v30sp), "misspelled 'resturant' phir bhi hours");

/* 26: fallback vary + staff option */
ask("xyzzy qq blah"); await tick();
const v30f1 = ask("xyzzy qq blah"); await tick();
V(/staff|स्टाफ/.test(v30f1) && /confirm/.test(v30f1), "dusra fallback vary hota hai + staff option");

/* 27: empty message safe */
let emptyOk = true;
try { const e0 = ask(""); await tick(); emptyOk = /लिखिए|type something/i.test(e0); } catch (e) { emptyOk = false; }
V(emptyOk, "empty message par crash nahi, gentle prompt");

/* 28: no fake vacancy */
ask("kitne kamre khali hain?"); await tick(); await tick(); const v30vc = dump();
V(/24×7/.test(v30vc) && !/\d+ vacant/i.test(v30vc), "live vacancy data nahi -> honest 24x7 fallback, koi jhoothi count nahi");

/* 29: no invented price */
const v30np = ask("swimming pool ka rate?"); await tick();
V(!/₹\s?\d/.test(v30np), "non-existent facility ka koi price invent nahi hota");

/* 30: booking flow kabhi 'confirmed' claim nahi karta */
ask("ROOM:start"); ask("standard"); await tick(); ask("aaj, 2 log"); await tick();
const v30bk = ask("Ramesh 9876543210"); await tick();
V(/WhatsApp/.test(v30bk) && !/confirmed|पक्की हो गई|booked successfully/i.test(v30bk), "booking end = WhatsApp draft + advance note, koi fake confirmation nahi");

console.log(`\n${pass}/${TOTAL} tests passed`);
process.exit(pass === TOTAL ? 0 : 1);
})();
