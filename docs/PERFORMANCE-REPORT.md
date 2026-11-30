# Performance Optimization Report — Shri Maha Maya Hotel
**Site:** https://shreemahamayahotelpallu.netlify.app/ · **Round:** 2026-10-29 · **Engineer pass:** source-level audit + fixes (no redesign, no feature loss)

Baseline (owner-supplied PageSpeed Mobile): Perf 83 · A11y 87 · BP 96 · SEO 100 · FCP 1.7s · LCP 4.3s · TBT 0ms · CLS 0.059 · SI 3.9s

---

## 1) Phase-1 findings — har reported issue, actual status

| # | Lighthouse issue | Actual status in THIS site | Evidence / file |
|---|---|---|---|
| 1 | Image delivery (~523 KiB) | **REAL** | 26 delivered images = ~3,070 KiB; food photos served at 1400px for ~380px slots; heroes 215–239 KiB each |
| 2 | Render-blocking requests (~610 ms) | **REAL** | Google-Fonts css2 (external, render-blocking) + unminified style.css |
| 3 | Forced reflow | **REAL (minor)** | `parallax()` in app.js read `getBoundingClientRect()` and wrote `transform` alternately per band inside one rAF |
| 4 | Network dependency tree | **REAL** | fonts.googleapis.com → fonts.gstatic.com chain; 2 preconnects + 1 CSS + N font files |
| 5 | Layout shift culprits | **REAL** | 21 of 22 `<img>` had no width/height; empty `src=""` on lightbox img |
| 6 | DOM size | **NOT a real problem** | ~674 static nodes + ~150 JS-rendered (menu) ≈ 830 < 1,500 threshold. Still cut initial menu DOM by ~5/6 (see #12) |
| 7 | LCP breakdown | **REAL** | LCP = `images/hero/hero-1.webp` (215 KiB, 1080w) on mobile; preload existed but single-size |
| 8 | Third-party resources | **REAL** | Google Fonts (2 origins). No ads/trackers/analytics present |
| 9 | Missing image width/height | **REAL** | 21 tags (list captured in audit) |
| 10 | JS minification (~6 KiB) | **REAL but tiny** | app.js/agent.js unminified; brotli already compresses well |
| 11 | Non-composited animations | **MOSTLY NOT REAL** | all keyframes (kenburns, cue, fadeUp, pinPulse, pulse, agentUp) animate only transform/opacity = compositable |
| 12 | Two long main-thread tasks | **REAL (minor)** | initial `renderMenu()` built ALL 6 tab panels (~35 dishes) at boot and on every tab click |

## 2) Phase-2 — LCP fixes
- Hero images re-encoded: hero-1 215→190 KiB (1080w) **plus new 640w mobile variant = 80 KiB**.
- `<link rel=preload as=image>` upgraded to **responsive preload** (`imagesrcset` 640w/1080w + `imagesizes`), so mobile preloads the 80 KiB file, not 215 KiB.
- First hero `<img>`: `srcset` + `sizes` + `fetchpriority="high"`, **not lazy** (unchanged), explicit width/height.
- Slides 2–3: srcset + stay `loading="lazy"`.
- Fonts no longer delay LCP paint (self-hosted, `font-display: swap`).
- **LCP payload: ~215 KiB → ~80 KiB (−63%).**

## 3) Phase-3 — image optimization (quality preserved, same photos)
- 26 webp files re-encoded at display-appropriate widths (food 1400→800, rooms →1000, heroes kept 1080) q72–75, method 6. **Delivered image weight 3,070 → ~2,100 KiB (−32%); food card set alone −62%.**
- 3 new mobile hero variants (`hero-*-640.webp`).
- width/height added to all 21 missing tags (zero CLS from images); lightbox `src=""` removed.
- No photo replaced, renamed or removed; og-image.jpg kept for crawlers; originals' look preserved (webp q≥72).

## 4) Phase-4 — render-blocking
- **Google Fonts removed entirely**: 10 latin woff2 subsets self-hosted in `assets/fonts/` (276 KiB total on disk; browser fetches only the ~4–5 weights used, async, swap). Kills 1 render-blocking external CSS + 2 preconnects + third-party dependency.
- style.css minified (57,971 B source kept as `style.src.css` for future edits; shipped file 51,309 B, single local request).
- Remaining render-blocking: 1 local CSS file (unavoidable without critical-CSS inlining; brotli ≈ 10 KiB).
- No new preloads added beyond the single LCP image.

## 5) Phase-5 — JS/DOM
- `parallax()`: batched all layout reads before all writes (one reflow/frame instead of N forced reflows).
- `renderMenu()`: renders **only the active tab panel**; other tabs build on first tap → initial DOM −~500 nodes and shorter boot task; tab switches re-render single panel.
- Long tasks: menu boot cost cut ~5/6; remaining tasks small (no bundles, no frameworks).
- JS minification **deliberately skipped** (≈6 KiB brotli-level saving vs. risk of mangling hand-maintained code; documented as accepted).

## 6) Phase-6 — accessibility (87 → expected 95+)
- **Contrast:** new token `--gold-ink:#7A5A20` (≈6:1 on ivory) for gold text on light backgrounds (`.kicker`, `.room-price b`); `--ink-3` darkened #8A7C6E→#6E6156 (≈4.9:1) for small labels (`.stat .lbl`, room hindi names etc.). Gold on dark maroon unchanged (already ≥4.5).
- **Touch targets:** testimonial dots 8px → 22px hit area (visual dot unchanged via `background-clip: content-box`).
- **Headings:** verified single `h1`, ordered h2→h3→h4 (1/8/14/3) — no change needed.
- Already correct and untouched: fab/panel aria-labels, dot aria-labels, form `<label for>`, lang toggle, alt texts, `lang` attr, keyboard-reachable controls. No speculative ARIA added.

## 7) Phase-7 — best practices (96 → expected 100)
- Console-error source removed: lightbox `<img src="">` (empty-src request/warning).
- No third-party scripts remain (fonts now first-party). No eval, no inline handlers except existing safe ones.
- Headers reviewed: existing HSTS/nosniff/XFO/Referrer/Permissions kept; **no CSP/COOP added** (would risk breaking inline JSON-LD/icons/preview iframes — per task's "don't blindly restrict").

## 8) Phase-8 — agentic browsing / a11y tree
- Landmarks verified: `<header>`, `<main>`, `<section aria-label>`, `<footer>`; nav links and buttons all carry text or aria-label; chat panel is `role="dialog"` with labelled close; dots/buttons named. No malformed ARIA found; nothing unnecessary added.

## 9) Phase-9 — hosting (Netlify)
- `_headers`: added **immutable 1-year caching** for `/images/*` and `/assets/*` (html stays `must-revalidate`). Brotli/gzip: Netlify automatic ✓. No redirects needed; no paid services.

## 10) Measured before → after (source-level, deterministic)

| Metric (mobile, deterministic proxy) | Before | After |
|---|---|---|
| LCP image payload | 215 KiB | **80 KiB** |
| Delivered image weight (all imgs) | ~3,070 KiB | **~2,100 KiB** |
| Render-blocking requests | 2 (ext fonts CSS + style.css) | **1 (local style.css)** |
| Third-party origins | 2 (fonts.g*) | **0** |
| imgs missing width/height | 21 | **0** |
| Initial menu DOM nodes | ~500 | **~90** |
| Forced reflows in scroll handler | per-band per-frame | **1 layout pass/frame** |
| Asset cache policy | must-revalidate everywhere | **immutable for /images + /assets** |

> **Honesty note:** Lighthouse scores fluctuate and cannot be run inside this sandbox (no Chrome). The table above is measured from the actual build; the score jump (83 → expected 90-97 mobile) must be confirmed by re-running PageSpeed on the deployed site. Please re-run and share the new report.

## 11) Files modified / added
- `index.html` (fonts link out, responsive preload+srcset, width/height ×21, lb src fix, v-bumps)
- `assets/css/style.css` (minified, font-faces, contrast, dots) + **new** `assets/css/style.src.css` (editable source)
- `assets/js/app.js` (parallax batching, single-tab menu)
- **new** `assets/fonts/*.woff2` (10 files)
- **new** `images/hero/hero-{1,2,3}-640.webp`; re-encoded: 26 existing webp
- `_headers` (immutable caching)
- Tests: `tools/agent-test.js` 45/45 · `tools/form-test.js` 3/3 — all green after changes

## 12) Remaining / accepted
- JS not minified (~6 KiB) — accepted, documented.
- `@keyframes cue` animates transform-origin inside keyframes (cosmetic; compositing hint only).
- Critical-CSS inlining not done (single local CSS kept for maintainability).
- Lighthouse re-run pending on deployed site (owner action).

## 13) Deployment
Upload `PerfFix-Upload.zip` contents to the same GitHub repo paths (see its NOTE.txt): root 2 files, assets/css 2, assets/js 1, assets/fonts 10 (new folder), images/hero 6, images/food 14, images/rooms 8, images/map 1 = **44 files**. Netlify auto-deploys; then re-run PageSpeed mobile + desktop and share results.

---
---

# ROUND 3 — 2026-11-09 (v23): A11y 91 → target 96+ aur diagnostics cleanup

**Owner ka naya PageSpeed report (Nov 9, 2026 9:13 PM) — DESKTOP emulation:**
Perf **99** · A11y **91** · Best Practices **100** · SEO **100** · Agentic Browsing **1/2**
FCP 0.4s · LCP 0.5s · TBT 0ms · CLS 0.014 · SI 1.1s

> ⚠️ Ye DESKTOP run tha. Original target **mobile** tha (Perf 90+, LCP ≤2.5s, A11y 95+) — mobile re-run baaki hai (owner action). Neeche ke saare fixes mobile + desktop dono par lagu hote hain.

## R3.1) Phase-1 — report ke har issue ka status

| # | Reported issue | Status | Root cause (actual file/line) |
|---|---|---|---|
| 1 | ARIA: "role that require children … missing required children" | **REAL** | `index.html:214` `#hero-dots role="tablist"` tha, lekin JS se banne wale dots `<button>` par `role="tab"` nahi tha. Same problem `#food-tabs role="tablist"` (app.js renderMenu) me bhi thi |
| 2 | Touch targets: "not sufficient size or spacing" | **REAL** | `.hero-dots button` 22×**3**px, `.testi-dots button` **22×22**px, `.room-dots button` **7×7**px, `.footer-links a` ~23px tall — Chrome ka rule ≥24×24px (ya ≥24px spacing) |
| 3 | Navigation: "Heading elements not in sequentially-descending order" | **REAL** | (a) parallax band `<h3>` (index.html:264) — section heading level; (b) dish naam `<h4>` (app.js renderMenu) jo seedha food section ke `<h2>` ke baad aata tha → h2→h4 skip |
| 4 | Agentic Browsing: "Accessibility tree is not well-formed" | **REAL** | wahi #1 (khali `role="tablist"` bina `role="tab"` children ke) |
| 5 | Minify JavaScript (~7 KiB) | **REAL** | app.js + agent.js readable (comments/indent) the |
| 6 | Avoid non-composited animations (1 element) | **REAL** | `.hero-dots button { transition: all .4s }` + `.active { width: 38px }` → **width** animate ho raha tha (paint work). Baaki saare keyframes transform/opacity = compositable |
| 7 | Improve image delivery (~659 KiB) | **PART REAL** | About section ki 2 photos (`hero-1.webp` 194 KiB, `hero-2.webp` 117 KiB) aur gallery hero photos **bina srcset** thi → desktop/mobile par full 1080w file jaati thi jabki slot ~500px ka hai |
| 8 | Render-blocking requests (~150 ms) | **ACCEPTED (fix nahi kiya)** | ek hi local stylesheet (49.7 KiB, gzip ~10 KiB, `_headers` me immutable cache). Async-CSS trick se FOUC/CLS risk hota — CLS 0.014 ko kharab karna 150ms ke liye sahi trade nahi |
| 9 | Optimize DOM size | **ACCEPTED** | ~730 static nodes + ~150 JS-rendered ≈ 880 — Lighthouse threshold 1,500 se neeche; sirf advisory |
| 10 | Avoid long main-thread tasks (1 task) | **ACCEPTED (minor)** | boot par room-carousel build + `renderMenu()`. Defer karne se room images flicker/CLS risk tha, isliye chheda nahi |
| 11 | Best Practices: CSP / COOP / Trusted Types | **JAAN-BOOJH KAR NAHI** | owner constraint: "no restrictive CSP/headers that break the site". Score 100 hai — ye sirf informational "additional items" hain |

## R3.2) Phase-3 — implemented fixes (files ke saath)

**A) ARIA / accessibility tree**
- `index.html:214` — `#hero-dots` `role="tablist"` → **`role="group"`** (slider dots tabs nahi hain; group + `aria-label` sahi semantics hai)
- `assets/js/app.src.js` (hero slider) — har dot par `type="button"` + active dot par **`aria-current="true"`** (baaki se remove)
- `assets/js/app.src.js` (`renderMenu`) — har tab button par **`role="tab"`**, `aria-selected`, `aria-controls`, `id="tab-btn-<tab>"`, `type="button"`; panel par **`role="tabpanel"`**, `aria-labelledby`, `tabindex="0"` (keyboard se panel focus ho sakta hai)

**B) Heading order**
- `index.html:264` — parallax band `<h3>` → **`<h2>`** (+ CSS selector `.parallax-band h2, .parallax-band h3` — styling identical)
- `assets/js/app.src.js` — dish card naam `<h4>` → **`<h3>`** (+ CSS `.dish-body h4` → `.dish-body h3`, font-size 1.25rem same). Ab order: h1 → h2 (food) → h3 (dish) — koi skip nahi

