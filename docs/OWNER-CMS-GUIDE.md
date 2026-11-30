# श्री महा माया — Owner CMS Guide (menu + gallery, bina deploy ke)

Ab aap **owner dashboard se hi** website ka menu (items, prices, half rates, special tag, photo link)
aur **gallery ki photos** badal sakte hain — Save dabate hi website par live, koi deploy nahi, koi
developer nahi. Ye guide setup (ek baar, ~5 minute) aur roz ka use samjhati hai.

## Kya-kya badal sakte hain dashboard se

| Cheez | Kahan |
|---|---|
| Menu item ka naam (English + हिंदी), price, half price, "Chef's Special" tag, photo | Dashboard → Website Content → **Menu editor** |
| Kisi tab me naya item jodna / purana hatana | Menu editor → "+ Naya item" / row ka ✕ |
| Tab ka half-portion extra charge (₹) | Menu editor → "Half portion extra ₹" |
| Gallery me nayi photo upload / purani hatana | Dashboard → Website Content → **Gallery photos** |

## Aapka setup: GitHub → Netlify + Render auto-deploy (push order)

Aapka repo GitHub par hai; **Netlify (site) aur Render (backend) dono usi repo se auto-deploy** hote hain.
Apps Script auto-deploy NAHIN hota — Code.gs manual paste hota hai (neeche Step 1).

1. **Push se pehle (1 minute):** `/admin/` → **Export CSV** — Render ki free disk har deploy par reset
   hoti hai, isliye pending enquiries ka backup pehle le lein (ye purana behaviour hai, naya nahi).
2. **Push:** `GitHub-Push-v33.zip` ki files repo me overwrite karke commit+push.
   - **Render** turant naya `server.js` chala dega. `CMS_URL`/`CMS_TOKEN` env na hone tak CMS endpoints
     "soye" rehte hain — enquiries, vacancy, dashboard bilkul pehle jaise chalte hain. Site purani ho ya
     nayi, mixed state tested-safe hai (purani site naye endpoints ko call hi nahi karti).
   - **Netlify** limit ki wajah se abhi ruk sakta hai — limit khulte hi isi commit se deploy ho jayega.
3. **CMS chalu karna (jab chahiye):** GAS me naya Code.gs → New version → `/exec` URL → Render env me
   `CMS_URL` + `CMS_TOKEN` jodein (env save karte hi Render auto-redeploy) → dashboard se Save.
   `apps-script/` ki files GitHub par push karna **optional** hai — GAS ka deploy Google ke servers se
   hota hai, GitHub se nahi. Repo copy sirf backup hai; skip karein to bhi koi functionality nahi rukti.
   (Render sirf `/exec` URL se HTTP call karta hai; Netlify in files ko serve nahi karta.)

## Ek baar ka setup (3 step)

### Step 1 — Google Apps Script update karein
1. https://script.google.com → apna project kholein (wahi jisme "Vacancy Bridge" wala Code.gs hai).
2. Poora purana Code.gs mita kar **is folder ka naya `apps-script/Code.gs`** paste karein
   (workspace: `shri-maha-maya/apps-script/Code.gs`). Purana vacancy code isi me shamil hai — kuch nahi tootega.
3. **Deploy → Manage deployments → pencil (edit) → Version: New version → Deploy.**
4. Deployment ka **Web app URL** (`.../exec`) copy karein.

### Step 2 — Render par 2 env variables
Render dashboard → aapki service (`shreemahamayahotel`) → **Environment** me ye do nayi values jodein:
- `CMS_URL` = Step 1 wala `/exec` URL
- `CMS_TOKEN` = `smm-666ed7300f4b49035fc2aecf` (yahi token Code.gs me bhi hai — dono ka match karna zaroori)

Save karein — Render khud redeploy kar dega. (Baaki env jaise OWNER_PASSWORD waise hi rahenge.)

