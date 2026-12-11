/* Owner dashboard logic — token sessionStorage me, API calls Bearer ke saath */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const api = ""; // same-origin: backend khud dashboard serve karta hai
  /* safe storage: sandboxed iframes / private mode me sessionStorage throw kar sakta hai */
  const mem = {};
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] || null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { delete mem[k]; } },
  };
  let token = store.get("smm-token") || "";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return iso; } };

  async function call(path, opts) {
    const full = api + path;   // token sirf Authorization header / HttpOnly cookie me — URL me nahi
    const res = await fetch(full, Object.assign({
      headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}),
    }, opts || {}));
    const raw = await res.text();
    let data;
    try { data = JSON.parse(raw); } catch (e) {
      const detail = String(raw || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
      data = { ok: false, error: "invalid-response", detail };
    }
    return { status: res.status, data: data && typeof data === "object" ? data : { ok: false, error: "invalid-response" } };
  }

  function showDash() {
    $("#loginbox").classList.add("hidden");
    $("#dash").classList.remove("hidden");
    $("#logout").classList.remove("hidden");
    $("#who").textContent = "· logged in";
    loadStats(); loadRows(); loadAv();
  }
  function showLogin(err) {
    token = ""; store.del("smm-token");
    $("#loginbox").classList.remove("hidden");
    $("#dash").classList.add("hidden");
    $("#logout").classList.add("hidden");
    $("#who").textContent = "";
    if (err) { $("#lerr").textContent = err; $("#lerr").classList.remove("hidden"); }
  }

  async function loadStats() {
    const r = await call("/api/stats");
    if (r.status === 401) return showLogin("Session khatam — dobara login karein.");
    const d = r.data, bs = d.byStatus || {}, bt = d.byType || {};
    $("#stats").innerHTML =
      `<div class="stat"><b>${d.total || 0}</b>Total</div>` +
      `<div class="stat"><b>${bs.pending || 0}</b>Pending</div>` +
      `<div class="stat"><b>${bs.contacted || 0}</b>Contacted</div>` +
      `<div class="stat"><b>${bt.room || 0}</b>Room enquiries</div>` +
      `<div class="stat"><b>${bt.food || 0}</b>Food orders</div>`;
  }

  async function loadAv() {
    const r = await call("/api/availability");
    const av = r.data && r.data.availability;
    if (av && av.vacant) {
      $("#av-standard").value = av.vacant.standard != null ? av.vacant.standard : 0;
      $("#av-deluxe").value = av.vacant.deluxe != null ? av.vacant.deluxe : 0;
      $("#av-family").value = av.vacant.family != null ? av.vacant.family : 0;
      $("#avwhen").textContent = av.updatedAt ? "· updated " + fmtDate(av.updatedAt) : "";
    } else { $("#avwhen").textContent = "· abhi set nahi"; }
  }
  async function saveAv() {
    const body = { vacant: {
      standard: Number($("#av-standard").value || 0),
      deluxe: Number($("#av-deluxe").value || 0),
      family: Number($("#av-family").value || 0),
    }, source: "dashboard" };
    const r = await call("/api/availability", { method: "POST", body: JSON.stringify(body) });
    if (r.status === 401) return showLogin("Session khatam — dobara login karein.");
    $("#avmsg").textContent = r.status === 200 ? "✅ Save ho gaya — Maya ab yahi batayegi." : "❌ Save nahi hua (" + r.status + ")";
    if (r.status === 200) loadAv();
  }

  async function loadRows() {
    const st = $("#filter").value;
    const r = await call("/api/enquiries" + (st ? "?status=" + st : ""));
    if (r.status === 401) return showLogin("Session khatam — dobara login karein.");
    const rows = r.data.enquiries || [];
    $("#count").textContent = "(" + rows.length + ")";
    $("#empty").textContent = rows.length ? "" : "Koi enquiry nahi mili.";
    $("#rows").innerHTML = rows.map((e) => `
      <tr>
        <td>${fmtDate(e.created)}</td>
        <td><span class="badge b-${esc(e.type)}">${esc(e.type)}</span></td>
        <td>${esc(e.name)}<br><a href="tel:+91${esc(e.phone)}">${esc(e.phone)}</a></td>
        <td><pre>${esc(e.details)}</pre><span class="muted">${esc(e.lang)} · ${esc(e.source)}</span></td>
        <td><span class="badge b-${esc(e.status)}">${esc(e.status)}</span></td>
        <td><div class="rowacts">
          <a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(e.phone)}?text=${encodeURIComponent("Namaste! Shri Maha Maya Hotel, Pallu se baat ho rahi hai — aapki enquiry ke baare me:")}">WhatsApp</a>
          ${e.status !== "contacted" ? `<button data-id="${esc(e.id)}" data-st="contacted">Mark contacted</button>` : ""}
          ${e.status !== "closed" ? `<button class="ghost" data-id="${esc(e.id)}" data-st="closed">Close</button>` : ""}
        </div></td>
      </tr>`).join("");
    $("#rows").querySelectorAll("button[data-id]").forEach((b) => b.onclick = async () => {
      await call("/api/enquiries/" + b.dataset.id, { method: "PATCH", body: JSON.stringify({ status: b.dataset.st }) });
      loadStats(); loadRows(); loadAv();
    });
  }

  $("#login").onclick = async () => {
    let r;
    try {
      r = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ password: $("#pw").value }) });
    } catch (e) { showLogin("Server se connection nahi hua — page refresh karke dobara koshish karein."); return; }
    if (r.data.ok) { token = r.data.token; store.set("smm-token", token); $("#pw").value = ""; showDash(); }
    else showLogin("Galat password — dobara koshish karein.");
  };
  $("#pw").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#login").click(); });
  $("#avsave").onclick = saveAv;
  $("#logout").onclick = async () => { try { await fetch(api + "/api/auth/logout", { method: "POST" }); } catch (e) {} showLogin(); };
  $("#refresh").onclick = () => { loadStats(); loadRows(); };
  $("#filter").onchange = loadRows;
  $("#csv").onclick = async () => {
    const r = await call("/api/enquiries");
    const rows = r.data.enquiries || [];
    const head = "created,type,name,phone,lang,status,details";
    const csv = [head].concat(rows.map((e) => [e.created, e.type, `"${e.name}"`, e.phone, e.lang, e.status, `"${String(e.details).replace(/"/g, '""')}"`].join(","))).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "enquiries-" + new Date().toISOString().slice(0, 10) + ".csv";
    a.click();
  };

  /* session check on load */
  (async () => {
    if (!token) return showLogin();
    try {
      const r = await call("/api/stats");
      r.status === 200 ? showDash() : showLogin();
    } catch (e) { showLogin("Server se connection nahi hua — page refresh karein."); }
  })();
})();

