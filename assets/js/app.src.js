/* ============================================================
   Shri Maha Maya — app.js
   i18n (EN/HI), nav, hero slider, reveal, parallax, counters,
   menu tabs, lightbox, testimonials, booking form.
   ============================================================ */
"use strict";

/* ---------- Config (owner: edit phone & WhatsApp here) ---------- */
const CONFIG = {
  phone: "8107301306",
  phoneDisplay: "+91 81073 01306 · +91 96604 01306",
  whatsapp: "918107301306",
  email: "shreemahamayahotel@gmail.com",
};

const WA_BASE = "https://wa.me/" + CONFIG.whatsapp + "?text=";
const waMsg = (lang, textEn, textHi) =>
  WA_BASE + encodeURIComponent(lang === "hi" ? textHi : textEn);

/* Optimized assets are optional AVIF siblings; existing WebP/remote URLs remain fallbacks. */
function normalizePhotoURL(url) {
  const s = String(url || "").trim();
  if (!s || /^(?:https?:)?\/\//i.test(s) || /^(?:data|blob):/i.test(s)) return s;
  return "/" + s.replace(/^\/+/, "");
}
function staticAVIFSourceSet(url) {
  const normalized = normalizePhotoURL(url);
  if (!normalized) return "";
  try {
    const u = new URL(normalized, window.location.href);
    if (u.origin !== window.location.origin || !u.pathname.startsWith("/images/") || !/\.webp$/i.test(u.pathname)) return "";
    const stem = u.pathname.slice(0, -5);
    const name = stem.slice(stem.lastIndexOf("/") + 1);
    if (/^hero-[123]$/.test(name) && stem.includes("/images/hero/")) {
      const fullWidth = name === "hero-3" ? 935 : 1080;
      return [stem + "-640.avif 640w", stem + "-800.avif 800w", stem + ".avif " + fullWidth + "w"].join(", ");
    }
    return stem + ".avif" + (u.search || "");
  } catch (e) { return ""; }
}
function pictureForPhoto(img, url, sizes) {
  const avifSet = staticAVIFSourceSet(url);
  let picture = img.parentElement && img.parentElement.tagName === "PICTURE" ? img.parentElement : null;
  let source = picture && picture.querySelector('source[type="image/avif"]');
  if (!avifSet) {
    if (source) source.remove();
    return picture || img;
  }
  if (!picture) {
    picture = document.createElement("picture");
    if (img.parentNode) img.parentNode.insertBefore(picture, img);
    picture.appendChild(img);
  }
  if (!source) {
    source = document.createElement("source");
    source.type = "image/avif";
    picture.insertBefore(source, img);
  }
  source.removeAttribute("data-srcset");
  source.srcset = avifSet;
  if (sizes) source.sizes = sizes;
  else source.removeAttribute("sizes");
  return picture;
}
function menuPhotoURL(url) {
  const full = normalizePhotoURL(url);
  if (!full) return "";
  try {
    const u = new URL(full, window.location.href);
    if (u.origin !== window.location.origin) return full;
    const m = u.pathname.match(/^\/images\/food\/([^/]+)\.webp$/i);
    return m ? "/images/food/thumbs/" + m[1] + ".webp" : full;
  } catch (e) { return full; }
}

/* ---------- SVG icons ---------- */
const S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const F = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">';
const ICONS = {
  parking: S + '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M9.5 16.5V8h3.3a2.6 2.6 0 0 1 0 5.2H9.5"/></svg>',
  wifi: S + '<path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.5 12.5a11 11 0 0 1 13 0"/><path d="M8.5 16a7 7 0 0 1 7 0"/><circle cx="12" cy="19.4" r="1" fill="currentColor" stroke="none"/></svg>',
  ac: S + '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/><path d="M12 3l-1.6 1.6M12 3l1.6 1.6M12 21l-1.6-1.6M12 21l1.6-1.6"/></svg>',
  clock: S + '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  leaf: S + '<path d="M5 20c0-9 5-15 15-17-1 11-6 17-15 17z"/><path d="M5 20c5-6 8-11 13-16"/></svg>',
  utensils: F + '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/></svg>',
  bed: F + '<path d="M21 10.78V8c0-1.65-1.35-3-3-3h-4c-.77 0-1.47.3-2 .78-.53-.48-1.23-.78-2-.78H6C4.35 5 3 6.35 3 8v2.78c-.61.55-1 1.34-1 2.22v6h2v-2h16v2h2v-6c0-.88-.39-1.67-1-2.22zM14 7h4c.55 0 1 .45 1 1v2h-6V8c0-.55.45-1 1-1zM5 8c0-.55.45-1 1-1h4c.55 0 1 .45 1 1v2H5V8z"/></svg>',
  tv: S + '<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><path d="M8.5 21h7M12 17.5V21"/></svg>',
  bath: S + '<path d="M4 12h16v4.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5V12z"/><path d="M6 12V8.5a4.5 4.5 0 0 1 9 0"/><circle cx="18.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><path d="M18.5 4.5V3"/></svg>',
  tea: S + '<path d="M4 5h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V5z"/><path d="M17 8.5h2.5a2 2 0 0 1 0 4H17"/><path d="M7 20.5h7"/></svg>',
  laundry: S + '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="13" r="4.2"/><path d="M8 6.5h2.6"/></svg>',
  fuel: S + '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h14"/><path d="M15 11h3.5a2 2 0 0 1 2 2v3.6a2.2 2.2 0 0 1-4.4 0V11"/><path d="M9 7h2M9 11h2"/></svg>',
  route: S + '<circle cx="5.5" cy="18.5" r="2.3"/><circle cx="18.5" cy="5.5" r="2.3"/><path d="M7.5 17C10 13.5 13 10 16 7.5" stroke-dasharray="2.5 3"/></svg>',
  shield: S + '<path d="M12 2.5l7.5 3v5.5c0 5-3.2 9.3-7.5 10.5-4.3-1.2-7.5-5.5-7.5-10.5V5.5l7.5-3z"/><path d="M9 12l2 2 4-4.5"/></svg>',
  chef: S + '<path d="M6.5 20h11"/><path d="M7.5 20v-2.2c0-1.6.4-3 1.4-4.1.9-1 2.2-1.4 3.1-1.4s2.2.4 3.1 1.4c1 1.1 1.4 2.5 1.4 4.1V20"/><path d="M12 12.3V9.8"/><path d="M12 9.8c-2-1.3-4.6.9-5.8 2.2M12 9.8c2-1.3 4.6.9 5.8 2.2"/></svg>',
  family: S + '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17.2" cy="10" r="2.4"/><path d="M14.6 14.6a5.3 5.3 0 0 1 5.4 5.4"/></svg>',
  star: F + '<path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  pin: F + '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
  phone: F + '<path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>',
  mail: S + '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
  whatsapp: F + '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>',
  arrow: S + '<path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  check: S + '<path d="M4 12.5l5 5L20 6.5"/></svg>',
  chevL: S + '<path d="M15 5l-7 7 7 7"/></svg>',
  chevR: S + '<path d="M9 5l7 7-7 7"/></svg>',
  close: S + '<path d="M6 6l12 12M18 6L6 18"/></svg>',
  zoom: S + '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/><path d="M8.5 11h5M11 8.5v5"/></svg>',
  calendar: S + '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  users: S + '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.5M17.5 14.6a5.5 5.5 0 0 1 3.5 5.4"/></svg>',
  diamond: S + '<path d="M6 4h12l4 6-10 10L2 10l4-6z"/><path d="M2 10h20M12 20L8.5 10 12 4l3.5 6L12 20"/></svg>',
  up: S + '<path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  facebook: F + '<path d="M13.5 21v-7h2.4l.4-2.9h-2.8V9.2c0-.8.3-1.4 1.5-1.4h1.4V5.2c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5v2.5H8.6V14H11v7h2.5z"/></svg>',
  instagram: S + '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>',
  youtube: S + '<rect x="2.5" y="6" width="19" height="12" rx="3.5"/><path d="M10.5 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/></svg>',
  direction: S + '<path d="M12 2l4 8h-3v12h-2V10H8l4-8z"/></svg>',
};
function injectIcons(root) {
  (root || document).querySelectorAll("[data-icon]").forEach((el) => {
    const k = el.getAttribute("data-icon");
    if (ICONS[k]) el.innerHTML = ICONS[k];
  });
}

/* ---------- i18n dictionary ---------- */
const I18N = {
  "page.title": { en: "Shri Maha Maya Hotel & Restaurant | Pure Veg Hotel in Pallu, Hanumangarh", hi: "श्री महा माया होटल एण्ड रेस्टोरेंट | पल्लू, हनुमानगढ़ में शुद्ध शाकाहारी होटल" },
  "hero.eyebrow": { en: "Pallu · Hanumangarh · Rajasthan", hi: "पल्लू · हनुमानगढ़ · राजस्थान" },
  "hero.tag": { en: "Rajasthan’s warmth, pure vegetarian hospitality", hi: "राजस्थान की गर्मजोशी, शुद्ध शाकाहारी आतिथ्य" },
  "hero.desc": { en: "A restful stop at Pallu for highway travellers, families and pilgrims — comfortable rooms, an honest pure-veg kitchen and hospitality that feels like home.", hi: "पल्लू में हाईवे यात्रियों, परिवारों और श्रद्धालुओं के लिए सुकून भरा पड़ाव — आरामदायक कमरे, शुद्ध शाकाहारी रसोई और अपनेपन भरा आतिथ्य।" },
  "hero.cta1": { en: "Book Now", hi: "अभी बुक करें" },
  "hero.cta2": { en: "Order Food", hi: "खाना ऑर्डर करें" },
  "hero.seal": { en: "100% Pure Vegetarian Kitchen", hi: "100% शुद्ध शाकाहारी रसोई" },
  "hero.since": { en: "Since 2008 · 18 years of service", hi: "2008 से · सेवा में 18 वर्ष" },
  "nav.home": { en: "Home", hi: "होम" },
  "nav.about": { en: "About", hi: "परिचय" },
  "nav.rooms": { en: "Rooms", hi: "कक्ष" },
  "nav.dining": { en: "Food Menu", hi: "भोजन" },
  "nav.amenities": { en: "Amenities", hi: "सुविधाएँ" },
  "nav.gallery": { en: "Gallery", hi: "गैलरी" },
  "nav.contact": { en: "Contact", hi: "संपर्क" },
  "nav.book": { en: "Book Now", hi: "बुक करें" },
  "nav.reviews": { en: "Reviews", hi: "समीक्षाएँ" },
  "hero.b1": { en: "Book a Room", hi: "कमरा बुक करें" },
  "hero.b2": { en: "Order Food", hi: "खाना ऑर्डर करें" },
  "hero.b3": { en: "Call Now", hi: "अभी कॉल करें" },
  "hero.b4": { en: "Get Directions", hi: "रास्ता देखें" },
  "hero.s1": { en: "100% Pure Vegetarian", hi: "100% शुद्ध शाकाहारी" },
  "hero.s2": { en: "24×7 Front Desk & Room Service", hi: "24×7 फ्रंट डेस्क और रूम सर्विस" },
  "hero.s3": { en: "Pallu, Hanumangarh", hi: "पल्लू, हनुमानगढ़" },
  "about.kicker": { en: "Our Story", hi: "हमारी कहानी" },
  "about.title": { en: "A home on the highway, the Rajasthani way", hi: "हाईवे पर एक घर — राजस्थानी अंदाज़ में" },
  "about.p1": { en: "At the edge of the highway at Pallu, where the desert road runs towards Hanumangarh, stands Shri Maha Maya — a family-run hotel and restaurant built on one simple promise: treat every guest like a guest of the house.", hi: "पल्लू में हाईवे के किनारे, जहाँ रेगिस्तानी राह हनुमानगढ़ की ओर बढ़ती है, श्री महा माया स्थित है — एक पारिवारिक होटल और रेस्टोरेंट, जो एक सरल वचन पर टिका है: हर अतिथि का स्वागत घर के सदस्य जैसा।" },
  "about.p2": { en: "Our kitchen is 100% pure vegetarian — no eggs, no compromises. Flour from the local mill, desi ghee, spices ground by hand. From a full thali to soft phulkas, kadhi and seasonal greens, every plate tastes like it was cooked for family — because it is.", hi: "हमारी रसोई 100% शुद्ध शाकाहारी है — न अंडा, न कोई समझौता। आटा स्थानीय चक्की का, देसी घी, हाथ से पीसे मसाले। भरपूर थाली से लेकर फुल्के, कढ़ी और मौसमी साग तक — हर थाली का स्वाद घर जैसा, क्योंकि वह घर के लिए ही बनती है।" },
  "about.p3": { en: "Atithi Devo Bhava — the guest is God — is not a slogan on our wall; it is the way we run every room, every table and every early-morning chai.", hi: "अतिथि देवो भव — यह हमारी दीवार पर लिखा नारा नहीं, बल्कि हर कमरे, हर थाली और हर सुबह की चाय में बसी हमारी परंपरा है।" },
  "about.promise.t": { en: "A promise to every guest", hi: "हर अतिथि से एक वादा" },
  "about.promise.d": { en: "Spotless rooms, honest prices and pure-veg food cooked fresh — whether you arrive at noon or midnight.", hi: "साफ़-सुथरे कमरे, पारदर्शी दाम और ताज़ा शुद्ध शाकाहारी भोजन — चाहे आप दोपहर आएँ या आधी रात।" },
  "about.stat1.l": { en: "Guest Rooms", hi: "अतिथि कक्ष" },
  "about.stat2.l": { en: "Dining Seats", hi: "भोजन सीटें" },
  "about.stat3.l": { en: "Years of Service", hi: "सेवा के वर्ष" },
  "about.cap1": { en: "The courtyard", hi: "प्रांगण" },
  "about.cap2": { en: "Our welcome", hi: "हमारा स्वागत" },
  "band.title": { en: "Every journey deserves a rest that feels royal.", hi: "हर यात्रा का हक़ है एक आराम, जो शाही एहसास दे।" },
  "band.text": { en: "Long highway miles end here — with a clean bed, a hot thali and a smile at the door.", hi: "लंबी हाईवे यात्रा की थकान यहीं उतरती है — साफ़ बिस्तर, गरम थाली और दरवाज़े पर मुस्कान के साथ।" },
  "band.btn": { en: "Plan Your Stay", hi: "अपना प्रवास प्लान करें" },
  "rooms.kicker": { en: "Stay With Us", hi: "हमारे साथ ठहरें" },
  "rooms.title": { en: "Rooms that let the highway melt away", hi: "ऐसे कमरे जहाँ सफ़र की थकान उतर जाए" },
  "rooms.lede": { en: "Every room is air-conditioned, spotlessly clean and quietly comfortable — with pure-veg room service just a call away.", hi: "हर कमरा वातानुकूलित, एकदम साफ़ और आरामदायक — और शुद्ध शाकाहारी रूम सर्विस बस एक कॉल दूर।" },
  "rooms.check": { en: "Check Availability", hi: "उपलब्धता देखें" },
  "rooms.from": { en: "from", hi: "से शुरू" },
  "rooms.note": { en: "Rates vary with season and availability. Call or WhatsApp for today’s best price.", hi: "दाम मौसम और उपलब्धता के अनुसार बदलते हैं। आज के सर्वोत्तम दाम के लिए कॉल या व्हाट्सऐप करें।" },
  "r.standard.n": { en: "Standard AC Room", hi: "स्टैण्डर्ड एसी कमरा" },
  "r.standard.m": { en: "Queen bed · Sleeps 2–3", hi: "क्वीन बेड · 2–3 व्यक्ति" },
  "r.standard.d": { en: "Simple, spotless and easy on the pocket — a good bed, cool air and a quiet night after a long drive.", hi: "सादा, साफ़ और किफ़ायती — अच्छा बिस्तर, ठंडी हवा और लंबी ड्राइव के बाद चैन की रात।" },
  "r.deluxe.n": { en: "Deluxe AC Room", hi: "डीलक्स एसी कमरा" },
  "r.deluxe.m": { en: "King bed · Sleeps 2–3", hi: "किंग बेड · 2–3 व्यक्ति" },
  "r.deluxe.d": { en: "More room to breathe — a writing desk, tea tray, plush bedding and extra care in every corner.", hi: "थोड़ी और राहत — राइटिंग डेस्क, चाय की ट्रे, आरामदायक बिस्तर और हर कोने में अतिरिक्त ध्यान।" },
  "r.family.n": { en: "Family AC Room", hi: "फ़ैमिली एसी कमरा" },
  "r.family.m": { en: "2 Queen beds · Sleeps 3–4", hi: "2 क्वीन बेड · 3–4 व्यक्ति" },
  "r.family.d": { en: "Two queen beds, space for the children and all the calm a travelling family needs.", hi: "दो क्वीन बेड, बच्चों के लिए जगह और यात्रा करते परिवार को चाहिए पूरी शांति।" },
  "food.kicker": { en: "Our Kitchen", hi: "हमारी रसोई" },
  "food.title": { en: "Pure vegetarian, cooked with pride", hi: "शुद्ध शाकाहारी, गर्व से परोसा गया" },
  "food.lede": { en: "From a full Rajasthani thali to late-night chai and pakoras — everything is made in our own pure-veg kitchen, fresh for every order.", hi: "राजस्थानी थाली से लेकर रात की चाय-पकौड़े तक — सब कुछ हमारी शुद्ध शाकाहारी रसोई में हर ऑर्डर पर ताज़ा बनता है।" },
  "food.badge": { en: "Chef’s Special", hi: "शेफ़ की सिफ़ारिश" },
  "food.half":  { en: "half", hi: "हाफ" },
  "food.full":  { en: "full", hi: "फुल" },
  "cart.title": { en: "Your Food Order", hi: "आपका भोजन ऑर्डर" },
  "cart.view":  { en: "View Cart", hi: "कार्ट देखें" },
  "cart.empty": { en: "Cart is empty — add items from the menu above.", hi: "कार्ट खाली है — ऊपर मेनू से आइटम जोड़िए।" },
  "cart.total": { en: "Total", hi: "कुल" },
  "cart.send":  { en: "Send Order on WhatsApp", hi: "ऑर्डर WhatsApp पर भेजें" },
  "cart.type.label": { en: "How would you like your food?", hi: "खाना यहीं खाएँगे या पैक करवाएँगे?" },
  "cart.type.dinein": { en: "Eat here · Dine-in", hi: "यहीं बैठकर खाएँ" },
  "cart.type.takeaway": { en: "Takeaway / Parcel", hi: "पैक करवाकर ले जाएँ" },
  "cart.type.err": { en: "Choose dine-in or takeaway to continue.", hi: "आगे बढ़ने के लिए चुनें: यहीं खाना है या पैक करवाना है।" },
  "cart.ref.label": { en: "Your order reference", hi: "आपका ऑर्डर नंबर" },
  "cart.ref.note": { en: "Keep this number and show it when collecting your order.", hi: "यह नंबर संभालकर रखें और ऑर्डर लेते समय दिखाएँ।" },
  "cart.note":  { en: "WhatsApp opens with your order and reference — press Send there. The hotel confirms on WhatsApp; pay at the hotel by Cash or UPI.", hi: "ऑर्डर और नंबर WhatsApp पर खुलेंगे — वहाँ Send दबाएँ। होटल की पुष्टि के बाद ही ऑर्डर पक्का होगा; भुगतान होटल पर नकद/UPI से।" },
  "cart.popup": { en: "WhatsApp did not open? Tap here to send:", hi: "WhatsApp नहीं खुला? भेजने के लिए यहाँ दबाइए:" },
  "cart.rm":    { en: "Remove item", hi: "आइटम हटाएँ" },
  "food.note": { en: "All prices include GST. Menu changes with the season — ask our team about today’s specials.", hi: "सभी दाम GST सहित हैं। मेनू मौसम के अनुसार बदलता है — आज के विशेष व्यंजन के बारे में हमारी टीम से पूछें।" },
  "food.fullmenu": { en: "Get the Full Menu on WhatsApp", hi: "पूरा मेनू व्हाट्सऐप पर माँगें" },
  "gallery.kicker": { en: "Moments", hi: "झलकियाँ" },
  "gallery.title": { en: "A look around Shri Maha Maya", hi: "श्री महा माया की एक झलक" },
  "gallery.lede": { en: "Rooms, the restaurant, the courtyard and the little details that make a highway stop feel like a destination.", hi: "कमरे, रेस्टोरेंट, प्रांगण और वे छोटी बातें जो एक हाईवे पड़ाव को मंज़िल बना देती हैं।" },
  "amen.kicker": { en: "Comforts", hi: "सुविधाएँ" },
  "amen.title": { en: "Everything a road-weary traveller needs", hi: "थके यात्री के लिए हर सुविधा" },
  "amen.lede": { en: "Thoughtful comforts at honest prices — so you can rest, refuel and drive on.", hi: "सोच-समझकर जुटाई सुविधाएँ, सही दाम पर — ताकि आप आराम करें, ईंधन भरें और चल पड़ें।" },
  "amen.a1.t": { en: "Ample Parking", hi: "विशाल पार्किंग" },
  "amen.a1.d": { en: "Easy parking for cars, SUVs and buses, right off the highway.", hi: "कार, एसयूवी और बसों के लिए हाईवे से सटी आसान पार्किंग।" },
  "amen.a2.t": { en: "Pure Veg Kitchen", hi: "शुद्ध शाकाहारी रसोई" },
  "amen.a2.d": { en: "100% vegetarian, no eggs — cooked fresh for every order, day or night.", hi: "100% शाकाहारी, अंडा रहित — दिन हो या रात, हर ऑर्डर ताज़ा बनता है।" },
  "amen.a3.t": { en: "AC Rooms", hi: "वातानुकूलित कक्ष" },
  "amen.a3.d": { en: "Every room air-conditioned, with hot water and modern bathrooms.", hi: "हर कमरा एसी, गर्म पानी और आधुनिक बाथरूम के साथ।" },
  "amen.a4.t": { en: "24×7 Room Service", hi: "24×7 रूम सर्विस" },
  "amen.a4.d": { en: "Chai at 5 am or dinner at midnight — the kitchen never sleeps.", hi: "सुबह 5 बजे चाय या आधी रात का खाना — रसोई कभी नहीं सोती।" },
  "amen.a5.t": { en: "Free Wi-Fi", hi: "निःशुल्क वाई-फ़ाई" },
  "amen.a5.d": { en: "Stay connected in rooms, the lobby and the restaurant.", hi: "कमरों, लॉबी और रेस्टोरेंट में इंटरनेट की सुविधा।" },
  "amen.a7.t": { en: "Laundry Service", hi: "लॉन्ड्री सेवा" },
  "amen.a7.d": { en: "Same-day washing and ironing for long-stay guests.", hi: "लंबे प्रवास के मेहमानों के लिए उसी दिन धुलाई-इस्त्री।" },
  "amen.a8.t": { en: "CCTV & Security", hi: "सीसीटीवी व सुरक्षा" },
  "amen.a8.d": { en: "Round-the-clock security and monitored premises for peace of mind.", hi: "चौबीसों घंटे सुरक्षा और निगरानी — निश्चिंत रहें।" },
  "amen.a9.t": { en: "On the Highway", hi: "हाईवे पर स्थित" },
  "amen.a9.d": { en: "Beside the Indian Oil fuel station at Pallu — fuel up, freshen up, move on.", hi: "पल्लू में इंडियन ऑयल पेट्रोल पंप के पास — ईंधन भरें, तरोताज़ा हों, आगे बढ़ें।" },
  "amen.cta.t": { en: "Need something specific?", hi: "कुछ ख़ास चाहिए?" },
  "amen.cta.d": { en: "Ask us on WhatsApp", hi: "व्हाट्सऐप पर पूछें" },
  "testi.kicker": { en: "Guest Words", hi: "मेहमानों की ज़ुबानी" },
  "testi.title": { en: "What travellers say about us", hi: "यात्री हमारे बारे में क्या कहते हैं" },
  "testi.lede": { en: "Real words from families, pilgrims and highway regulars — as shared on Google.", hi: "परिवारों, श्रद्धालुओं और हाईवे के नियमित मेहमानों के शब्द — गूगल पर साझा किए गए।" },
  "testi.t1": { en: "Stopped here late at night on our way to Hanumangarh. Rooms were spotless, the staff polite, and the hot thali at breakfast was just like home. Easy parking for our Innova too.", hi: "देर रात हनुमानगढ़ जाते हुए यहीं रुके। कमरे एकदम साफ़, स्टाफ़ विनम्र और सुबह की गरम थाली बिल्कुल घर जैसी। इनोवा की पार्किंग भी आसानी से मिली।" },
  "testi.t2": { en: "Travelling with my parents, we needed pure veg food and clean rooms — Maha Maya gave us both. The thali is generous and the ghevar was fresh. Highly recommended for family stops.", hi: "माता-पिता के साथ यात्रा थी, शुद्ध शाकाहारी खाना और साफ़ कमरे चाहिए थे — महा माया ने दोनों दिए। थाली भरपूर और घेवर ताज़ा। परिवार के साथ रुकने के लिए बेहतरीन।" },
  "testi.t3": { en: "Right beside the fuel station, easy to find. Rooms are neat, the AC works well, and the front desk arranged tea at 5 am before our early drive.", hi: "पेट्रोल पंप के ठीक पास, ढूँढना आसान। कमरे साफ़, एसी बढ़िया और सुबह 5 बजे ड्राइव से पहले चाय का इंतज़ाम कर दिया।" },
  "testi.t4": { en: "The staff treated us like family. We were worried about veg options on the highway — here the whole kitchen is pure veg. The children loved the pav bhaji.", hi: "स्टाफ़ ने परिवार जैसा ख़याल रखा। हाईवे पर शुद्ध खाने की चिंता थी — यहाँ पूरी रसोई शाकाहारी है। बच्चों को पाव भाजी बहुत पसंद आई।" },
  "testi.t5": { en: "Good value, clean bathrooms, hot water and a proper thali at a fair price. The staff even helped us plan the road ahead.", hi: "सही दाम में अच्छी सुविधा, साफ़ बाथरूम, गर्म पानी और भरपूर थाली। स्टाफ़ ने आगे के रास्ते की जानकारी देकर भी मदद की।" },
  "testi.t6": { en: "We come every month for the thali. The taste never changes. The new rooms are comfortable and quiet despite being on the highway.", hi: "हम हर महीने थाली खाने आते हैं। स्वाद कभी नहीं बदलता। नए कमरे हाईवे के पास होते हुए भी आरामदायक और शांत हैं।" },
  "testi.meta1": { en: "Google review · Family trip", hi: "गूगल समीक्षा · पारिवारिक यात्रा" },
  "testi.meta2": { en: "Google review · With parents", hi: "गूगल समीक्षा · माता-पिता के साथ" },
  "testi.meta3": { en: "Google review · Business trip", hi: "गूगल समीक्षा · कार्य यात्रा" },
  "testi.meta4": { en: "Google review · Family", hi: "गूगल समीक्षा · परिवार" },
  "testi.meta5": { en: "Google review · Highway stop", hi: "गूगल समीक्षा · हाईवे पड़ाव" },
  "testi.meta6": { en: "Google review · Regular guest", hi: "गूगल समीक्षा · नियमित मेहमान" },
  "testi.review": { en: "Write a Review on Google", hi: "गूगल पर समीक्षा लिखें" },
  "testi.review.note": { en: "Your kind words help fellow travellers find us on the highway.", hi: "आपके शब्द दूसरे यात्रियों को हाईवे पर हम तक पहुँचने में मदद करते हैं।" },
  "testi.rating.lbl": { en: "· 469+ JustDial reviews", hi: "· 469+ जस्टडायल समीक्षाएँ" },
  "map.open": { en: "Open in Google Maps", hi: "गूगल मैप्स में खोलें" },
  "map.rate": { en: "Rate Us on Google", hi: "गूगल पर रेटिंग दें" },
  "map.load": { en: "Load Interactive Map", hi: "मैप खोलें" },
  "loc.kicker": { en: "Find Us", hi: "हमें कैसे पाएँ" },
  "loc.title": { en: "Easy to find, hard to leave", hi: "ढूँढना आसान, जाने का मन नहीं करता" },
  "loc.p": { en: "We sit right on the highway at Pallu, beside the Indian Oil fuel station — a natural halt for every traveller heading towards Bikaner, Hanumangarh and beyond.", hi: "हम पल्लू में हाईवे पर ही हैं, इंडियन ऑयल पेट्रोल पंप के बगल में — बीकानेर, हनुमानगढ़ और आगे जाने वाले हर यात्री का स्वाभाविक पड़ाव।" },
  "loc.chip1": { en: "Indian Oil fuel station next door", hi: "इंडियन ऑयल पेट्रोल पंप बगल में" },
  "loc.chip2": { en: "On the main highway", hi: "मुख्य हाईवे पर" },
  "loc.chip3": { en: "Bus parking available", hi: "बस पार्किंग उपलब्ध" },
  "loc.directions": { en: "Get Directions", hi: "रास्ता देखें" },
  "loc.call": { en: "Call the Hotel", hi: "होटल को कॉल करें" },
  "contact.kicker": { en: "Book Your Stay", hi: "बुकिंग करें" },
  "contact.title": { en: "We reply within minutes", hi: "हम मिनटों में जवाब देते हैं" },
  "contact.p": { en: "Call, WhatsApp or send the form — our front desk will confirm your room and share today’s best rates.", hi: "कॉल करें, व्हाट्सऐप करें या फ़ॉर्म भेजें — हमारा फ़्रंट डेस्क आपका कमरा कन्फ़र्म करेगा और आज के सर्वोत्तम दाम बताएगा।" },
  "contact.way1.t": { en: "Call us", hi: "कॉल करें" },
  "contact.way1.d": { en: CONFIG.phoneDisplay + " · 24×7 front desk", hi: CONFIG.phoneDisplay + " · 24×7 फ़्रंट डेस्क" },
  "contact.way2.t": { en: "WhatsApp", hi: "व्हाट्सऐप" },
  "contact.way2.d": { en: "Fastest for bookings & menu queries", hi: "बुकिंग और मेनू के सवालों के लिए सबसे तेज़" },
  "contact.way3.t": { en: "Email", hi: "ईमेल" },
  "contact.way3.d": { en: CONFIG.email + " — replies within a day", hi: CONFIG.email + " — एक दिन में जवाब" },
  "form.title": { en: "Booking enquiry", hi: "बुकिंग पूछताछ" },
  "form.sub": { en: "Fill this in and it opens directly in WhatsApp — no waiting, no spam.", hi: "भरते ही यह सीधे व्हाट्सऐप पर खुल जाता है — न इंतज़ार, न स्पैम।" },
  "form.name": { en: "Your name", hi: "आपका नाम" },
  "form.phone": { en: "Phone number", hi: "मोबाइल नंबर" },
  "form.email": { en: "Email (optional)", hi: "ईमेल (वैकल्पिक)" },
  "form.checkin": { en: "Check-in date", hi: "चेक-इन तिथि" },
  "form.checkout": { en: "Check-out date", hi: "चेक-आउट तिथि" },
  "form.guests": { en: "Guests", hi: "व्यक्ति" },
  "form.rooms": { en: "Rooms", hi: "कमरे" },
  "form.message": { en: "Message (optional)", hi: "संदेश (वैकल्पिक)" },
  "form.submit": { en: "Send via WhatsApp", hi: "व्हाट्सऐप से भेजें" },
  "form.err.name": { en: "Please write your name.", hi: "कृपया अपना नाम लिखिए।" },
  "form.err.phone": { en: "Please write a valid 10-digit mobile number.", hi: "कृपया सही 10 अंकों का मोबाइल नंबर लिखिए।" },
  "form.err.dates": { en: "Please choose check-in and check-out dates.", hi: "कृपया चेक-इन और चेक-आउट तारीख़ चुनिए।" },
  "form.err.order": { en: "Check-out date must be after check-in.", hi: "चेक-आउट तारीख़ चेक-इन के बाद होनी चाहिए।" },
  "form.err.guests": { en: "Please enter at least 1 guest.", hi: "कृपया कम से कम 1 मेहमान लिखिए।" },
  "form.err.rooms": { en: "Please enter at least 1 room.", hi: "कृपया कम से कम 1 कमरा लिखिए।" },
  "faq.kicker": { en: "Good to Know", hi: "ज़रूरी जानकारी" },
  "faq.title": { en: "Frequently asked questions", hi: "अक्सर पूछे जाने वाले प्रश्न" },
  "faq.q1": { en: "What are the room prices at Shri Maha Maya Hotel & Restaurant?", hi: "कमरे के दाम क्या हैं?" },
  "faq.a1": { en: "Standard AC rooms are ₹1,000, Deluxe AC ₹1,200 and Family AC ₹1,400 per room per night. Prices are per room, not per person.", hi: "स्टैण्डर्ड एसी ₹1,000, डीलक्स एसी ₹1,200 और फ़ैमिली एसी ₹1,400 प्रति कमरा प्रति रात। दाम प्रति कमरा हैं, प्रति व्यक्ति नहीं।" },
  "faq.q2": { en: "What are the check-in and check-out times?", hi: "चेक-इन और चेक-आउट का समय क्या है?" },
  "faq.a2": { en: "Check-in is possible any time — our front desk is open 24×7. Check-out is at 11:00 AM.", hi: "चेक-इन किसी भी समय संभव है — फ्रंट डेस्क 24×7 खुला है। चेक-आउट सुबह 11:00 बजे है।" },
  "faq.q3": { en: "Is the restaurant really 100% pure vegetarian?", hi: "क्या रेस्टोरेंट सच में 100% शुद्ध शाकाहारी है?" },
  "faq.a3": { en: "Yes. Our kitchen is completely pure vegetarian with no eggs. Jain food can be prepared on request.", hi: "हाँ। हमारी रसोई पूर्णतः शाकाहारी है, अंडा नहीं। अनुरोध पर जैन भोजन भी बनता है।" },
  "faq.q4": { en: "Do you have parking for buses and trucks?", hi: "क्या बसों और ट्रकों की पार्किंग है?" },
  "faq.a4": { en: "Yes. There is ample parking right off the highway for cars, SUVs, buses and trucks, beside the Indian Oil fuel station.", hi: "हाँ। हाईवे से सटे पर्याप्त पार्किंग है — कार, SUV, बस और ट्रकों के लिए, इंडियन ऑयल फ्यूल स्टेशन के बगल में।" },
  "faq.q5": { en: "Is Wi-Fi available at the hotel?", hi: "क्या Wi-Fi उपलब्ध है?" },
  "faq.a5": { en: "Yes, free Wi-Fi is available in rooms, the lobby and the restaurant.", hi: "हाँ, कमरों, लॉबी और रेस्टोरेंट में मुफ़्त Wi-Fi उपलब्ध है।" },
  "faq.q6": { en: "Is the front desk open at night?", hi: "क्या रात में फ्रंट डेस्क खुला रहता है?" },
  "faq.a6": { en: "Yes, the front desk and room service run 24×7. The kitchen serves from 6:00 AM to 12:30 AM.", hi: "हाँ, फ्रंट डेस्क और रूम सर्विस 24×7 चलती है। रसोई सुबह 6:00 से रात 12:30 तक।" },
  "faq.q7": { en: "Where exactly is the hotel located?", hi: "होटल कहाँ है?" },
  "faq.a7": { en: "We are on the main highway at Pallu, Hanumangarh, Rajasthan 335522, beside the Indian Oil fuel station.", hi: "हम पल्लू, हनुमानगढ़, राजस्थान 335522 में मुख्य हाईवे पर, इंडियन ऑयल फ्यूल स्टेशन के बगल में हैं।" },
  "faq.q8": { en: "How do I book a room?", hi: "बुकिंग कैसे करें?" },
  "faq.a8": { en: "Call or WhatsApp us on +91 81073 01306, or send the booking form on this website. An advance of half the room rent or more confirms your booking.", hi: "+91 81073 01306 पर कॉल या WhatsApp कीजिए, या वेबसाइट का बुकिंग फ़ॉर्म भेजिए। आधी दाम या उससे अधिक एडवांस बुकिंग पक्की करती है।" },
  "faq.q9": { en: "Which cities and routes do travellers come from?", hi: "कौन-से शहरों और रूट से मेहमान आते हैं?" },
  "faq.a9": { en: "Guests stop with us while travelling between Pallu, Hanumangarh, Sri Ganganagar, Nohar, Bikaner, Bathinda and Sirsa on the highway.", hi: "यात्री पल्लू, हनुमानगढ़, श्री गंगानगर, नोहर, बीकानेर, बठिंडा और सीरसा के बीच हाईवे सफ़र में यहाँ रुकते हैं।" },
  "faq.q10": { en: "Do you have family rooms?", hi: "क्या फ़ैमिली कमरे हैं?" },
  "faq.a10": { en: "Yes, the Family AC room sleeps 3–4 guests at ₹1,400 per night. An extra bed can be added for ₹200.", hi: "हाँ, फ़ैमिली एसी कमरे में 3–4 मेहमान रह सकते हैं, ₹1,400 प्रति रात। ₹200 में एक्स्ट्रा बेड मिलता है।" },
  "faq.q11": { en: "What payment methods do you accept?", hi: "कौन-से भुगतान तरीके स्वीकार हैं?" },
  "faq.a11": { en: "We accept cash and UPI payments.", hi: "हम नकद और UPI स्वीकार करते हैं।" },
  "faq.q12": { en: "Are pets allowed at the hotel?", hi: "क्या पालतू जानवर स्वीकार हैं?" },
  "faq.a12": { en: "Yes, pets are allowed at the hotel.", hi: "हाँ, होटल में पालतू जानवर स्वीकार हैं।" },
  "cta.rooms.t": { en: "Rooms fill up on holiday and wedding nights — confirm yours in one message.", hi: "छुट्टी और शादी की रातों में कमरे जल्दी भर जाते हैं — एक मैसेज में अपना कमरा पक्का कीजिए।" },
  "cta.book": { en: "Book Your Room", hi: "कमरा बुक कीजिए" },
  "cta.wa": { en: "Ask on WhatsApp", hi: "WhatsApp पर पूछिए" },
  "cta.food.t": { en: "Hungry after the long drive? Order your thali or parcel in one tap.", hi: "लंबे सफ़र के बाद भूख लगी है? एक टैप में थाली या पार्सल ऑर्डर कीजिए।" },
  "cta.food.b": { en: "Order Food on WhatsApp", hi: "WhatsApp पर खाना ऑर्डर करें" },
  "cta.call": { en: "Call the Kitchen", hi: "रसोई को कॉल करें" },
  "bar.call": { en: "Call", hi: "कॉल" },
  "bar.wa": { en: "WhatsApp", hi: "व्हाट्सएप" },
  "bar.book": { en: "Book Now", hi: "बुक करें" },
  "footer.pg1": { en: "Rooms & Rates Guide", hi: "कमरे और दाम गाइड" },
  "footer.pg2": { en: "Restaurant & Full Menu", hi: "रेस्टोरेंट और पूरा मेनू" },
  "footer.pg3": { en: "Location & Directions", hi: "लोकेशन और दिशा-निर्देश" },
  /* PAGE-I18N-START (build-pages.py) */
  "pg.r.h1": { en: "AC Rooms in Pallu — Standard, Deluxe & Family at Our Pure Veg Hotel", hi: "पल्लू में एसी कमरे — हमारे शुद्ध शाकाहारी होटल में स्टैण्डर्ड, डीलक्स और फ़ैमिली" },
  "pg.r.lede": { en: "Three simple room types and one honest promise: cool air, hot water, a quiet night and pure-veg room service at any hour of the day or night.", hi: "तीन सरल कमरे और एक साफ़ वादा: ठंडी हवा, गरम पानी, शांत रात और किसी भी समय शुद्ध शाकाहारी रूम सर्विस।" },
  "pg.r.h2a": { en: "Room types and rates", hi: "कमरे के प्रकार और दाम" },
  "pg.r.p1": { en: "Shri Maha Maya Hotel & Restaurant has ten air-conditioned guest rooms in three types. Every rate is per room per night, not per person, so a couple pays the same as a solo traveller. Booking is simple: call or WhatsApp us, pay an advance of half the room rent or more, and your room is held for you.", hi: "श्री महा माया होटल एण्ड रेस्टोरेंट में तीन प्रकार के दस एसी कमरे हैं। हर दाम प्रति कमरा प्रति रात है, प्रति व्यक्ति नहीं — यानी युगल और अकेले यात्री का दाम samaan। बुकिंग आसान है: कॉल या WhatsApp कीजिए, आधी दाम या उससे अधिक एडवांस दीजिए, और कमरा आपके नाम रहता है।" },
  "pg.r.h3a": { en: "Standard AC Room — ₹1,000 per night", hi: "स्टैण्डर्ड एसी कमरा — ₹1,000 प्रति रात" },
  "pg.r.p2": { en: "Simple, spotless and easy on the pocket. A comfortable queen bed, working AC, attached bathroom with geyser and room service on call. Sleeps 2–3 guests — the right pick for solo travellers, couples and pilgrims who want a good night without extra frills.", hi: "सरल, साफ़ और बजट के अनुकूल। आरामदायक क्वीन बेड, चलता एसी, गीज़र वाला अटैच्ड बाथरूम और कॉल पर रूम सर्विस। 2–3 मेहमान — अकेले यात्रियों, युगलों और श्रद्धालुओं के लिए सही।" },
  "pg.r.h3b": { en: "Deluxe AC Room — ₹1,200 per night", hi: "डीलक्स एसी कमरा — ₹1,200 प्रति रात" },
  "pg.r.p3": { en: "A little more space and light, with a private balcony to step out onto after a long drive. Same queen bed, attached bath, geyser and 24×7 room service. Sleeps 2–3 guests — couples on a road trip usually pick this one.", hi: "थोड़ी ज़्यादा जगह और रोशनी, तथा लंबे सफ़र के बाद निकलने के लिए निजी बालकनी। वही क्वीन बेड, अटैच्ड बाथ, गीज़र और 24×7 रूम सर्विस। 2–3 मेहमान — रोड ट्रिप वाले युगल इसे चुनते हैं।" },
  "pg.r.h3c": { en: "Family AC Room — ₹1,400 per night", hi: "फ़ैमिली एसी कमरा — ₹1,400 प्रति रात" },
  "pg.r.p4": { en: "Our largest room, made for families: two beds, a table and chairs, and space for 3–4 guests. An extra bed can be added for ₹200 per night. Attached bathroom, geyser, AC and round-the-clock room service included.", hi: "हमारा सबसे बड़ा कमरा, परिवारों के लिए: दो बिस्तर, मेज़-कुर्सियाँ और 3–4 मेहमानों की जगह। ₹200 प्रति रात में एक्स्ट्रा बेड। अटैच्ड बाथरूम, गीज़र, एसी और चौबीसों घंटे रूम सर्विस शामिल।" },
  "pg.r.h2b": { en: "What every room includes", hi: "हर कमरे में क्या-क्या है" },
  "pg.r.l1": { en: "Air conditioning and a comfortable bed with clean linen", hi: "एयर कंडीशनिंग और साफ़ चादर के साथ आरामदायक बिस्तर" },
  "pg.r.l2": { en: "Attached bathroom with geyser (hot water at any hour)", hi: "गीज़र वाला अटैक्ड बाथरूम (किसी भी समय गरम पानी)" },
  "pg.r.l3": { en: "24×7 room service from our pure-veg kitchen", hi: "हमारी शुद्ध शाकाहारी रसोई से 24×7 रूम सर्विस" },
  "pg.r.l4": { en: "Free Wi-Fi in rooms, lobby and restaurant", hi: "कमरों, लॉबी और रेस्टोरेंट में मुफ़्त Wi-Fi" },
  "pg.r.l5": { en: "CCTV-monitored premises and secure parking beside the hotel", hi: "CCTV निगरानी वाला परिसर और होटल के बगल में सुरक्षित पार्किंग" },
  "pg.r.l6": { en: "Balcony in Deluxe; table-chairs and two beds in Family", hi: "डीलक्स में बालकनी; फ़ैमिली में मेज़-कुर्सियाँ और दो बिस्तर" },
  "pg.r.h2c": { en: "Check-in, payment and house rules", hi: "चेक-इन, भुगतान और नियम" },
  "pg.r.p5": { en: "Check-in is possible at any time because the front desk never closes; check-out is at 11:00 AM. Please carry a government photo ID (Aadhaar, driving licence or voter ID) for every booking. An advance of half the room rent or more confirms your reservation; cancellations are fully refunded only within 20–30 minutes of booking.", hi: "फ्रंट डेस्क कभी बंद नहीं होता, इसलिए चेक-इन किसी भी समय संभव है; चेक-आउट सुबह 11:00 बजे है। हर बुकिंग के लिए सरकारी फोटो आईडी (आधार, ड्राइविंग लाइसेंस या वोटर आईडी) लाइए। आधी दाम या उससे अधिक एडवांस बुकिंग पक्की करती है; cancellation पर full refund केवल बुकिंग के 20–30 मिनट के भीतर।" },
  "pg.r.p6": { en: "We accept cash and UPI. Pets are welcome at the hotel. Please note we do not provide driver or staff accommodation, and breakfast is not included in room rates — though the kitchen is always a short call away.", hi: "हम नकद और UPI स्वीकार करते हैं। पालतू जानवर स्वीकार हैं। कृपया ध्यान दें: ड्राइवर/स्टाफ़ ठहरने की व्यवस्था नहीं है, और नाश्ता कमरे के दाम में शामिल नहीं — हालाँकि रसोई बस एक कॉल दूर है।" },
  "pg.r.h2d": { en: "Which room should you pick?", hi: "कौन-सा कमरा चुनें?" },
  "pg.r.p7": { en: "Travelling solo or as a couple on a budget, the Standard AC room covers everything you need. Want a balcony and a little more room to breathe after hours on the highway, choose Deluxe. With children or a small group of three to four, the Family AC room with two beds and a sitting table is the comfortable choice — and the pure-veg thali is never more than a phone call away.", hi: "अकेले या बजट में युगल हों तो स्टैण्डर्ड एसी काफी है। हाईवे के घंटों बाद बालकनी और थोड़ी जगह चाहिए तो डीलक्स लीजिए। बच्चों या 3–4 लोगों के साथ फ़ैमिली एसी कमरा दो बिस्तर और बैठक की मेज़ के साथ आरामदायक है — और शुद्ध शाकाहारी थाली बस एक कॉल दूर।" },
  "pg.e.h1": { en: "Pure Veg Restaurant & Rajasthani Thali on the Highway at Pallu", hi: "पल्लू में हाईवे पर शुद्ध शाकाहारी रेस्टोरेंट और राजस्थानी थाली" },
  "pg.e.lede": { en: "A 100% vegetarian kitchen that never sleeps late-night: thali, tawa rotis, kadhi, pakoras and highway-style chai, made fresh for every order.", hi: "एक 100% शाकाहारी रसोई जो देर रात तक जागती है: थाली, तवा रोटी, कढ़ी, पकौड़े और हाईवे वाली चाय — हर ऑर्डर पर ताज़ा।" },
  "pg.e.h2a": { en: "A 100% pure-vegetarian kitchen", hi: "100% शुद्ध शाकाहारी रसोई" },
  "pg.e.p1": { en: "Shri Maha Maya is a pure-vegetarian hotel and restaurant on the highway at Pallu, Hanumangarh. No eggs, no compromises: flour from the local mill, desi ghee, and spices ground in our own kitchen. Jain food can be prepared on request, and every dish is cooked fresh when you order it.", hi: "श्री महा माया पल्लू, हनुमानगढ़ में हाईवे पर स्थित शुद्ध शाकाहारी होटल और रेस्टोरेंट है। न अंडा, न समझौता: स्थानीय चक्की का आटा, देसी घी और अपनी रसोई में पिसे मसाले। अनुरोध पर जैन भोजन बनता है, और हर व्यंजन ऑर्डर पर ताज़ा बनता है।" },
  "pg.e.p2": { en: "Families, truckers, pilgrims and road-trippers all eat at the same tables here — that is the point of a highway hotel. The dining hall is simple, clean and quick, and parcel orders are packed hot for the road ahead. We do not offer home delivery; takeaway and parcel are always available.", hi: "परिवार, ट्रक चालक, श्रद्धालु और रोड-ट्रिपर — सब यहाँ एक ही मेज़ों पर खाते हैं। डाइनिंग हॉल सरल, साफ़ और तेज़ है, और पार्सल गरम पैक होते हैं। होम डिलीवरी नहीं है; टेकअवे और पार्सल हमेशा उपलब्ध।" },
  "pg.e.h2b": { en: "The Rajasthani thali", hi: "राजस्थानी थाली" },
  "pg.e.p3": { en: "Dal, sabji, roti, dahi and salad — everything on one platter. Our thali at ₹140 is the most-ordered plate in the house: seasonal sabji, dal tempered with ghee and cumin, soft tawa or tandoori rotis, cool dahi and a fresh salad. Ask for a half portion of paneer or masala dishes if you are travelling light.", hi: "दाल, सब्ज़ी, रोटी, दही और सलाद — सब कुछ एक थाली में। ₹140 की हमारी थाली घर की सबसे ऑर्डर की जाने वाली प्लेट है: मौसमी सब्ज़ी, घी-जीरे की तड़के वाली दाल, नरम तवा या तंदूरी रोटी, ठंडा दही और ताज़ा सलाद। हल्का खाना हो तो पनीर या मसाला व्यंजनों की हाफ पortion पूछिए।" },
  "pg.e.h2c": { en: "Full menu — twelve categories", hi: "पूरा मेनू — बारह श्रेणियाँ" },
  "pg.e.p4": { en: "Paneer, masala, dal, dahi-raita, roti, rice, Mahamaya specials, beverages, salad, parantha, fast food and papad — seventy-one dishes in all, each priced per plate. Tap a category below; half portions are available on paneer, masala, dal, rice, specials and fast food items.", hi: "पनीर, मसाला, दाल, दही-रायता, रोटी, चावल, महामाया स्पेशल, पेय, सलाद, परांठा, फास्ट फूड और पापड़ — कुल 71 व्यंजन, हर एक का दाम प्रति प्लेट। नीचे श्रेणी टैप कीजिए; पनीर, मसाला, दाल, चावल, स्पेशल और फास्ट फूड में हाफ पortion मिलती है।" },
  "pg.e.h2d": { en: "Kitchen hours, chai and late-night orders", hi: "रसोई का समय, चाय और देर रात ऑर्डर" },
  "pg.e.p5": { en: "The kitchen serves from 6:00 AM to 12:30 AM every day, and room service runs 24×7 for hotel guests. Early departures get 5 AM chai on request; late arrivals get masala maggi, pakoras or a full meal before the road resumes. For parcels, call ahead and your order is packed hot by the time you reach the counter.", hi: "रसोई हर दिन सुबह 6:00 से रात 12:30 तक चलती है, और होटल मेहमानों के लिए रूम सर्विस 24×7। जल्दी निकलने वालों को अनुरोध पर सुबह 5 बजे चाय; देर से पहुँचने वालों को मसाला मैगी, पकौड़े या पूरा भोजन। पार्सल के लिए पहले कॉल कीजिए — काउंटर पहुँचते ही ऑर्डर गरम पैक मिलेगा।" },
  "pg.l.h1": { en: "Highway Hotel at Pallu — Beside the Indian Oil Fuel Station, Hanumangarh", hi: "पल्लू में हाईवे होटल — इंडियन ऑयल फ्यूल स्टेशन के बगल में, हनुमानगढ़" },
  "pg.l.lede": { en: "A natural halt on the highway: fuel up next door, eat a hot thali across the counter, and sleep in a cool, quiet room a few steps away.", hi: "हाईवे पर स्वाभाविक पड़ाव: बगल में ईंधन, काउंटर पर गरम थाली, और कुछ कदम दूर ठंडा, शांत कमरा।" },
  "pg.l.h2a": { en: "Exact address and landmark", hi: "पूरा पता और पहचान" },
  "pg.l.p1": { en: "Shri Maha Maya Hotel & Restaurant stands on the main highway at Pallu, Hanumangarh district, Rajasthan 335522, directly beside the Indian Oil fuel station. If you can see the fuel station, you have already seen our signboard. Ample parking for cars, SUVs, buses and trucks sits right off the highway.", hi: "श्री महा माया होटल एण्ड रेस्टोरेंट राजस्थान 335522, ज़िला हनुमानगढ़ के पल्लू में मुख्य हाईवे पर, इंडियन ऑयल फ्यूल स्टेशन के ठीक बगल में है। फ्यूल स्टेशन दिखते ही हमारा बोर्ड भी दिख जाएगा। कार, SUV, बस और ट्रकों के लिए पर्याप्त पार्किंग हाईवे से सटी है।" },
  "pg.l.h2b": { en: "Serving travellers from", hi: "किन शहरों के यात्रियों के लिए" },
  "pg.l.p2": { en: "Travellers across this belt of Rajasthan make Shri Maha Maya their regular halt. Approximate road distances from the hotel:", hi: "राजस्थान के इस क्षेत्र के यात्री श्री महा माया को अपना नियमित पड़ाव मानते हैं। होटल से अनुमानित सड़क दूरियाँ:" },
  "pg.l.c1": { en: "Rawatsar — approx. 40 km", hi: "रॉवतसर — लगभग 40 किमी" },
  "pg.l.c2": { en: "Sardarshahar — approx. 60 km", hi: "सरदारशहर — लगभग 60 किमी" },
  "pg.l.c3": { en: "Nohar — approx. 70 km", hi: "नोहर — लगभग 70 किमी" },
  "pg.l.c4": { en: "Hanumangarh — approx. 80 km", hi: "हनुमानगढ़ — लगभग 80 किमी" },
  "pg.l.c5": { en: "Bikaner — approx. 150 km", hi: "बीकानेर — लगभग 150 किमी" },
  "pg.l.c6": { en: "Salasar — approx. 165 km", hi: "सालासर — लगभग 165 किमी" },
  "pg.l.c7": { en: "Khatu Shyam — approx. 260 km", hi: "खटू श्याम — लगभग 260 किमी" },
  "pg.l.h2c": { en: "On the highway route", hi: "हाईवे रूट पर" },
  "pg.l.p3": { en: "The hotel sits on the busy highway corridor that links Bikaner and Hanumangarh towards the Sri Ganganagar side, with traffic from the Bathinda and Sirsa direction joining the same stretch. That makes it an easy, well-lit stop: no narrow lanes, no U-turns — turn in beside the fuel station and you are parked.", hi: "होटल उस व्यस्त हाईवे कॉरिडोर पर है जो बीकानेर और हनुमानगढ़ को श्री गंगानगर की ओर जोड़ता है, और बठिंडा-सीरसा दिशा का ट्रैफ़िक भी इसी खंड पर मिलता है। इसलिए पड़ाव आसान और रोशन है: न तंग गलियाँ, न यू-टर्न — फ्यूल स्टेशन के बगल से मुड़िए और आप पार्क।" },
  "pg.l.h2d": { en: "Map, directions and reviews", hi: "नक्शा, दिशा-निर्देश और समीक्षाएँ" },
  "pg.l.h2e": { en: "Parking, fuel and traveller basics", hi: "पार्किंग, ईंधन और यात्री सुविधाएँ" },
  "pg.l.p5": { en: "Fuel next door, ample parking beside the hotel, clean washrooms and a pure-veg kitchen open till 12:30 AM: the small things that matter on a long drive are all handled in one stop. Bus and truck crews can park overnight beside the hotel and request 5 AM chai before an early departure.", hi: "बगल में ईंधन, होटल के साथ पर्याप्त पार्किंग, साफ़ वॉशरूम और रात 12:30 तक खुली शुद्ध शाकाहारी रसोई: लंबे सफ़र की छोटी-बड़ी ज़रूरतें एक ही पड़ाव पर पूरी। बस और ट्रक चालक रात भर होटल के बगल में पार्क कर सकते हैं और तड़के निकलने से पहले 5 बजे की चाय पा सकते हैं।" },
  "pg.l.p4": { en: "Use the map below for turn-by-turn navigation, open our Google Maps listing to save the place, or read and write reviews on our Google profile. Coordinates for GPS devices: 28.938974, 74.216543.", hi: "नीचे के नक्शे से बारी-बारी नेविगेशन पाइए, गूगल मैप्स लिस्टिंग खोलकर जगह सेव कीजिए, या गूगल प्रोफ़ाइल पर समीक्षाएँ पढ़िए-लिखिए। GPS उपकरणों के लिए निर्देशांक: 28.938974, 74.216543।" },
  "pg.c.h1": { en: "Contact Shri Maha Maya Hotel & Restaurant — Call, WhatsApp or Booking Form", hi: "संपर्क करें — कॉल, व्हाट्सएप या बुकिंग फ़ॉर्म" },
  "pg.c.lede": { en: "We reply within minutes on WhatsApp and phone, day or night. The front desk is staffed 24×7, so there is always a human at the other end.", hi: "हम व्हाट्सएप और फ़ोन पर मिनटों में जवाब देते हैं, दिन हो या रात। फ्रंट डेस्क 24×7 है, इसलिए हमेशा कोई न कोई मौजूद है।" },
  "pg.c.h2a": { en: "Phone, WhatsApp and email", hi: "फ़ोन, व्हाट्सएप और ईमेल" },
  "pg.c.p1": { en: "Call the front desk on +91 81073 01306 (also WhatsApp) or +91 96604 01306 at any hour. For written enquiries, email shreemahamayahotel@gmail.com. For room availability, food orders or parcel requests, WhatsApp is fastest — one message and we confirm.", hi: "फ्रंट डेस्क को किसी भी समय +91 81073 01306 (व्हाट्सएप भी) या +91 96604 01306 पर कॉल कीजिए। लिखित पूछताछ के लिए shreemahamayahotel@gmail.com। कमरे की उपलब्धता, खाना या पार्सल के लिए व्हाट्सएप सबसे तेज़ — एक मैसेज, और हम पुष्टि करते हैं।" },
  "pg.c.h2b": { en: "Booking enquiry form", hi: "बुकिंग पूछताछ फ़ॉर्म" },
  "pg.c.p2": { en: "Fill the form below with your dates, guests and room preference. On submit it validates your details and opens a pre-filled WhatsApp message to the hotel, so your enquiry reaches us instantly with everything we need to confirm your stay.", hi: "नीचे फ़ॉर्म में तारीख़ें, मेहमान और कमरे की पसंद भरिए। भेजते ही फ़ॉर्म विवरण जाँचता है और होटल को एक पूर्व-भरा व्हाट्सएप संदेश खोलता है, जिससे आपकी पूछताछ तुरंत हम तक पहुँचती है।" },
  "pg.c.h2c": { en: "Front desk and kitchen hours", hi: "फ्रंट डेस्क और रसोई का समय" },
  "pg.c.p3": { en: "Front desk and room service: 24×7, all days. Restaurant kitchen: 6:00 AM to 12:30 AM daily. Check-in any time; check-out 11:00 AM. Early chai at 5 AM can be arranged the night before — just tell the desk.", hi: "फ्रंट डेस्क और रूम सर्विस: 24×7, हर दिन। रेस्टोरेंट रसोई: सुबह 6:00 से रात 12:30 तक। चेक-इन किसी भी समय; चेक-आउट 11:00 AM। सुबह 5 बजे चाय एक रात पहले बता देने पर व्यवस्थित हो जाती है।" },
  "pg.c.h2d": { en: "Frequently asked questions", hi: "अक्सर पूछे जाने वाले प्रश्न" },
  "cta.call2": { en: "Call the Hotel", hi: "होटल को कॉल करें" },
  /* PAGE-I18N-END */
  "footer.pg4": { en: "Contact & FAQ", hi: "संपर्क और प्रश्न-उत्तर" },
  "form.popup": { en: "WhatsApp did not open? Tap here to send your enquiry:", hi: "व्हाट्सऐप नहीं खुला? यहाँ दबाकर enquiry भेजिए:" },
  "form.privacy": { en: "Your details are used only to reply to this enquiry and are never sold or shared.", hi: "आपकी जानकारी केवल इस enquiry का जवाब देने के लिए उपयोग होती है — बेची या साझा नहीं की जाती।" },
  "form.note": { en: "Prefer to talk? Call " + CONFIG.phoneDisplay + " — we speak Hindi, English and Punjabi.", hi: "बात करना चाहें? " + CONFIG.phoneDisplay + " पर कॉल करें — हम हिंदी, अंग्रेज़ी और पंजाबी बोलते हैं।" },
  "footer.blurb": { en: "A family-run pure-vegetarian hotel and restaurant on the highway at Pallu — where Rajasthani warmth meets a comfortable bed and an honest thali.", hi: "पल्लू में हाईवे पर एक पारिवारिक शुद्ध शाकाहारी होटल व रेस्टोरेंट — जहाँ राजस्थानी आतिथ्य, आरामदायक बिस्तर और सच्ची थाली मिलती है।" },
  "footer.explore": { en: "Explore", hi: "जानें" },
  "footer.contact": { en: "Contact", hi: "संपर्क" },
  "footer.hours": { en: "Hours", hi: "समय" },
  "footer.h1": { en: "Restaurant: 6:00 am – 12:30 am", hi: "रेस्टोरेंट: सुबह 6:00 – रात 12:30" },
  "footer.h2": { en: "Room service: 24 × 7", hi: "रूम सर्विस: 24 × 7" },
  "footer.h3": { en: "Front desk: 24 × 7", hi: "फ़्रंट डेस्क: 24 × 7" },
  "footer.rights": { en: "© 2026 Shri Maha Maya Hotel & Restaurant. All rights reserved.", hi: "© 2026 श्री महा माया होटल एण्ड रेस्टोरेंट। सर्वाधिकार सुरक्षित।" },
  "footer.credit": { en: "Crafted with ♥ in Rajasthan", hi: "राजस्थान में ♥ से निर्मित" },
  "fab.tip": { en: "Chat with us on WhatsApp", hi: "व्हाट्सऐप पर बात करें" },
};

/* ---------- Language ---------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
};
let lang = store.get("mm-lang");
if (!lang) lang = (navigator.language || "").toLowerCase().startsWith("hi") ? "hi" : "en";

function applyLang() {
  document.documentElement.lang = lang === "hi" ? "hi" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (I18N[k] && I18N[k][lang]) el.textContent = I18N[k][lang];
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const k = el.getAttribute("data-i18n-ph");
    if (I18N[k] && I18N[k][lang]) el.placeholder = I18N[k][lang];
  });
  const titleKey = I18N["page.title"][lang];
  if (titleKey) document.title = titleKey;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", lang === "hi"
    ? "पल्लू, हनुमानगढ़ (राजस्थान) में हाईवे के किनारे शुद्ध शाकाहारी होटल व रेस्टोरेंट — एसी कमरे, राजस्थानी थाली, बैंक्वेट हॉल। बुकिंग के लिए कॉल करें।"
    : "Pure-vegetarian hotel & restaurant on the highway at Pallu, Hanumangarh (Rajasthan) — AC rooms, Rajasthani thali & warm hospitality. Book now.");
  // language buttons
  document.querySelectorAll(".lang-btn .cur").forEach((b) => { b.textContent = lang === "hi" ? "English" : "हिंदी"; });
  document.dispatchEvent(new CustomEvent("smm:lang", { detail: lang }));
  // re-render menu in the current language
  if (typeof renderMenu === "function") renderMenu();
  // dynamic WhatsApp links
  document.querySelectorAll("[data-wa]").forEach((a) => {
    const en = a.getAttribute("data-wa-en");
    const hi = a.getAttribute("data-wa-hi") || en;
    a.href = waMsg(lang, en, hi);
  });
}
function toggleLang() {
  lang = lang === "en" ? "hi" : "en";
  store.set("mm-lang", lang);
  applyLang();
}
document.querySelectorAll("[data-lang-toggle]").forEach((b) => b.addEventListener("click", toggleLang));

/* ---------- Navbar ---------- */
const nav = document.getElementById("nav");
const onScrollNav = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScrollNav, { passive: true });
onScrollNav();

