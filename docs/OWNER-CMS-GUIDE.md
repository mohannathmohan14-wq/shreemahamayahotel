# श्री महा माया — Owner CMS Guide (menu + website photos)

V33 CMS-enabled site/backend deploy hone ke baad aap **owner dashboard se** website ka menu
(items, prices, half rates, special tag, photo link), **homepage top slider**, **Standard/Deluxe/Family
room-card photos**, aur website gallery manage kar sakte hain. Photo/menu edits Save karne ke baad
server cache lagbhag 1 minute me refresh hota hai; in content edits ke liye har baar code deploy nahi
chahiye. Ye guide initial setup aur roz ke use ko samjhati hai.

## Kya-kya badal sakte hain dashboard se

| Cheez | Kahan |
|---|---|
| Menu item ka naam (English + हिंदी), price, half price, "Chef's Special" tag, photo | Dashboard → Website Content → **Menu editor** |
| Kisi tab me naya item jodna / purana hatana | Menu editor → "+ Naya item" / row ka ✕ |
| Tab ka half-portion extra charge (₹) | Menu editor → "Half portion extra ₹" |
| Website gallery me photos upload, reorder, hatana | Dashboard → Website Content → **Gallery photos** → Website Gallery |
| Homepage ke top slider ki photos upload, reorder, hatana | Gallery photos → **Homepage top slider** |
| Standard, Deluxe, Family room-card photos upload, reorder, hatana | Gallery photos → sambandhit **room** section |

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

**Photo sections ke liye Code.gs schema change nahi hai:** existing v33 script `gallery` ko JSON array ke roop me store/return karta hai, isliye har photo record ka `section` label (gallery/hero/room-*) automatically persist hota hai. Latest local update Drive upload errors ko JSON me detail ke saath dikhata hai; yeh diagnostic paane ke liye updated `apps-script/Code.gs` ko New version ke roop me redeploy karna hoga. Isse Sheet schema ya saved gallery data nahi badalta.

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
Button backend ke saath bundled **taaza menu snapshot** (`server/seed/menu.js`) se padhta hai —
isliye Netlify purani/limited ho tab bhi import me hamesha latest menu aata hai (snapshot har build par
`tools/build-assets.sh` khud update karta hai). Fallback: live site ka menu.js.

## Roz ka use

1. **Menu editor:** Tab chunein → rows me naam/price/half/special/photo badlein → "+ Naya item" se
   jodein, ✕ se hatayein → **"Save to website"**. ✅ status aayega.
2. **Photos:** "Gallery photos" tab me **Kaunsi photos badalni hain?** dropdown se Website Gallery,
   Homepage top slider, Standard AC room, Deluxe AC room, ya Family AC room chunein. Pehli baar CMS
   khali ho to current site ki photos section-wise edit list me seed hoti hain; unhe rakhne ke liye
   yaad se **Save to website** karein. ↑/↓ se isi section me order badlein; ✕ se photo hatayein
   (kam se kam ek photo per section rahegi). PNG/JPG/WebP, 4MB tak upload karein — Drive ke
   `SMM-Website-Photos` folder me public-view link ke saath save hoti hai. Upload ke baad bhi
   **Save to website** dabana zaroori hai. Agar error aaye, dashboard ab exact server/Drive reason dikhayega;
   `drive-upload-failed` par Apps Script ki Drive permission/quota check karein, aur `cms-invalid-response`
   par Render env + Apps Script ki latest Web App deployment/authorization check karein.
3. Website par badlaav **≈1 minute** me dikhta hai (server cache). Pehle code update ka Netlify
   deploy zaroori hai; uske baad photo/menu content badalne ke liye har baar deploy nahi chahiye.
4. Galti ho jaye? "Reload" dabayein — saved content wapas aa jayega (unsaved edits mitenge).

## Zaroori baatein (suraksha + limits)

