/* =====================================================================
   श्री महा माया — ENQUIRY BACKEND (zero-dependency Node.js)
   ---------------------------------------------------------------------
   Run:  OWNER_PASSWORD="strong-password" node server/server.js
   Env:  PORT (default 8787) · OWNER_PASSWORD (required) ·
         DATA_DIR (default ./data) · ALLOWED_ORIGIN (e.g. https://shreemahamayahotelpallu.netlify.app)
   Endpoints:
     GET  /api/health
     POST /api/enquiries            {name, phone, type, details, lang, source}  (public, rate-limited)
     POST /api/auth/login           {password}  -> {token}
     GET  /api/enquiries?status=    Bearer token
     PATCH /api/enquiries/:id       Bearer token {status: pending|contacted|closed}
     GET  /api/stats                Bearer token
     GET  /api/availability         (public) aaj ki vacancy counts
     GET  /api/content              (public) v33 owner-CMS: menu+gallery JSON (60s cache, GAS fallback)
     PUT  /api/content              Bearer token {menu, gallery} -> Apps Script sheet me save
     POST /api/upload               Bearer token {dataUrl} -> Drive photo, {url} wapas
     POST /api/availability         Bearer token YA X-Sync-Token (env AVAILABILITY_TOKEN; billing-app push)
                                    {vacant:{standard,deluxe,family}, source?, note?}
     GET  /admin/                   dashboard (login inside)
   Security: hashed password compare (timing-safe), HMAC session tokens
   (12h), body cap 10KB, per-IP rate limit, security headers, no deps.
   ===================================================================== */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const vm = require("vm");

const PORT = Number(process.env.PORT || 8787);
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || "";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";
const ADMIN_DIR = path.join(__dirname, "admin");
const DB = path.join(DATA_DIR, "enquiries.json");
const AV = path.join(DATA_DIR, "availability.json");   // aaj ki vacancy (dashboard ya billing-app adapter se)
const CMS_URL = process.env.CMS_URL || "";               // v33: Apps Script /exec URL (owner CMS)
const CMS_TOKEN = process.env.CMS_TOKEN || "";           // v33: Apps Script TOKEN (setcontent/upload ke liye)
const CMS_CACHE = path.join(DATA_DIR, "content.json");   // v33: CMS ka local cache (GAS down ho to bhi site chale)
const TOKEN_TTL = 12 * 60 * 60 * 1000;

if (!OWNER_PASSWORD) { console.error("FATAL: set OWNER_PASSWORD env variable."); process.exit(1); }
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB)) fs.writeFileSync(DB, "[]");

/* Session signing key: alag random secret (password-hash se nahi) — token se password brute-force nahi ho sakta.
   Env SESSION_SECRET de sakte hain, warna ek baar random banakar DATA_DIR me save hota hai. */
let SESSION_KEY = process.env.SESSION_SECRET || "";
const SECRET_FILE = path.join(DATA_DIR, ".session-secret");
if (!SESSION_KEY) { try { SESSION_KEY = fs.readFileSync(SECRET_FILE, "utf8").trim(); } catch (e) { /* first run */ } }
if (!SESSION_KEY) {
  SESSION_KEY = crypto.randomBytes(32).toString("hex");
  try { fs.writeFileSync(SECRET_FILE, SESSION_KEY, { mode: 0o600 }); } catch (e) { /* read-only disk: key lives till restart */ }
}
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/* ---------- helpers ---------- */
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const PASS_HASH = sha(OWNER_PASSWORD);
const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_KEY).update(body).digest("base64url");
  return body + "." + sig;
};
const verify = (token) => {
  try {
    const [body, sig] = String(token).split(".");
    const expect = crypto.createHmac("sha256", SESSION_KEY).update(body).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
};
const readDB = () => { try { return JSON.parse(fs.readFileSync(DB, "utf8")); } catch { return []; } };
/* Dashboard/token vacancy write ko durable Google Sheet (Apps Script bridge) me bhi mirror karo.
   Render ka /tmp datastore restart/redeploy par khali ho jata hai; Sheet hamesha rahti hai.
   Env: AVAILABILITY_SYNC_URL = Apps Script /exec URL, AVAILABILITY_TOKEN = sync token. */
function syncAVtoSheet(rec) {
  const u = String(process.env.AVAILABILITY_SYNC_URL || "");
  const tk = String(process.env.AVAILABILITY_TOKEN || "");
  if (!u || !tk || !rec) return;
  const body = JSON.stringify({ token: tk, vacant: rec.vacant, source: String(rec.source || "dashboard").slice(0, 40) });
  try {
    Promise.resolve(fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body }))
      .then(() => {}, () => {});
  } catch (e) { /* fire-and-forget */ }
}
/* Nayi enquiry ki turant Telegram notification (owner tak). Fire-and-forget, zero-dep.
   Env: TELEGRAM_BOT_TOKEN (BotFather se), TELEGRAM_CHAT_ID (owner ki chat id);
   optional TELEGRAM_API_BASE (sirf local test ke liye). */