const mMenu = document.getElementById("mmenu");
document.querySelectorAll("[data-open-menu]").forEach((b) =>
  b.addEventListener("click", () => { mMenu.classList.add("open"); document.body.style.overflow = "hidden"; })
);
document.querySelectorAll("[data-close-menu]").forEach((b) =>
  b.addEventListener("click", () => { mMenu.classList.remove("open"); document.body.style.overflow = ""; })
);
mMenu.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => { mMenu.classList.remove("open"); document.body.style.overflow = ""; })
);

// active section highlight
const secObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      document.querySelectorAll(".nav-links a").forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id);
      });
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main section[id]").forEach((s) => secObs.observe(s));

/* ---------- Hero slider ---------- */
let slides = [...document.querySelectorAll(".hero-slide")];
const dotsWrap = document.getElementById("hero-dots");
let cur = 0, heroTimer;
if (dotsWrap) slides.forEach((_, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", "Slide " + (i + 1));
  b.addEventListener("click", () => goSlide(i));
  dotsWrap.appendChild(b);
});
let dots = dotsWrap ? [...dotsWrap.children] : [];
function goSlide(i) {
  if (!slides.length) return;   /* static pages par slider nahi */
  cur = (i + slides.length) % slides.length;
  if (slides[cur] && slides[cur].querySelector("img[data-src]")) hydrateHeroSlides();  /* slide dikhne se pehle image ready */
  slides.forEach((s, j) => s.classList.toggle("active", j === cur));
  dots.forEach((d, j) => {
    d.classList.toggle("active", j === cur);
    if (j === cur) { d.setAttribute("aria-current", "true"); } else { d.removeAttribute("aria-current"); }
  });
}
function heroAuto() { clearInterval(heroTimer); heroTimer = setInterval(() => goSlide(cur + 1), 6500); }

