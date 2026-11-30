/* button-audit.js — har <a>/<button>/interactive element ka target verify karta hai.
   Anchors: page me id maujood? tel/wa/maps/mailto: sahi number/coords? Buttons: JS handler maujood?
   Usage: node tools/button-audit.js */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
let pass = 0; const results = [];
const chk = (n, ok) => { results.push([n, !!ok]); if (ok) pass++; };

const pages = ["index.html", "rooms/index.html", "restaurant/index.html", "location/index.html", "contact/index.html"];
const app = fs.readFileSync(path.join(root, "assets/js/app.src.js"), "utf8");
const agent = fs.readFileSync(path.join(root, "assets/js/agent.src.js"), "utf8");
const menu = fs.readFileSync(path.join(root, "assets/js/menu.js"), "utf8");

/* ---- 1: anchors ---- */
for (const pg of pages) {
  const html = fs.readFileSync(path.join(root, pg), "utf8");
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  const badHash = hrefs.filter((h) => h.startsWith("#") && h.length > 1 && !ids.has(h.slice(1)));
  chk(pg + ": koi toota hua #anchor nahi", badHash.length === 0);
  const badTel = hrefs.filter((h) => h.startsWith("tel:") && !/^tel:\+91(8107301306|9660401306)$/.test(h));
  chk(pg + ": tel: links sirf verified numbers", badTel.length === 0);
  const wa = hrefs.filter((h) => h.startsWith("https://wa.me/"));
  const badWa = wa.filter((h) => !/^https:\/\/wa\.me\/918107301306\?text=.+/.test(h));
  chk(pg + ": wa.me links primary number + message ke saath (" + wa.length + " links)", wa.length > 0 && badWa.length === 0);
  const maps = hrefs.filter((h) => h.includes("google.com/maps"));
  const badMaps = maps.filter((h) => !/28\.938974,74\.216543|0x3915cb5560ab22f7/.test(h));
  chk(pg + ": maps links verified coords/place-id ke saath", badMaps.length === 0);
  const mail = hrefs.filter((h) => h.startsWith("mailto:"));
  chk(pg + ": mailto sahi email", mail.every((h) => h.startsWith("mailto:shreemahamayahotel@gmail.com")));
}

/* ---- 2: hero ke 4 buttons ---- */
const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
const hero = home.slice(home.indexOf('<section class="hero"'), home.indexOf("</section>"));
chk("hero: Book a Room → #contact (form section)", /href="#contact"[^>]*data-i18n="hero\.b1"/.test(hero) && /id="contact"/.test(home));
chk("hero: Order Food → #dining (real menu)", /href="#dining"[^>]*data-i18n="hero\.b2"/.test(hero) && /id="dining"/.test(home));
chk("hero: Call Now → tel + GA4 hook", /href="tel:\+918107301306"[^>]*data-ga="click_call"/.test(hero));
chk("hero: Get Directions → maps dir + GA4 hook", /google\.com\/maps\/dir\/\?api=1&amp;destination=28\.938974,74\.216543[^>]*data-ga="click_directions"/.test(hero));
chk("hero: chaaron buttons slider se UPAR hain (mobile order)", hero.indexOf("hero-ctas4") < hero.indexOf("hero-art"));

/* ---- 3: interactive elements → JS handlers ---- */
const handlers = [
  ["slider prev/next", /getElementById\("hero-prev"\)/.test(app) && /getElementById\("hero-next"\)/.test(app)],
  ["slider dots builder", /getElementById\("hero-dots"\)/.test(app)],
  ["map click-to-load", /getElementById\("map-load"\)/.test(app)],
  ["language toggle", /lang/.test(app) && /data-i18n/.test(home)],
  ["hamburger menu", /m-menu|mmenu|menu-btn|nav-toggle/.test(app) || /classList.toggle\("open"/.test(app)],
  ["room View (lightbox)", /data-open-room/.test(app) && /data-open-room/.test(home)],
  ["gallery viewer", /data-gallery|g-item/.test(app)],
  ["booking form submit", /submit_booking_form|bookingForm|book-form/.test(app)],
  ["back-to-top", /fab-top/.test(app)],
  ["food menu tabs", /food-tabs/.test(app) && /food-tabs/.test(home)],
  ["Maya FAB + chat", /fab\.onclick/.test(agent) && /agent-fabwrap/.test(agent)],
  ["WhatsApp data-wa lang swap", /data-wa-en/.test(app) || /dataset\.wa/.test(app)],
];
for (const [n, ok] of handlers) chk("handler maujood: " + n, ok);

/* ---- 4: floating corners ---- */
const css = fs.readFileSync(path.join(root, "assets/css/style.src.css"), "utf8");
chk("CSS: Maya FAB bottom-left", /\.agent-fabwrap\s*\{[^}]*left:\s*1[48]px[^}]*bottom:/.test(css));
chk("CSS: WhatsApp FAB bottom-right", /\.fab-wrap\s*\{[^}]*right:\s*1[48]px[^}]*bottom:/.test(css));
chk("CSS: sticky bar CSS hataya gaya", !/\.sticky-cta/.test(css));

for (const [n, ok] of results) console.log((ok ? "PASS" : "FAIL") + " | " + n);
console.log("\n" + pass + "/" + results.length + " button-audit checks passed");
process.exit(pass === results.length ? 0 : 1);