function notifyTelegram(row) {
  const tok = String(process.env.TELEGRAM_BOT_TOKEN || "");
  const chat = String(process.env.TELEGRAM_CHAT_ID || "");
  if (!tok || !chat || !row) return;
  const base = String(process.env.TELEGRAM_API_BASE || "https://api.telegram.org");
  const digits = String(row.phone || "").replace(/\D/g, "").slice(-10);
  const lines = [
    "🏨 Nayi enquiry — Shri Maha Maya Hotel",
    "Type: " + (row.type || "?") + "  ·  Lang: " + (row.lang || "en") + "  ·  Source: " + (row.source || "web"),
    "👤 Name: " + (row.name || "-"),
    "📞 Mobile: " + (row.phone || "-"),
  ];
  if (row.details) lines.push("📝 " + String(row.details).slice(0, 400));
  lines.push("🕒 " + (row.created || new Date().toISOString()));
  if (/^[6-9]\d{9}$/.test(digits)) lines.push("💬 Reply on WhatsApp: https://wa.me/91" + digits);
  lines.push("⚠️ Booking confirm tabhi jab hotel staff confirm kare.");
  const body = JSON.stringify({ chat_id: chat, text: lines.join("\n") });
  try {
    Promise.resolve(fetch(base + "/bot" + tok + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body }))
      .then(() => {}, () => {});
  } catch (e) { /* fire-and-forget */ }
}
/* ---------- v33 owner CMS: Apps Script proxy + 60s cache ---------- */
let cmsMem = null, cmsMemAt = 0;
const readCMSCache = () => { try { return JSON.parse(fs.readFileSync(CMS_CACHE, "utf8")); } catch { return null; } };
async function fetchCMS(force) {
  const now = Date.now();
  if (!force && cmsMem && now - cmsMemAt < 60000) return { data: cmsMem, source: "live" };
  if (!CMS_URL) { const c = cmsMem || readCMSCache(); return c ? { data: c, source: cmsMem ? "live" : "cache" } : { data: null, source: "none" }; }
  try {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 9000);
    const r = await fetch(CMS_URL + "?action=content", { signal: ac.signal, redirect: "follow" });
    clearTimeout(to);
    if (!r.ok) throw new Error("http-" + r.status);
    const j = await r.json();
    if (j && j.ok && (j.menu || j.gallery)) {
      cmsMem = { menu: j.menu || null, gallery: j.gallery || null, updatedAt: j.updatedAt || "" };
      cmsMemAt = now;
      try { fs.writeFileSync(CMS_CACHE, JSON.stringify(cmsMem)); } catch (e) { /* read-only disk: mem cache kaafi */ }
      return { data: cmsMem, source: "live" };
    }
    throw new Error("bad-payload");
  } catch (e) {
    const c = cmsMem || readCMSCache();
    return c ? { data: c, source: "cache" } : { data: null, source: "none" };
  }
}
async function cmsPost(body) {   // server→GAS: token server ke env se, browser se kabhi nahi
  if (!CMS_URL || !CMS_TOKEN) return { ok: false, error: "cms-not-configured" };
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 25000);
  try {
    const r = await fetch(CMS_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ token: CMS_TOKEN }, body)), signal: ac.signal, redirect: "follow" });
    clearTimeout(to);
    const raw = await r.text();
    let j;
    try { j = JSON.parse(raw); } catch (e) {
      const detail = String(raw || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
      return { ok: false, error: "cms-invalid-response", httpStatus: r.status, detail };
    }
    if (!j || typeof j !== "object" || Array.isArray(j)) return { ok: false, error: "cms-invalid-response", httpStatus: r.status };
    if (!r.ok && j.ok !== false) return { ok: false, error: "cms-http-" + r.status, httpStatus: r.status };
    if (j.ok) { cmsMem = null; cmsMemAt = 0; }   // agla GET taaza padhe
    return j;
  } catch (e) { clearTimeout(to); return { ok: false, error: e && e.name === "AbortError" ? "cms-timeout" : "cms-unreachable" }; }
}
const readBigBody = (req, cap) => new Promise((resolve, reject) => {
  let n = 0; const chunks = [];
  req.on("data", (c) => { n += c.length; if (n > cap) { reject(new Error("too-large")); req.destroy(); return; } chunks.push(c); });
  req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  req.on("error", reject);
});
const readAV = () => { try { return JSON.parse(fs.readFileSync(AV, "utf8")); } catch { return null; } };
const writeAV = (obj) => {
  const tmp = AV + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, AV);
};
const writeDB = (rows) => {   // atomic write
  const tmp = DB + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
  fs.renameSync(tmp, DB);
};
const send = (res, code, obj, extra) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  }, extra || {}));
  res.end(body);
};
const cors = (res) => {
  if (ALLOWED_ORIGIN) { res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN); }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, OPTIONS");
};
/* simple in-memory rate limit: 6 enquiries / 10 min per IP */
const hits = new Map();
const loginHits = new Map();   // owner-login: 8 galat koshish / 10 min per IP
setInterval(() => { const now = Date.now(); for (const m of [hits, loginHits]) for (const [k, v] of m) if (now - v.t > 600000) m.delete(k); }, 60000);
const loginLimited = (ip) => {
  const now = Date.now(), h = loginHits.get(ip) || { n: 0, t: now };
  if (now - h.t > 600000) { h.n = 0; h.t = now; }
  h.n++; loginHits.set(ip, h);
  return h.n > 8;
};
const limited = (ip) => {
  const now = Date.now(), h = hits.get(ip) || { n: 0, t: now };
  if (now - h.t > 600000) { h.n = 0; h.t = now; }
  h.n++; hits.set(ip, h);
  return h.n > 6;
};
const readBody = (req) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  let killed = false;
  req.on("data", (c) => { size += c.length; if (size > 10240) { if (!killed) { killed = true; reject(new Error("too-large")); } } else if (!killed) chunks.push(c); });
  req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  req.on("error", reject);
});
/* X-Forwarded-For ka PEHLA hissa client khud likh sakta hai (spoof) — proxy ka jodha hua ANTIM hissa lete hain.
   Agar 2 proxy lagte hain (jaise Cloudflare + host) to env TRUST_PROXY_HOPS=2 rakhein. */
