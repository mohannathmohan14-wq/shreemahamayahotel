# SEO Regex Pack — Shri Maha Maya Hotel (Google Search Console + GA4)
**Site:** https://shreemahamayahotelpallu.netlify.app/ · Banaya: 2026-11-02

> **Kaise use karein (GSC):** Performance report → **+ New** → *Query* ya *Page* →
> **"Custom (regex)"** chunein → neeche diya pattern paste karein → Apply.
> "Queries **not** matching regex" option se exclusion filters bhi chalte hain.
>
> ⚠️ GSC **RE2** regex use karta hai — lookahead `(?!...)` ya backreference CHALTE NAHI.
> Ye saare patterns RE2-safe hain. Matching case-insensitive hai.

---

## A) QUERY filters (log kya search kar rahe hain)

| # | Kaam | Regex |
|---|---|---|
| 1 | **Brand queries** (naam wali search) | `(shri\|shree\|maha\|maya\|mahamaya\|pallu\|palludham)` |
| 2 | **Non-brand queries** (brand hata kar dekhein) | Query filter: *Queries not matching regex* → `(shri\|shree\|maha\|maya\|pallu)` |
| 3 | **Booking intent** (room/billing) | `(book\|booking\|reserve\|reservation\|tariff\|rate\|rates\|price\|prices\|cost\|kitna\|kitne\|kirdaya\|kiraya)` |
| 4 | **Room/stay intent** | `(room\|rooms\|stay\|night\|halt\|accommodation\|deluxe\|standard\|family room\|ac room)` |
| 5 | **Food/order intent** | `(menu\|food\|thali\|paneer\|masala\|roti\|parantha\|dahi\|lassi\|order\|parcel\|takeaway\|take away\|delivery\|veg\|vegetarian\|restaurant\|dhaba\|lunch\|dinner\|breakfast)` |
| 6 | **Pure-veg trust queries** | `(pure veg\|pure vegetarian\|shakahari\|shaakahari\|veg hotel\|veg restaurant\|jain food\|jain)` |
| 7 | **Location/near-me** | `(pallu\|hanumangarh\|hanuman garh\|rajasthan\|bikaner\|ganganagar\|near me\|pas\|highway\|nh 52\|nh52)` |
| 8 | **Sawaal wali queries** (FAQ mauka) | `(kya\|kaise\|kis\|kab\|kahan\|kaha\|kitna\|kitne\|milega\|milegi\|chahiye\|what\|how\|where\|when\|which\|timing\|hours\|check in\|check out\|contact\|phone\|number\|address)` |
| 9 | **Hindi queries** (Devanagari) | `[\x{0900}-\x{097F}]` |
| 10 | **Review/rating intent** | `(review\|reviews\|rating\|ratings\|stars\|feedback)` |
| 11 | **Long-tail (3+ shabd)** — aasan jeet | `^(\S+\s+){2,}\S+$` |
| 12 | **Competitor/alt-brand traffic** | `(justdial\|ojoroom\|goibibo\|makemytrip\|booking\.com\|trivago)` |

## B) PAGE filters (GSC Pages / coverage)

| # | Kaam | Regex |
|---|---|---|
| 13 | Sirf homepage | `^https://shreemahamayahotelpallu\.netlify\.app/$` |
| 14 | **Junk/404 URLs monitor** (hack-scan, purane bugs) | `^/(undefined\|null\|wp-\|wordpress\|\.env\|phpmyadmin\|favicon\.ico\|xmlrpc)` |
| 15 | Parametr wali URLs (tracking clean-up) | `\?(utm_\|fbclid\|gclid\|ref=)` |

## C) GA4 / Analytics (page-path + event filters, same RE2)

| # | Kaam | Regex |
|---|---|---|
| 16 | WhatsApp click events ka page-context | `^/$` |
| 17 | Chat (Maya) engagement dekhna | Event name regex: `maya_(open\|send\|wa_draft)` *(agar events add hon)* |
| 18 | Bot/scan traffic alag | `(bot\|crawl\|spider\|scan\|headless)` |

---

## Test samples (ye queries upar wale patterns me phasni chahiye)

| Query | Kaunsa # |
|---|---|
| shri maha maya hotel pallu | 1 |
| hotel room price in pallu | 3, 4, 7 |
| pure veg restaurant near me | 6, 7 |
| pallu me veg thali kaha milegi | 5, 8, 9 |
| hanumangarh highway hotel contact number | 7, 8 |
| kadhai paneer half plate rate | 3, 5 |
| best veg hotel rajasthan reviews | 5, 10 |

## Tips
- **Non-brand + impressions zyada, CTR kam** → title/meta description improve karein.
- **Hindi queries (#9) badh rahi hain** → Hindi landing content/FAQ ka mauka.
- **#14 me kuch bhi dikhe** → batayein, hum redirect ya fix kar denge (jaise `/undefined` wala purana chat bug).
- Har regex ko GSC me paste karke *Apply* se pehle preview count zaroor dekhein — 0 results matlab pattern site ke data se match nahi kar raha.

---

## D) EK-SAATH PASTE KARNE WALE MEGA PATTERNS (tested ✅)

### D1) MEGA QUERY — saare intents + brand + Hindi, ek hi regex
*GSC: Performance → + New → Query → Custom (regex) → ye poora paste karein:*

```
(\b(book|booking|reserve|reservation|tariff|rate|rates|price|prices|cost|kitna|kitne|kiraya|kirdaya|room|rooms|stay|night|halt|accommodation|deluxe|standard|family room|ac room|menu|food|thali|paneer|masala|roti|parantha|dahi|lassi|order|parcel|takeaway|take away|delivery|veg|vegetarian|restaurant|dhaba|lunch|dinner|breakfast|pure veg|pure vegetarian|shakahari|shaakahari|veg hotel|veg restaurant|jain food|jain|pallu|hanumangarh|rajasthan|bikaner|ganganagar|near me|highway|nh 52|nh52|kya|kaise|kab|kahan|kaha|milega|milegi|chahiye|what|where|when|which|timing|hours|check in|check out|contact|phone|number|address|review|reviews|rating|ratings|stars|feedback|shri|shree|maha|maya|mahamaya|palludham)\b|[\x{0900}-\x{097F}])
```

### D2) MEGA PAGE — homepage + junk/404 URLs + tracking parameters, ek hi regex
*GSC: + New → Page → Custom (regex):*

```
(^https://shreemahamayahotelpallu\.netlify\.app/$)|(^/(undefined|null|wp-|wordpress|\.env|phpmyadmin|xmlrpc))|(\?(utm_|fbclid|gclid|ref=))
```

### D3) Long-tail alag se (3+ shabd wali har query — aasan SEO jeet)
```
^(\S+\s+){2,}\S+$
```

### D4) Non-brand view (brand words hata kar)
*Query filter me "Queries **not matching** regex" chun kar:*
```
(shri|shree|maha|maya|pallu)
```

> Note: D1 me long-tail (D3) jaan-boojh kar alag rakha hai — wo har 3+ shabd
> wali query pakadta hai (chahe kis bhi topic ki ho), isliye use alag view me
> dekhna behtar hai. D1+D2+D3+D4 = poori picture, har ek sirf ek paste.