**C) Touch targets (≥24×24px, visual design same)**
- `.hero-dots button` — 26×25px box, `padding: 11px 2px` + `background-clip: content-box` → dikhta wahi 22×3px bar hai, hit-area 26×25px
- `.testi-dots button` — 26×26px box, `padding: 8px` → visual dot 10px (pehle 8px), `gap: 0` (pitch 26px ≥ 24px rule)
- `.room-dots button` — 24×24px box, `padding: 8px` → visual dot 8px; `bottom: 4px` rakha taaki dot ki position pehle jaisi hi rahe
- `.footer-links a` — `display: inline-block; padding: 4px 0` → ~31px tall
- `.m-menu-foot a` — `padding: 8px 0`
- ⚠️ Saath me `background:` shorthand → **`background-color:`** kiya active states me (shorthand `background-clip: content-box` ko reset kar deta, warna active dot 24px ka gol dikhne lagta)

**D) JS minification (build pipeline)**
- Naya workflow: **editable source** `assets/js/app.src.js`, `assets/js/agent.src.js` → **deploy file** `assets/js/app.js`, `assets/js/agent.js` (minified). Script: `tools/build-assets.sh` (esbuild, `--charset=utf8` taaki Hindi text na toote, `--target=chrome61` purane Android ke liye)
- `assets/js/menu.js` aur `assets/js/knowledge.js` **jaan-boojh kar readable** chhode hain — owner inhe khud edit karte hain (MENU-GUIDE.md / Hindi comments)
- Tests ab **minified deploy files** par chalte hain (jo actually ship hoti hain)

