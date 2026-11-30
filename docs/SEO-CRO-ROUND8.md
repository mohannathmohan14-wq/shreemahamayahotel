# ROUND 8 — 2026-11-10 (v29): SEO + Local/GEO + AEO + Technical + CRO spec implement

Owner ne 5-task SEO/CRO spec diya. Sab kuch static + Netlify-compatible, design/colors/tone unchanged.
Hindi/English toggle sab pages par kaam karta hai (naye pages ke content keys app.src.js I18N me,
generator: `tools/build-pages.py`).

## TASK 1 — On-page SEO
- Title naya (59 chars): "Pure Veg Hotel in Pallu | Shri Maha Maya Hotel & Restaurant"; meta desc 140 chars (unchanged, <155).
- H1 single (home + har subpage); H1 me sr-only keyword line: "Pure Veg Hotel & Restaurant in Pallu, Hanumangarh, Rajasthan".
- 4 naye indexable pages (same design, shared header/footer, breadcrumbs visible + BreadcrumbList JSON-LD):
  /rooms/ (520 words), /restaurant/ (346 + live 12-tab menu), /location/ (343), /contact/ (577 + form + FAQ).
  Har page: unique title (<60), desc (<155), canonical, OG/Twitter, H1, NAP strip.
- Nav (subpages) + footer (har page, "Explore" column) me charon page links.
- Images: alt/width/height pehle se the; koi nayi image nahi juli.

## TASK 2 — Local SEO / GEO
- NAP identical string header (sr-only), footer (visible), contact section, charon subpages:
  "Shri Maha Maya Hotel & Restaurant · Main Highway, near Indian Oil Fuel Station, Pallu, Hanumangarh, Rajasthan 335522 · +91 81073 01306 · +91 96604 01306 · shreemahamayahotel@gmail.com"
- /location/ + home FAQ: "serving travellers from" — Pallu, Hanumangarh, Sri Ganganagar, Nohar, Bikaner, Bathinda, Sirsa (distances deliberately nahi — confident nahi the).
- Geo meta: geo.region IN-RJ, geo.placename, geo.position, ICBM (home head).
- Map ab direct `loading="lazy"` iframe (click-gate hataya, spec ke mutabik); Get Directions + Open in Google Maps + Write a Review buttons home + /location/ par.
- hreflang: alag Hindi URLs nahi hain → in-page toggle; applyLang html lang set karta hai (en/hi).

## TASK 3 — GEO/AEO (AI search)
- Homepage + /contact/ par visible FAQ (12 Q&A, details/summary) — facts sirf owner-verified.
- FAQPage JSON-LD (home + contact) visible EN text se exactly match.
- /llms.txt: plain-text hotel summary (name, address, phones, rooms+prices, dining, hours, booking links, key pages).
- Quotable sentences: llms.txt + ledes ("Shri Maha Maya is a pure-vegetarian hotel and restaurant on the highway at Pallu, Hanumangarh, with AC rooms from ₹1,000" style).
- robots.txt: GPTBot, ChatGPT-User, OAI-SearchBot, Google-Extended, PerplexityBot, ClaudeBot — Allow.

## TASK 4 — Technical SEO + Performance
- JSON-LD @graph (home): Hotel (checkin 00:00-23:59 / checkout 11:00 owner-policy, starRating FABRICATED tha — hataya,
  amenityFeature + pets, openingHours 24×7, sameAs=Google Maps, aggregateRating 4.2/469 only), Restaurant
  (servesCuisine Rajasthani/Indian/Vegetarian, hours 07:00-23:00 = footer wale hours), WebSite, Organization,
  BreadcrumbList, FAQPage. Subpages: BreadcrumbList (+FAQPage on /contact/). Koi individual Review markup nahi.
- sitemap.xml: 5 URLs + lastmod; robots.txt sitemap reference; _headers pehle se sahi (long cache /images + /assets,
  security headers) — unchanged.
- Performance: koi nayi render-blocking cheez nahi; naya CSS existing minified bundle me; map iframe lazy;
  hero preload home par hi (subpages se hataya). Tests: perf 15/15, a11y 30/30.