- **Fallback:** Render ya Apps Script down ho, ya CMS me photo sections na hon → website apna bundle
  menu, original homepage hero slider aur original room-card photos dikhati hai. Generic gallery
  static photos bhi fallback rehti hain. Server har successful read ko local cache me rakhta hai,
  isliye GAS ke kuch minute down rehne par saved CMS content chalta rahega.
- **Photos:** Drive par rehti hain. Gallery se ✕ sirf website list se hatata hai — Drive file wohi
  rehti hai (storage khud saaf karna ho to Drive folder me jaakar delete karein).
- **Token gupt rakhein:** `CMS_TOKEN`/`OWNER_PASSWORD` kisi ko na bhejein. Dashboard session 12 ghante
  baad khud logout hota hai.
- **Menu order:** rows ka order hi website ka order hai. "Special" checkbox = Chef's Special chip.
- **Half price:** khali chhodein to auto = aadha price + tab ka extra; number bharne par wahi override.
- **Enquiries/vacancy:** bilkul pehle jaise — naya CMS unko touch nahi karta.
- Bundle `menu.js` ab **fallback** hai. CMS content hamesha uspar priority leta hai. Chahein to CMS ke
  content ko baad me developer se `menu.js` me pakka karwa sakte hain (zaroori nahi).

## Customer food order number

- Website ke **cart** me customer naam/phone bhar kar **"Send Order on WhatsApp"** dabata hai to
  `SMM-YYMMDD-XXXXXXXXXX` reference number screen par dikhta hai aur wahi WhatsApp message ke top par
  hotel ko bhi jaata hai. WhatsApp message me staff ke liye handover/parcel par yahi number use karne
  ki line bhi hoti hai.
- Customer se kahen: WhatsApp me **Send** dabayein, hotel ki confirmation ka wait karein, aur pickup
  ke waqt number dikhayein. Sirf number banne se order confirmed nahi hota. Ye number WhatsApp se
  pehle form fill karne par generate hota hai; WhatsApp order message hi hotel ka record hai (dashboard
  ya Google Sheet me alag order log nahi banta).
- Customer ko mandatory choice milegi: **Yahin baithkar khayenge (Dine-in)** ya **Takeaway / Parcel le
  jayenge**. Jo option select hoga, wahi WhatsApp message me order number ke saath staff ko dikhega.
- Same cart, order type aur details ko usi page par dobara bhejne par wahi number rehta hai; cart,
  Dine-in/Takeaway choice ya naam/phone edit karne par naya reference banta hai. Isse repeated taps se
  do alag codes banne ka confusion nahi hota.

## Developer notes (architecture)

```
Dashboard (/admin/)  ──Bearer──▶  Render server.js  ──CMS_TOKEN──▶  Apps Script (Code.gs)
     ▲                                │  GET /api/content (public,     │  Sheet tab "CMS" = menu JSON +
     │ admin.js                       │  60s cache + file cache)       │  gallery JSON + updatedAt
     │                                ▼                                │  Drive folder = photos
Website app.js v33 ──fetch /api/content──┘ (fail → static bundle photos) └─ lh3.googleusercontent.com/d/<id>
```

- Endpoints: `GET /api/content` (public) · `PUT /api/content` (Bearer) · `POST /api/upload` (Bearer, ≤8MB base64)
- `CMS.gallery` remains one JSON array in the existing Sheet cell. New records add `section: "hero"`,
  `section: "room-standard"` / `room-deluxe` / `room-family`, or `section: "gallery"` (legacy records
  without `section` still mean website gallery). Existing v33 storage persists these fields as-is; the new
  upload error handling is additive and does not change the Apps Script Sheet schema.
- Site hydration: `assets/js/app.src.js` → `cmsHydrate()`, `applyCMSGallery()`, `applyCMSHero()` and
  `applyCMSRooms()`; test override `window.SMM_API`.
- Tests: `tools/cms-test.js` (22 integration checks, including hero/room hydration, static fallbacks and mobile fit)
  + `tools/admin-smoke.js` (15 dashboard checks); order flow: `tools/cart-test.js` (18) and
  `tools/cart-e2e.js` (22 browser checks: required choice, both order types, 320px fit + Hindi label).