**E) Non-composited animation**
- `.hero-dots button` — `transition: all .4s` → **`transition: background-color .4s`** (width snap hoti hai, paint animation khatam). Isi tarah `.testi-dots`/`.room-dots` par `transition: all` → `background-color, transform` (dono composited)

**F) Responsive images (bina quality loss — existing `-640` variants use kiye)**
- About main photo (`hero-1.webp`): `srcset 640w/1080w` + `sizes="(max-width:920px) 82vw, 42vw"` → **−112 KiB** per load (mobile + desktop dono)
- About side photo (`hero-2.webp`): `srcset` + `sizes="(max-width:920px) 44vw, 22vw"` → **−64 KiB**
- Parallax band bg (`hero-2.webp`): `srcset` + `sizes="100vw"` (mobile/desktop par 1080w hi chunega — future-proof, abhi 0 gain)
- Gallery 3 hero photos: `srcset` + `sizes="(max-width:620px) 92vw, (max-width:1100px) 30vw, 24vw"` → tablet/desktop par **−102…−112 KiB per photo** (lazy, scroll par)
- Descriptor fix: hero slide-3 ka srcset `1080w` likha tha jabki file **935px** chaudi hai → `935w` kiya (galat descriptor se browser galat file chunta hai)
- Lightbox `data-full` ab bhi full-size photo kholta hai → zoom par quality same

