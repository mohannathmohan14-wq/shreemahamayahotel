# DEPLOY FILE LIST — live v25 → v29 (2026-11-10)

Live site abhi **v25** par hai. Neeche wali files replace/add karo = sab kuch live (v26 phone +
v27 menu + v28 cart stepper + v29 SEO/CRO). **PerfFix-Upload.zip me ye sab + fonts/images already hain** —
poora zip upload karna sabse aasan (fonts/images wahi rahenge, koi nuksan nahi).

## Replace karni hain (badli hui files)
| Path | Kya badla |
|---|---|
| `index.html` | naya title, geo meta, FAQ section, CTAs, sticky bar, GA4 placeholder, JSON-LD graph, map lazy, cache-bumps |
| `assets/css/style.css` | stepper/FAQ/sticky-bar/page styles, 44px tap targets (v16) |
| `assets/js/app.js` | subpage guards, form validation, GA events, naye i18n keys (v19) |
| `assets/js/agent.js` | cart stepper chips design (v28) |
| `assets/js/menu.js` | 12 tabs / 71 items, owner order (v8) |
| `assets/js/knowledge.js` | naya phone 8107301306 (v4) |
| `robots.txt` | AI crawlers allow + sitemap |
| `sitemap.xml` | 5 URLs + lastmod |

## Nayi files/folders (add karni hain)
| Path | Kya hai |
|---|---|
| `rooms/index.html` | Rooms & rates page (520 words) |
| `restaurant/index.html` | Restaurant page + live menu |
| `location/index.html` | Location page + map + cities |
| `contact/index.html` | Contact + form + FAQ |
| `404.html` | branded 404 |
| `llms.txt` | AI-summary file |
| `manifest.webmanifest` | PWA manifest |
| `assets/favicon.svg` | favicon |
| `assets/icons/icon-180.png` | apple-touch-icon |
| `assets/icons/icon-192.png` | manifest icon |
| `assets/icons/icon-512.png` | manifest icon |

## Chhoo mat dena (live par already sahi hain v25 se)
- `assets/fonts/*`, `images/**` (hero/food/rooms/map), `_headers`

## Sources (optional, repo me rakhni hain — deploy par fark nahi)
- `assets/css/style.src.css`, `assets/js/app.src.js`, `assets/js/agent.src.js`, `tools/build-pages.py`

## Deploy ke baad 2 minute check
1. Chat header me **v28**, menu me **12 tabs**, call/WhatsApp par **8107301306**
2. `/rooms/` `/restaurant/` `/location/` `/contact/` khulte hain
3. Mobile par neeche **Call | WhatsApp | Book** bar
4. GSC: sitemap re-submit + 4 naye pages Request Indexing