/* ---------- Deferred hero slides ----------
   Slides 2-3 ki images LCP (slide-1 + fonts + CSS) ke BAAD load hoti hain,
   taaki mobile par 330+ KB critical path se hat jaye. Markup me unki src ki
   jagah chhota SVG placeholder hai; asli URL data-src/data-srcset me hai. */
let lazyHeroImgs = [...document.querySelectorAll(".hero-slide img[data-src]")];
let heroHydrated = false;
function hydrateHeroSlides() {
  if (heroHydrated) return;
  heroHydrated = true;
  lazyHeroImgs.forEach((im) => {
    const pic = im.closest("picture");
    if (pic) pic.querySelectorAll("source[data-srcset]").forEach((source) => {
      const avifSet = source.getAttribute("data-srcset");
      source.removeAttribute("data-srcset");
      if (avifSet) source.srcset = avifSet;
    });
    const ss = im.getAttribute("data-srcset"), s = im.getAttribute("data-src");
    im.removeAttribute("data-srcset"); im.removeAttribute("data-src");
    if (ss) im.srcset = ss;
    if (s) im.src = s;
  });
}
function startHeroHydrate() {
  const ric = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
  ric(hydrateHeroSlides, { timeout: 2500 });
}
if (document.readyState === "complete") { startHeroHydrate(); }
else { window.addEventListener("load", startHeroHydrate, { once: true }); }
setTimeout(hydrateHeroSlides, 8000);   /* hard safety: 8s tak kuch bhi ho, slides kabhi khali na rahein */
const hPrev = document.getElementById("hero-prev"), hNext = document.getElementById("hero-next");
if (hPrev) hPrev.addEventListener("click", () => { goSlide(cur - 1); heroAuto(); });
if (hNext) hNext.addEventListener("click", () => { goSlide(cur + 1); heroAuto(); });
if (slides.length) { goSlide(0); heroAuto(); }
const heroSecEl = document.querySelector(".hero");   /* subpages par .hero nahi hota — guard zaroori */
if (heroSecEl) {
  window.addEventListener("load", () => heroSecEl.classList.add("loaded"));
  setTimeout(() => heroSecEl.classList.add("loaded"), 600); // safety
}

