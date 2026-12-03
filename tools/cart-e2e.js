/* cart-e2e.js — puppeteer end-to-end: pills → cart bar → sheet → WhatsApp + scroll-scoping.
   Requires: puppeteer installed (dev-only). Usage: node tools/cart-e2e.js */
const puppeteer = require("puppeteer");
let pass = 0; const results = [];
const chk = (n, ok) => { results.push([n, !!ok]); if (ok) pass++; };

(async () => {
  const b = await puppeteer.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844 });
  await p.evaluateOnNewDocument(() => {
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.href && this.href.includes("wa.me")) { window.__wa = this.href; return; } return orig.apply(this, arguments); };
  });

  /* ---- home: add items, bar visible in menu, hidden outside ---- */
  await p.goto("http://127.0.0.1:8000/#dining", { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("STEP FAIL: " + name + " — " + e.message); throw e; } };
  await step("home pill full", () => p.click('.add-pill[data-size="full"]'));
  await step("home pill half", () => p.click('.add-pill[data-size="half"]'));
  await step("home pill full 2", () => p.click('.add-pill[data-size="full"]'));
  await new Promise((r) => setTimeout(r, 300));
  const barInMenu = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden"));
  chk("home: menu section me cart bar dikhta hai", barInMenu);

  await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));   /* footer tak */
  await new Promise((r) => setTimeout(r, 500));
  const barAtFooter = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden"));
  chk("home: menu se neeche scroll par cart bar chhup jaata hai", barAtFooter === false);

  await p.evaluate(() => document.getElementById("dining").scrollIntoView({ behavior: "instant", block: "start" }));
  await new Promise((r) => setTimeout(r, 500));
  const barBack = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden"));
  chk("home: menu par wapas aane par bar phir dikhta hai", barBack);

  /* ---- sheet + WhatsApp ---- */
  await step("open cart bar", () => p.click("#cart-bar"));
  await new Promise((r) => setTimeout(r, 400));
  chk("sheet me 2 lines", (await p.$$(".ci")).length === 2);
  await p.type("#cart-name", "Ravi Sharma");
  await p.type("#cart-phone", "9876543210");
  await p.click("#cart-send");
  const typeRequired = await p.$eval("#cart-type-err", (el) => !el.classList.contains("hidden"));
  const noWaBeforeChoice = await p.evaluate(() => !window.SMM_CART.lastWa);
  chk("order type chune bina WhatsApp nahi khulta", typeRequired && noWaBeforeChoice);
  await p.click("#cart-type-takeaway");
  const typeErrCleared = await p.$eval("#cart-type-err", (el) => el.classList.contains("hidden"));
  chk("choice select karte hi validation message hat jaata hai", typeErrCleared);
  await step("send", () => p.click("#cart-send"));
  await new Promise((r) => setTimeout(r, 600));
  const wa = await p.evaluate(() => window.__wa || (window.SMM_CART && SMM_CART.lastWa) || null);
  const note = await p.$eval("#cart-note", (el) => !el.classList.contains("hidden"));
  chk("WhatsApp URL bana (naam+number+items)", !!wa && /Ravi/.test(decodeURIComponent(wa)) && /9876543210/.test(decodeURIComponent(wa)));
  chk("honest note dikha", note);
  let placedOrderNo = "";
  if (wa) {
    const d = decodeURIComponent(wa.split("text=")[1]);
    const match = d.match(/🆔 ORDER NO: (SMM-\d{6}-[A-Z2-9]{10})/);
    placedOrderNo = match ? match[1] : "";
    const shownNo = await p.$eval("#cart-order-no", (el) => el.textContent);
    const refVisible = await p.$eval("#cart-order-ref", (el) => !el.classList.contains("hidden"));
    chk("unique order number WhatsApp aur screen dono par same", !!placedOrderNo && placedOrderNo === shownNo && refVisible);
    await p.setViewport({ width: 320, height: 844 });
    const refFits = await p.evaluate(() => { const s = document.querySelector(".cart-sheet"), r = document.querySelector("#cart-order-ref").getBoundingClientRect(); const b = s.getBoundingClientRect(); return s.scrollWidth <= s.clientWidth && r.left >= b.left && r.right <= b.right + 1; });
    chk("320px mobile: cart/order reference sheet ke andar fit", refFits);
    await p.setViewport({ width: 390, height: 844 });
    await p.evaluate(() => document.querySelector("[data-lang-toggle]").click());
    const hiLabel = await p.$eval(".cart-order-ref-label", (el) => el.textContent.trim());
    chk("Hindi mode me order reference label translated", hiLabel === "आपका ऑर्डर नंबर");
    await p.evaluate(() => document.querySelector("[data-lang-toggle]").click());
    chk("msg me Full x2 ₹500 + Half x1 ₹145 + TOTAL ₹645", /\(Full\) x2 = ₹500/.test(d) && /\(Half\) x1 = ₹145/.test(d) && /TOTAL: ₹645/.test(d));
    chk("handover instruction WhatsApp msg me hai", /use this Order No\. when handing over/.test(d));
    chk("Takeaway / Parcel choice WhatsApp me hai", /ORDER TYPE: Takeaway \/ Parcel ले जाएँगे/.test(d));
  }
  await step("same order retry", () => p.click("#cart-send"));
  const retryNo = await p.evaluate(() => {
    const d = decodeURIComponent((window.SMM_CART.lastWa || "").split("text=")[1] || "");
    const m = d.match(/🆔 ORDER NO: (SMM-\d{6}-[A-Z2-9]{10})/); return m ? m[1] : "";
  });
  chk("same unchanged order retry par wahi reference rehta hai", !!placedOrderNo && retryNo === placedOrderNo);
  await p.click("#cart-type-dinein");
  const modeRefHidden = await p.$eval("#cart-order-ref", (el) => el.classList.contains("hidden"));
  chk("dine-in/takeaway badalne par purana reference hide", modeRefHidden);
  await step("dine-in order send", () => p.click("#cart-send"));
  const dinePayload = await p.evaluate(() => {
    const d = decodeURIComponent((window.SMM_CART.lastWa || "").split("text=")[1] || "");
    const m = d.match(/🆔 ORDER NO: (SMM-\d{6}-[A-Z2-9]{10})/); return { no: m ? m[1] : "", dine: /ORDER TYPE: Dine-in \/ यहीं बैठकर खाएँगे/.test(d) };
  });
  chk("Dine-in choice ke liye naya number + sahi WhatsApp type", !!dinePayload.no && dinePayload.no !== placedOrderNo && dinePayload.dine);
  await p.click('.ci-st button[data-step="1"]');
  const oldRefHidden = await p.$eval("#cart-order-ref", (el) => el.classList.contains("hidden"));
  chk("cart edit ke baad purana reference hide hota hai", oldRefHidden);
  await step("updated order send", () => p.click("#cart-send"));
  const changedNo = await p.evaluate(() => {
    const d = decodeURIComponent((window.SMM_CART.lastWa || "").split("text=")[1] || "");
    const m = d.match(/🆔 ORDER NO: (SMM-\d{6}-[A-Z2-9]{10})/); return m ? m[1] : "";
  });
  chk("items badalne par naya order reference banta hai", !!changedNo && changedNo !== dinePayload.no);
  await p.screenshot({ path: "/home/user/shots/cart-sheet.png" });
  await step("close", () => p.evaluate(() => document.getElementById("cart-close").click()));

  /* ---- restaurant subpage: same scoping ---- */
  await p.goto("http://127.0.0.1:8000/restaurant/#dining", { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await step("restaurant pill", () => p.click('.add-pill[data-size="full"]'));
  await new Promise((r) => setTimeout(r, 300));
  const rIn = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden"));
  chk("restaurant: menu me bar dikhta hai", rIn);
  await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await new Promise((r) => setTimeout(r, 500));
  const rOut = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden"));
  chk("restaurant: menu ke end ke baad bar chhup jaata hai", rOut === false);

  /* ---- non-menu page: bar kabhi nahi ---- */
  await p.goto("http://127.0.0.1:8000/rooms/", { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  const roomsBar = await p.$eval("#cart-bar", (el) => !el.classList.contains("hidden")).catch(() => false);
  chk("rooms page par cart bar nahi dikhta (cart bhara hone par bhi)", roomsBar === false);

  await b.close();
  for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
  console.log("\n" + pass + "/" + results.length + " cart e2e checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