### Step 3 — Dashboard kholein
`https://shreemahamayahotel.onrender.com/admin/` → login → neeche **"Website Content"** card.
Pehli baar status dikhega "CMS khali — pehli baar Save karne par site par live hoga." Jab tak aap
Save nahi karte, website apna purana bundle menu (`menu.js`) + static gallery dikhati rehti hai —
**kuch bhi tootne ka risk nahi.**

## Pehla Save — SAFETY ke saath (zaroori padhein)

CMS khaali ho to editor bhi khaali dikhta hai. **Khaali editor me 2-4 item bhar kar Save mat karein** —
site par sirf wahi items reh jayenge! Pehle **"Purana site menu import karein"** button dabayein:
live site ka poora menu (saare tabs + items) editor me aa jayega. Phir uske upar edit karke Save karein.
(Button server-side site ke `menu.js` se padhta hai — browser/CORS se koi lena-dena nahi.)

## Roz ka use

1. **Menu editor:** Tab chunein → rows me naam/price/half/special/photo badlein → "+ Naya item" se
   jodein, ✕ se hatayein → **"Save to website"**. ✅ status aayega.
2. **Gallery:** "Gallery photos" tab → file chunein (PNG/JPG/WebP, 4MB tak) → "Photo upload karein"
   (photo aapke Google Drive ke `SMM-Website-Photos` folder me public-view link ke saath save hoti hai)
   → photo ke neeche ✕ se hatayein → **"Save to website"**.
3. Website par badlaav **≈1 minute** me dikhta hai (server cache). Jaldi dekhna ho to page hard-refresh.
4. Galti ho jaye? "Reload" dabayein — saved content wapas aa jayega (unsaved edits mitenge).

## Zaroori baatein (suraksha + limits)

- **Fallback:** Render ya Apps Script down ho, ya CMS me kuch na ho → website apna bundle menu +
  static gallery dikhati hai. Site kabhi blank nahi hoti. Server har successful read ko local cache
  me bhi rakhta hai, isliye GAS ke kuch minute down rehne par bhi site par CMS content chalta rahega.
- **Photos:** Drive par rehti hain. Gallery se ✕ sirf website list se hatata hai — Drive file wohi
  rehti hai (storage khud saaf karna ho to Drive folder me jaakar delete karein).
- **Token gupt rakhein:** `CMS_TOKEN`/`OWNER_PASSWORD` kisi ko na bhejein. Dashboard session 12 ghante
  baad khud logout hota hai.
- **Menu order:** rows ka order hi website ka order hai. "Special" checkbox = Chef's Special chip.
- **Half price:** khali chhodein to auto = aadha price + tab ka extra; number bharne par wahi override.
- **Enquiries/vacancy:** bilkul pehle jaise — naya CMS unko touch nahi karta.
- Bundle `menu.js` ab **fallback** hai. CMS content hamesha uspar priority leta hai. Chahein to CMS ke
  content ko baad me developer se `menu.js` me pakka karwa sakte hain (zaroori nahi).

## Developer notes (architecture)

```
Dashboard (/admin/)  ──Bearer──▶  Render server.js  ──CMS_TOKEN──▶  Apps Script (Code.gs)
     ▲                                │  GET /api/content (public,     │  Sheet tab "CMS" = menu JSON +
     │ admin.js                       │  60s cache + file cache)       │  gallery JSON + updatedAt
     │                                ▼                                │  Drive folder = photos
Website app.js v28 ──fetch /api/content──┘ (fail → bundle menu.js)     └─ lh3.googleusercontent.com/d/<id>
```

- Endpoints: `GET /api/content` (public) · `PUT /api/content` (Bearer) · `POST /api/upload` (Bearer, ≤8MB base64)
- Site hydration: `assets/js/app.src.js` → `cmsHydrate()` + `applyCMSGallery()`; test override `window.SMM_API`.
- Tests: `tools/cms-test.js` (14 integration checks: auth, round-trip, upload, cache-fallback, browser
  hydration, lightbox, bundle-fallback) + `tools/admin-smoke.js` (6 dashboard checks).