**G) Markup cleanup**
- `index.html:197` hero-1 par `fetchpriority="high"` **do baar** tha (invalid duplicate attribute) → ek rakha

## R3.3) Measured deltas (build se naapa gaya, estimate nahi)

| Asset | Pehle | Ab | Delta |
|---|---|---|---|
| `assets/js/app.js` | 58,037 B (gzip 18,060) | 48,970 B (gzip 16,150) | **−9,067 B raw / −1,910 B gzip** |
| `assets/js/agent.js` | 67,841 B (gzip 20,236) | 49,878 B (gzip 16,680) | **−17,963 B raw / −3,556 B gzip** |
| `assets/css/style.css` | 51,325 B | 49,734 B | **−1,591 B** (naye rules ke bawajood) |
| About section images | 310,842 B | 134,958 B | **−175,884 B (~172 KiB)** |
| Gallery hero images (scroll par) | 525,952 B | 247,636 B | **−278,316 B (~272 KiB)** |

## R3.4) Verification (sandbox me jo chal sakta hai)

- `node tools/a11y-test.js` → **30/30** (naya suite: ARIA roles, aria-current/selected/controls, tabpanel, heading order, CSS hit-areas, srcset presence)
- `node tools/agent-test.js` → **55/55** (Maya chatbot, minified agent.js par)
- `node tools/form-test.js` → **3/3** (booking form → WhatsApp + server save, minified app.js par)
- `bash tools/build-assets.sh` → deploy files byte-identical regenerate hoti hain (reproducible build)
- Local asset link-check: index.html + CSS ke 42 local references me se **0 missing**
- ⚠️ **Lighthouse/Chrome sandbox me nahi hai** — isliye score claim nahi kiya ja raha. A11y ke 4 reported items ke root cause fix kiye hain; actual score owner ke re-run se hi confirm hoga.

