/* ============================================================
   SHRI MAHA MAYA — VACANCY BRIDGE (Google Apps Script)
   Setup ke 8 click: apps-script/README-APPS-SCRIPT.md
   Billing app chit bhejti hai → sheet me save → Maya padhti hai
   ============================================================ */
const TOKEN = "smm-666ed7300f4b49035fc2aecf";

function sheet_() {
  const ps = PropertiesService.getScriptProperties();
  let ss = null;
  const id = ps.getProperty("SSID");
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create("Maya-Vacancy-Shri-Maha-Maya");
    ps.setProperty("SSID", ss.getId());
  }
  let sh = ss.getSheetByName("Vacancy");
  if (!sh) {
    sh = ss.insertSheet("Vacancy");
    sh.appendRow(["standard", "deluxe", "family", "updatedAt", "source"]);
    sh.appendRow([0, 0, 0, "", ""]);
  }
  return sh;
}
const json_ = (obj) => ContentService.createTextOutput(JSON.stringify(obj))
  .setMimeType(ContentService.MimeType.JSON);
const num_ = (v) => Math.max(0, Math.min(10, Number(v) || 0));

/* ============================================================
   v33 — OWNER CMS (menu + gallery): Sheets storage + Drive photos
   ------------------------------------------------------------
   ▪ Sheet tab "CMS": A2 = menu JSON · B2 = gallery JSON · C2 = updatedAt
   ▪ Photos: Drive folder "SMM-Website-Photos" (anyone-with-link view),
     URL = https://lh3.googleusercontent.com/d/<fileId>
   ▪ doPost actions (token zaroori): setcontent · upload
   ▪ doGet  actions: content (public — website isi se hydrate hoti hai)
   ============================================================ */
function cmsSheet_() {
  const ss = sheet_().getParent();
  let sh = ss.getSheetByName("CMS");
  if (!sh) {
    sh = ss.insertSheet("CMS");
    sh.appendRow(["menu_json", "gallery_json", "updated_at"]);
    sh.appendRow(["", "", ""]);
  }
  return sh;
}
function cmsRead_() {
  const r = cmsSheet_().getRange(2, 1, 1, 3).getValues()[0];
  let menu = null, gallery = null;
  try { menu = r[0] ? JSON.parse(String(r[0])) : null; } catch (e) { menu = null; }
  try { gallery = r[1] ? JSON.parse(String(r[1])) : null; } catch (e) { gallery = null; }
  return { menu: menu, gallery: gallery, updatedAt: String(r[2] || "") };
}
function cmsDrive_() {
  const it = DriveApp.getFoldersByName("SMM-Website-Photos");
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder("SMM-Website-Photos");
}
function doGet(e) {
  const p = e.parameter || {};
  if (p.action === "content") {
    const c = cmsRead_();
    return json_({ ok: true, menu: c.menu, gallery: c.gallery, updatedAt: c.updatedAt });
  }
  /* legacy: vacancy read (purana behaviour) */
  if (p.action === "set") {
    if ((p.token || "") !== TOKEN) return json_({ ok: false, error: "bad-token" });
    sheet_().getRange(2, 1, 1, 5).setValues([[num_(p.s), num_(p.d), num_(p.f), new Date().toISOString(), "manual-link"]]);
    return json_({ ok: true });
  }
  const r = sheet_().getRange(2, 1, 1, 5).getValues()[0];
  const av = (r[3] || "") ? { updatedAt: String(r[3]), source: String(r[4] || ""), vacant: { standard: Number(r[0]) || 0, deluxe: Number(r[1]) || 0, family: Number(r[2]) || 0 } } : null;
  return json_({ ok: true, availability: av });
}
function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "bad-json" }); }
  if ((b.token || "") !== TOKEN) return json_({ ok: false, error: "bad-token" });

  /* --- v33: menu+gallery save --- */
  if (b.action === "setcontent") {
    if (b.menu !== null && (typeof b.menu !== "object" || Array.isArray(b.menu))) return json_({ ok: false, error: "bad-menu" });
    if (b.gallery !== null && !Array.isArray(b.gallery)) return json_({ ok: false, error: "bad-gallery" });
    const mj = b.menu ? JSON.stringify(b.menu) : "";
    const gj = b.gallery ? JSON.stringify(b.gallery) : "";
    if (mj.length > 400000 || gj.length > 200000) return json_({ ok: false, error: "too-large" });
    const now = new Date().toISOString();
    cmsSheet_().getRange(2, 1, 1, 3).setValues([[mj, gj, now]]);
    return json_({ ok: true, updatedAt: now });
  }

  /* --- v33: photo upload → Drive, public-view URL wapas --- */
  if (b.action === "upload") {
    const m = String(b.dataUrl || "").match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return json_({ ok: false, error: "bad-image" });
    try {
      const bytes = Utilities.base64Decode(m[2]);
      if (bytes.length > 4 * 1024 * 1024) return json_({ ok: false, error: "too-large" });
      const ext = m[1] === "png" ? "png" : (m[1] === "webp" ? "webp" : "jpg");
      const blob = Utilities.newBlob(bytes, "image/" + (ext === "jpg" ? "jpeg" : ext), "smm-" + Date.now() + "." + ext);
      const f = cmsDrive_().createFile(blob);
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return json_({ ok: true, url: "https://lh3.googleusercontent.com/d/" + f.getId(), id: f.getId() });
    } catch (err) {
      const detail = String(err && err.message ? err.message : err).replace(/[\r\n]+/g, " ").slice(0, 180);
      return json_({ ok: false, error: "drive-upload-failed", detail: detail });
    }
  }

  /* --- legacy: vacancy push (billing app) --- */
  const v = b.vacant || {};
  sheet_().getRange(2, 1, 1, 5).setValues([[num_(v.standard), num_(v.deluxe), num_(v.family), new Date().toISOString(), String(b.source || "billing-app").slice(0, 40)]]);
  return json_({ ok: true });
}