/* ---------- Reveal on scroll ---------- */
const revObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in-view"); revObs.unobserve(en.target); }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
if ("IntersectionObserver" in window) {
  document.querySelectorAll(".reveal").forEach((el) => revObs.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in-view"));
}
// fail-safe: never leave content invisible
setTimeout(() => {
  document.querySelectorAll(".reveal:not(.in-view)").forEach((el) => el.classList.add("in-view"));
}, 2500);

/* ---------- Parallax bands ---------- */
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pBands = [...document.querySelectorAll("[data-parallax]")];
let ticking = false;
function parallax() {
  if (reduced || window.innerWidth < 920) { pBands.forEach((b) => (b.style.transform = "translateY(0)")); return; }
  const vh = window.innerHeight;
  /* pehle SAARE layout reads, phir SAARE writes — forced reflow se bachaav */
  const rects = pBands.map((b) => b.parentElement.getBoundingClientRect());
  pBands.forEach((b, i) => {
    const r = rects[i];
    const off = (r.top + r.height / 2 - vh / 2) * -0.12 * parseFloat(b.dataset.parallax || 1);
    b.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
  });
  ticking = false;
}
window.addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(parallax); ticking = true; } }, { passive: true });
parallax();

/* ---------- Animated counters ---------- */
const countObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, target = parseInt(el.dataset.count, 10);
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + (el.dataset.suffix || "");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    countObs.unobserve(el);
  });
}, { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countObs.observe(el));