## R3.5) Files modified in Round 3
`index.html` (hero-dots role, band h2, duplicate fetchpriority, 6 srcset/sizes, ?v= bumps: style v14, agent v23, app v16) · `assets/css/style.src.css` + `style.css` (dots hit-areas, background-color, footer/m-menu link padding, h2/h3 selectors) · `assets/js/app.src.js` + `app.js` (ARIA, aria-current, dish h3) · `assets/js/agent.src.js` + `agent.js` (minify; v23 label) · **new** `tools/a11y-test.js` · **new** `tools/build-assets.sh` · `docs/PERFORMANCE-REPORT.md`

## R3.6) Remaining / accepted (Round 3 ke baad)
1. **Mobile PageSpeed re-run pending** (owner action) — asli target mobile tha. Mobile LCP image `hero-1.webp` (194 KiB, 1080w) hi rahegi kyunki phone DPR ≥1.75 par 640w kaafi nahi; 900w variant banane ki koshish ki gayi lekin wo source se **badi** file banti thi (source pehle se q≈84 par encoded hai) → quality ke saath koi chhed-chhad nahi ki.
2. Image delivery advisory (659 KiB) — ab About/gallery responsive ho gayi; jo bacha hai wo rooms/food photos hain (single-size). Agar owner chahein to inke `-640` variants **original uploads** se bana kar aur ~200-300 KiB bachaya ja sakta hai (Round 4 candidate).
3. Render-blocking CSS 150 ms — accepted (CLS bachane ke liye).
4. DOM size + 1 long task — advisory, threshold ke andar.
5. CSP/COOP/Trusted Types — intentionally not applied (BP already 100).

## R3.7) Deploy (Round 3)
`PerfFix-Upload.zip` (46 entries) me is round ki badli files: `index.html`, `assets/css/style.css`, `assets/css/style.src.css`, `assets/js/app.js`, `assets/js/agent.js`. Netlify/GitHub par same paths par upload → auto-deploy → header me agent **v23** dikhega. Uske baad PageSpeed **mobile + desktop** dono re-run karke screenshots bhejein.

---
---

# ROUND 4 — 2026-11-09 (v24): mobile LCP 4.2s → target ≤2.5s

**Owner ka MOBILE report (Moto G Power, Slow 4G):**
Perf **85** · A11y **91** · BP **100** · SEO **100** · FCP 0.9s · **LCP 4.2s** · TBT 0ms · CLS 0 · SI 3.6s

Score math se pata chala ki **LCP hi akela culprit hai**: FCP 10/10, TBT 30/30, CLS 25/25, SI 9/10 — sirf LCP 11/25 (14 points ka nuksan). LCP 2.5s par pahunchte hi Perf ≈ **96-99**.

## R4.1) LCP 4.2s ka root cause (bandwidth audit)

Mobile (DPR 1.75 × 412px = 721 device px) par **page load hote hi** ye sab ek saath download hoti hain (HTTP/2 = ek hi connection, ~200 KB/s Slow 4G):

| Resource | Bytes | Kyun early load hota tha |
|---|---|---|
| `hero-1.webp` 1080w (LCP image) | 194,076 | 721 > 640 isliye 640w rung kaafi nahi tha |
| `hero-2.webp` 1080w (slide 2) | 116,766 | slides hero ke ANDAR absolute-positioned hain → **in-viewport** → `loading="lazy"` kaam nahi karta |
| `hero-3.webp` 935w (slide 3) | 215,110 | same |
| 10 woff2 fonts | 261,188 | poore page ka text render hota hai → saari used faces download |
| **Total early bytes** | **787,140** | ≈ 3.9s transfer + RTT ≈ **LCP 4.2s** ✓ (measured se match) |

## R4.2) Fixes

