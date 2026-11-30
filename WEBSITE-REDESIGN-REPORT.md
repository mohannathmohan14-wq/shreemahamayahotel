# Shri Maha Maya Hotel & Restaurant — Premium Redesign Report (v32)

**Date:** 2026-11-30 · **Scope:** 12-phase audit + redesign + performance spec · **Rule followed:** improve the existing project — no rebuild, no feature deleted, no photo replaced, no invented business data, no production deploy without owner authorization.

Companion document: `WEBSITE-AUDIT.md` (Phase 1 baseline audit).

---

## 1. Audit summary (Phase 1)

The site is a zero-dependency static build: hand-written HTML + `style.src.css`/`app.src.js` sources minified at dev time by esbuild (no runtime libraries). Pages: `/`, `/rooms/`, `/restaurant/`, `/location/`, `/contact/`, `404`, plus `_redirects` and `_headers`. Main issues found:

1. Homepage hero was a 3-slide auto-rotating carousel — extra DOM/JS, a 6.5s interval timer, and lazy-hydration code for slides 2–3. Only slide 1 mattered for LCP; the rest was complexity.
2. One identical background treatment for most sections — flat, template-like feel.
3. Google Maps iframe loaded with `loading="lazy"` but still fetched automatically on scroll — third-party weight on mobile.
4. "Reviews" was not in the navigation; testimonials existed only as an on-page section.
5. Palette in `:root` had drifted from the approved brand hexes.
6. Floating buttons (Maya AI assistant + WhatsApp) positions were not locked to the spec corners at every breakpoint.

Full detail in `WEBSITE-AUDIT.md`.

## 2. Files modified / added (Phases 2–10)

| File | Change |
|---|---|
| `assets/css/style.src.css` → `style.css` (v17→**v18**) | Palette remap to spec hexes; per-section/per-page background themes; static-hero styles (`.hero-photo`, `.hero-ctas4`, `.hero-strip`); floating-corner rules; **removed** dead carousel CSS (`.hero-slides/.hero-slide/.hero-dots/.hero-controls/.hero-veil/kenburns`) |
| `assets/js/app.src.js` → `app.js` (v20→**v21**) | **Removed** dead hero-slider JS (~1.7 KB minified: dot builder, `goSlide`, autoplay timer, deferred-slide hydration); new i18n keys `nav.reviews`, `hero.b1–b4`, `hero.s1–s3`; kept map click-to-load gate (`#map-load` → swaps `data-src` onto the iframe) |
| `index.html` | `body data-page="home"`; Reviews added to desktop nav + hamburger menu; hero rebuilt: copy left / single real building photo right, 4 CTAs, info strip, **carousel markup deleted**; noscript CSS updated; map iframe gated behind a static address card + Load button |
| `tools/build-pages.py` | Emits `data-page` per subpage; `/location/` map gate; noscript cleanup |
| `rooms/`, `restaurant/`, `location/`, `contact/` `index.html` | Regenerated — inherit new themes, Reviews nav, `data-page`, v18/v21 assets |
| `tools/a11y-test.js`, `tools/perf-test.js` | Obsolete hero-slider assertions replaced with static-hero assertions (tests track genuine behaviour change, not weakened to hide regressions) |
| `WEBSITE-AUDIT.md`, `WEBSITE-REDESIGN-REPORT.md` | Phase 1 / Phase 12 deliverables |

**Not touched:** `menu.js`, `knowledge.js`, `agent.src.js/agent.js` (Maya chatbot v30 + its Render API integration intact), all images, fonts, `server/`, `robots.txt`, `sitemap.xml`, `_headers`.

## 3. Images (Phase 3)

Zero images generated, downloaded, renamed, moved or replaced. Hero now uses the **existing real building photo** `images/hero/hero-1-800.webp` (srcset 640/800/1080, `width`/`height` 800×1040, `fetchpriority="high"`, arch frame with `object-fit: cover` — no stretch/distortion). Room cards, restaurant/dining photos (hero-2), reception (hero-3) and gallery keep their original filenames, paths, ratios and lazy-loading.