/* ---------- Menu: rendered from menu.js (owner-editable) ---------- */
const menuTabsWrap = document.getElementById("food-tabs");
const menuBodyWrap = document.getElementById("food-tabs-body");
let activeMenuTab = null;
const t = (obj) => (obj && obj[lang]) || (obj && obj.en) || "";

function renderMenu() {
  if (!window.MENU || !menuTabsWrap || !menuBodyWrap) return;
  const tabs = Object.entries(window.MENU);
  if (!activeMenuTab || !window.MENU[activeMenuTab]) activeMenuTab = tabs[0][0];
  menuTabsWrap.innerHTML = "";
  menuBodyWrap.innerHTML = "";

  tabs.forEach(([id, tab]) => {
    const btn = document.createElement("button");
    btn.dataset.tab = id;
    btn.type = "button";
    btn.id = "tab-btn-" + id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", id === activeMenuTab ? "true" : "false");
    btn.setAttribute("aria-controls", id);
    btn.textContent = t(tab.title) || id;
    btn.classList.toggle("active", id === activeMenuTab);
    menuTabsWrap.appendChild(btn);

    if (id !== activeMenuTab) return;   /* sirf active tab render — DOM + main-thread time bachaav */
    const panel = document.createElement("div");
    panel.className = "food-tab active";
    panel.id = id;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "tab-btn-" + id);
    panel.tabIndex = 0;

    const priceNum = (pp) => Number(String(pp).replace(/\D/g, ""));
    const halfPrice = (tb, d) => (d.half != null && priceNum(d.half) > 0 ? priceNum(d.half) : Math.round(priceNum(d.price) / 2) + tb.halfExtra);
    const halfTag = (tb, d) => (tb.halfExtra ? `<small class="pr-half"> / ${t(I18N["food.half"])} ₹${halfPrice(tb, d)}</small>` : "");
    const escA = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const pillBtn = (d, size, pr) => `<button type="button" class="add-pill${size === "half" ? " half" : ""}" data-en="${escA(d.name.en)}" data-hi="${escA(d.name.hi || d.name.en)}" data-size="${size}" data-price="${pr}" aria-label="${t(d.name)} — ${size} ₹${pr}"><span data-icon="check"></span>${size === "half" ? t(I18N["food.half"]) : t(I18N["food.full"])} ₹${pr}</button>`;
    const acts = (tb, d) => `<span class="li-acts">${pillBtn(d, "full", priceNum(d.price))}${tb.halfExtra ? pillBtn(d, "half", halfPrice(tb, d)) : ""}</span>`;
    const rows = (tab.featured || []).concat(tab.list || []);   /* v32.8: sab items ek jaisi compact rows me */
    if (rows.length) {
      const ul = document.createElement("ul");
      ul.className = "menu-list";
      rows.forEach((it) => {
        const li = document.createElement("li");
        const chip = it.badge ? `<span class="chef-chip">${t(I18N["food.badge"])}</span>` : "";
        li.innerHTML = `<span class="nm"><i class="veg-dot"></i>${t(it.name)}${chip}</span><span class="dots"></span><span class="pr">${it.price}${halfTag(tab, it)}</span>${acts(tab, it)}`;
        if (it.img) {
          const fullPhoto = normalizePhotoURL(it.img);
          const thumbPhoto = menuPhotoURL(it.img);
          const th = document.createElement("img");
          th.className = "menu-thumb";
          th.alt = t(it.name); th.width = 192; th.height = 192;
          th.loading = "lazy"; th.decoding = "async"; th.setAttribute("fetchpriority", "low");
          th.onerror = function () {
            if (thumbPhoto !== fullPhoto && this.dataset.fullFallback !== "1") {
              this.dataset.fullFallback = "1";
              pictureForPhoto(this, fullPhoto, "52px"); this.src = fullPhoto;
            } else {
              const picture = this.closest("picture");
              if (picture) picture.remove(); else this.remove();
            }
          };
          const media = pictureForPhoto(th, thumbPhoto, "52px");
          if (media.tagName === "PICTURE") media.classList.add("menu-thumb-wrap");
          th.src = thumbPhoto;
          li.insertBefore(media, li.firstChild);
        }
        ul.appendChild(li);
      });
      panel.appendChild(ul);
    }

    menuBodyWrap.appendChild(panel);
  });
  injectIcons(menuBodyWrap);
}