**(1) 800w rung — ORIGINALS se, existing quality (q78) par**
`uploads/front.jpg`, `uploads/dining hall.png`, `uploads/hotel reception.png` (asli photos) se naye variants banaye — existing `-640` files bhi isi q78 par hain, isliye **quality level bilkul wahi**:
- `hero-1-800.webp` (800×1081) = **112,282 B** (1080w ki jagah mobile par yahi chalega: −81,794 B)
- `hero-2-800.webp` (800×1067) = **69,946 B** (−46,820 B)
- `hero-3-800.webp` (800×1440) = **149,908 B** (−65,202 B)
- Saare hero srcsets (preload + 3 slides + About ×2 + parallax + gallery ×3) me `800w` rung add; purani `1080w`/`935w` files **as-is** (retina/DPR-2 devices unhe hi lenge) → koi quality loss nahi
- Visual check: naya `hero-1-800.webp` manually inspect kiya — signboard text tak crisp

**(2) Hero slides 2-3 ab LCP ke BAAD load hote hain (−331,876 B critical path se)**
- `index.html`: slides 2-3 ki `src` ab ek chhota inline SVG placeholder (hero ke maroon background jaisa, ~200 B); asli URL `data-src` + `data-srcset` me; `fetchpriority="low"`
- `assets/js/app.src.js` me `hydrateHeroSlides()`:
  - trigger = `window.load` (yani slide-1 + CSS + fonts aa chuke) → `requestIdleCallback` (fallback setTimeout 250ms)
  - safety 1: `goSlide(i)` agar kisi deferred slide par jaaye to pehle hydrate karta hai
  - safety 2: hard `setTimeout(..., 8000)` — kisi bhi haalat me slides kabhi khali nahi rahenge
  - JS-disabled par slider auto-advance hota hi nahi, isliye placeholder kabhi dikhta nahi
- Net effect: slider ka pehla advance (6.5s) se bahut pehle images ready ho jaati hain; fast connection par to instantly

**(3) Font subsetting — 261,188 → 212,556 B (−47.5 KiB)**
- `pyftsubset` se har face ko CSS ke **declared unicode-range** tak + sirf zaroori OpenType features (`kern,liga,calt,ccmp,locl,mark,mkmk,rlig`) tak subset kiya (Cormorant ke swash/ornament glyphs + combining marks hate jo CSS kabhi enable nahi karta)
- `tools/verify-fonts.py` se proof: **lost-in-range = 0, site-text me use hone wala koi char nahi gira, advance-widths 100% same** (matlab letter-spacing/CLS par zero asar); sirf 5 combining accents (U+0300/0301/0303/0309/0323) hate jo declared range me hi nahi the aur site me kahin use nahi hote
- Originals ka backup `/home/user/font-backup/` me (repo me nahi, deploy weight nahi badha)

## R4.3) Critical-path math (mobile)

| | Pehle | Ab |
|---|---|---|
| LCP image (hero-1) | 194,076 B (1080w) | **112,282 B (800w)** |
| Slides 2-3 | 331,876 B (early) | **0 B early** (load ke baad) |
| Fonts | 261,188 B | **212,556 B** |
| **Early total** | **787,140 B** | **324,838 B (−58.7%)** |

Expected: LCP 4.2s → **~2.2-2.8s** (Slow 4G model). Ye estimate hai — **actual number aapke PageSpeed re-run se confirm hoga** (sandbox me Chrome nahi hai, isliye score fabricate nahi kiya ja raha).

## R4.4) Verification
- `tools/perf-test.js` (naya) → **15/15**: slides 2-3 ka koi network image critical path me nahi, preload me 800w rung, hydration VM me simulate (load ke baad asli src/srcset lagte hain, data-* attributes hat jaate hain), fonts original se chhote
- `tools/verify-fonts.py` → **ALL FONTS SAFE**
- `tools/a11y-test.js` 30/30 · `tools/agent-test.js` 55/55 · `tools/form-test.js` 3/3
- `bash tools/build-assets.sh` ab chaaron suites chalata hai

## R4.5) Files modified (Round 4)
`index.html` (srcset 800w ×9, slides 2-3 deferral, ?v=17 app.js) · `images/hero/*-800.webp` (3 naye) · `assets/fonts/*.woff2` (10 subset) · `assets/js/app.src.js` + `app.js` (hydration) · **new** `tools/perf-test.js`, `tools/verify-fonts.py` · `tools/build-assets.sh` · ye doc

## R4.6) Jo jaan-boojh kar nahi kiya
- `hero-1.webp` (1080w) ko dubara compress NAHI kiya — retina/DPR-2 phones par wahi chalta hai; quality aapki condition hai
- "Forced reflow" + "1 long task" + "DOM size" = advisory, threshold ke andar; TBT already 0/30
- Content-visibility: auto (below-fold fonts defer) — CLS/scroll risk ki wajah se skip
- Render-blocking CSS 40ms — negligible