## 4. Design changes (Phases 2, 4, 7)

**Palette (exact spec hexes, applied via one `:root` remap so the whole site shifts consistently):**
maroon-950 `#2B050B` · maroon-900 `#3D0710` · maroon-800/burgundy `#650909` · maroon-700 `#7A0F0F` · maroon-600 `#8A1A1A` · gold `#E6AD27` · gold-strong `#C9931B` · ivory `#FFF9EF` · cream/ivory-2 `#FFF0D5` · paper `#FFFCF5` · ink `#35120F` · ink-2 `#5A3A33` · ink-3 `#7A5C52`. Headings keep the serif display font; gold hairline borders on cards/buttons per spec.

**Background variation ("no identical background on every page"):** About / Amenities / Location / Restaurant → cream; Rooms / Reviews → ivory; Gallery → dark-maroon gradient with gold captions; Contact → burgundy gradient with a paper-white form card; Footer → maroon-950; each subpage hero themed via `body[data-page]`.

**Homepage hero:** headline + trust copy left, real building photo in an arch frame right (desktop); ≤920px the photo stacks below the intro at a compact 4/3 ratio — no oversized empty carousel, no decorative filler pushing content down. Four prominent CTAs in a responsive 2-column grid (max 460px): **Book a Room** → `#contact` form · **Order Food** → `#dining` real menu · **Call Now** → `tel:+918107301306` · **Get Directions** → Google Maps route to 28.938974,74.216543. Below them a small strip: 100% Pure Vegetarian · 24×7 Front Desk & Room Service · Pallu, Hanumangarh. All hero text/CTAs are i18n-keyed, so the Hindi toggle covers them.

**Floating support (Phase 5):** Maya AI avatar locked **bottom-left**, WhatsApp locked **bottom-right** at every breakpoint; ≤700px both lift to `calc(62px + safe-area)` so they never cover the sticky booking bar or content. Maya still opens the existing chatbot with its Render API integration untouched.

**Business data (Phase 7):** all preserved and untouched — rooms ₹1,000 / ₹1,200 / ₹1,400 with real photos, occupancy 2–3/2–3/3–4, verified amenities, 6:00 AM–12:30 AM kitchen hours, JustDial 4.2★ attribution, review link `g.page/r/CQ2AiUx4847ZEBE/review`, phones 8107301306 (primary) / 9660401306, no invented prices/facilities/reviews.

## 5. Button & functionality tests (Phases 6, 11)

| Check | Result |
|---|---|
| Agent (Maya chatbot) suite | **91/91 pass** |
| Booking-form validation suite (name/phone/check-in/check-out/guests/rooms, WhatsApp enquiry formatting, no fake confirmation) | **6/6 pass** |
| Accessibility suite (nav landmarks, heading order, alt text, labels, contrast tokens, keyboard) | **25/25 pass** (obsolete hero-dots checks replaced with static-hero checks) |
| Performance suite (LCP preload 800w rung, `fetchpriority`, width/height on images, lazy below-fold, font subsetting, no slider JS, map gate) | **12/12 pass** |
| `node --check` on `app.src.js` | pass |
| VM smoke: `menu.js + knowledge.js + app.js` execute crash-free against the new DOM (hero loads, map gate wired) | pass |
| Nav links incl. new **Reviews** entry (desktop + hamburger, EN/HI) | present and anchored to `#testimonials`; verified in served HTML |
| Call `tel:`, Directions Maps URL, WhatsApp `wa.me/918107301306` deep links | verified in markup with GA4 `data-ga` hooks |
| Maps iframe | **loads only on click** (`#map-load` / static card) — no third-party request until requested |
| Live HTTP check (preview, port 8000) | `/` 200 serving `style.css?v=18`, `app.js?v=21`, `hero-photo`, `hero-ctas4`, `map-load`, `data-page="home"`, Reviews nav; `/rooms/` 200 with `data-page="rooms"`; style.css 56,134 B, app.js 81,258 B |

## 6. Responsive & SEO (Phases 8, 10)