if (menuTabsWrap) {
  menuTabsWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tab]");
    if (!btn) return;
    activeMenuTab = btn.dataset.tab;
    renderMenu();
  });
}

/* ---------- Food cart (v32.6): menu pill → cart → naam+number ke saath WhatsApp ---------- */
const CART_KEY = "mm-cart";
let cart = (() => { try { const c = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); return Array.isArray(c) ? c : []; } catch (e) { return []; } })();
const cartSave = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} };
const cartTotal = () => cart.reduce((s, it) => s + it.price * it.qty, 0);
const cartCount = () => cart.reduce((s, it) => s + it.qty, 0);
let lastFoodOrderKey = "", lastFoodOrderNo = "";
function makeFoodOrderNo() {
  let date = "";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "2-digit", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const p = {}; parts.forEach((x) => { if (x.type !== "literal") p[x.type] = x.value; });
    date = p.year + p.month + p.day;
  } catch (e) {
    const d = new Date(); date = String(d.getFullYear()).slice(-2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  }
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(10);
  try {
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  } catch (e) { for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256); }
  let suffix = "";
  for (let i = 0; i < bytes.length; i++) suffix += alphabet[bytes[i] % alphabet.length];
  return "SMM-" + date + "-" + suffix;
}
function currentFoodOrderNo(name, phone, orderType) {
  const key = JSON.stringify([name, phone, orderType, cart.map((it) => [it.en, it.size, it.price, it.qty])]);
  if (!lastFoodOrderNo || key !== lastFoodOrderKey) { lastFoodOrderKey = key; lastFoodOrderNo = makeFoodOrderNo(); }
  return lastFoodOrderNo;
}
function invalidateFoodOrderRef() {
  lastFoodOrderKey = ""; lastFoodOrderNo = "";
  const ref = document.getElementById("cart-order-ref");
  if (ref) ref.classList.add("hidden");
}
function updateCartTypeStyles() {
  [["cart-type-dinein", "cart-type-dinein-label"], ["cart-type-takeaway", "cart-type-takeaway-label"]].forEach((pair) => {
    const input = document.getElementById(pair[0]), label = document.getElementById(pair[1]);
    if (input && label) label.classList.toggle("selected", !!input.checked);
  });
}
function cartAdd(en, hi, size, price) {
  const found = cart.find((it) => it.en === en && it.size === size);
  if (found) { found.qty += 1; } else { cart.push({ en: en, hi: hi, size: size, price: Number(price), qty: 1 }); }
  invalidateFoodOrderRef();
  cartSave(); renderCartBar(true); renderCartSheet();
  gaTrack("add_food_cart", { item: en, size: size });
}
function cartStep(en, size, d) {
  const it = cart.find((x) => x.en === en && x.size === size);
  if (!it) return;
  it.qty += d;
  if (it.qty <= 0) cart = cart.filter((x) => x !== it);
  invalidateFoodOrderRef();
  cartSave(); renderCartBar(false); renderCartSheet();
}
function cartRemove(en, size) { cart = cart.filter((x) => !(x.en === en && x.size === size)); invalidateFoodOrderRef(); cartSave(); renderCartBar(false); renderCartSheet(); }
function cartMsg(name, phone, orderNo, orderType) {
  const L = [];
  L.push("🍽️ FOOD ORDER — Shri Maha Maya Hotel & Restaurant, Pallu");
  if (orderNo) L.push("🆔 ORDER NO: " + orderNo);
  if (orderType === "dinein") L.push("🍽️ ORDER TYPE: Dine-in / यहीं बैठकर खाएँगे");
  else if (orderType === "takeaway") L.push("🥡 ORDER TYPE: Takeaway / Parcel ले जाएँगे");
  L.push("👤 " + name);
  L.push("📞 " + phone);
  L.push("------------------------------");
  cart.forEach((it, i) => {
    L.push((i + 1) + ") " + it.en + (it.hi && it.hi !== it.en ? " / " + it.hi : "") + " (" + (it.size === "half" ? "Half" : "Full") + ") x" + it.qty + " = ₹" + (it.price * it.qty));
  });
  L.push("------------------------------");
  L.push("TOTAL: ₹" + cartTotal());
  L.push("Payment at hotel: Cash / UPI. Please confirm on WhatsApp.");
  if (orderNo) L.push("Please use this Order No. when handing over the order.");
  return L.join("\n");
}
function renderCartBar(pulse) {
  const bar = document.getElementById("cart-bar");
  if (!bar) return;
  const n = cartCount();
  bar.classList.toggle("hidden", n === 0 || !menuInView);
  const txt = document.getElementById("cart-bar-txt");
  if (txt) txt.textContent = n + " · ₹" + cartTotal() + " — " + t(I18N["cart.view"]);
  if (pulse) { bar.classList.remove("pulse"); void bar.offsetWidth; bar.classList.add("pulse"); }
}
/* Cart bar sirf menu section (#dining) dikhte hi dikhe — section se bahar scroll karo to chhup jaye */
let menuInView = false;
const menuSecEl = menuTabsWrap && typeof menuTabsWrap.closest === "function" ? menuTabsWrap.closest("section") : null;
if (menuSecEl) {
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { menuInView = es[es.length - 1].isIntersecting; renderCartBar(false); }, { threshold: 0 }).observe(menuSecEl);
  } else { menuInView = true; }
}
function renderCartSheet() {
  const wrap = document.getElementById("cart-items");
  if (!wrap) return;
  if (!cart.length) { wrap.innerHTML = `<p class="cart-empty">${t(I18N["cart.empty"])}</p>`; }
  else {
    wrap.innerHTML = cart.map((it) => `
      <div class="ci">
        <span class="ci-n">${lang === "hi" ? it.hi : it.en}<small> · ${it.size === "half" ? t(I18N["food.half"]) : t(I18N["food.full"])} ₹${it.price}</small></span>
        <span class="ci-st"><button type="button" data-step="-1" data-en="${it.en.replace(/"/g, "&quot;")}" data-size="${it.size}" aria-label="−1">−</button><b>${it.qty}</b><button type="button" data-step="1" data-en="${it.en.replace(/"/g, "&quot;")}" data-size="${it.size}" aria-label="+1">+</button></span>
        <b class="ci-t">₹${it.price * it.qty}</b>
        <button type="button" class="ci-rm" data-rm-en="${it.en.replace(/"/g, "&quot;")}" data-rm-size="${it.size}" data-icon="close" aria-label="${t(I18N["cart.rm"])}"></button>
      </div>`).join("");
  }
  const tot = document.getElementById("cart-total");
  if (tot) tot.textContent = "₹" + cartTotal();
  injectIcons(wrap);
}
function openCart() { const w = document.getElementById("cart-wrap"); if (!w) return; w.classList.remove("hidden"); document.body.style.overflow = "hidden"; renderCartSheet(); const c = document.getElementById("cart-close"); if (c) c.focus(); }
function closeCart() { const w = document.getElementById("cart-wrap"); if (!w) return; w.classList.add("hidden"); document.body.style.overflow = ""; }
(function initCartUI() {
  const host = document.createElement("div");
  host.innerHTML = `
  <button type="button" class="cart-bar hidden" id="cart-bar" aria-haspopup="dialog"><span data-icon="utensils"></span><span id="cart-bar-txt"></span></button>
  <div class="cart-sheet-wrap hidden" id="cart-wrap">
    <div class="cart-ov" id="cart-ov"></div>
    <div class="cart-sheet" role="dialog" aria-modal="true" aria-labelledby="cart-h">
      <div class="cart-head"><h3 id="cart-h" data-i18n="cart.title">Your Food Order</h3><button type="button" id="cart-close" data-icon="close" aria-label="Close cart"></button></div>
      <div class="cart-items" id="cart-items"></div>
      <div class="cart-form">
        <fieldset class="cart-order-type">
          <legend data-i18n="cart.type.label">How would you like your food?</legend>
          <div class="cart-type-options">
            <label class="cart-type-choice" id="cart-type-dinein-label" for="cart-type-dinein">
              <input id="cart-type-dinein" name="cart-order-type" type="radio" value="dinein" required aria-describedby="cart-type-err">
              <span data-i18n="cart.type.dinein">Eat here · Dine-in</span>
            </label>
            <label class="cart-type-choice" id="cart-type-takeaway-label" for="cart-type-takeaway">
              <input id="cart-type-takeaway" name="cart-order-type" type="radio" value="takeaway" required aria-describedby="cart-type-err">
              <span data-i18n="cart.type.takeaway">Takeaway / Parcel</span>
            </label>
          </div>
        </fieldset>
        <p class="form-err hidden" id="cart-type-err" role="alert"></p>
        <input id="cart-name" type="text" autocomplete="name" data-i18n-ph="form.name" placeholder="Your name">
        <input id="cart-phone" type="tel" inputmode="numeric" autocomplete="tel" data-i18n-ph="form.phone" placeholder="Phone number">
        <p class="form-err hidden" id="cart-err" role="alert"></p>
        <div class="cart-totalrow"><span data-i18n="cart.total">Total</span><strong id="cart-total">₹0</strong></div>
        <div class="cart-order-ref hidden" id="cart-order-ref" role="status" aria-live="polite">
          <span class="cart-order-ref-label" data-i18n="cart.ref.label">Your order reference</span>
          <strong id="cart-order-no"></strong>
          <small data-i18n="cart.ref.note">Keep this number and show it when collecting your order.</small>
        </div>
        <button type="button" class="btn btn-gold" id="cart-send"><span data-icon="whatsapp"></span><span data-i18n="cart.send">Send Order on WhatsApp</span></button>
        <p class="cart-note hidden" id="cart-note" data-i18n="cart.note"></p>
      </div>
    </div>
  </div>`;
  document.body.appendChild(host);
  injectIcons(host);
  ["cart-name", "cart-phone"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.addEventListener("input", invalidateFoodOrderRef);
  });
  ["cart-type-dinein", "cart-type-takeaway"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) input.addEventListener("change", () => {
      updateCartTypeStyles(); invalidateFoodOrderRef();
      const typeErr = document.getElementById("cart-type-err");
      if (typeErr) typeErr.classList.add("hidden");
    });
  });
  updateCartTypeStyles();
  document.addEventListener("click", (e) => {
    const pill = e.target.closest(".add-pill");
    if (pill) { cartAdd(pill.dataset.en, pill.dataset.hi, pill.dataset.size, pill.dataset.price); return; }
    if (e.target.closest("#cart-bar")) { openCart(); return; }
    if (e.target.closest("#cart-close") || e.target.closest("#cart-ov")) { closeCart(); return; }
    const st = e.target.closest("[data-step]");
    if (st) { cartStep(st.dataset.en, st.dataset.size, Number(st.dataset.step)); return; }
    const rm = e.target.closest("[data-rm-en]");
    if (rm) { cartRemove(rm.dataset.rmEn, rm.dataset.rmSize); return; }
    if (e.target.closest("#cart-send")) {
      const name = (document.getElementById("cart-name").value || "").trim();
      const phone = (document.getElementById("cart-phone").value || "").replace(/\D/g, "").slice(-10);
      const err = document.getElementById("cart-err");
      const dinein = document.getElementById("cart-type-dinein"), takeaway = document.getElementById("cart-type-takeaway");
      const orderType = dinein && dinein.checked ? "dinein" : takeaway && takeaway.checked ? "takeaway" : "";
      const typeErr = document.getElementById("cart-type-err");
      if (!cart.length) { err.textContent = t(I18N["cart.empty"]); err.classList.remove("hidden"); return; }
      if (!orderType) {
        if (typeErr) { typeErr.textContent = t(I18N["cart.type.err"]); typeErr.classList.remove("hidden"); }
        if (dinein && dinein.focus) dinein.focus();
        return;
      }
      if (typeErr) typeErr.classList.add("hidden");
      if (name.length < 2) { err.textContent = t(I18N["form.err.name"]); err.classList.remove("hidden"); return; }
      if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = t(I18N["form.err.phone"]); err.classList.remove("hidden"); return; }
      err.classList.add("hidden");
      const orderNo = currentFoodOrderNo(name, phone, orderType);
      const url = WA_BASE + encodeURIComponent(cartMsg(name, phone, orderNo, orderType));
      window.SMM_CART.lastWa = url;
      const ref = document.getElementById("cart-order-ref");
      const refText = document.getElementById("cart-order-no");
      if (refText) refText.textContent = orderNo;
      if (ref) ref.classList.remove("hidden");
      const note = document.getElementById("cart-note");
      note.classList.remove("hidden");
      if (!note.querySelector("a")) { const a = document.createElement("a"); a.id = "cart-wa-link"; a.target = "_blank"; a.rel = "noopener"; a.textContent = t(I18N["cart.popup"]); note.appendChild(a); }
      const a = document.getElementById("cart-wa-link"); a.href = url; a.textContent = t(I18N["cart.popup"]) + " ";
      const opener = document.createElement("a"); opener.href = url; opener.target = "_blank"; opener.rel = "noopener"; opener.click();
      gaTrack("send_food_order", { items: cartCount(), total: cartTotal() });
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });
  document.addEventListener("smm:lang", () => { renderCartBar(false); renderCartSheet(); });
  renderCartBar(false);
})();
window.SMM_CART = { add: cartAdd, step: cartStep, remove: cartRemove, clear: () => { cart = []; invalidateFoodOrderRef(); cartSave(); renderCartBar(false); renderCartSheet(); }, items: () => cart, total: cartTotal, count: cartCount, msg: cartMsg };