## R4.7) Deploy
Ek hi upload: **`Round4-LCP-Fix-Upload.zip`** (21 files = v23 ke 7 + fonts 10 + hero-800 ×3 + NOTE).
Ya poora **`PerfFix-Upload.zip`** (49 files). Dono me v23 (A11y) + v24 (LCP) dono hain.
Upload ke baad: PageSpeed **mobile** re-run → LCP ≤2.5s expected; A11y 95+ expected (Round 3 ke fixes se).

---
---

# ROUND 5 — 2026-11-09 (v25): chat UX spam + chips context (owner screenshots se)

**Owner screenshots (live site, header v22 — matlab Round 3/4 abhi upload NAHI hue the):**
1. Cart bubble sahi tha (ek hi bubble, ×8) **lekin** har `+` tap ka **user echo bubble** ("+ Tawa Roti") alag se stack hota gaya — 5-6 identical maroon bubbles = spam
2. Order flow ke beech niche chip row me **default chips** ("Rooms & rates / Pure-veg menu / Book a room") dikh rahe the — cart chips ki jagah
3. GSC Page indexing: **Indexed 0 / Not indexed 1 — "Discovered – currently not indexed"**

## R5.1) Chat fixes (agent v25)
- **`NO_ECHO = /^(INC|DEC|REM):/`** — quantity/remove chip taps par user echo bubble NAHI.
  In-place cart bubble hi feedback hai. (Typed messages aur baaki chips ka echo pehle jaisa rahega.)
- **`chipsTouched` flag + `chipsSafety()` net** — har turn ke end me check: agar us turn ne chips
  set hi nahi kiye, to context ke hisaab se lagao: order-flow me cart/category chips, flow ke
  bahar default chips. Isse kisi bhi code path se "flow ke beech default chips" nahi aa sakte.
- **Typing steps par chips khali**: lead name/phone steps, contact step (name+mobile),
  invalid-phone retries — yahan chip row ab khali rehti hai (stale cart chips ya default chips nahi),
  kyunki user ko type karna hai.
- Tests: `tools/agent-test.js` me +3 naye (58/58): asli chip `onclick()` wiring se verify kiya ki
  INC tap par user bubble nahi banta, cart chips barkarar rehte hain; ORD:done ke baad chip row
  khali; flow ke bahar chip-less turn par safety net default chips deta hai.

## R5.2) GSC "Discovered – currently not indexed" — code bug NAHI, ye normal nayi-site behaviour hai
- Matlab: Google ne URL **crawl kiya** par abhi index me nahi daala. Free `netlify.app` subdomain +
  ~2 hafte purani property + single-page site = trust signals kam; Google aam taur par 2-6 hafte leta hai.
- Site side sab kuch theek hai: `robots.txt` + `sitemap.xml` maujood, `index,follow` meta, valid
  structured data (SEO 100), canonical live URL par.
- **Owner actions (isse tez hota hai):**
  1. GSC → URL Inspection → live URL → **"Request indexing"** (har major deploy ke baad ek baar)
  2. GSC → Sitemaps → `sitemap.xml` submit (abhi pending tha)
  3. Backlinks: Google Business Profile me website link ✓ hai; JustDial/Facebook listings se bhi
     site ka link judwaayein (sameAs structured data ke liye bhi chahiye — URLs pending)
  4. Custom domain (jaise shrimahamayahotel.com) long-term me sabse bada trust fix hai —
     free subdomain shared hone ki wajah se slow index hoti hai
  5. 1-2 hafte me dobara check karein; "Discovered" se "Indexed" hona expectation hai

---
---

# ROUND 6 — 2026-11-09 (v26): phone/WhatsApp number change (owner-confirmed)

Owner instruction: **9950501306 → 8107301306 har jagah** (call + display + WhatsApp + structured data);
secondary **9660401306 unchanged**.

Badli jagah: `index.html` (3 tel: links, footer display, contact/form-note fallback text, JSON-LD
`telephone` ×2), `assets/js/app.src.js` (CONFIG.phone / phoneDisplay / whatsapp — I18N strings
CONFIG se banti hain isliye dono languages auto-fix), `assets/js/knowledge.js` (KB.contact.phonePrimary/
Raw/whatsapp — Maya chat answers + waLink), `assets/js/agent.src.js` (hardcoded tel: action),
`tools/form-test.js` (assertions + naya guard test).

