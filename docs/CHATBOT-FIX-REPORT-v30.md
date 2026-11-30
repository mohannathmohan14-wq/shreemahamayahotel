# CHATBOT BUG-FIX & IMPROVEMENT REPORT — Maya Sahayak v30 (2026-11-12)

Scope: owner spec "COMPLETE CHATBOT BUG FIX & IMPROVEMENT PROMPT". Existing code par kaam kiya —
koi rebuild nahi, koi working feature nahi hataya, koi dummy data nahi, koi invented fact nahi.

## 1. Bugs discovered & 2. Root causes

| # | Bug | Root cause |
|---|-----|-----------|
| B1 | Pending room-flow har unrelated question ko "Aapko kaunsa room chahiye?" me hijack karta tha | `handle()` me flow-steps intent-detection se PEHLE chalte the; booking `room` step par `findRoom()` fail hone par bina intent check ke re-prompt return hota tha |
| B2 | "cancel" se flow exit nahi hota tha | CANCEL handling flow ke andar tha hi nahi; "cancel" keyword `policy` intent me tha jo flow-step ke baad kabhi pahunchta hi nahi tha |
| B3 | Booking ke `when`/`contact`/`nameOnly`/`phoneOnly` steps bhi koi bhi text nigal lete the | step handlers me bhi koi intent-escape nahi tha |
| B4 | "Restaurant kab tak khula hai?" generic fallback me girta tha | `hours` intent keys me Hinglish ("khula", "kab tak", "kitne baje") the hi nahi; detect() exact word-boundary match karta hai |
| B5 | Restaurant/kitchen/desk timings mix ho jaate the | ek hi combined answer line thi, koi sub-intent split nahi |
| B6 | "Mujhe aadmi se baat karni hai" dedicated flow activate nahi karta tha | `human` intent exist hi nahi karta tha; "number" ki wajah se contact intent match hota tha |
| B7 | Adhoora flow kabhi expire nahi hota tha (customer trap) | flow object par koi timestamp/TTL nahi |
| B8 | Fallback bar-bar wahi ek message repeat karta tha | koi fallback-streak/variation nahi |
| B9 | Follow-up ("aur sweet wali?") samajh nahi aata tha | koi short-term dish context (lastDish) nahi tha |
| B10 | Khali message par generic fallback | koi empty-input guard nahi |
| B11 | "swimming pool ka rate?" par room-price list aa jaati thi (galat jawab) | `roomprice` intent bina facility-guard ke roomsAnswer deta tha |
| B12 | setChips ke href-chips (call/WA buttons) click par kaam nahi karte the | chip onclick sirf `handle(send||label)` karta tha, href ignore hota tha |
| B13 | "kitne kamre khali hain?" vacancy nahi, room-list answer deta tha | vacancy intent me Hinglish "khali" keys nahi the; "kitne" roomprice se match ho jaata tha |
| B14 | Mobile par lambe numbers/words message box tod sakte the | `.agent-msg p` par overflow-wrap nahi tha |

## 3. Files modified

| File | Change |
|---|---|
| `assets/js/agent.src.js` | saare fixes (neeche) — version v30 |
| `assets/js/agent.js` | minified rebuild of above |
| `assets/css/style.src.css` / `style.css` | v30 mobile chat safety rules (wrap, overscroll) |
| `index.html` | cache-bumps: agent.js?v=30, style.css?v=17 |
| `tools/agent-test.js` | +30 naye regression tests (61 → 91) |

## 4. What changed (agent.src.js)

1. **Intent-before-flow guard**: naya `strongNow()` — har flow-step se pehle check karta hai ki input
   step ka plausible jawab hai ya naya intent/dish. Naya intent → `parkAndAnswer()`: flow **park** hota
   hai (khatam nahi), jawab turant milta hai, aur message ke saath "(enquiry pending — 'continue' likhiye)"
   note + chip row me **🛏 Resume pending enquiry** chip.
2. **Cancel, har jagah**: `CANCEL_RE` (cancel/stop/reset/exit/back/chhodo/rehne do/nahi chahiye/mat karo/
   band karo/ruk jao/bhool ja + Hindi रद्द/कैंसल/छोड़ो/रहने दो/नहीं चाहिए/मत करो/बंद करो) — flow HO ya parked,
   turant clear + flow-type ke hisaab se confirmation ("Theek hai, room enquiry cancel kar di gayi hai…").