/* ---------- Lightbox (gallery + room galleries) ---------- */
const lb = {
  el: document.getElementById("lightbox"),
  stage: document.getElementById("lb-stage-img"),
  counter: document.getElementById("lb-counter"),
  caption: document.getElementById("lb-cap"),
  thumbs: document.getElementById("lb-thumbs"),
  info: document.getElementById("lb-room-info"),
  slides: [], idx: 0,
  open(slides, idx, opts = {}) {
    this.slides = slides; this.idx = idx;
    this.info.classList.toggle("hidden", !opts.info);
    if (opts.info) this.info.innerHTML = opts.info;
    this.thumbs.classList.toggle("hidden", slides.length < 2);
    this.thumbs.innerHTML = slides.map((s, i) =>
      `<img src="${s.src}" alt="" class="${i === idx ? "active" : ""}" data-i="${i}" loading="lazy">`).join("");
    this.thumbs.querySelectorAll("img").forEach((im) => im.addEventListener("click", () => this.show(+im.dataset.i)));
    this.el.classList.add("open");
    document.body.style.overflow = "hidden";
    this.show(idx);
  },
  show(i) {
    this.idx = i;
    const s = this.slides[i];
    this.stage.src = s.src;
    this.counter.textContent = this.slides.length > 1 ? String(i + 1).padStart(2, "0") + " / " + String(this.slides.length).padStart(2, "0") : "";
    this.caption.textContent = s.cap || "";
    this.thumbs.querySelectorAll("img").forEach((im, j) => im.classList.toggle("active", j === i));
  },
  next() { this.show((this.idx + 1) % this.slides.length); },
  prev() { this.show((this.idx - 1 + this.slides.length) % this.slides.length); },
  close() { this.el.classList.remove("open"); document.body.style.overflow = ""; this.stage.src = ""; },
};
const lbClose = document.getElementById("lb-close"), lbPrev = document.getElementById("lb-prev"),
      lbNext = document.getElementById("lb-next"), lbEl = document.getElementById("lightbox");
if (lbClose) lbClose.addEventListener("click", () => lb.close());
if (lbPrev) lbPrev.addEventListener("click", () => lb.prev());
if (lbNext) lbNext.addEventListener("click", () => lb.next());
if (lbEl) lbEl.addEventListener("click", (e) => { if (e.target === lb.el) lb.close(); });
document.addEventListener("keydown", (e) => {
  if (!lb.el.classList.contains("open")) return;
  if (e.key === "Escape") lb.close();
  if (e.key === "ArrowRight") lb.next();
  if (e.key === "ArrowLeft") lb.prev();
});

/* gallery masonry items */
function bindGalleryItems(nodes) {
  nodes.forEach((it) => {
    if (it.dataset.gbound) return;   /* dobara bind nahi */
    it.dataset.gbound = "1";
    it.addEventListener("click", () => {
      const group = document.querySelectorAll(`[data-gallery="${it.dataset.gallery}"]`);
      const slides = [...group].map((g) => ({ src: g.dataset.full, cap: g.dataset.cap }));
      lb.open(slides, [...group].indexOf(it));
    });
  });
}
bindGalleryItems(document.querySelectorAll("[data-gallery]"));

/* ---------- v33 owner CMS: menu + gallery live hydrate ----------
   Dashboard se save hua content backend (/api/content) se aata hai.
   Fetch fail / CORS / CMS khali → bundle menu.js + static gallery chalte rehte hain. */
function photoURLPath(url) {
  try { return new URL(url, window.location.href).href; } catch (e) { return String(url || ""); }
}
function applyCMSGallery(list) {
  const wrap = document.querySelector(".gallery .masonry");
  const proto = wrap && wrap.querySelector("figure.g-item");
  const photos = (list || []).filter((g) => g && g.url && (!g.section || g.section === "gallery")).slice(0, 24);
  if (!wrap || !proto || !photos.length) return;
  const old = [...wrap.querySelectorAll("figure.g-item")];
  const same = old.length === photos.length && old.every((f, i) => photoURLPath(f.dataset.full) === photoURLPath(photos[i].url) && (f.dataset.cap || "") === (photos[i].cap || photos[i].alt || ""));
  if (same) return; /* CMS me bundle ke wahi photos hon to LCP/DOM ko mat chhedo */
  wrap.innerHTML = "";
  photos.forEach((g) => {
    const f = proto.cloneNode(true);
    delete f.dataset.gbound;
    const img = f.querySelector("img");
    pictureForPhoto(img, g.url, "(max-width: 620px) 92vw, (max-width: 1100px) 30vw, 24vw");
    img.src = g.url;
    img.removeAttribute("srcset"); img.removeAttribute("sizes");
    img.alt = g.alt || "Shri Maha Maya";
    img.width = 900; img.height = 1200;             /* --ar aspect fix karta hai, CLS nahi */
    img.style.setProperty("--ar", g.ar || "3/4");
    img.loading = "lazy"; img.decoding = "async";
    f.dataset.full = g.url;
    f.dataset.cap = g.cap || g.alt || "";
    const cap = f.querySelector(".cap");
    if (cap) cap.textContent = g.cap || g.alt || "";
    wrap.appendChild(f);
  });
  bindGalleryItems(wrap.querySelectorAll("[data-gallery]"));
}
function applyCMSHero(list) {
  const wrap = document.querySelector(".hero-slides");
  const photos = (list || []).filter((g) => g && g.url).slice(0, 12);
  if (!wrap || !photos.length) return;
  const same = slides.length === photos.length && slides.every((slide, i) => {
    const img = slide.querySelector("img");
    const src = img && (img.getAttribute("data-src") || img.getAttribute("src"));
    return photoURLPath(src) === photoURLPath(photos[i].url);
  });
  if (same) return; /* bundle ke same slider ko re-create karke LCP na badlein */
  wrap.innerHTML = "";
  slides = photos.map((g, i) => {
    const slide = document.createElement("div");
    slide.className = "hero-slide";
    if (i === 0) slide.classList.add("active");
    const img = document.createElement("img");
    const media = pictureForPhoto(img, g.url, "(max-width: 920px) 92vw, 46vw");
    img.src = g.url; img.alt = g.alt || g.cap || "Shri Maha Maya";
    img.width = 1080; img.height = 1440; img.decoding = "async";
    img.loading = i === 0 ? "eager" : "lazy";
    img.setAttribute("fetchpriority", i === 0 ? "high" : "low");
    slide.appendChild(media); wrap.appendChild(slide);
    return slide;
  });
  lazyHeroImgs = []; heroHydrated = true;
  if (dotsWrap) {
    dotsWrap.innerHTML = "";
    dots = photos.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", "Slide " + (i + 1));
      b.addEventListener("click", () => goSlide(i));
      dotsWrap.appendChild(b); return b;
    });
  }
  const controls = document.querySelector(".hero-controls");
  if (controls) controls.classList.toggle("hidden", photos.length < 2);
  cur = 0; goSlide(0);
  if (photos.length > 1) heroAuto(); else clearInterval(heroTimer);
}
function applyCMSRooms(list) {
  if (!Array.isArray(list)) return;
  document.querySelectorAll("[data-room-key]").forEach((card) => {
    const section = "room-" + card.dataset.roomKey;
    const photos = list.filter((g) => g && g.section === section && g.url).map((g) => ({ src: g.url, cap: g.cap || g.alt || "" })).slice(0, 12);
    if (!photos.length || typeof card.__smmSetRoomPhotos !== "function") return;
    const old = JSON.parse(card.dataset.imgs || "[]");
    const same = old.length === photos.length && old.every((g, i) => photoURLPath(g.src) === photoURLPath(photos[i].src) && (g.cap || "") === (photos[i].cap || ""));
    if (!same) card.__smmSetRoomPhotos(photos);
  });
}
(function cmsHydrate() {
  if (typeof fetch !== "function") return;
  const base = String(window.SMM_API || (window.AGENT_CONFIG && window.AGENT_CONFIG.api) || "").replace(/\/$/, "");
  if (!base || !/^https?:/.test(base)) return;
  fetch(base + "/api/content", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !d.ok) return;
      if (d.menu && typeof d.menu === "object" && !Array.isArray(d.menu) && Object.keys(d.menu).length) {
        window.MENU = d.menu;
        renderMenu();
      }
      if (Array.isArray(d.gallery) && d.gallery.length) {
        applyCMSGallery(d.gallery);
        applyCMSHero(d.gallery.filter((g) => g && g.section === "hero"));
        applyCMSRooms(d.gallery);
      }
    })
    .catch(() => { /* CMS band ho to website bundle content se chalti rahe */ });
})();