/* ================= v33 — OWNER CMS (menu + gallery) ================= */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SITE_ORIGIN = "https://shreemahamayahotelpallu.netlify.app";
  /* Existing bundle photos become editable defaults the first time a photo section is opened. */
  const PHOTO_SECTIONS = {
    gallery: { label: "Website Gallery", help: "Website ke neeche Gallery section ki tasveerein.", defaults: [
      { url: "/images/hero/hero-1.webp", alt: "Hotel front view at Pallu", cap: "The Hotel · होटल", ar: "3/3.9" },
      { url: "/images/hero/hero-2.webp", alt: "Dining hall", cap: "Dining Hall · भोजन कक्ष", ar: "3/4" },
      { url: "/images/rooms/room-standard.webp", alt: "Guest room at Shri Maha Maya", cap: "Guest Room · अतिथि कक्ष", ar: "4/3.2" },
      { url: "/images/food/food-thali.webp", alt: "Rajasthani thali", cap: "Rajasthani Thali · राजस्थानी थाली", ar: "4/3" },
      { url: "/images/hero/hero-3.webp", alt: "Hotel reception", cap: "Reception · स्वागत कक्ष", ar: "3/4.4" },
      { url: "/images/rooms/room-deluxe.webp", alt: "Guest room at Shri Maha Maya", cap: "Guest Room · अतिथि कक्ष", ar: "3/3.9" },
      { url: "/images/rooms/room-standard-2.webp", alt: "Guest room at Shri Maha Maya", cap: "Guest Room · अतिथि कक्ष", ar: "4/3" },
      { url: "/images/rooms/room-deluxe-2.webp", alt: "Guest room at Shri Maha Maya", cap: "Guest Room · अतिथि कक्ष", ar: "3/4" },
      { url: "/images/rooms/room-family-2.webp", alt: "Guest room at Shri Maha Maya", cap: "Guest Room · अतिथि कक्ष", ar: "4/3" },
      { url: "/images/rooms/room-deluxe-3.webp", alt: "Deluxe room at Shri Maha Maya", cap: "Deluxe Room · डीलक्स कक्ष", ar: "4/3.4" },
      { url: "/images/rooms/room-family-3.webp", alt: "Family room at Shri Maha Maya", cap: "Family Room · फ़ैमिली कक्ष", ar: "3/4.6" },
      { url: "/images/rooms/room-family.webp", alt: "Family room at Shri Maha Maya", cap: "Family Room · फ़ैमिली कक्ष", ar: "4/3" },
    ] },
    hero: { label: "Homepage top slider", help: "Homepage ke bade top slider ki photos. Order ko ↑/↓ se badlein.", defaults: [
      { url: "/images/hero/hero-1.webp", alt: "Hotel front view at Pallu", cap: "Hotel front view" },
      { url: "/images/hero/hero-2.webp", alt: "Dining hall at Shri Maha Maya", cap: "Dining hall" },
      { url: "/images/hero/hero-3.webp", alt: "Reception area at Shri Maha Maya", cap: "Reception area" },
    ] },
    "room-standard": { label: "Standard AC room", help: "Homepage ke Standard AC Room card/slider ki photos.", defaults: [
      { url: "/images/rooms/room-standard.webp", alt: "Standard AC room", cap: "Standard AC Room · स्टैण्डर्ड एसी कमरा" },
      { url: "/images/rooms/room-standard-2.webp", alt: "Standard AC room", cap: "Standard AC Room · स्टैण्डर्ड एसी कमरा" },
    ] },
    "room-deluxe": { label: "Deluxe AC room", help: "Homepage ke Deluxe AC Room card/slider ki photos.", defaults: [
      { url: "/images/rooms/room-deluxe-3.webp", alt: "Deluxe AC room", cap: "Deluxe AC Room · डीलक्स एसी कमरा" },
      { url: "/images/rooms/room-deluxe.webp", alt: "Deluxe AC room", cap: "Deluxe AC Room · डीलक्स एसी कमरा" },
      { url: "/images/rooms/room-deluxe-2.webp", alt: "Deluxe AC room", cap: "Deluxe AC Room · डीलक्स एसी कमरा" },
    ] },
    "room-family": { label: "Family AC room", help: "Homepage ke Family AC Room card/slider ki photos.", defaults: [
      { url: "/images/rooms/room-family-3.webp", alt: "Family AC room", cap: "Family AC Room · फ़ैमिली एसी कमरा" },
      { url: "/images/rooms/room-family.webp", alt: "Family AC room", cap: "Family AC Room · फ़ैमिली एसी कमरा" },
      { url: "/images/rooms/room-family-2.webp", alt: "Family AC room", cap: "Family AC Room · फ़ैमिली एसी कमरा" },
    ] },
  };
  const photoSection = (g) => g && g.section ? g.section : "gallery";
  const mem = {};
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] || null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { mem[k] = v; } } };
  const tok = () => store.get("smm-token") || "";
  async function call(path, opts) {
    const res = await fetch(path, Object.assign({ headers: Object.assign({ "Content-Type": "application/json" }, tok() ? { Authorization: "Bearer " + tok() } : {}) }, opts || {}));
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
  let CMS = { menu: null, gallery: null, updatedAt: "" };
  let curTab = "";
  let activePhotoSection = "gallery";

  const num = (s) => { const n = parseInt(String(s || "").replace(/[^0-9]/g, ""), 10); return isNaN(n) ? 0 : n; };
  const rs = (n) => "₹" + n;

  function items(tab) { return ((tab.featured || []).concat(tab.list || [])).slice(); }
  function tabObj() { return CMS.menu && CMS.menu[curTab]; }

  function renderTabSelect() {
    const sel = $("#cm-tab"); sel.innerHTML = "";
    if (!CMS.menu) CMS.menu = {};
    Object.entries(CMS.menu).forEach(([id, tb]) => {
      const o = document.createElement("option"); o.value = id; o.textContent = (tb.title && (tb.title.en || id)) || id; sel.appendChild(o);
    });
    if (!CMS.menu[curTab]) curTab = Object.keys(CMS.menu)[0] || "";
    sel.value = curTab;
    $("#cm-halfextra").value = tabObj() ? (tabObj().halfExtra || 0) : 0;
  }

  function renderRows() {
    const wrap = $("#cm-rows"); wrap.innerHTML = "";
    const tb = tabObj(); if (!tb) { wrap.innerHTML = '<p class="muted">Koi tab nahi — "Naya item" se shuru karein.</p>'; return; }
    const head = document.createElement("div"); head.className = "cmrow cmhead";
    head.innerHTML = "<span>Name (English)</span><span>Name (हिंदी)</span><span>Price ₹ / Half ₹</span><span>Photo URL</span><span>Special / ✕</span>";
    wrap.appendChild(head);
    items(tb).forEach((it, i) => {
      const row = document.createElement("div"); row.className = "cmrow";
      const half = it.half != null ? num(it.half) : "";
      row.innerHTML =
        `<input type="text" data-f="en" value="${esc(it.name && it.name.en)}" placeholder="Item name">` +
        `<input type="text" data-f="hi" value="${esc(it.name && it.name.hi)}" placeholder="नाम">` +
        `<span class="pair"><input type="number" data-f="price" min="0" value="${num(it.price)}"><input type="number" data-f="half" min="0" value="${half}" placeholder="auto"></span>` +
        `<input type="text" data-f="img" value="${esc(it.img || "")}" placeholder="images/food/… ya Drive link">` +
        `<span class="pair2"><label title="Chef's Special"><input type="checkbox" data-f="badge" ${it.badge ? "checked" : ""}></label><button class="ghost" data-del="${i}" title="Item hatayein">✕</button></span>`;
      wrap.appendChild(row);
    });
    wrap.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.del); const tb2 = tabObj();
      const fl = tb2.featured ? tb2.featured.length : 0;
      if (i < fl) tb2.featured.splice(i, 1); else tb2.list.splice(i - fl, 1);
      renderRows();
    }));
  }

  function collectRows() {
    const tb = tabObj(); if (!tb) return;
    const rows = [...$("#cm-rows").querySelectorAll(".cmrow:not(.cmhead)")];
    const next = rows.map((r) => {
      const g = (f) => r.querySelector(`[data-f="${f}"]`);
      const it = { name: { en: g("en").value.trim() || "Item", hi: g("hi").value.trim() || g("en").value.trim() }, price: rs(num(g("price").value)) };
      if (g("badge").checked) it.badge = true;
      if (g("img").value.trim()) it.img = g("img").value.trim();
      if (g("half").value !== "") it.half = rs(num(g("half").value));
      return it;
    }).filter((it) => it.name.en !== "Item" || it.price !== "₹0");
    /* featured = badge/photo wale upar? Nahi — order preserve: pehle featured count tak featured me, baaki list me */
    const oldF = (tb.featured || []).length;
    tb.featured = next.slice(0, Math.min(oldF, next.length));
    tb.list = next.slice(tb.featured.length);
    tb.halfExtra = num($("#cm-halfextra").value);
    if (!tb.title) tb.title = { en: curTab, hi: curTab };
  }

  function seedMissingPhotoSections() {
    if (!Array.isArray(CMS.gallery)) CMS.gallery = [];
    const present = new Set(CMS.gallery.map(photoSection));
    let added = 0;
    Object.keys(PHOTO_SECTIONS).forEach((section) => {
      if (present.has(section)) return;
      PHOTO_SECTIONS[section].defaults.forEach((g) => { CMS.gallery.push(Object.assign({ section }, g)); added++; });
    });
    return added;
  }
  function photoPreviewUrl(url) {
    const s = String(url || "");
    if (/^https?:\/\//i.test(s) || /^data:image\//i.test(s)) return s;
    return SITE_ORIGIN + "/" + s.replace(/^\/+/, "");
  }
  function movePhoto(index, direction) {
    const group = (CMS.gallery || []).map((g, i) => photoSection(g) === activePhotoSection ? i : -1).filter((i) => i >= 0);
    const pos = group.indexOf(index), other = group[pos + direction];
    if (pos < 0 || other == null) return;
    [CMS.gallery[index], CMS.gallery[other]] = [CMS.gallery[other], CMS.gallery[index]];
    renderGal(); status("Photo order badla — Save dabayein.");
  }
  function renderGal() {
    const grid = $("#gal-grid"); grid.innerHTML = "";
    const def = PHOTO_SECTIONS[activePhotoSection] || PHOTO_SECTIONS.gallery;
    $("#galhelp").textContent = def.help;
    const entries = (CMS.gallery || []).map((g, i) => ({ g, i })).filter(({ g }) => photoSection(g) === activePhotoSection);
    entries.forEach(({ g, i }, pos) => {
      const f = document.createElement("figure");
      f.innerHTML = `<img src="${esc(photoPreviewUrl(g.url))}" alt="${esc(g.alt || "")}" loading="lazy"><div class="gal-tools"><button class="ghost" data-gup="${i}" title="Upar le jaayein" ${pos === 0 ? "disabled" : ""}>↑</button><button class="ghost" data-gdown="${i}" title="Neeche le jaayein" ${pos === entries.length - 1 ? "disabled" : ""}>↓</button><button data-gdel="${i}" title="Hatayein">✕</button></div><figcaption>${esc(g.cap || g.alt || "")}</figcaption>`;
      grid.appendChild(f);
    });
    grid.querySelectorAll("[data-gup]").forEach((b) => b.addEventListener("click", () => movePhoto(Number(b.dataset.gup), -1)));
    grid.querySelectorAll("[data-gdown]").forEach((b) => b.addEventListener("click", () => movePhoto(Number(b.dataset.gdown), 1)));
    grid.querySelectorAll("[data-gdel]").forEach((b) => b.addEventListener("click", () => {
      const n = entries.length;
      if (n <= 1) return status("Kam se kam ek photo is section me rehni chahiye.");
      CMS.gallery.splice(Number(b.dataset.gdel), 1); renderGal(); status("Photo hatayi — Save dabayein.");
    }));
  }

  const status = (s) => { $("#cm-status").textContent = s; };

  async function loadCMS() {
    status("Load ho raha hai…");
    const r = await call("/api/content");
    if (r.status === 401) { status("Login zaroori."); return; }
    CMS.menu = r.data && r.data.menu ? r.data.menu : {};
    CMS.gallery = r.data && Array.isArray(r.data.gallery) ? r.data.gallery : [];
    const seededPhotos = seedMissingPhotoSections();
    CMS.updatedAt = (r.data && r.data.updatedAt) || "";
    $("#cmwhen").textContent = CMS.updatedAt ? "· saved " + CMS.updatedAt.slice(0, 16).replace("T", " ") : "· abhi koi CMS content nahi (site bundle menu use karti hai)";
    curTab = Object.keys(CMS.menu)[0] || "";
    renderTabSelect(); renderRows(); renderGal();
    const loadStatus = r.data && r.data.source === "none" ? "CMS khali — pehli baar Save karne par site par live hoga." : "Load ho gaya.";
    status(loadStatus + (seededPhotos ? " Current site ke slider/rooms/gallery photos edit list me load hain." : ""));
  }

  async function saveCMS() {
    collectRows();
    status("Save ho raha hai…");
    const r = await call("/api/content", { method: "PUT", body: JSON.stringify({ menu: CMS.menu, gallery: CMS.gallery }) });
    if (r.status === 401) return status("Session khatam — dobara login karein.");
    if (!r.data.ok) return status("Save fail: " + (r.data.error || "unknown") + (r.data.error === "cms-not-configured" ? " (Render par CMS_URL/CMS_TOKEN env set karein)" : ""));
    CMS.updatedAt = r.data.updatedAt || new Date().toISOString();
    $("#cmwhen").textContent = "· saved " + CMS.updatedAt.slice(0, 16).replace("T", " ");
    status("✅ Save ho gaya — website par ≈1 minute me live.");
  }

  async function uploadPhoto() {
    const inp = $("#gal-file"); const f = inp.files && inp.files[0];
    if (!f) return ($("#galmsg").textContent = "Pehle photo chunein.");
    if (f.size > 4 * 1024 * 1024) return ($("#galmsg").textContent = "Photo 4MB se chhoti ho.");
    const section = PHOTO_SECTIONS[activePhotoSection] ? activePhotoSection : "gallery";
    seedMissingPhotoSections();
    const count = (CMS.gallery || []).filter((g) => photoSection(g) === section).length;
    const max = section === "gallery" ? 24 : 12;
    if (count >= max) return ($("#galmsg").textContent = "Is section me maximum " + max + " photos ho sakti hain.");
    $("#galmsg").textContent = "Upload ho rahi hai…";
    let r;
    try {
      const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error("file-read-failed")); fr.readAsDataURL(f); });
      r = await call("/api/upload", { method: "POST", body: JSON.stringify({ dataUrl }) });
    } catch (e) {
      $("#galmsg").textContent = "Upload fail: photo read ya server connection nahi hua. Internet check karke dobara koshish karein.";
      return;
    }
    if (r.status === 401) { $("#galmsg").textContent = "Session khatam — logout karke dobara login karein."; return; }
    if (!r.data.ok) {
      const code = r.data.error || ("http-" + r.status);
      const detail = String(r.data.detail || "").replace(/\s+/g, " ").trim().slice(0, 140);
      const help = {
        "bad-token": "Render CMS_TOKEN aur Apps Script TOKEN match nahi karte.",
        "cms-not-configured": "Backend par CMS_URL/CMS_TOKEN configure nahi hain.",
        "cms-unreachable": "Backend Apps Script tak nahi pahunch saka.",
        "cms-timeout": "Apps Script ne time par jawab nahi diya; chhoti photo try karein.",
        "cms-invalid-response": "Apps Script ne error page diya; latest Code.gs deployment aur Drive permission check karein.",
        "invalid-response": "Backend ka response samajh nahi aaya; backend deploy/logs check karein.",
        "drive-upload-failed": "Google Drive upload fail hua. Drive access/quota check karein."
      };
      const reason = help[code] || (code === "too-large" || code === "payload-too-large" ? "Photo 4 MB se chhoti karke dobara try karein." : code);
      $("#galmsg").textContent = "Upload fail: " + reason + (detail ? " — " + detail : "");
      return;
    }
    const base = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    CMS.gallery = CMS.gallery || [];
    CMS.gallery.push({ section, url: r.data.url, alt: base || "Shri Maha Maya", cap: base || "" });
    renderGal(); inp.value = "";
    $("#galmsg").textContent = "";
    status(PHOTO_SECTIONS[section].label + " me photo jud gayi — 'Save to website' dabayein.");
  }

  function wire() {
    const m = $("#cmstab-menu"), g = $("#cmstab-gal");
    const show = (which) => {
      $("#cms-menu").classList.toggle("hidden", which !== "menu");
      $("#cms-gal").classList.toggle("hidden", which !== "gal");
      m.className = which === "menu" ? "" : "ghost"; g.className = which === "gal" ? "" : "ghost";
    };
    m.addEventListener("click", () => show("menu"));
    g.addEventListener("click", () => show("gal"));
    $("#gal-scope").addEventListener("change", (e) => {
      activePhotoSection = PHOTO_SECTIONS[e.target.value] ? e.target.value : "gallery";
      renderGal(); $("#galmsg").textContent = "";
    });
    $("#cm-tab").addEventListener("change", (e) => { collectRows(); curTab = e.target.value; $("#cm-halfextra").value = tabObj() ? (tabObj().halfExtra || 0) : 0; renderRows(); });
    $("#cm-add").addEventListener("click", () => {
      collectRows(); if (!CMS.menu[curTab]) CMS.menu[curTab] = { title: { en: curTab || "New Tab", hi: curTab || "New Tab" }, featured: [], list: [] };
      tabObj().list.push({ name: { en: "", hi: "" }, price: "₹0" }); renderRows();
    });
    $("#cm-save").addEventListener("click", saveCMS);
    $("#cm-import").addEventListener("click", async () => {
      status("Site se menu import ho raha hai…");
      const r = await call("/api/admin/seed-menu");
      if (r.status === 401) return status("Login zaroori.");
      if (!r.data.ok) return status("Import fail: " + (r.data.error || "unknown"));
      CMS.menu = r.data.menu;
      CMS.gallery = CMS.gallery || [];
      curTab = Object.keys(CMS.menu)[0] || "";
      renderTabSelect(); renderRows();
      status("✅ Poora site menu editor me aa gaya — edit karke Save karein.");
    });
    $("#cm-reload").addEventListener("click", loadCMS);
    $("#gal-up").addEventListener("click", uploadPhoto);
  }
  document.addEventListener("DOMContentLoaded", () => { if ($("#cm-save")) wire(); });
  /* dashboard login ke baad CMS bhi load ho */
  const obs = setInterval(() => {
    const d = document.querySelector("#dash");
    if (d && !d.classList.contains("hidden") && !window.__cmsLoaded) { window.__cmsLoaded = 1; loadCMS(); clearInterval(obs); }
  }, 400);
})();