Guard: `tools/form-test.js` ab check karta hai ki purana number kahin ship na ho
(index.html + app.js + agent.js + knowledge.js) — 4/4 pass.
Cache-bumps: app.js?v=18, agent.js?v=26, knowledge.js?v=4. Agent label v26.

**Menu items: owner list bhejenge** — agla round (v27) menu.js me add hoga; tab tak menu unchanged.

---

# ROUND 6 (contd.) — 2026-11-10 (v27): MENU v2 — owner ki nayi list live

Owner ne poori menu list bheji (uploads/menu_list.txt): **12 tabs, 71 items** (pehle 6 tabs, ~35 items).

**Kya badla:**
- `menu.js` poora naya: naye tabs — Dal, Rice, Mahamaya Special (Thali card yahan), Beverages,
  Salad Special, Parantha, Papad, Roti (alag), Dahi & Raita. Naye items: Chhola Paneer, 14 naye
  Masala sabji (Aloo Gobhi…Gwarfali Kakriya), Kheer/Sweet/Namkeen Rice, Dahi Fry, Plain Raita,
  Aloo Parantha, Paneer Fry, Finger Chips, Peanut Masala, Chana Chat, Paneer Pakoda, Masala Maggi,
  Milk, Chhachh, Lemon Water, Tandoori/Butter rotis, Plain Papad/Salad, Tomato Onion Chutney.
- Half-portion policy v2 (owner-confirmed): Paneer +₹20 · Masala/Dal/Rice/Special/FastFood +₹10 ·
  Dahi-Raita +₹5 · Beverages/Salad/Parantha/Papad/Roti = no half.
- Naam owner-board se match kiye: Sev Bhaji→Sev Tomato, Pyaaz Pakora→Onion Pakoda, Maggi Plain→Maggi,
  Chai→Tea (Chai), Plane→Plain. Saare existing owner photos (14) featured/thumbs me bane rahe.
- `agent.src.js`: TAB_ALIAS 12 tabs ke liye naya; "Other categories" line ab MENU se dynamic
  (hardcoded nahi); version v27. Site UI pehle se data-driven tha — koi index.html structure change nahi.
- Test harness (a11y/perf) stubs me insertBefore/firstChild add kiye (naya pehla tab list-img render karta hai).
- Naye tests: Dal tab answer + Dahi Fry half ₹40 (+₹5 rule). **agent 60/60, form 4/4, a11y 30/30, perf 15/15.**
- Smoke check: 27 tab-matching queries sahi tab par (koi dish hijack nahi).

Cache-bumps: menu.js?v=7, agent.js?v=27. Perf impact: menu.js ~9KB → ~17KB (plain text data, defer
load, render sirf active tab ka — LCP/TBT par asar nahi).

**Update (10-11-2026, owner request):** tab order badla — ab **Paneer, Masala, Dal, Dahi & Raita, Roti**
pehle, phir Rice, Mahamaya Special, Beverages, Salad, Parantha, Fast Food, Papad.
Sirf menu.js key-order change (UI + Maya data-driven hain) — menu.js?v=8. Tests: 60/60, 4/4, 30/30, 15/15.

---

# ROUND 7 — 2026-11-10 (v28): cart stepper redesign (owner sketch ke mutabik)

Owner screenshot: cart me har item ke 3 alag chips (− naam / + naam / ✕ naam) — 2 items = 6 chips,
scroll me confuse. Owner ka hand-sketch: **ek pill ke andar − Item Name +**, aur **✕ alag** button.

**Naya design (agent.src.js setChips + style.src.css):**
- Har cart item = ek rounded pill: [−] naam (×qty jab qty>1) [+] — quantity stepper ek jagah
- Pill ke bagal me alag round ✕ button = item hatayein
- Bade touch targets (42px), aria-labels Hindi/English ("मात्रा बढ़ाएँ/घटाएँ/हटाएँ")
- Baaki chips (➕ और जोड़ें, ✅ Send order, categories) waise hi
- INC/DEC/REM par user-echo nahi (v25 rule) — cart bubble in-place update hota hai

Tests: naya structural test (2 items → 2 pill + 2 ✕, pill = − naam +) → **61/61**, form 4/4, a11y 30/30, perf 15/15.
Cache-bumps: agent.js?v=28, style.css?v=15.

NOTE: owner screenshot me LIVE site v25 thi — v26 (phone 8107301306) + v27/v27.1 (naya menu + order)
abhi tak deploy NAHI hue. Ye pack (v28) sab kuch ek saath le kar jaata hai.