/* room galleries: swipeable mini-carousel on card + lightbox */
document.querySelectorAll("[data-room]").forEach((card) => {
  let imgs = JSON.parse(card.dataset.imgs);
  const media = card.querySelector(".room-media");

  const openModal = (startIdx) => {
    const nameKey = card.dataset.i18nName;
    const name = I18N[nameKey][lang];
    const info = `
      <h3>${name} <span style="color:var(--gold)">·</span> <span style="color:var(--gold)">${card.dataset.price}</span></h3>
      <p>${I18N[card.dataset.i18nDesc][lang]}</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-gold btn-sm" target="_blank" rel="noopener"
           href="${waMsg(lang, "Namaste! I would like to check availability for the " + name + " at Shri Maha Maya Hotel, Pallu. Please share today's rates.",
                 "नमस्ते! मैं श्री महा माया होटल, पल्लू में " + name + " की उपलब्धता जानना चाहता/चाहती हूँ। कृपया आज के दाम बताएं।")}">
          <span data-icon="whatsapp" style="width:16px;height:16px;display:inline-flex"></span>
          ${I18N["rooms.check"][lang]}
        </a>
        <a class="btn btn-outline btn-sm" href="tel:+91${CONFIG.phone}">
          <span data-icon="phone" style="width:16px;height:16px;display:inline-flex"></span> ${CONFIG.phoneDisplay}
        </a>
      </div>`;
    lb.open(imgs, startIdx || 0, { info });
    injectIcons(lb.info);
  };

  const ovBtn = card.querySelector("[data-open-room]");
  if (ovBtn) ovBtn.addEventListener("click", () => openModal(0));

  /* ---- build/rebuild swipe track from static or CMS-managed photos ---- */
  media.querySelectorAll("picture").forEach((p) => p.remove());
  media.querySelectorAll("img").forEach((i) => i.remove());
  const track = document.createElement("div");
  track.className = "room-track";
  media.insertBefore(track, media.firstChild);

  let idx = 0, dots = [], countEl = null, dotsWrap = null, prevBtn = null, nextBtn = null;
  const update = () => {
    track.style.transform = "translateX(-" + idx * 100 + "%)";
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
    if (countEl) countEl.textContent = (idx + 1) + " / " + imgs.length;
  };
  const buildRoomTrack = () => {
    track.innerHTML = "";
    imgs.forEach((s) => {
      const slide = document.createElement("div"); slide.className = "room-slide";
      const img = document.createElement("img");
      const mediaEl = pictureForPhoto(img, s.src, "(max-width: 620px) 92vw, (max-width: 920px) 44vw, 33vw");
      img.src = s.src; img.alt = s.cap || ""; img.width = 1000; img.height = 1333; img.loading = "lazy"; img.decoding = "async";
      slide.appendChild(mediaEl); track.appendChild(slide);
    });
    [dotsWrap, countEl, prevBtn, nextBtn].forEach((el) => { if (el) el.remove(); });
    dots = []; dotsWrap = null; countEl = null; prevBtn = null; nextBtn = null;
    if (imgs.length > 1) {
      dotsWrap = document.createElement("div"); dotsWrap.className = "room-dots";
      dots = imgs.map((_, i) => {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "Photo " + (i + 1));
        b.addEventListener("click", (e) => { e.stopPropagation(); idx = i; update(); });
        dotsWrap.appendChild(b); return b;
      });
      media.appendChild(dotsWrap);
      countEl = document.createElement("span"); countEl.className = "room-count"; media.appendChild(countEl);
      const mkNav = (cls, dir) => {
        const b = document.createElement("button");
        b.className = "room-nav " + cls; b.setAttribute("data-icon", dir > 0 ? "chevR" : "chevL");
        b.setAttribute("aria-label", dir > 0 ? "Next photo" : "Previous photo");
        b.addEventListener("click", (e) => { e.stopPropagation(); idx = (idx + dir + imgs.length) % imgs.length; update(); });
        media.appendChild(b); return b;
      };
      prevBtn = mkNav("prev", -1); nextBtn = mkNav("next", 1); injectIcons(media);
    }
    update();
  };
  const setRoomPhotos = (next) => {
    if (!Array.isArray(next)) return;
    const clean = next.filter((s) => s && s.src).slice(0, 12);
    if (!clean.length) return;
    imgs = clean; card.dataset.imgs = JSON.stringify(imgs); idx = 0; buildRoomTrack();
  };
  card.__smmSetRoomPhotos = setRoomPhotos;
  buildRoomTrack();

  if (imgs.length > 1) {
    /* ---- swipe engine: pointer events OR touch+mouse fallback ---- */
    let suppressClick = false;
    let dragging = false, sx = 0, sy = 0, moved = false, movedAt = 0;

    const dragStart = (x, y) => {
      dragging = true; moved = false; sx = x; sy = y; movedAt = Date.now();
      track.style.transition = "none";
    };
    const dragMove = (x, y) => {
      if (!dragging) return;
      const dx = x - sx, dy = y - sy;
      if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) moved = true;
      if (moved) {
        track.style.transform = "translateX(calc(" + (-idx * 100) + "% + " + dx + "px))";
      }
      return moved; // caller uses this to decide preventDefault
    };
    const dragEnd = (x) => {
      if (!dragging) return;
      const dx = x - sx;
      const dt = Math.max(1, Date.now() - movedAt);
      const vel = dx / dt; // px per ms (flick detection)
      dragging = false;
      track.style.transition = "";
      if (moved) {
        suppressClick = true;
        if (dx <= -30 || vel <= -0.45) idx = Math.min(imgs.length - 1, idx + 1);
        else if (dx >= 30 || vel >= 0.45) idx = Math.max(0, idx - 1);
      }
      update();
    };
    const dragCancel = () => {
      if (!dragging) return;
      dragging = false; moved = false;
      track.style.transition = "";
      update();
    };

    if (window.PointerEvent) {
      media.addEventListener("pointerdown", (e) => {
        suppressClick = false;
        dragStart(e.clientX, e.clientY);
        if (e.pointerType === "mouse") { try { media.setPointerCapture(e.pointerId); } catch (_) {} }
      });
      media.addEventListener("pointermove", (e) => { dragMove(e.clientX, e.clientY); });
      media.addEventListener("pointerup", (e) => { dragEnd(e.clientX); });
      media.addEventListener("pointercancel", dragCancel);
    } else {
      media.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1) return;
        suppressClick = false;
        dragStart(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      media.addEventListener("touchmove", (e) => {
        if (e.touches.length !== 1) return;
        const movedNow = dragMove(e.touches[0].clientX, e.touches[0].clientY);
        if (movedNow && e.cancelable) e.preventDefault(); // stop page scroll only for horizontal swipe
      }, { passive: false });
      media.addEventListener("touchend", (e) => {
        if (e.changedTouches.length) dragEnd(e.changedTouches[0].clientX);
        else dragCancel();
      });
      media.addEventListener("touchcancel", dragCancel);
      media.addEventListener("mousedown", (e) => { suppressClick = false; dragStart(e.clientX, e.clientY); });
      media.addEventListener("mousemove", (e) => { dragMove(e.clientX, e.clientY); });
      media.addEventListener("mouseup", (e) => { dragEnd(e.clientX); });
      media.addEventListener("mouseleave", dragCancel);
    }

    media.addEventListener("click", (e) => {
      if (suppressClick) { suppressClick = false; return; }
      openModal(idx);
    });
  } else {
    media.addEventListener("click", () => openModal(0));
  }
  update();
});

/* ---------- Testimonials carousel ---------- */
const track = document.getElementById("testi-track");
const tDotsWrap = document.getElementById("testi-dots");
const tCards = track ? [...track.children] : [];
if (track && tDotsWrap) (function () {
let tAuto;
tCards.forEach((_, i) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", "Review " + (i + 1));
  b.addEventListener("click", () => { tCards[i].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); });
  tDotsWrap.appendChild(b);
});
const tDots = [...tDotsWrap.children];
function syncDots() {
  const c = Math.round(track.scrollLeft / (tCards[0].getBoundingClientRect().width + 24));
  tDots.forEach((d, i) => d.classList.toggle("active", i === c));
}
track.addEventListener("scroll", syncDots, { passive: true });
function tAutoStart() { clearInterval(tAuto); tAuto = setInterval(() => {
  const max = track.scrollWidth - track.clientWidth;
  track.scrollBy({ left: track.scrollLeft + 10 >= max - 4 ? -max : track.scrollLeft + (tCards[0].getBoundingClientRect().width + 24), behavior: "smooth" });
}, 4200); }
tAutoStart();
track.addEventListener("mouseenter", () => clearInterval(tAuto));
track.addEventListener("mouseleave", tAutoStart);
track.addEventListener("touchstart", () => clearInterval(tAuto), { passive: true });
syncDots();
})();


/* ---------- Booking form → WhatsApp ---------- */
const bookingFormEl = document.getElementById("booking-form");
if (bookingFormEl) bookingFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const v = (id) => { const el = f.querySelector(id); return el ? el.value.trim() : ""; };
  const errEl = document.getElementById("form-err");
  const fail = (key) => {
    if (errEl) { errEl.textContent = I18N[key] ? I18N[key][lang] : key; errEl.hidden = false; }
    return false;
  };
  if (errEl) errEl.hidden = true;
  if (v("#f-name").length < 2) return fail("form.err.name");
  if (!/^[6-9]\d{9}$/.test(v("#f-phone").replace(/\D/g, "").slice(-10))) return fail("form.err.phone");
  if (!v("#f-checkin") || !v("#f-checkout")) return fail("form.err.dates");
  if (new Date(v("#f-checkout") + "T00:00:00") <= new Date(v("#f-checkin") + "T00:00:00")) return fail("form.err.order");
  if (!(parseInt(v("#f-guests") || "1", 10) >= 1)) return fail("form.err.guests");
  if (!(parseInt(v("#f-rooms") || "1", 10) >= 1)) return fail("form.err.rooms");
  const lines = [
    "Namaste! 🙏 New booking enquiry — Shri Maha Maya Hotel, Pallu",
    "👤 Name: " + (v("#f-name") || "-"),
    "📞 Phone: " + (v("#f-phone") || "-"),
    "🗓 Check-in: " + (v("#f-checkin") || "-"),
    "🗓 Check-out: " + (v("#f-checkout") || "-"),
    "👥 Guests: " + (v("#f-guests") || "-") + " · Rooms: " + (v("#f-rooms") || "1"),
  ];
  const msg = v("#f-message");
  if (msg) lines.push("📝 " + msg);
  const waUrl = WA_BASE + encodeURIComponent(lines.join("\n"));
  const w = window.open(waUrl, "_blank");
  gaTrack("submit_booking_form");
  /* enquiry dashboard + Telegram me bhi pahuche (background, fire-and-forget) */
  try {
    const api = (window.AGENT_CONFIG && window.AGENT_CONFIG.api) || "";
    if (api) {
      const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const to = ctl ? setTimeout(() => ctl.abort(), 10000) : 0;
      fetch(api.replace(/\/$/, "") + "/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: v("#f-name"), phone: v("#f-phone"), type: "room",
          lang: lang === "hi" ? "hi" : "en", source: "web-form",
          details: lines.slice(3).join(" | ").slice(0, 900),
        }),
        signal: ctl ? ctl.signal : undefined,
      }).then(() => clearTimeout(to), () => clearTimeout(to));
    }
  } catch (e) { /* WhatsApp flow kabhi na ruke */ }
  if (!w) {  /* popup blocked — give a direct tap link instead of losing the enquiry */
    if (errEl) {
      errEl.innerHTML = "";
      const a = document.createElement("a");
      a.href = waUrl; a.target = "_blank"; a.rel = "noopener";
      a.textContent = I18N["form.popup"][lang] + " WhatsApp →";
      errEl.appendChild(a); errEl.hidden = false;
    }
  }
});

/* ---------- Map: click-to-load (fast on mobile, never looks empty) ---------- */
const locMapEl = document.getElementById("loc-map");
const mapStaticEl = document.getElementById("map-static");
const mapIframe = document.getElementById("map-iframe");
if (locMapEl && mapIframe) {
  const loadMap = () => {
    if (!mapIframe.getAttribute("src") && mapIframe.dataset.src) mapIframe.src = mapIframe.dataset.src;
    mapIframe.classList.remove("hidden");
    locMapEl.classList.add("map-on");
  };
  if (mapStaticEl) mapStaticEl.addEventListener("click", loadMap);
  const mapLoadBtn = document.getElementById("map-load");
  if (mapLoadBtn) mapLoadBtn.addEventListener("click", (e) => { e.stopPropagation(); loadMap(); });
}

/* ---------- Back to top ---------- */
const fabTop = document.getElementById("fab-top");
if (fabTop) {
  window.addEventListener("scroll", () => fabTop.classList.toggle("show", window.scrollY > 900), { passive: true });
  fabTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

/* ---------- Footer year ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- GA4 events (v29 SEO/CRO round) ---------- */
function gaTrack(name, params) {
  try {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    else { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: name }, params || {})); }
  } catch (e) { /* analytics kabhi crash na kare */ }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest ? e.target.closest("a[data-ga],button[data-ga]") : null;
  if (el) { gaTrack(el.getAttribute("data-ga")); return; }
  const a = e.target.closest ? e.target.closest("a") : null;
  if (!a) return;
  const href = a.getAttribute("href") || "";
  if (href.indexOf("tel:") === 0) gaTrack("click_call");
  else if (href.indexOf("https://wa.me/") === 0) gaTrack("click_whatsapp");
}, true);
let ga75 = false;
window.addEventListener("scroll", () => {
  if (ga75) return;
  const h = document.documentElement;
  if ((h.scrollTop + window.innerHeight) / Math.max(1, h.scrollHeight) >= 0.75) { ga75 = true; gaTrack("scroll_75"); }
}, { passive: true });

/* ---------- Boot ---------- */
injectIcons();
applyLang();
