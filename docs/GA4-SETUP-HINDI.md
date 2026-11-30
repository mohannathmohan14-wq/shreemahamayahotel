# GA4 — ID LAG GAYI HAI ✅ (G-8G34LH9GQZ, 10-11-2026)

Site me tracking ON hai (page load ke baad idle me). Neeche wala hissaa record ke liye hai
ki ID kaise bani thi, aur aage kya karna hai.

## AAGE KA EK ZAROORI KAAM (GA4 website par)
1. analytics.google.com → Admin (neeche baaya gear) → **Events**
2. In 3 events ke saamne **"Mark as conversion"** toggle ON karein:
   **click_call**, **click_whatsapp**, **submit_booking_form**
   (ye events tab dikhte hain jab koi visitor button dabata hai — deploy ke 24-48 ghante baad)
3. Realtime report (Reports → Realtime) turant dikhti hai — deploy ke baad phone se site kholkar
   Call button dabayein, 1-2 minute me Realtime me event dikhega = tracking confirm.

---

# (Record) GA4 Kya Hai Aur ID Kaise Mili (5 minute, bilkul free)

**GA4 (Google Analytics 4)** = Google ka free visitor-counter + report tool. Isse pata chalta hai:
- Roz kitne log site kholte hain, phone se ya computer se
- Kaunsa button dabta hai: Call, WhatsApp, Booking form, Directions
- Log kahan se aaye: Google search, Google Business Profile, WhatsApp link

## ID kaise banayein (ek baar)
1. Phone/computer browser me kholein: **analytics.google.com**
2. Apne Google account (wahi jo hotel ke Gmail/Google Business ke liye hai) se login karein
3. **"Start measuring"/"Measure"** button dabayein
4. **Account name** likhein: `Shri Maha Maya Hotel` → Next
5. **Property name**: `Shri Maha Maya Website` → Time zone: India → Currency: INR → Create
6. **"Web"** (globe icon) chunein → Site URL likhein: `shreemahamayahotelpallu.netlify.app` → Stream name: `Website` → Create
7. Ab screen par **"Measurement ID"** dikhega — **G-** se shuru (jaise `G-ABC1234XYZ`)
8. Wahi ID mujhe WhatsApp/chat me bhej dein — main site me laga dunga (1 minute ka kaam)

## ID lagne ke baad
- 24–48 ghante me reports dikhna shuru (Realtime report turant)
- Ye events auto-track honge: **click_call, click_whatsapp, submit_booking_form, click_directions,
  click_menu_request, click_review, scroll_75**
- Pehle 3 (call, whatsapp, booking form) ko GA4 me **conversion** mark karna hai:
  Admin → Events → har event ke saamne "Mark as conversion" toggle ON
- Tab tak site me `YOUR_GA4_ID` placeholder hai = koi tracking script load NAHI hoti (site fast rehti hai)

## Microsoft Clarity (optional, ye bhi free)
- clarity.microsoft.com par usi Google account se login → "Add new project" → site URL →
  wo ek chhoti ID dega (jaise `abc123xy`) — bhejein to main laga dunga.
  Clarity se visitors ki screen-recording jaisi heatmaps dikhti hain (kahan tap karte hain).