- Mobile: tap targets — chips/stepper 44px; sticky bar buttons 52px; FAQ summary 44px. 404.html branded add.
  Favicon set: assets/favicon.svg + apple-touch-icon 180 + manifest icons 192/512; manifest.webmanifest add.
- GSC/Bing checklist: niche.

## TASK 5 — CRO + Analytics
- Koi dead "#" link nahi: 3 social icons (FB/IG/YT placeholders) HATAYE; baaki sab data-wa runtime hrefs real number se.
  WhatsApp number = owner-confirmed 8107301306 (spec ka YOUR_WHATSAPP_NUMBER placeholder isliye nahi — value owner se verified hai).
- Sticky mobile bottom bar: Call | WhatsApp | Book (≤700px); fab-wa mobile par hidden (bar me WhatsApp hai), fab-top upar shift.
- Context prefills: room card "Check Availability" (per room type + price), rooms CTA, dining CTA (menu request),
  sticky bar, footer, hero — sab alag-alag prefilled messages, Hindi/English dono.
- Rooms + Dining sections ke baad CTA bands; har room card par Check Availability (WhatsApp).
- Booking form validation: name, 10-digit phone, dates present, **checkout > checkin**, guests ≥1, rooms ≥1 (naye).
- GA4 loader (YOUR_GA4_ID placeholder; placeholder rahe to script load nahi hoti; idle-load = consent-friendly).
  Events wired (app.js gaTrack): click_call, click_whatsapp, submit_booking_form, click_directions,
  click_menu_request, click_review, scroll_75. Conversions (click_call, click_whatsapp, submit_booking_form)
  GA4 UI me mark karne hain — checklist me.
- Microsoft Clarity: commented placeholder (YOUR_CLARITY_ID).
- GBP UTM links: niche checklist me.

## TESTS
agent 61/61 · form 6/6 (2 naye validation tests) · a11y 30/30 · perf 15/15. Pages: har subpage single H1,
canonical, nav/footer links verified (build-pages.py output + manual grep).

## NEEDS OWNER INPUT (docs/NEEDS-INPUT list bhi zip NOTE me)
1. ~~GA4 Measurement ID~~ **MIL GAYA: G-8G34LH9GQZ (10-11-2026)** — index.html me laga diya; idle-load.
   Ab owner ko GA4 UI me 3 events "Mark as conversion" karne hain (checklist #10). Clarity ID abhi optional/pending.
2. Social profile URLs (Facebook/Instagram/YouTube) — sameAs + icons wapas lagane ke liye.
3. Restaurant hours confirm: footer/site 7:00 am–11:00 pm vs kitchen (Maya KB) 6:00 AM–1:30 AM — schema me 07:00–23:00 (dining) + KB me kitchen hours alag; dono sahi hon to kuch nahi karna.
4. Cities ke approximate distances /location/ par chahiye? (abhi deliberately nahi likhe).

## QA CHECKLIST (deploy ke baad)
1. Rich Results Test (search.google.com/test/rich-results) — home + /contact/ (FAQ + Breadcrumbs).
2. schema.org validator (validator.schema.org) — home JSON-LD graph.
3. Lighthouse mobile: home + /rooms/ (Perf 90+, A11y 95+ target).
4. Mobile-Friendly Test + real phone: sticky bar, chips 44px, koi horizontal scroll nahi.
5. Broken-link check (screamingfrog/sitrilabs ya manual): nav, footer, breadcrumbs, map buttons.
6. Har call/WhatsApp button test: header call, hero CTA2, room cards ×3, rooms CTA, dining CTA, sticky bar ×3,
   footer WA, fab (desktop), contact page buttons, form submit → prefilled WA draft.
7. GSC: sitemap.xml re-submit (5 URLs), charon naye pages par URL Inspection → Request indexing.
8. Bing Webmaster Tools: site add → sitemap submit → IndexNow optional.
9. GBP: website link UTM ke saath update karein:
   https://shreemahamayahotelpallu.netlify.app/?utm_source=google&utm_medium=org&utm_campaign=gbp_profile
   (booking link bhi wahi UTM); ads/posts me /rooms/?utm_source=google&utm_medium=org&utm_campaign=gbp_rooms.
10. GA4 ID lagte hi: Admin → Events me click_call, click_whatsapp, submit_booking_form ko "Mark as conversion".