Breakpoint work verified in CSS for 320–430 px (hero CTAs shrink at ≤360px, FABs lift above the 62px bar, photo 4/3 compact), tablet (≤920px single-column hero), 1366/1440+ (balanced two-column, hero grid max widths). No new horizontal-overflow sources introduced (static hero replaced an absolutely-positioned slider). SEO surface unchanged where it must be: titles, meta, canonical, sitemap, robots, JSON-LD (Hotel/LocalBusiness/Restaurant/Breadcrumbs/FAQ), alt text all preserved; heading order re-verified by the a11y suite; no ratings/prices/hours invented.

## 7. Performance — honest status (Phases 9, 11)

Payload deltas vs merged v31: `app.js` **−1,010 B** (dead slider JS out), `index.html` **−912 B** (carousel markup out, static hero + map gate in), `style.css` **+2,102 B** (new theme system) → net ≈ −0 KB, one fewer moving part, one less JS timer, and the Maps iframe no longer fetched automatically.

**Baseline to protect:** mobile 95/97/100/100, desktop 99/97/100/100 (owner's last PageSpeed run). **v32 has NOT been measured on PageSpeed yet** — the redesign is not deployed, and I will not claim a score without a real test. Expected direction is neutral-to-better (less JS, less DOM, no autoplay slider, iframe gated). Action: after the owner authorizes deploy, run Lighthouse/PSI mobile + desktop and record actual numbers here; diagnose and fix any regression before considering v32 done.

## 8. Remaining items

1. **Deploy authorization pending** — v32 lives only in the workspace + upload zips; production (Netlify/GitHub) untouched, per standing rule.
2. Post-deploy PSI/Lighthouse mobile + desktop run vs the 95/97/100/100 · 99/97/100/100 baseline.
3. Visual eyeball of hero/corners/themes at 360/390/920/1440 in a real browser after deploy.
4. Still awaiting owner confirmation on kitchen closing time (uploads said 1:30 AM; site keeps owner-verified 12:30 AM).

---

## 9. v32.1 homepage refinement round (2026-11-30, second pass)

Owner instruction: improve the generated homepage in place — remove empty header↔hero space, photo before buttons on mobile, keep everything else (palette, logo, fonts, images, sticky bar, FABs, chatbot).

**Changed files:** `index.html`, `assets/css/style.src.css` → `style.css` (**v19**), `assets/js/app.js` cache-bump only (**v22**, zero JS logic change), 4 subpages regenerated for `?v=` propagation, `tools/build-pages.py` untouched this round.

**What changed:**
1. **Empty vertical space removed:** hero `min-height:100vh/100svh` deleted (this was forcing full-viewport height + flex-centering = the gap); padding cut `nav+46/76 → nav+22/44` (desktop) and `nav+30/64 → nav+14/36` (mobile). Hero is now content-height.
2. **Mobile order = heading → photo → buttons:** DOM restructured so `.hero-art` (photo) sits between `.hero-desc` and `.hero-ctas4` inside `.hero-copy` — natural single-column stack on mobile, no duplicate image node, no JS reordering. Photo capped `min(480px,100%)` wide, 4/3 aspect, explicit `width/height` kept (no CLS).
3. **Desktop two-column retained:** CSS Grid places the same single photo node in the right column (row 1, centred) via `display:contents` fallback; browsers with `subgrid` support (Chrome 117+/Safari 16+/FF 71+) get the full-height right-column span. Left column: eyebrow, h1, baseline, tagline, description, 4-button 2-col grid, info strip.
4. **Decorative filler removed:** `.scroll-cue` element + CSS + its infinite `@keyframes cue` animation deleted; dead `.arch` carousel-era rules and unused `.hero-ctas` flex rules purged. **style.css 56,134 B → 55,544 B (−590 B).**
5. **Kept untouched (verified):** burgundy/maroon + gold palette, Cormorant Garamond/Poppins self-hosted subset fonts (all 5 weights are actually used — audit grep: 300×3, 400×7, 500×27, 600×20, 700×3 — nothing removed), logo, hero image `images/hero/hero-1-800.webp` with same srcset/preload/`fetchpriority=high`, sticky mobile bar (Call/WhatsApp/Book Now), Maya FAB bottom-left + WhatsApp bottom-right with `calc(62px + safe-area)` lift, Maya chatbot + Render API integration (`agent.js?v=30` unchanged, 200 OK), booking form, menu, map click-gate, i18n/Hindi toggle, GA4 hooks.

**Verification this round:**

| Check | Result |
|---|---|
| Agent suite (chatbot regression) | **91/91 pass** |
| Booking form suite | **6/6 pass** |
| A11y suite | **25/25 pass** |
| Perf suite (LCP attrs, preload rung, no-slider, font subsets, map gate) | **12/12 pass** |
| CSS parse validation (tinycss2, src + minified) | **0 errors**, braces balanced |
| All image paths on all 6 pages resolve on disk | **18/18 OK**, none missing |
| Preview serves v19/v22/v30 assets; `/rooms/` OK | **200s verified** |
| Mobile hero budget (390×844, computed from CSS values) | **≈682 px — heading, photo and all 4 CTAs fit above the fold** |
| Horizontal overflow sources | hero keeps `overflow:hidden`; `100vw` usage audited; no new fixed-width elements |
| Layouts | CSS-level verification for 360/390/920/1440 rules done; **real-browser visual pass still pending deploy** (no browser in this sandbox) |
| PageSpeed Insights | **NOT RUN — honestly reported.** PSI cannot measure a localhost preview, and the live site is still v28 (v31/v32 never deployed without authorization), so any PSI run today would measure the OLD site. Baseline to beat: mobile 95 / desktop 99. Expected direction: better (−590 B CSS, one less infinite animation, shorter DOM, same single LCP image). Actual numbers will be recorded here after the owner authorizes deploy and a real PSI run is done. |

**No changes to:** deployment settings, environment variables, backend APIs, Render/Netlify integrations, `_headers`, `server/`, `menu.js`, `knowledge.js`, `agent.*`.

---

## 10. v32.2 owner-feedback round (2026-11-30, third pass — screenshots se)

Owner feedback (2 mobile screenshots): (a) Quick Services tiles hero buttons ke duplicate hain — hatane hain; (b) niche sirf Maya + WhatsApp FABs chahiye, sticky Call/WhatsApp/Book Now bar nahi, FABs dono nichle corners me; (c) hero image phle jaisi sliding chahiye (auto-rotating carousel wapas).

**Changed files:** `index.html`, `assets/css/style.src.css` → `style.css` (**v20**), `assets/js/app.src.js` → `app.js` (**v23**), `tools/build-pages.py` (tail marker), 4 subpages regenerated.

1. **Duplicates removed:** poora QUICK SERVICES section (6 tiles) + `quick.css` stylesheet link delete — hero ke 4 CTAs hi single source of action rahenge.
2. **Bottom bar removed:** `.sticky-cta` (Call/WhatsApp/Book Now) markup index + generator tail se hataya, CSS block + `body{padding-bottom:52px+safe-area}` bhi. Sirf **Maya FAB bottom-left** aur **WhatsApp FAB bottom-right** bache, dono corners me (≤700px lift rule hata di — bar nahi raha).
3. **Sliding hero carousel restored (original code, original images):** 3 slides (hero-1 real src + `fetchpriority=high` + width/height; hero-2/3 SVG-placeholder + `data-src` deferred hydration), 6.5s auto-rotate + ken-burns, dots (`role=group`) + prev/next buttons, `prefers-reduced-motion` me animation off. JS wapas v31 guards ke saath (subpages par slider nahi hai, crash-safe).
4. **Layout:** mobile DOM order heading → slider → 4 buttons → strip (pichle round wali compact spacing retained, koi 100vh empty space nahi); desktop par arch slider right column me CSS grid-areas se (subgrid approach replace ki — simpler, wider support).
5. **Sizes:** style.css 55,544 B → 55,745 B (carousel CSS wapas), app.js 81,258 B → 82,970 B (slider JS wapas) — dono owner-requested functionality ke liye, koi nayi library nahi.

**Tests:** agent **91/91**, form **6/6**, a11y **27/27** (dots role/aria-label/hit-area checks wapas), perf **16/16** (slide deferral + hydration VM checks wapas). Preview curl: `/` par `hero-slides` + `hero-dots` present, `sticky-cta`/`quick-grid` absent, v20/v23 serve. Subpages: sticky bar 0 occurrences.

**PageSpeed:** abhi bhi NOT RUN (live site v28; PSI localhost test nahi karta). Deploy ke baad asli run hoga; baseline mobile 95 / desktop 99 protect karna hai. Carousel wapas aane se critical path wahi hai jo pehle tha (slide-1 hi LCP, slides 2-3 idle-hydrate) — isliye regression expected nahi, par claim deploy-test ke baad hi.

---

## 11. v32.3 button-placement + full button audit (2026-11-30, fourth pass)

Owner screenshot: hero ke 4 buttons slider ke NICHE the — ab **buttons slider ke UPAR** (mobile DOM order: heading → description → 4 CTAs → info strip → sliding arch). Desktop grid-areas placement unchanged (copy left, slider right).

**Naya test:** `tools/button-audit.js` — har page ke saare `<a>`/interactive elements verify karta hai: `#anchor` targets page me maujood, `tel:` sirf verified numbers, `wa.me` primary number + message, Maps links verified coords/place-id, mailto sahi email, hero ke chaaron buttons ke targets + GA4 hooks, slider/dots/map-load/lang/hamburger/lightbox/gallery/booking/fab-top/menu-tabs/Maya-FAB handlers JS me maujood, FAB corners CSS me, sticky-bar CSS absent.

**Audit ne 2 asli bugs pakde (fix kiye):** subpage nav + footer me `#testimonials` (Reviews) aur footer brand `#home` toote hue the (subpages par ye sections nahi hain) → `tools/build-pages.py` ke `fix_nav`/`FOOT_REPL` me mapping add (`/#testimonials`, `/`), 4 subpages regenerate.

**Results:** button-audit **45/45**, a11y **27/27**, perf **16/16**, agent **91/91**, form **6/6**. Koi CSS/JS bundle change nahi is round (HTML-only), isliye ?v= bumps nahi chahiye the; subpages same v20/v23 assets use karte hain.

---

## 12. Complete site audit + bug fixes (2026-11-30, fifth pass)

Owner request: poora audit, jo bug mile fix karo. Naya tool `tools/site-audit.js` (62 checks): duplicate ids, heading order, img alt+width/height, button accessible names, i18n key coverage (pages + `t()` calls, en+hi dono), JSON-LD parse, local asset/srcset refs, title/meta/canonical, sitemap/robots/_redirects/404, `?v=` consistency across pages, aur **subpage-style DOM par menu+knowledge+app+agent ka VM smoke (null-heavy stub = asli subpage jaisa)**.

**Bugs mile aur fix kiye:**

| # | Bug | Asar | Fix |
|---|---|---|---|
| 1 | `app.src.js`: `document.querySelector(".hero").classList.add("loaded")` load-listener + 600ms timeout me **unguarded** — subpages par `.hero` hota hi nahi | har subpage par 2 uncaught TypeErrors (console), load ke waqt | `heroSecEl` guard; `app.js` **v24** |
| 2 | Footer column headings `<h4>` — subpages par pichla heading `h2` hota tha → **heading-level skip** (h2→h4), rooms/restaurant/contact par | a11y/SEO heading-order violation | footer `h4`→`h3` (index + CSS `.footer h3`), subpages regen; `style.css` **v21** |
| 3 | (test-infra) site-audit stub pehle sab ids auto-create karta tha jis se false crashes; ab stub asli subpage DOM model karta hai (static ids + agent-injected ids, baaki null) | — | `tools/site-audit.js` |
| 4 | (test-infra) robots check case-sensitive tha (`Sitemap:` capital) | — | regex `/i` |

**Verify kiya (bug nahi mila):** koi duplicate id nahi (6 pages); har img par alt + width/height; har button par accessible name; saare `data-i18n`/`t()` keys STRINGS me en+hi; JSON-LD valid; saare local asset + srcset refs disk par; title/meta/canonical 5 pages; sitemap me 5 URLs; `_redirects` public-blocks + 404 + `_headers` maujood; `?v=` consistent; server.js/admin.js syntax OK; koi hardcoded secret nahi; preview par saare routes/assets 200.

**Final suite status:** agent **91/91** · form **6/6** · a11y **27/27** · perf **16/16** · button-audit **45/45** · site-audit **62/62** = **247/247 checks green**.

**PageSpeed:** status unchanged — PSI deploy ke baad hi (live abhi v28). Baseline mobile 95 / desktop 99; is round ke fixes (console-error removal, heading order) score ko negatively affect nahi karte.

---

## 13. Button-alignment fix + headless-browser visual verification (2026-11-30, sixth pass)

Owner: "4 buttons ki alignment thik karo, vo right side me jyada aa rhe hain." Root cause **headless Chrome (puppeteer) screenshots + bounding-box measurements** se nikala (sandbox me browser libs install kiye; ab har round visual verify possible hai):

**Bugs mile:**
1. **8px right-overflow (asli shikayat yahi thi):** `.arch { width: min(420px, 94vw) }` — 94vw container (100vw − 32px padding) se chaura hota hai; grid column stretch hokar poora hero content (buttons samet) right padding ke paar ~8px dhakel raha tha (390px par ctas right edge 382 vs container 374). Fix: `min(420px, 100%)`.
2. **Dead media block:** v32.2 edit ke 2 stray `}` braces chhut gaye the jis se poora `@media (max-width:920px)` v32 block (ctas centering, arch width, strip) dead tha — 768px par buttons 460px left-aligned dikhte the. Braces hataye; ab ≤920 par buttons full-width centered.
3. **Desktop arch collapse:** `.hero-art { justify-self: center }` shrink-to-fit ki wajah se arch 460px ki jagah 220px render ho raha tha, badge clip ho raha tha. Fix: `width: 100%` (flex centering arch ko 460px par center karti hai).
4. Mobile strip ab centered (baaki centered hero copy ke saath consistent).

**Measurements after fix (puppeteer getBoundingClientRect):** 390/430px — ctas 16→374 / 17→413 (dono buttons barabar 174/193px, gap 10, perfect symmetric); 768px — ctas full-width 31→737 (348+348); 1440px — ctas copy ke saath left-aligned 130→590, arch 460px right column me centered (796→1256), badge 291px arch ke andar. `scrollWidth == innerWidth` at 390 & 1440 → **koi horizontal overflow nahi**. Screenshots: `shots/home-mob2.png`, `shots/home-desk2.png`.

**Versions:** `style.css` v22 → **v23** (do CSS fixes), subpages regen. JS unchanged.
**Suites:** agent 91/91 · form 6/6 · a11y 27/27 · perf 16/16 · button-audit 45/45 · site-audit 62/62 — sab green rebuild ke baad.

---

## 14. Digital menu → click-to-cart → WhatsApp order (2026-11-30, seventh pass)

Owner request: menu item par click karte hi **Full ya Half** cart me add ho, cart se order **naam + mobile number** ke saath seedha WhatsApp par chala jaye.

**Kya bana (koi nayi library nahi, ~150 lines vanilla JS + ~90 lines CSS):**
- Har menu item (featured cards + list rows) par pill buttons: **Full ₹X** aur (jahan `halfExtra` hai) **Half ₹Y** — half price wahi formula jo site pehle se dikhati thi (`round(price/2) + halfExtra`: paneer +20, masala/dal/rice/special/fastfood +10, dahi +5; jin tabs me half nahi hai wahan sirf Full pill).
- Click par cart me add/merge; neeche center me gold **cart bar** ("3 · ₹645 — View Cart") jo sirf cart bhare hone par dikhta hai (koi spam nahi, pulse animation ek baar).
- Cart sheet (bottom drawer, `role=dialog`, Esc/overlay close): line items with **− / + stepper**, per-line total, remove; **naam + phone inputs** (booking-form jaisi validation: naam ≥2 akshar, phone 10-digit `[6-9]xxxxxx`); **Total**; gold **"Send Order on WhatsApp"** button.
- WhatsApp message format (hotel ke liye saaf): header → 👤 naam → 📞 number → numbered lines `Kadhai Paneer / कड़ाही पनीर (Full) x2 = ₹500` → `TOTAL: ₹645` → "Payment at hotel: Cash / UPI. Please confirm on WhatsApp."
- **Imandaari maintained:** koi fake confirmation nahi — sheet me honest note ("WhatsApp khulega — wahin send dabaiein; yahan kuch charge nahi hota; hotel WhatsApp par confirm karegi") + fallback link agar popup ruke. Cart localStorage (`mm-cart`) me persist — refresh par bhi bana rahe.
- Hindi/English: pills, sheet, note sab i18n-keyed (`cart.*`, `food.full`); lang toggle par cart UI re-render. GA4: `add_food_cart`, `send_food_order`.
- menu.js (owner file) **untouched** — cart usi owner-editable data se banta hai; rate change = cart pills bhi auto-update.

**Files:** `assets/js/app.src.js` → `app.js` **v25**, `assets/css/style.src.css` → `style.css` **v25**, naye tests `tools/cart-test.js` (13 VM unit) + `tools/cart-e2e.js` (puppeteer end-to-end).

**Verification:**
- cart-test **13/13**: pill prices (100→half 60, 50→half 35), merge/qty, half alag line, step-to-zero remove, message content (naam/number/lines/TOTAL/Cash-UPI), no-fake-confirmation assert, localStorage persist.
- **Puppeteer e2e (asli browser)**: 3 pill clicks → bar "3 · ₹645"; sheet me 2 rows; naam+phone type; send → wa.me URL captured (anchor-click intercept) with decoded message exactly as designed (Kadhai Paneer Full x2 ₹500 + Half x1 ₹145 = ₹645); note visible; screenshot `shots/cart-sheet.png`.
- Baaki suites: agent 91/91 · form 6/6 · a11y 27/27 · perf 16/16 · button-audit 45/45 · site-audit 62/62.

---

## 15. Cart bar scoped to menu section (2026-11-30, eighth pass)

Owner: "cart sirf menu wale page tak honi chahiye; menu se neeche scroll karo to menu ke end par hi chhup jaye."

**Fix:** cart bar ab `IntersectionObserver` se `section#dining` (menu section — home aur `/restaurant/` dono par yahi id hai) ki visibility track karta hai. `renderCartBar` bar tabhi dikhata hai jab cart bhara ho **aur** menu section viewport me ho. Menu se bahar (home par neeche sections, restaurant par kitchen-hours/CTA blocks, ya koi bhi non-menu page jaise `/rooms/`) bar chhup jaata hai; menu par wapas aao to wahi cart ke saath laut aata hai. Cart data localStorage me safe rehta hai. Sheet modal hai (scroll lock), isliye khuli hui sheet par asar nahi.

**Files:** `assets/js/app.src.js` → `app.js` **v26** (sirf ~10 lines: observer + ek condition), subpages regen. `tools/cart-e2e.js` ab 10 checks karta hai (scroll-scoping home + restaurant + non-menu page samet).

**Verification:** cart-e2e **10/10** (asli browser): menu me bar dikha → footer scroll par hidden → wapas menu par visible; restaurant par menu ke end ke baad hidden; `/rooms/` par cart bhara hone par bhi hidden; WhatsApp message + honest note checks bhi green. cart-test 13/13, agent 91/91, form 6/6, a11y 27/27, perf 16/16, button-audit 45/45, site-audit 62/62.

---

## 16. Menu: featured bade cards → uniform compact rows (2026-11-30, ninth pass)

Owner screenshot: "jo items bade show ho rhe hain unhe chhote items jaisa bana do." Ab **koi badi featured photo-card nahi** — `renderMenu` featured + list items ko ek hi `menu-list` me compact rows me render karta hai: thumbnail (jo photo hai wahi, lazy) + veg dot + naam + price/half + Full/Half pills. Owner ka `badge: true` info chhote gold **"Chef's Special" chip** me preserve (`.chef-chip`), bade card me nahi.

**CSS:** `.food-featured`/`.dish*` ke ~25 dead rules hate (unused CSS kam); `≤480px` par rows tight (thumb 38px, chhote fonts/pills, `padding-left:48px` absolute-thumb ke saath match) taaki 2-line se zyada na ho; badi screens par 1-line rows.

**Files:** `app.js` **v27** (renderMenu unified), `style.css` **v28**, subpages regen. Tests updated: a11y ab "koi dish card nahi, sab rows" + `.chef-chip` rule assert karta hai; cart-test traversal naye DOM ke hisaab se (14 checks).

**Verification:** cart-test **14/14**, cart-e2e **10/10** (pills/cart/WA/scoping sab rows me kaam karte hain), agent 91/91, form 6/6, a11y 27/27, perf 16/16, button 45/45, site 62/62. Screenshot `shots/menu-unified.png` — sab items ek jaisi rows me.

---

## 17. Owner CMS — dashboard se menu + gallery, bina deploy (2026-11-30, tenth pass)

Owner: "owner dashboard se hi website me change kr ske — menu items/price, gallery photos add/change."
Existing `/admin/` dashboard (Render `server/server.js`) me naya **"Website Content"** card; storage
**Google Sheets** (Apps Script `Code.gs` v33: sheet tab `CMS` = menu JSON + gallery JSON + updatedAt),
photos **Google Drive** folder `SMM-Website-Photos` (anyone-with-link; URL `lh3.googleusercontent.com/d/<id>`).

**Flow:** dashboard (admin.js) → `PUT /api/content` / `POST /api/upload` (Bearer, server.js) →
Apps Script (`CMS_TOKEN`) → Sheets/Drive. Website: `app.js v28` `cmsHydrate()` fetch `GET /api/content`
(public, 60s memory cache + `DATA_DIR/content.json` file cache) → `window.MENU` override + `renderMenu()`,
`applyCMSGallery()` masonry figures swap (proto-clone, `--ar` fixed aspect → no CLS, lightbox rebind
idempotent `data-gbound`). Fetch fail / CORS / CMS khali → **bundle menu.js + static gallery fallback**.

**Endpoints (server.js):** `GET /api/content` public · `PUT /api/content` Bearer (shape-validated,
≤2MB) · `POST /api/upload` Bearer (base64 png/jpg/webp ≤8MB → GAS → Drive url). CORS me PUT added.
Naye env (owner Render par set karega, guide me): `CMS_URL`, `CMS_TOKEN`. Bina env sab gracefully no-op.

**Dashboard editor:** tab select + halfExtra; rows = name en/hi, price, half override (khali = auto
`round(price/2)+halfExtra`; site ab `it.half` respect karti hai), badge checkbox, img URL, delete;
"+ Naya item"; gallery grid = upload + ✕; Save/Reload + status line. `docs/OWNER-CMS-GUIDE.md` (Hinglish,
3-step setup + roz ka use + security notes).

**Verification:** `tools/cms-test.js` **14/14** (stub GAS + real server.js: public GET, 401 bina token,
login→PUT round-trip, bad-shape 400, upload proxy + non-image reject, GAS-down cache fallback, puppeteer
hydration: CMS menu dikha/bundle override, gallery swap + lightbox, dono dead → bundle fallback) ·
`tools/admin-smoke.js` **6/6** (login, CMS card, add row, save ✅, upload, reload) · regression: cart 14/14,
agent 91/91, form 6/6, a11y 27/27, perf 16/16, button 45/45, site 62/62, cart-e2e 10/10.

**Files:** `apps-script/Code.gs` v33 (doGet/doPost replace: content/setcontent/upload + legacy vacancy),
`server/server.js` (+CMS endpoints/cache), `server/admin/index.html`+`admin.js` (CMS card), `app.js` **v28**,
subpages regen. Backend deliverable zip: `OwnerCMS-Backend.zip` (server/ + apps-script/ + guide).