3. **Resume**: `RESUME` code / "continue" word parked flow ko usi step se wapas lata hai.
4. **TTL expiry**: har flow par `ts`; 10 minute inactive → flow (aur parked) khud khatam. Kabhi trap nahi.
5. **Human-support intent** (`human`, contact se pehle priority): aadmi/staff/manager/real person/customer
   care/call karwa do/connect karo/baat karni (+Hindi) → honest message ("main AI assistant hoon — chat me
   live human agent nahi") + **Call +91 81073 01306** aur **WhatsApp** buttons; chalti hui enquiry ho to
   note ki details WhatsApp draft me judengi. Koi jhootha "agent joined" nahi.
6. **Hours split**: kitchen / restaurant / front-desk questions alag-alag lines; Hinglish keys
   (khula, kab tak, kitne baje, 24 ghante, resturant spelling bhi).
7. **Vacancy Hinglish keys**: kamre khali / room khali / khali hai / room milega etc.
8. **roomprice guard**: pool/gym/spa/bar jaisi non-existent facility par koi price nahi — honest
   "staff se confirm kijiye" + staff chip.
9. **Fallback streak**: pehla fallback normal; lagataar dusra → varied message + topic chips + staff option.
10. **Follow-up memory** (`lastDish`): "aur sweet wali?" → usi category me Sweet Lassi; "aur?" → category list.
11. **Empty-input guard**, **setChips href-clicks** (tel: location.href, wa: window.open), **bot() pendingNote**.
12. Booking flow wahi verified data: ₹1,000/₹1,200/₹1,400 (KB.rooms se), live vacancy sirf <24h purane
    verified backend data se, warna honest 24×7 fallback; booking end = WhatsApp draft + advance note,
    kabhi "confirmed" claim nahi.

## 5. Features fixed
Hijack-free topic switching · cancel/resume/timeout · human handover · Hinglish intents ·
timing splits · follow-up context · varied fallback · mobile wrap · href chips.

## 6-7. Tests executed & results

| Suite | Result |
|---|---|
| `tools/agent-test.js` | **91/91 PASS** (61 purane + 30 naye: hijack, pending-note, cancel×5 words, mid-flow cancel, RESUME, human×2, switches×6, follow-up, delivery/takeaway, timings×3, jain, checkout, misspelling, fallback-vary, empty, no-fake-vacancy, no-invented-price, no-fake-confirmation) |
| `tools/form-test.js` | **6/6 PASS** |
| `tools/a11y-test.js` | **30/30 PASS** |
| `tools/perf-test.js` | **15/15 PASS** |

Spec ke 39 scenarios mapping: 1-3 greetings/hinglish (purane tests) · 4-7 room enquiry+cancel+switches
(naye #1-17) · 8-10 switches menu/maps/human (#11,14,9) · 11-12 delivery/takeaway (#18,19) · 13-14 timings
(#20-22) · 15-16 prices/lassi (#11,12) · 17 jain (#23) · 18-20 wifi/parking/upi (#16,17,15) · 21 checkin (#24) ·
22 location (#14 maps + purane location test) · 23 human (#9,10) · 24-25 wa/call links (#9 href assert) ·
26 fallback (#26) · 27 spelling (#25) · 28 follow-up (#12) · 29-30 topic switching/sequence (#13,11-17) ·
31 repeated (#26 streak) · 32 empty (#27) · 33 reset/cancel (#3-7) · 34 cancel-after-steps (#7) ·
35-37 no fake vacancy/price/confirmation (#28,29,30) · 38 mobile (a11y 30/30 + CSS wrap; manual check list niche) ·
39 regression (purane 61 sab green).

## 8. Remaining issues
- Koi nahi jo code se jude hon. Manual Android check recommended (list niche).
- `esbuild` warning: `ordCat` duplicate key (purana, harmless — later value use hota hai); cleanup optional.

## 9. Backend/external integration required
- **Live room availability**: Render backend `/api/availability` + Apps Script bridge configured hain;
  data tabhi dikhta hai jab owner dashboard/Apps Script se <24h me update kare. Warna bot honest
  24×7 fallback deta hai (by design, no invention).
- **Human chat handover**: koi live-agent integration nahi hai — bot honestly call/WhatsApp deta hai
  (spec ke mutabik). Real chat-handover chahiye to backend+widget chahiye (future scope).
- GA4 (G-8G34LH9GQZ) live hai; conversions mark karna owner ke GA4 UI me (docs/GA4-SETUP-HINDI.md).

## 10. Existing features preserved
Order flow (category→item→half/full→+/− in-place cart), lead flow, recommend flow, vacancy fetch,
bilingual toggle, WhatsApp drafts (👤/📞 lead), dashboard enqueue, chips safety-net, SEO v29 round —
sab 91/91 regression me verified. Design/branding untouched.

## Manual Android QA checklist (deploy ke baad 2 min)
1. Chat kholo/band karo (FAB + ✕) · 2. "Aaj room available hai?" → phir "restaurant kab tak khula hai?" →
   sahi jawab + pending note · 3. "cancel" → confirmation · 4. "staff se baat karni hai" → Call/WA buttons tap →
   dialer/WhatsApp khule · 5. lamba message bhejo → wrap ho · 6. Enter key se send · 7. chips horizontal scroll ·
   8. loading text atke nahi (status line "Hotel sales assistant" wapas aaye).

## Deployment (beginner-friendly)
1. GitHub repo kholo → jo files is pack me hain unhe same paths par replace/upload karo
   (`assets/js/agent.js`, `assets/js/agent.src.js`, `assets/css/style.css`, `assets/css/style.src.css`,
   `index.html`, `tools/agent-test.js`).
2. Commit → Netlify auto-deploy (repo se). Ya Netlify drop se bhi chalega.
3. Live par chat header me **v30** dikhega = deploy confirm.
4. Environment variables me koi badlav nahi kiya (Render/Apps Script waise hi).
5. Secrets expose nahi kiye: koi key/password code me nahi hai; AGENT_CONFIG URLs public hain jo pehle se the.