const HOPS = Math.max(1, Number(process.env.TRUST_PROXY_HOPS || 1));
const ipOf = (req) => {
  const xs = String(req.headers["x-forwarded-for"] || "").split(",").map((x) => x.trim()).filter(Boolean);
  return xs.length ? xs[Math.max(0, xs.length - HOPS)] : (req.socket.remoteAddress || "?");
};
async function jsonBody(req) {
  let raw;
  try { raw = await readBody(req); } catch (e) { return { tooLarge: true }; }
  try { return { json: JSON.parse(raw) }; } catch (e) { return { bad: true }; }
}

/* ---------- validation ---------- */
const VALID_TYPES = ["room", "food", "general", "complaint"];
function validateEnquiry(b) {
  const e = {};
  const name = String(b.name || "").trim(), phone = String(b.phone || "").trim();
  const details = String(b.details || "").trim();
  if (name.length < 2 || name.length > 60) e.name = "invalid";
  if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10)) && phone !== "-") e.phone = "invalid";
  if (!VALID_TYPES.includes(b.type)) e.type = "invalid";
  if (details.length > 1000) e.details = "too-long";
  return { ok: Object.keys(e).length === 0, errors: e, clean: { name, phone, type: b.type, details, lang: b.lang === "hi" ? "hi" : "en", source: String(b.source || "web").slice(0, 40) } };
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, "http://x");
  const p = url.pathname;

  try {
    /* --- health --- */
    if (p === "/api/health" && req.method === "GET") return send(res, 200, { ok: true, service: "smm-enquiries", time: new Date().toISOString() });

    /* --- public: aaj ki vacancy (Maya isi se batati hai; sirf counts, koi guest data nahi) --- */
    if (p === "/api/availability" && req.method === "GET") {
      return send(res, 200, { ok: true, availability: readAV() });
    }

    /* --- v33 public: owner-CMS content (menu+gallery). Site hydrate karti hai; na ho to bundle fallback --- */
    if (p === "/api/content" && req.method === "GET") {
      const c = await fetchCMS(false);
      return send(res, 200, { ok: true, source: c.source, menu: c.data ? c.data.menu : null, gallery: c.data ? c.data.gallery : null, updatedAt: c.data ? c.data.updatedAt : "" });
    }

    /* --- public: create enquiry --- */
    if (p === "/api/enquiries" && req.method === "POST") {
      if (limited(ipOf(req))) return send(res, 429, { ok: false, error: "too-many-requests", retryAfterSec: 600 });
      const jb = await jsonBody(req);
      if (jb.tooLarge) return send(res, 413, { ok: false, error: "payload-too-large" });
      if (jb.bad) return send(res, 400, { ok: false, error: "bad-json" });
      const v = validateEnquiry(jb.json);
      if (!v.ok) return send(res, 400, { ok: false, error: "validation", fields: v.errors });
      const rows = readDB();
      const row = Object.assign({ id: crypto.randomUUID(), created: new Date().toISOString(), status: "pending", ip: sha(ipOf(req)).slice(0, 12) }, v.clean);
      rows.push(row); writeDB(rows);
      notifyTelegram(row);
      return send(res, 201, { ok: true, id: row.id, status: row.status, note: "Enquiry received. Booking/order is confirmed ONLY after hotel staff confirms." });
    }

    /* --- auth --- */
    if (p === "/api/auth/login" && req.method === "POST") {
      if (loginLimited(ipOf(req))) return send(res, 429, { ok: false, error: "too-many-attempts", retryAfterSec: 600 });
      const jb = await jsonBody(req);
      if (jb.tooLarge) return send(res, 413, { ok: false, error: "payload-too-large" });
      if (jb.bad) return send(res, 400, { ok: false, error: "bad-json" });
      const given = sha(String((jb.json && jb.json.password) || ""));
      if (!safeEq(given, PASS_HASH)) return send(res, 401, { ok: false, error: "wrong-password" });
      loginHits.delete(ipOf(req));
      const token = sign({ role: "owner", exp: Date.now() + TOKEN_TTL });
      return send(res, 200, { ok: true, token }, {
        "Set-Cookie": `smm_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${TOKEN_TTL / 1000}${process.env.COOKIE_SECURE === "0" ? "" : "; Secure"}`,
      });
    }

    if (p === "/api/auth/logout" && req.method === "POST") {
      return send(res, 200, { ok: true }, { "Set-Cookie": "smm_token=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
    }

    /* --- owner-only --- */
    /* token: header > cookie (URL me token nahi — logs/referrer me leak hota hai) */
    const cookieToken = (() => { const m = (req.headers.cookie || "").match(/smm_token=([^;]+)/); return m ? decodeURIComponent(m[1]) : ""; })();
    const auth = (req.headers.authorization || "").replace(/^Bearer\s+/i, "") || cookieToken;
    const session = verify(auth);
    const syncOk = !!process.env.AVAILABILITY_TOKEN &&
      safeEq(req.headers["x-sync-token"] || "", process.env.AVAILABILITY_TOKEN) &&
      p === "/api/availability" && req.method !== "GET";
    const needAuth = ((p.startsWith("/api/enquiries") && req.method !== "POST") || p === "/api/stats" ||
      (p === "/api/availability" && req.method !== "GET") ||
      (p === "/api/content" && req.method !== "GET") || p === "/api/upload" || p === "/api/admin/seed-menu") && !syncOk;
    if (needAuth && !session) return send(res, 401, { ok: false, error: "login-required" });

    if (p === "/api/enquiries" && req.method === "GET") {
      let rows = readDB().reverse();
      const st = url.searchParams.get("status");
      if (st) rows = rows.filter((r) => r.status === st);
      return send(res, 200, { ok: true, count: rows.length, enquiries: rows.map((r) => Object.assign({}, r, { ip: undefined })) });
    }
    const m = p.match(/^\/api\/enquiries\/([\w-]+)$/);
    if (m && req.method === "PATCH") {
      const jb = await jsonBody(req);
      if (jb.tooLarge) return send(res, 413, { ok: false, error: "payload-too-large" });
      if (jb.bad) return send(res, 400, { ok: false, error: "bad-json" });
      if (!["pending", "contacted", "closed"].includes(jb.json.status)) return send(res, 400, { ok: false, error: "bad-status" });
      const rows = readDB(); const row = rows.find((r) => r.id === m[1]);
      if (!row) return send(res, 404, { ok: false, error: "not-found" });
      row.status = jb.json.status; row.updated = new Date().toISOString(); writeDB(rows);
      return send(res, 200, { ok: true, id: row.id, status: row.status });
    }
    if (p === "/api/availability" && (req.method === "POST" || req.method === "PUT")) {
      const jb = await jsonBody(req);
      if (jb.tooLarge) return send(res, 413, { ok: false, error: "payload-too-large" });
      if (jb.bad) return send(res, 400, { ok: false, error: "bad-json" });
      const v = (jb.json || {}).vacant || {};
      const clean = {};
      for (const k of ["standard", "deluxe", "family"]) {
        const n = Number(v[k]);
        if (!Number.isInteger(n) || n < 0 || n > 10) return send(res, 400, { ok: false, error: "bad-vacant", field: k });
        clean[k] = n;
      }
      const rec = {
        updatedAt: new Date().toISOString(),
        source: String((jb.json || {}).source || "manual").slice(0, 40),
        vacant: clean,
        note: String((jb.json || {}).note || "").slice(0, 200),
      };
      writeAV(rec);
      syncAVtoSheet(rec);
      return send(res, 200, { ok: true, availability: rec });
    }
    if (p === "/api/stats" && req.method === "GET") {
      const rows = readDB();
      const by = (k) => rows.reduce((a, r) => (a[r[k]] = (a[r[k]] || 0) + 1, a), {});
      return send(res, 200, { ok: true, total: rows.length, byStatus: by("status"), byType: by("type") });
    }

    /* --- v33 owner: menu+gallery save (dashboard → yahan → Apps Script sheet) --- */
    if (p === "/api/content" && (req.method === "PUT" || req.method === "POST")) {
      let raw; try { raw = await readBigBody(req, 2 * 1024 * 1024); } catch (e) { return send(res, 413, { ok: false, error: "payload-too-large" }); }
      let j; try { j = JSON.parse(raw); } catch (e) { return send(res, 400, { ok: false, error: "bad-json" }); }
      if (j.menu !== null && (typeof j.menu !== "object" || Array.isArray(j.menu))) return send(res, 400, { ok: false, error: "bad-menu" });
      if (j.gallery !== null && !Array.isArray(j.gallery)) return send(res, 400, { ok: false, error: "bad-gallery" });
      const out = await cmsPost({ action: "setcontent", menu: j.menu || null, gallery: j.gallery || null });
      return send(res, out.ok ? 200 : 502, out);
    }

    /* --- v33 owner: editor ko live site ke bundle menu se seed karein (CMS khali ho to partial-save se bachaav) --- */
    if (p === "/api/admin/seed-menu" && req.method === "GET") {
      /* pehle backend ke saath aaya taaza menu snapshot (Netlify limited/purani ho to bhi sahi menu),
         warna fallback: live site ka menu.js */
      let code = "";
      try { code = fs.readFileSync(path.join(__dirname, "seed", "menu.js"), "utf8"); } catch (e) { code = ""; }
      if (!code) {
        const origin = ALLOWED_ORIGIN || "https://shreemahamayahotelpallu.netlify.app";
        const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 9000);
        const r = await fetch(origin.replace(/\/$/, "") + "/assets/js/menu.js", { signal: ac.signal });
        clearTimeout(to);
        if (!r.ok) throw new Error("http-" + r.status);
        code = await r.text();
      }
      try {
        const sandbox = { window: {} };
        vm.runInNewContext(code, sandbox, { timeout: 3000 });
        const menu = sandbox.window && sandbox.window.MENU;
        if (!menu || typeof menu !== "object" || !Object.keys(menu).length) throw new Error("bad-menu");
        return send(res, 200, { ok: true, menu });
      } catch (e) {
        return send(res, 502, { ok: false, error: "seed-failed", detail: String(e.message || e).slice(0, 80) });
      }
    }

    /* --- v33 owner: photo upload (base64 → Drive par public-view URL) --- */
    if (p === "/api/upload" && req.method === "POST") {
      let raw; try { raw = await readBigBody(req, 8 * 1024 * 1024); } catch (e) { return send(res, 413, { ok: false, error: "payload-too-large" }); }
      let j; try { j = JSON.parse(raw); } catch (e) { return send(res, 400, { ok: false, error: "bad-json" }); }
      if (!/^data:image\/(png|jpe?g|webp);base64,/.test(String(j.dataUrl || ""))) return send(res, 400, { ok: false, error: "bad-image" });
      const out = await cmsPost({ action: "upload", dataUrl: j.dataUrl });
      return send(res, out.ok ? 200 : 502, out);
    }

    /* --- friendly roots: backend URL khole to seedha dashboard --- */
    if (req.method === "GET" && (p === "/" || p === "" )) {
      res.writeHead(302, { Location: "/admin/" });
      return res.end();
    }
    if (req.method === "GET" && p === "/admin") {
      res.writeHead(302, { Location: "/admin/" });
      return res.end();
    }

    /* --- admin dashboard static --- */
    if (p === "/admin/" || p === "/admin/index.html") {
      const f = path.join(ADMIN_DIR, "index.html");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Cache-Control": "no-store" });
      return res.end(fs.readFileSync(f));
    }
    if (p === "/admin/admin.js") {
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(fs.readFileSync(path.join(ADMIN_DIR, "admin.js")));
    }

    if (req.method === "GET" && !p.startsWith("/api/")) {
      const html = "<!doctype html><meta charset=utf-8><title>Shri Maha Maya Backend</title>" +
        "<body style='font:15px/1.7 system-ui,sans-serif;background:#FAF6EC;color:#241a1e;display:grid;place-items:center;min-height:90vh;margin:0'>" +
        "<div style='text-align:center;max-width:34rem;padding:24px'><h1 style='font-size:1.3rem'>श्री महा माया — Enquiry Backend</h1>" +
        "<p>Ye server sirf enquiries save karta hai. Owner dashboard yahan hai:</p>" +
        "<p><a style='background:#5E1628;color:#FAF6EC;padding:12px 22px;border-radius:999px;text-decoration:none' href='/admin/'>Open Owner Dashboard →</a></p>" +
        "<p style='opacity:.7;font-size:.85rem'>Developers: API docs — docs/SETUP-GUIDE.md</p></div></body>";
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }
    return send(res, 404, { ok: false, error: "not-found" });
  } catch (err) {
    return send(res, err.message === "too-large" ? 413 : 500, { ok: false, error: err.message === "too-large" ? "payload-too-large" : "server-error" });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log(`✅ SMM enquiry backend on :${PORT} (admin at /admin/)`));
