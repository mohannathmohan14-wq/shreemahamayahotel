/* =====================================================================
   श्री महा माया — AI SALES AGENT ("Maya Sahayak")
   ---------------------------------------------------------------------
   ▪ Bilingual (Hindi/English) rule-based assistant — koi external API
     key nahi chahiye, mobile-light, site ke verified data se jawab.
   ▪ Data sources: window.KB (knowledge.js) + window.MENU (menu.js).
     Daam kabhi hard-code NAHI karte — menu.js se padhte hain.
   ▪ Backend optional: window.AGENT_CONFIG.api set ho to enquiries
     server par save hoti hain; na ho to WhatsApp-only mode (imaandari
     se batata hai).
   ▪ GUARDRAILS:
     - Booking/payment kabhi "confirmed" nahi bolta — hamesha kehta hai
       hotel staff confirm karega.
     - KB.needsOwnerVerification wale topics par answer nahi ghadhta —
       staff se baat karwata hai (escalation).
     - Offers tabhi batata hai jab KB.offers me owner-approved offer ho.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- config ---------- */
  window.AGENT_CONFIG = window.AGENT_CONFIG || { api: "" }; // e.g. "https://your-backend.onrender.com"

  const KB = window.KB, MENU = window.MENU || {};
  let lang = document.documentElement.lang === "hi" ? "hi" : "en";

  const T = {
    agentName:   { en: "Maya Sahayak", hi: "माया सहायक" },
    role:        { en: "Hotel sales assistant · online · v30", hi: "होटल सहायक · ऑनलाइन · v30" },
    fabLabel:    { en: "Hotel Assistance", hi: "सहायता" },
    bkWhen:      { en: "When, and for how many? One line is fine — e.g. \"5 Nov to 6 Nov, 2 people\".", hi: "कब और कितने लोग? एक लाइन में लिखिए — जैसे \"5 नव से 6 नव, 2 लोग\"।" },
    bkContact:   { en: "Perfect. Now your name and mobile in one line — e.g. \"Ram 9876543210\".", hi: "बढ़िया। अब नाम और मोबाइल एक लाइन में — जैसे \"Ram 9876543210\"।" },
    ordCat:      { en: "Pick a category — tap to see its items:", hi: "श्रेणी चुनिए — टैप करते ही आइटम दिखेंगे:" },
    open:        { en: "Chat with us", hi: "बात कीजिए" },
    close:       { en: "Close chat", hi: "चैट बंद करें" },
    placeholder: { en: "Type your question…", hi: "अपना सवाल लिखिए…" },
    send:        { en: "Send", hi: "भेजें" },
    typing:      { en: "typing…", hi: "लिख रही हूँ…" },
    greeting:    { en: "Namaste! 🙏 I am Maya, Shri Maha Maya Hotel's assistant. Ask me about rooms, rates, our pure-veg menu, location — or I can send your booking enquiry on WhatsApp.",
                   hi: "नमस्ते! 🙏 मैं माया हूँ, श्री महा माया होटल की सहायक। कमरे, दाम, शुद्ध शाकाहारी मेनू, लोकेशन — कुछ भी पूछिए, या आपकी बुकिंग enquiry व्हाट्सऐप पर भेज दूँ।" },
    chips:       { en: ["Rooms & rates", "Pure-veg menu", "Book a room", "Order food", "Location", "Call hotel"],
                   hi: ["कमरे और दाम", "शाकाहारी मेनू", "कमरा बुक करें", "खाना ऑर्डर करें", "लोकेशन", "होटल को कॉल"] },
    waBtn:       { en: "Continue on WhatsApp", hi: "व्हाट्सऐप पर जारी रखें" },
    callBtn:     { en: "Call the hotel", hi: "होटल को कॉल करें" },
    sentOk:      { en: "✅ Your enquiry is saved with the hotel. Staff will confirm on WhatsApp/call — your booking is confirmed ONLY after the hotel confirms.",
                   hi: "✅ आपकी enquiry होटल के पास सुरक्षित हो गई। स्टाफ़ व्हाट्सऐप/कॉल पर पुष्टि करेगा — बुकिंग पक्की तभी मानी जाएगी जब होटल-confirm करे।" },
    sentWaOnly:  { en: "Tap below to send this enquiry on WhatsApp — the hotel replies there. Nothing is booked until the hotel confirms.",
                   hi: "नीचे दबाकर यह enquiry व्हाट्सऐप पर भेजिए — होटल वहीं जवाब देगा। होटल की पुष्टि के बिना बुकिंग पक्की नहीं मानी जाएगी।" },
    sendFail:    { en: "⚠️ Could not reach the hotel server. Please send on WhatsApp or call — sorry for the trouble!",
                   hi: "⚠️ होटल सर्वर तक नहीं पहुँच पाई। कृपया व्हाट्सऐप या कॉल कीजिए — क्षमा कीजिए!" },
    escalate:    { en: "I don't want to guess this one — our staff will give the exact answer. Please call or WhatsApp:",
                   hi: "इसमें मैं अंदाज़ा नहीं लगाना चाहती — स्टाफ़ से सटीक जवाब मिलेगा। कृपया कॉल या व्हाट्सऐप कीजिए:" },
    complaint:   { en: "Sorry you faced trouble! 🙏 I'm passing this to the hotel manager right away. Meanwhile staff is on call 24×7:",
                   hi: "क्षमा कीजिए, आपको परेशानी हुई! 🙏 मैं तुरंत होटल मैनेजर तक पहुँचा रही हूँ। स्टाफ़ 24×7 कॉल पर है:" },
    thanks:      { en: "You're most welcome! Anything else — rooms, food, directions?", hi: "आपका स्वागत है! और कुछ — कमरे, खाना, रास्ता?" },
    fallback:    { en: "I'm still learning this one. I can help with rooms, rates, menu, booking, orders and location — or connect you to staff:",
                   hi: "यह मैं अभी सीख रही हूँ। कमरे, दाम, मेनू, बुकिंग, ऑर्डर और लोकेशन में मदद कर सकती हूँ — या स्टाफ़ से जोड़ दूँ:" },
    recAsk:      { en: "Lovely question! 😊 What do you feel like eating — Paneer items or Masala items? I'll suggest our hit dishes from there.",
                   hi: "बढ़िया सवाल! 😊 आपका मन क्या खाने का है — पनीर आइटम या मसाला आइटम? मैं वहाँ से हमारी हिट डिशेस सुझाऊँगी।" },
    ordCat:    { en: "Of course! Which category would you like to order from?", hi: "बिल्कुल! किस श्रेणी से ऑर्डर करना है?" },
    ordPick:   { en: "Tap items to add them to your order:", hi: "आइटम दबाकर ऑर्डर में जोड़िए:" },
    ordAdded:  { en: "Added:", hi: "जोड़ दिया:" },
    ordCartHead: { en: "Your order so far:", hi: "अब तक का आपका ऑर्डर:" },
    ordTotal:  { en: "Total", hi: "कुल" },
    ordEmpty:  { en: "Your cart is empty — please pick some items first.", hi: "कार्ट खाली है — पहले कुछ आइटम चुनिए।" },
    ordProceed: { en: "✅ Proceed to order", hi: "✅ ऑर्डर पक्का करें" },
    ordMore:   { en: "+ Add items", hi: "+ और आइटम" },
    ordView:   { en: "🛒 View cart", hi: "🛒 कार्ट देखें" },
    ordCats:   { en: "← Categories", hi: "← श्रेणियाँ" },
    leadName:  { en: "Of course! I'll forward your enquiry to the hotel on WhatsApp. Please write your name:",
                 hi: "बिल्कुल! मैं आपकी enquiry होटल को व्हाट्सऐप पर भेज दूँगी। कृपया अपना नाम लिखिए:" },
    leadPhone: { en: "And your mobile number?", hi: "और आपका मोबाइल नंबर?" },
    leadChip:  { en: "Send my enquiry", hi: "मेरी enquiry भेजें" },
    leadStaff: { en: "Send my enquiry to staff", hi: "मेरी enquiry स्टाफ को भेजें" },
    /* booking flow */
    bkRoom:   { en: "Which room would you like?", hi: "आपको कौन-सा कमरा चाहिए?" },
    bkDates:  { en: "Check-in and check-out dates? (e.g. 26 Oct – 27 Oct)", hi: "चेक-इन और चेक-आउट तारीख़? (जैसे 26 अक्टू – 27 अक्टू)" },
    bkGuests: { en: "How many guests?", hi: "कितने मेहमान?" },
    bkName:   { en: "Your name, please?", hi: "आपका नाम, कृपया?" },
    bkPhone:  { en: "And your mobile number?", hi: "और आपका मोबाइल नंबर?" },
    bkSummary:{ en: "Here is your enquiry — send it to the hotel:", hi: "यह रही आपकी enquiry — होटल को भेजिए:" },
    /* order flow */
    odItems:  { en: "What would you like to order? (dish names, e.g. Thali, Kadhai Paneer)", hi: "क्या-क्या ऑर्डर करना है? (व्यंजन के नाम, जैसे थाली, कड़ाही पनीर)" },
    odName:   { en: "Your name, please?", hi: "आपका नाम, कृपया?" },
    odPhone:  { en: "Mobile number for the order?", hi: "ऑर्डर के लिए मोबाइल नंबर?" },
    odSummary:{ en: "Your order enquiry — send it to the kitchen on WhatsApp:", hi: "आपका ऑर्डर — रसोई को व्हाट्सऐप पर भेजिए:" },
  };
  const t = (k) => (T[k] ? T[k][lang] || T[k].en : k);

  /* ---------- data helpers (prices sirf menu.js/KB se) ---------- */
  function menuItems() {
    const out = [];
    Object.keys(MENU).forEach((k) => {
      const cat = MENU[k] || {};
      (cat.featured || []).concat(cat.list || []).forEach((it) => out.push(it));
    });
    return out;
  }
  const norm = (s) => (s || "").toLowerCase().replace(/[?!.,;:'"’‘।،]/g, " ").replace(/\s+/g, " ").trim();
  const rupees = (p) => String(p).replace("₹", "₹ ");

  function findRoom(q) {
    return KB.rooms.find((r) =>
      q.includes(r.id) || q.includes(r.name.toLowerCase().replace(" ac", "")) ||
      q.includes(r.nameHi.replace(" एसी", "")) || (r.id === "family" && (q.includes("family") || q.includes("परिवार"))) ||
      (r.id === "deluxe" && q.includes("डीलक्स")) || (r.id === "standard" && (q.includes("स्टैंडर्ड") || q.includes("सादा"))));
  }
  const STOPW = new Set(["ka", "ki", "ke", "ko", "me", "mein", "se", "aur", "hai", "hain", "ho", "hoga", "h",
    "milega", "milegi", "milta", "milti", "kya", "kyu", "kaise", "karo", "chahiye", "chahta", "chahti", "please",
    "plz", "ek", "do", "teen", "char", "paanch", "kitna", "kitne", "wala", "wali", "wale", "to", "bhi", "na",
    "nahi", "nhi", "yes", "no", "the", "a", "an", "in", "is", "it", "of", "for", "with", "you", "have", "has",
    "i", "we", "my", "me", "sir", "ji", "jii", "bhaiya", "price", "rate", "cost", "daam", "dam", "kitne", "ka"]);
  function lev(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = [];
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  const fuzzy = (a, b) => a.length >= 4 && b.length >= 4 && a[0] === b[0] && lev(a, b) <= 1;
  function findDish(q) {
    const nq = norm(q);
    const qt = nq.split(/\s+/).filter((w) => w.length > 1 && !STOPW.has(w));
    if (!qt.length) return [];
    const scored = [];
    for (const it of menuItems()) {
      const en = norm(it.name.en), hi = norm(it.name.hi);
      let s = 0;
      if ((en.length > 2 && nq.includes(en)) || (hi.length > 1 && nq.includes(hi))) s = 100;
      else {
        const et = en.split(" "), ht = hi.split(" ");
        for (const w of qt) {
          let best = 0;
          for (const tk of et) if (w === tk) best = Math.max(best, 2); else if (fuzzy(w, tk)) best = Math.max(best, 1);
          for (const tk of ht) if (w === tk) best = Math.max(best, 2);
          s += best;
        }
      }
      if (s > 0) scored.push({ it, s });
    }
    if (!scored.length) return [];
    const max = Math.max(...scored.map((x) => x.s));
    return scored.filter((x) => x.s === max).map((x) => x.it).slice(0, 8);
  }

  /* ---------- intent engine ---------- */
  const INTENTS = [
    { id: "complaint", en: ["complaint", "problem", "issue", "dirty", "rude", "refund"], hi: ["शिकायत", "समस्या", "परेशानी", "गंदा", "बदतमीज़ी", "रिफंड"] },
    { id: "payment",   en: ["payment", "pay by", "upi", "card", "cash", "google pay", "phonepe"], hi: ["भुगतान", "पेमेंट", "यूपीआई", "कार्ड", "नकद", "कैश"] },
    { id: "policy",    en: ["cancel", "cancellation", "advance", "refund policy", "deposit"], hi: ["रद्द", "कैंसल", "पेशगी", "एडवांस", "जमा"] },
    { id: "occupancy", en: ["how many people", "occupancy", "extra bed", "extra person", "capacity"], hi: ["कितने लोग", "अतिरिक्त बेड", "एक्स्ट्रा बेड", "क्षमता"] },
    { id: "checkin",   en: ["check-in", "checkin", "check-out", "checkout", "check in", "check out", "check in time", "check out time"], hi: ["चेक इन", "चेक-इन", "चेक आउट", "चेक-आउट"] },
    { id: "offers",    en: ["offer", "offers", "discount", "deal", "cheap rate"], hi: ["ऑफर", "छूट", "डिस्काउंट", "सस्ता"] },
    { id: "pets",      en: ["pets", "pet", "dog", "cat"], hi: ["कुत्ता", "बिल्ली", "जानवर", "पालतू", "पेट"] },
    { id: "driver",    en: ["driver", "driver room", "staff room"], hi: ["ड्राइवर", "चालक"] },
    { id: "idproof",   en: ["id proof", "id", "identity", "aadhaar", "aadhar", "voter id", "id card", "licence", "license"], hi: ["आईडी", "आधार", "पहचान", "लाइसेंस"] },
    { id: "breakfast", en: ["breakfast", "nashta", "naashta"], hi: ["नाश्ता", "ब्रेकफास्ट"] },
    { id: "best",      en: ["best", "recommend", "recommendation", "suggest", "suggestion", "famous", "popular", "signature", "must try", "what to eat"], hi: ["बेस्ट", "मशहूर", "प्रसिद्ध", "सबसे अच्छा", "क्या खाएं", "क्या खाऊं", "सुझाव", "क्या खाना चाहिए", "कौन सी डिश"] },
    { id: "booking",   en: ["book", "reserve", "booking", "availability", "room available"], hi: ["बुक", "बुकिंग", "रिज़र्व", "खाली कमरा", "उपलब्ध"] },
    { id: "order",     en: ["khana khana", "khana h", "khana hai", "order", "takeaway", "take away", "parcel", "deliver", "home delivery", "pack", "packing"], hi: ["ऑर्डर", "पार्सल", "टेकअवे", "डिलीवरी", "मंगवा", "पैक", "पैकिंग", "खाना खाना", "खाना है", "पैक करवाना", "पैक कराना"] },
    { id: "vacancy",   en: ["vacant", "vacancy", "free room", "room available", "rooms available", "any room available", "availability", "room mil jayega", "kamre khali", "kamra khali", "room khali", "rooms khali", "khali kamre", "khali kamra", "room milega", "kamra milega", "kamre milenge", "koi room khali", "khali hai", "khali hain"],
                       hi: ["खाली", "वैकेंसी", "कमरा मिल जयega", "कमरा मिलेगा", "रूम खाली", "जगह खाली", "कमरे खाली", "कमरा खाली", "खाली है", "खाली हैं"] },
    { id: "roomprice", en: ["rate", "rates", "price", "prices", "charge", "charges", "cost", "kitna", "kitne"], hi: ["दाम", "कीमत", "किराया", "कितना", "कितने", "चार्ज"] },
    { id: "rooms",     en: ["room", "rooms", "stay", "night", "accommodation"], hi: ["कमरा", "कमरे", "रुकना", "ठहरना", "रात"] },
    { id: "menu",      en: ["menu", "food", "eat", "dinner", "lunch", "breakfast", "dish", "thali", "paneer", "veg items", "khana", "khane", "khaana", "khao", "food menu", "what to eat", "kya milega"], hi: ["मेनू", "खाना", "खाने", "व्यंजन", "थाली", "पनीर", "नाश्ता", "डिनर", "लंच"] },
    { id: "veg",       en: ["pure veg", "vegetarian", "non veg", "nonveg", "egg", "alcohol", "jain"], hi: ["शाकाहारी", "नॉनवेज", "अंडा", "शराब", "जैन", "शुद्ध"] },
    { id: "hours",     en: ["open", "opens", "hours", "timing", "timings", "time", "when", "24", "khula", "khula hai", "kab tak", "kab khulta", "kab khulti", "kab band", "kitne baje", "opening", "closing", "open time", "close time", "24 ghante", "ghante khula", "resturant", "restaurant"],
                       hi: ["समय", "टाइम", "कब", "खुला", "खुली", "बंद", "कब तक", "कितने बजे", "टाइमिंग"] },
    { id: "location",  en: ["where", "address", "location", "direction", "how to reach", "map", "pin"], hi: ["कहाँ", "कहां", "पता", "लोकेशन", "रास्ता", "नक्शा", "एड्रेस"] },
    { id: "amenities", en: ["parking", "wifi", "wi-fi", "ac", "air condition", "service", "facility", "facilities", "room facility"], hi: ["पार्किंग", "वाईफ़ाई", "वाइफ़ाई", "एसी", "सुविधा", "सुविधाएँ", "सर्विस"] },
    { id: "review",    en: ["rating", "review", "star", "google review"], hi: ["रेटिंग", "रिव्यू", "स्टार"] },
    { id: "human",     en: ["human", "staff", "manager", "real person", "customer care", "call karwa do", "talk to staff", "speak to manager", "aadmi se baat", "staff se baat", "manager se baat", "connect karo", "kisi se baat"],
                       hi: ["आदमी", "स्टाफ", "स्टाफ़", "मैनेजर", "कर्मचारी", "इंसान", "बात करनी", "बात करना", "कनेक्ट करो", "संपर्क करवा"] },
    { id: "contact",   en: ["call", "phone", "number", "whatsapp", "contact", "email"], hi: ["फोन", "नंबर", "संपर्क", "कॉल", "ईमेल", "व्हाट्सऐप"] },
    { id: "thanks",    en: ["thanks", "thank you", "ok thanks"], hi: ["धन्यवाद", "शुक्रिया", "धन्यवाद जी"] },
    { id: "greeting",  en: ["hi", "hello", "hey", "good morning", "good evening", "namaste"], hi: ["नमस्ते", "नमस्कार", "हैलो", "हेलो"] },
  ];

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function detect(qRaw) {
    const q = norm(qRaw);
    if (!q) return null;
    for (const it of INTENTS) {
      const keys = (it.en || []).concat(it.hi || []);
      for (const k of keys) {
        const nk = norm(k);
        if (!nk) continue;
        const re = new RegExp("(^|\\s)" + escRe(nk) + "(\\s|$)");
        if (re.test(q)) return it.id;
      }
    }
    return null;
  }

  /* ---------- answer builders ---------- */
  const roomLine = (r) => `• ${lang === "hi" ? r.nameHi : r.name} — ₹${r.price.toLocaleString("en-IN")} / ${lang === "hi" ? "रात" : "night"} (${r.occupancy[lang]})`;
  async function vacancyAnswer() {
    const chips = [
      { label: lang === "hi" ? "कमरा बुक करें" : "Book a room", send: "ROOM:start" },
      { label: lang === "hi" ? "होटल को कॉल करें" : "Call the hotel", href: "tel:+918107301306" },
    ];
    const CFG0 = window.AGENT_CONFIG || {};
    const urls = [];
    if (CFG0.availabilityUrl) urls.push(CFG0.availabilityUrl);
    if (CFG0.api) urls.push(CFG0.api.replace(/\/$/, "") + "/api/availability");
    if (!urls.length) {
      bot(lang === "hi"
        ? "लाइव वैकेंसी मेरे पास नहीं है — फ्रंट डेस्क 24×7 खुली है, कॉल/व्हाट्सऐप पर तुरंत पक्की जानकारी मिल जाएगी:"
        : "I don't have live vacancy right now — the front desk is open 24×7 and will confirm instantly on call/WhatsApp:", chips);
      return;
    }
    let av = null, bestAge = Infinity;
    try {
      const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const to = ctl ? setTimeout(() => ctl.abort(), 9000) : 0;
      const results = await Promise.allSettled(urls.map((u) => fetch(u, ctl ? { signal: ctl.signal } : {}).then((r) => r.json())));
      if (ctl) clearTimeout(to);
      for (const res of results) {
        if (!res || res.status !== "fulfilled" || !res.value) continue;
        const j = res.value;
        const a = (j.ok && j.availability) || (j.vacant ? j : null);
        if (!a || !a.vacant || !a.updatedAt) continue;
        const age = Date.now() - new Date(a.updatedAt).getTime();
        if (age >= 0 && age < 24 * 3600 * 1000 && age < bestAge) { bestAge = age; av = a; }
      }
    } catch (e) { av = null; }
    if (!av) {
      bot(lang === "hi"
        ? "आज की वैकेंसी अभी अपडेट नहीं है — फ्रंट डेस्क 24×7 खुली है, कॉल/व्हाट्सऐप पर तुरंत बता देंगे:"
        : "Today's vacancy isn't updated yet — the front desk is open 24×7 and will confirm instantly on call/WhatsApp:", chips);
      return;
    }
    const t0 = new Date(av.updatedAt).toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "2-digit", minute: "2-digit" });
    const line = (name, n) => `• ${name}: ${n > 0 ? (lang === "hi" ? n + " खाली" : n + " vacant") : (lang === "hi" ? "फुल" : "full")}`;
    bot((lang === "hi" ? `आज की वैकेंसी (${t0} अपडेट):\n` : `Today's vacancy (updated ${t0}):\n`) +
      line(lang === "hi" ? "स्टैंडर्ड एसी" : "Standard AC", av.vacant.standard) + "\n" +
      line(lang === "hi" ? "डीलक्स एसी" : "Deluxe AC", av.vacant.deluxe) + "\n" +
      line(lang === "hi" ? "फैमिली एसी" : "Family AC", av.vacant.family) + "\n" +
      (lang === "hi" ? "बुकिंग पर पक्की पुष्टि होटल करेगा — एडवांस आधा या उससे अधिक।" : "The hotel confirms every booking — advance is half or more."), chips);
  }
  function roomsAnswer(room) {
    if (room) {
      const f = (lang === "hi" ? room.facilitiesHi : room.facilities).join(", ");
      return `${lang === "hi" ? room.nameHi : room.name}: ₹${room.price.toLocaleString("en-IN")}/${lang === "hi" ? "रात" : "night"} (${room.occupancy[lang]}).\n${lang === "hi" ? "सुविधाएँ" : "Facilities"}: ${f}.\n${KB.extraBed[lang]} · ${KB.priceBasis[lang]}`;
    }
    return (lang === "hi"
      ? `हमारे ${KB.hotel.roomsTotal} एसी कमरे हैं (सभी शुद्ध शाकाहारी होटल में):\n`
      : `We have ${KB.hotel.roomsTotal} AC rooms in our pure-veg hotel:\n`) +
      KB.rooms.map(roomLine).join("\n") + "\n" + KB.priceBasis[lang] +
      (lang === "hi" ? "\nकिस कमरे की जानकारी चाहिए?" : "\nWhich room shall I tell you about?");
  }
  const TAB_ALIAS = {
    "tab-paneer": ["paneer", "panir", "pneer"],
    "tab-masala": ["masala", "massala", "sabzi", "subzi", "sabji", "curry"],
    "tab-dal": ["dal", "daal"],
    "tab-rice": ["rice", "chawal", "pulao"],
    "tab-special": ["special", "thali", "chutney", "chatni", "mahamaya"],
    "tab-beverages": ["beverage", "beverages", "drink", "drinks", "chai", "tea", "coffee", "lassi", "milk", "doodh", "chhachh", "buttermilk", "lemon", "sharbat"],
    "tab-salad": ["salad", "salads"],
    "tab-prantha": ["parantha", "paratha", "prantha", "parathe"],
    "tab-fastfood": ["fast food", "fastfood", "fast-food", "snacks", "pakora", "pakoda", "maggi", "chips", "chat", "peanut", "burger", "pizza"],
    "tab-papad": ["papad", "papar"],
    "tab-roti": ["roti", "tandoori", "tawa", "missi", "naan", "kulcha"],
    "tab-dahi": ["dahi", "raita", "rayta", "curd", "yogurt"],
  };
  function findTab(q) {
    /* sirf tab-lookup jab query basically sirf category-naam ho —
       "kadai paneer", "1 lassi" jaisi dish-orders ko hijack NA kare */
    if (/\d/.test(q)) return null;
    const STOP2 = new Set(["category", "categary", "me", "kya", "kya h", "hai", "h", "items", "item", "list", "ka", "ki", "ke", "and", "menu", "tell", "bata", "batao", "bat"]);
    const ws = norm(q).split(/\s+/).filter((w) => w && !STOP2.has(w));
    if (!ws.length) return null;
    for (const k of Object.keys(MENU)) {
      const cw = new Set();
      (TAB_ALIAS[k] || []).forEach((a) => norm(a).split(/\s+/).forEach((w) => w && cw.add(w)));
      norm((MENU[k].title.en || "") + " " + (MENU[k].title.hi || "")).split(/\s+/).forEach((w) => w && cw.add(w));
      const cws = [...cw];
      if (ws.every((w) => cws.some((c) => c === w || (c.length > 3 && (w.includes(c) || c.includes(w)))))) return k;
    }
    return null;
  }
  function tabAnswer(key) {
    const tab = MENU[key];
    const items = [].concat(tab.featured || [], tab.list || []);
    const lines = items.map((d) => {
      const hp = halfPriceOf(d);
      return `• ${lang === "hi" ? d.name.hi : d.name.en} — ${rupees(d.price)}` +
        (hp ? (lang === "hi" ? ` / हाफ ₹${hp}` : ` / half ₹${hp}`) : "");
    });
    return `${lang === "hi" ? tab.title.hi : tab.title.en} — ${items.length} ${lang === "hi" ? "आइटम" : "items"}:\n` + lines.join("\n") +
      (lang === "hi" ? "\nऑर्डर करना हो तो बताइए!" : "\nWant to order? Just say so!");
  }
  const dishTab = (it) => Object.keys(MENU).find((k) => ((MENU[k].featured || []).includes(it)) || ((MENU[k].list || []).includes(it))) || null;
  function menuAnswer(dishes) {
    if (dishes && dishes.length) {
      return dishes.map((d) => {
        const hp = halfPriceOf(d);
        return `• ${lang === "hi" ? d.name.hi : d.name.en} — ${rupees(d.price)}` +
          (hp ? (lang === "hi" ? ` / हाफ ₹${hp}` : ` / half ₹${hp}`) : "");
      }).join("\n") +
        (lang === "hi" ? "\nऑर्डर करना हो तो बताइए!" : "\nWant to order? Just say so!");
    }
    const cats = Object.keys(MENU).map((k) => MENU[k].title[lang] || MENU[k].title.en);
    return (lang === "hi"
      ? "हमारा 100% शुद्ध शाकाहारी मेनू — श्रेणियाँ:\n"
      : "Our 100% pure-veg menu — categories:\n") +
      cats.map((c) => "• " + c).join("\n") +
      (lang === "hi" ? "\nकिसी व्यंजन का नाम पूछिए, दाम बता दूँगी!" : "\nAsk any dish name and I'll tell you the price!");
  }
  function catItems(catKey) {
    const cat = MENU[catKey] || {};
    return (cat.featured || []).concat(cat.list || []);
  }
  function hitLines(catKey) {
    const all = catItems(catKey);
    const hits = all.filter((i) => i.hit);
    return (hits.length ? hits : all.slice(0, 6)).slice(0, 7)
      .map((i) => `🔥 ${lang === "hi" ? i.name.hi : i.name.en} — ${rupees(i.price)}`).join("\n");
  }
  function recHits(which) {
    const P = "tab-paneer", M = "tab-masala";
    if (which === "both") {
      return (lang === "hi" ? "हमारी सबसे हिट डिशेस:\n🧀 पनीर:\n" : "Our most-loved dishes:\n🧀 Paneer:\n") + hitLines(P) +
        (lang === "hi" ? "\n🍛 मसाला:\n" : "\n🍛 Masala:\n") + hitLines(M);
    }
    const ttl = which === "paneer" ? (lang === "hi" ? "पनीर" : "Paneer") : (lang === "hi" ? "मसाला" : "Masala");
    return (lang === "hi" ? `हमारी सबसे हिट ${ttl} डिशेस:\n` : `Our most-loved ${ttl} dishes:\n`) + hitLines(which === "paneer" ? P : M);
  }
  function catFull(catKey) {
    const cat = MENU[catKey]; if (!cat) return "";
    const t0 = cat.title ? (cat.title[lang] || cat.title.en) : catKey;
    return `📖 ${t0}:\n` + catItems(catKey).map((i) => {
      const hp = halfPriceOf(i);
      return `• ${lang === "hi" ? i.name.hi : i.name.en} — ${rupees(i.price)}` +
        (hp ? (lang === "hi" ? ` / हाफ ₹${hp}` : ` / half ₹${hp}`) : "");
    }).join("\n");
  }
  function fullMenuMessage() {
    return (lang === "hi" ? "📖 पूरा मेनू (100% शुद्ध शाकाहारी):\n\n" : "📖 Complete menu (100% pure veg):\n\n") +
      Object.keys(MENU).map(catFull).join("\n\n") +
      (lang === "hi" ? "\n\nसाइट के Dining सेक्शन में फोटो के साथ मेनू है। ऑर्डर करना हो तो बताइए!" : "\n\nThe site's Dining section has the photo menu. Want to order? Just say so!");
  }
  const waLink = (msg) => `https://wa.me/${KB.contact.whatsapp}?text=${encodeURIComponent(msg)}`;
  const actions = (waMsg) => [
    { label: t("waBtn"), href: waLink(waMsg), wa: true },
    { label: t("callBtn"), href: "tel:+91" + KB.contact.phonePrimaryRaw },
  ];

  /* ---------- enquiry submission (backend optional) ---------- */
  const EQ_KEY = "smm_eq_queue";
  function eqLoad() { try { return JSON.parse(localStorage.getItem(EQ_KEY) || "[]"); } catch (e) { return []; } }
  function eqPush(p) { try { const q = eqLoad(); q.push(p); localStorage.setItem(EQ_KEY, JSON.stringify(q.slice(-20))); } catch (e) { /* storage unavailable */ } }
  function eqDrop(i) { try { const q = eqLoad(); q.splice(i, 1); localStorage.setItem(EQ_KEY, JSON.stringify(q)); } catch (e) { /* storage unavailable */ } }
  async function postEnquiry(payload) {
    try {
      const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const to = ctl ? setTimeout(() => ctl.abort(), 20000) : null;   /* Render cold-start ~30-40s: 20s + queue retry */
      const res = await fetch(window.AGENT_CONFIG.api.replace(/\/$/, "") + "/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctl ? ctl.signal : undefined,
      });
      if (to) clearTimeout(to);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return true;
    } catch (e) {
      return false;
    }
  }
  async function flushEnquiryQueue() {
    const q = eqLoad();
    for (let i = 0; i < q.length; i++) {
      if (await postEnquiry(q[i])) { eqDrop(i); i--; } else break;
    }
  }
  async function saveEnquiry(payload) {
    if (!window.AGENT_CONFIG.api) return { mode: "whatsapp-only" };
    if (await postEnquiry(payload)) {
      setTimeout(flushEnquiryQueue, 300);   /* purani bachi enquiries bhi bhej do */
      return { mode: "saved" };
    }
    eqPush(payload);   /* browser band ho jaye to agli baar khud bhej dega */
    return { mode: "queued" };
  }
  setTimeout(flushEnquiryQueue, 4000);

  /* ================= UI ================= */
  const wrap = document.createElement("div");
  wrap.innerHTML = `
  <div class="agent-fabwrap">
    <button class="agent-fab" id="agent-fab" aria-label="${t("open")}" aria-expanded="false">
      <img class="agent-fab-ava" src="images/maya-avatar.webp" alt="" width="58" height="58" decoding="async">
      <span class="agent-fab-dot" aria-hidden="true"></span>
    </button>
    <span class="agent-fab-label" id="agent-fab-label">${t("fabLabel")}</span>
  </div>
  <section class="agent-panel" id="agent-panel" role="dialog" aria-label="${t("agentName")}" hidden>
    <header class="agent-head">
      <span class="agent-ava" aria-hidden="true">म</span>
      <div class="agent-headtxt">
        <b>${t("agentName")}</b>
        <span id="agent-status">${t("role")}</span>
      </div>
      <button class="agent-close" id="agent-close" aria-label="${t("close")}">✕</button>
    </header>
    <div class="agent-msgs" id="agent-msgs" role="log" aria-live="polite"></div>
    <div class="agent-chips" id="agent-chips"></div>
    <form class="agent-input" id="agent-form">
      <input id="agent-text" type="text" autocomplete="off" placeholder="${t("placeholder")}" aria-label="${t("placeholder")}">
      <button type="submit" aria-label="${t("send")}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5L4 12z"/></svg>
      </button>
    </form>
  </section>`;
  document.body.appendChild(wrap);

  const fab = document.getElementById("agent-fab");
  const panel = document.getElementById("agent-panel");
  const msgs = document.getElementById("agent-msgs");
  const chipsRow = document.getElementById("agent-chips");
  const form = document.getElementById("agent-form");
  const input = document.getElementById("agent-text");

  let opened = false, flow = null, draft = {};
  /* v30: conversation-state safety — parked flows, TTL, cancel, fallback streak, follow-up memory */
  let parked = null, pendingNote = null, fallbackStreak = 0, lastDish = null;
  const FLOW_TTL = 10 * 60 * 1000;   /* 10 min me adhoora flow khud khatam */
  const CANCEL_RE = /(^|\s)(cancel|cancle|cancel karo|stop|stop karo|reset|exit|quit|back|chhodo|chhod do|chodo|rehne do|rahne do|nahi chahiye|na chahiye|mat karo|mat kar|band karo|band kar|ruk jao|ruk ja|bhool ja|bhool jao|रद्द|कैंसल|cancel करो|छोड़ो|छोडो|रहने दो|नहीं चाहिए|मत करो|बंद करो|रुक जाओ|भूल जाओ?)(\s|$|[.!؟?])/i;
  const cancelMsg = (fid) => {
    if (lang === "hi") {
      if (fid === "booking") return "ठीक है, रूम एन्क्वायरी कैंसल कर दी गई है। मुख्य आपकी और किस तरह मदद कर सकती हूँ?";
      if (fid === "order") return "ठीक है, ऑर्डर कैंसल कर दिया (कार्ट खाली)। और क्या मदद करूँ?";
      if (fid === "lead") return "ठीक है, यह एन्क्वायरी कैंसल कर दी गई है। और क्या मदद करूँ?";
      return "ठीक है, कैंसल कर दिया। और क्या मदद करूँ?";
    }
    if (fid === "booking") return "Okay, I've cancelled the room enquiry. How else can I help you?";
    if (fid === "order") return "Okay, order cancelled (cart cleared). What else can I help with?";
    if (fid === "lead") return "Okay, I've cancelled this enquiry. What else can I help with?";
    return "Okay, cancelled. How else can I help?";
  };
  /* kya ye input pending flow ke step ka jawab hai, ya naya intent? */
  const STEP_PLAUSIBLE = {
    "booking:room": (raw2, q2) => raw2.startsWith("ROOM:") || !!findRoom(q2),
    "booking:when": (raw2, q2) => /(\d{1,2}\s*(log|guests?|people|persons?|members?|व्यक्ति|जन|लोग|बंदे))|(aaj|kal|parso|today|tomorrow|आज|कल|परसों|\d{1,2}[\/\-]\d{1,2})/i.test(q2),
    "booking:contact": (raw2, q2) => /\d{7,}/.test(q2) || (!detect(raw2) && !findDish(q2).length && raw2.trim().length <= 60),
    "booking:nameOnly": () => !detect2strong(),
    "booking:phoneOnly": (raw2) => /\d{7,}/.test(raw2),
    "lead:name": (raw2, q2) => !detect(raw2) && !findDish(q2).length && q2.length <= 40,
    "lead:phone": (raw2) => /\d{7,}/.test(raw2),
  };
  function detect2strong() { return !!strongNow(); }
  function strongNow() {
    let d = detect(lastRaw || "");
    const dishy = findDish(norm(lastRaw || "")).length || findTab(norm(lastRaw || ""));
    if (!d && !dishy) return null;
    if (flow) {
      if (flow.id === "booking" && ["booking", "vacancy", "rooms", "roomprice", "occupancy", "checkin"].includes(d)) d = null;
      if (flow.id === "order" && ["order", "menu", "best"].includes(d)) d = null;
      if (flow.id === "lead" && ["booking", "vacancy", "rooms", "roomprice"].includes(d)) d = null;
      if (flow.id === "recommend" && ["menu", "best"].includes(d)) d = null;
    }
    return d || (dishy ? "menu" : null);
  }
  let lastRaw = "";
  /* naya intent mila → purana flow park karo, jawab do, resume chip do */
  function parkAndAnswer(raw, display) {
    const fid = flow ? flow.id : "lead";
    parked = flow; flow = null;
    pendingNote = lang === "hi"
      ? "\n\n(आपकी " + (fid === "order" ? "ऑर्डर" : fid === "booking" ? "रूम एन्क्वायरी" : "एन्क्वायरी") + " pending है — जारी रखने के लिए \"continue\" लिखिए या chip दबाइए।)"
      : "\n\n(Your " + (fid === "order" ? "order" : fid === "booking" ? "room enquiry" : "enquiry") + " is pending — type \"continue\" or tap the chip to resume.)";
    return handle(raw, display, true);
  }
  let topic = "", topicType = "general";

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function addMsg(who, text, acts) {
    const d = document.createElement("div");
    d.className = "agent-msg " + who;
    d.innerHTML = `<p>${esc(text).replace(/\n/g, "<br>")}</p>` +
      (acts ? `<div class="agent-acts">${acts.map((a, i) =>
        `<a class="${a.wa ? "a-wa" : "a-call"}" href="${a.href}" ${a.wa ? 'target="_blank" rel="noopener"' : ""}>${esc(a.label)}</a>`).join("")}</div>` : "");
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function typing(on) {
    document.getElementById("agent-status").textContent = on ? t("typing") : t("role");
  }
  function bot(text, acts, delay) {
    if (pendingNote) { text = text + pendingNote; pendingNote = null; }
    cartMsgLive = false;   /* naya bot message -> agla cart update naya bubble lega */
    typing(true);
    setTimeout(() => { typing(false); addMsg("bot", text, acts); }, delay || 420);
  }
  let chipsTouched = false;
  function setChips(list) {
    chipsTouched = true;
    if (parked && list && list.length && !list.some((c) => c.send === "RESUME")) {
      list = list.concat([{ label: lang === "hi" ? "🛏 pending एन्क्वायरी जारी रखें" : "🛏 Resume pending enquiry", send: "RESUME" }]);
    }
    chipsRow.innerHTML = "";
    (list || []).forEach((c) => {
      if (c.step) {
        /* v28 owner-sketch design: ek pill ke andar − naam + ; ✕ alag round button */
        const g = document.createElement("div");
        g.className = "agent-step";
        const mk = (sym, send, aria) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "st-btn"; b.textContent = sym;
          b.setAttribute("aria-label", aria);
          b.onclick = () => { chipsRow.innerHTML = ""; handle(send, "", true); };
          return b;
        };
        const nmEl = document.createElement("span");
        nmEl.className = "st-name";
        nmEl.textContent = c.step.name + (c.step.qty > 1 ? " ×" + c.step.qty : "");
        g.appendChild(mk("−", "DEC:" + c.step.i, (lang === "hi" ? "मात्रा घटाएँ: " : "Decrease: ") + c.step.name));
        g.appendChild(nmEl);
        g.appendChild(mk("+", "INC:" + c.step.i, (lang === "hi" ? "मात्रा बढ़ाएँ: " : "Increase: ") + c.step.name));
        chipsRow.appendChild(g);
        const x = document.createElement("button");
        x.type = "button"; x.className = "agent-x"; x.textContent = "✕";
        x.setAttribute("aria-label", (lang === "hi" ? "हटाएँ: " : "Remove: ") + c.step.name);
        x.onclick = () => { chipsRow.innerHTML = ""; handle("REM:" + c.step.i, "", true); };
        chipsRow.appendChild(x);
        return;
      }
      const b = document.createElement("button");
      b.type = "button"; b.textContent = c.label;
      b.onclick = () => {
        if (c.href) { if (c.wa) window.open(c.href, "_blank"); else window.location.href = c.href; return; }
        chipsRow.innerHTML = ""; handle(c.send || c.label, c.label, NO_ECHO.test(c.send || ""));
      };
      chipsRow.appendChild(b);
    });
  }
  /* quantity/remove ops ka user echo mat dikhao — in-place cart bubble hi feedback hai */
  const NO_ECHO = /^(INC|DEC|REM):/;
  /* agar kisi turn ne chips set hi nahi kiye, to context ke hisaab se laga do:
     flow ke beech default chips kabhi nahi, typing-steps par khali. */
  function chipsSafety() {
    if (chipsTouched || !opened) return;
    if (flow && flow.id === "order") {
      setChips((draft.cart || []).length ? cartChips() : catChips().concat([doneChip()]));
    } else if (!flow) {
      defaultChips();
    }
  }
  const defaultChips = () => {
    if (flow) return;   /* order/booking flow ke beech chips reset nahi hone chahiye */
    setChips(t("chips").map((c) => ({ label: c })).concat([{ label: t("leadChip"), send: "LEAD:start" }]));
  };

  function openPanel() {
    panel.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    if (!opened) {
      opened = true;
      addMsg("bot", t("greeting"));
      defaultChips();
    }
    setTimeout(() => input.focus(), 250);
  }
  fab.onclick = () => (panel.hidden ? openPanel() : (panel.hidden = true, fab.setAttribute("aria-expanded", "false")));
  document.getElementById("agent-close").onclick = () => { panel.hidden = true; fab.setAttribute("aria-expanded", "false"); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) panel.hidden = true; });

  /* ---------- flows ---------- */
  function startLead() {
    flow = { id: "lead", step: "name", ts: Date.now() };
    draft = { type: topicType || "general", note: topic };
    bot(t("leadName"));
  }
  async function finishLead() {
    const s = draft;
    const summary =
      `👤 Name: ${s.name}\n📞 Mobile: ${s.phone}\n📋 Topic: ${s.note || topic || "General enquiry"}`;
    const waMsg = `Namaste! 🙏 Website enquiry (Maya Sahayak bot se) — Shri Maha Maya Hotel, Pallu\n${summary}`;
    bot((lang === "hi" ? "Bas ek tap aur! 👇 WhatsApp message tayyar hai — bhej dijiye, hotel ko turant mil jayega:\n" : "One tap to go! 👇 Your WhatsApp message is ready — send it and the hotel gets it instantly:\n") + summary, actions(waMsg));
    flow = null; draft = {};
    saveEnquiry({ name: s.name, phone: s.phone, type: s.type || "general", lang, source: "website-agent", details: summary })
      .then((res) => { if (res.mode === "saved") bot(lang === "hi" ? "✅ Dashboard me bhi save ho gaya." : "✅ Also saved to the hotel dashboard."); });
    setTimeout(defaultChips, 800);
  }
  const recChips = () => [
    { label: lang === "hi" ? "पनीर आइटम" : "Paneer items", send: "REC:paneer" },
    { label: lang === "hi" ? "मसाली आइटम" : "Masala items", send: "REC:masala" },
    { label: lang === "hi" ? "दोनों के बेस्ट" : "Best of both", send: "REC:both" },
  ];
  function startRecommend() {
    flow = { id: "recommend", step: "pref", ts: Date.now() };
    bot(t("recAsk"));
    setChips(recChips());
  }
  function startBooking() {
    flow = { id: "booking", step: "room", ts: Date.now() }; draft = { type: "room" };
    bot(t("bkRoom"));
    setChips(KB.rooms.map((r) => ({
      label: `${lang === "hi" ? r.nameHi : r.name} · ₹${r.price.toLocaleString("en-IN")}`, send: "ROOM:" + r.id,
    })));
  }
  const WORD_NUM = { ek:1, one:1, do:2, two:2, teen:3, three:3, char:4, chaar:4, four:4, paanch:5, panch:5, five:5, chhe:6, chhah:6, six:6, saat:7, sat:7, seven:7, aath:8, eight:8, nau:9, nine:9, das:10, ten:10 };
  function allItems() {
    const out = [];
    Object.keys(MENU).forEach((k) => catItems(k).forEach((it, i) => out.push({ it, cat: k, idx: i })));
    return out;
  }
  const catOfIt = () => { const m = new Map(); allItems().forEach((x) => m.set(x.it, x.cat)); return m; };
  let CATMAP = null;
  function halfPriceOf(it) {
    if (!CATMAP) CATMAP = catOfIt();
    const ex = (MENU[CATMAP.get(it)] || {}).halfExtra;
    if (!ex) return null;
    return Math.round(Number(String(it.price).replace(/\D/g, "")) / 2) + ex;
  }
  const HALF_RE = /^(half|hf|adh|adha|aadha|हाफ|आधा|1\/2)$/;
  function parseOrderText(raw) {
    const toks = norm(raw).split(/\s+/).filter(Boolean);
    const clean = (t) => t.replace(/[^a-z0-9\u0900-\u097F]/g, "");
    const seqAt = (nt, i) => {
      for (let k = 0; k < nt.length; k++) {
        const w = clean(toks[i + k]);
        if (!(w === nt[k] || fuzzy(w, nt[k]))) return false;
      }
      return true;
    };
    const findSpan = (nts) => {
      for (const nt of nts) for (let i = 0; i + nt.length <= toks.length; i++) if (seqAt(nt, i)) return { s: i, e: i + nt.length - 1 };
      return null;
    };
    const nameToks = (it) => [norm(it.name.en), norm(it.name.hi)].map((n) => n.split(" ").filter((w) => w.length > 1));
    const items = allItems().map((x) => x.it);
    const found = [];
    for (const it of items) {                       // pass 1: poora naam
      const span = findSpan(nameToks(it));
      if (span) found.push({ it, span });
    }
    const overlaps = (a, b) => a.s <= b.e && b.s <= a.e;
    const groups = {};                              // pass 2: aakhiri token (jaise "lassi"), sirf agar unique ho
    for (const it of items) {
      if (found.some((f) => f.it === it)) continue;
      for (const nt0 of nameToks(it)) {
        if (nt0.length < 2) continue;
        const span = findSpan([nt0.slice(1)]);
        if (!span || found.some((f) => overlaps(f.span, span))) continue;
        const key = span.s + "-" + span.e;
        (groups[key] = groups[key] || []).push({ it, span });
        break;
      }
    }
    Object.values(groups).forEach((g) => { if (g.length === 1) found.push({ it: g[0].it, span: g[0].span }); });
    const kept = found.filter((f) => !found.some((o) => o !== f && o.span.s <= f.span.s && o.span.e >= f.span.e && (o.span.e - o.span.s) > (f.span.e - f.span.s)));
    const readNum = (t) => {
      if (!t) return null;
      const r = t.replace(/,/g, "");
      const c = clean(t);
      if (/^\d{1,2}$/.test(c)) return Number(c) || null;
      return WORD_NUM[c] || null;
    };
    return kept.map((f) => {
      const a1 = toks[f.span.e + 1], a2 = toks[f.span.e + 2], b1 = toks[f.span.s - 1];
      const isH = (t) => t && HALF_RE.test(String(t).toLowerCase().trim());
      let half = false, n = null;
      if (isH(a1)) { half = true; n = readNum(a2); if (n === null) n = readNum(b1); }
      else {
        n = readNum(a1);
        if (isH(a2)) half = true;
        if (n === null) { n = readNum(b1); if (isH(b1)) half = true; }
      }
      if (isH(b1) && half === false && n !== null && readNum(b1) === n) half = true;
      return { it: f.it, qty: n !== null ? Math.min(Math.max(n, 1), 99) : 1, explicit: n !== null, half };
    });
  }
  const isPhone = (s) => /^[6-9]\d{9}$/.test(String(s).replace(/\D/g, "").slice(-10));
  const cartTotal = () => (draft.cart || []).reduce((s, c) => s + c.price * c.qty, 0);
  const cartLines = (lng) => (draft.cart || []).map((c) =>
    `• ${lng === "hi" ? c.hi : c.en}${c.half ? (lng === "hi" ? " (हाफ)" : " (half)") : ""} × ${c.qty} — ₹${(c.price * c.qty).toLocaleString("en-IN")}`).join("\n");
  const popularChips = () => allItems().filter((x) => x.it.hit).slice(0, 8)
    .map((x) => ({ label: `${lang === "hi" ? x.it.name.hi : x.it.name.en} ${rupees(x.it.price)}`, send: `ADD:${x.cat}:${x.idx}` }));
  const doneChip = () => ({ label: lang === "hi" ? "✅ बस, ऑर्डर भेजें" : "✅ Send order", send: "ORD:done" });
  const catChips = () => Object.keys(MENU).map((k) => ({
    label: lang === "hi" ? (MENU[k].title.hi || MENU[k].title.en) : MENU[k].title.en, send: "CAT:" + k,
  }));
  const itemChips = (key) => catItems(key).map((d, i) => ({
    label: `${lang === "hi" ? d.name.hi : d.name.en} · ${rupees(d.price)}`, send: `OPT:${key}:${i}`,
  })).concat([{ label: lang === "hi" ? "← श्रेणियाँ" : "← Categories", send: "CAT:list" }, doneChip()]);
  const cartChips = () => {
    const out = [];
    (draft.cart || []).forEach((c, i) => {
      const nm = `${lang === "hi" ? c.hi : c.en}${c.half ? (lang === "hi" ? " (हाफ)" : " (half)") : ""}`;
      out.push({ step: { i, name: nm, qty: c.qty || 1 } });
    });
    return out.concat([{ label: lang === "hi" ? "➕ और जोड़ें" : "➕ Add more", send: "CAT:list" }, doneChip()]);
  };
  function askAdd(first) {
    bot(first
      ? (lang === "hi" ? "पैक/पार्सल बिल्कुल हो जाएगा! 😊 (होम डिलीवरी नहीं।) पहले नीचे श्रेणी चुनिए — टैप करते ही आइटम बटन के रूप में आ जाएँगे। चाहें तो लिख दीजिए — जैसे \"2 थाली, 1 कड़ाही पनीर हाफ\"। पनीर व मसाला फुल/हाफ मिलते हैं।"
        : "Yes, we'll pack it for you! 😊 (No home delivery.) First pick a category below — tapping it shows its items as buttons. Just write if you prefer — e.g. \"2 thali, 1 kadhai paneer half\". Paneer & masala come in full/half.")
      : (lang === "hi" ? "और क्या चाहिए? श्रेणी चुनिए या लिखिए — हो जाए तो \"बस\" लिखिए:" : "What else? Pick a category or type — write \"done\" when finished:"));
    setChips(catChips().concat([doneChip()]));
  }
  let cartMsgEl = null, cartMsgLive = false;
  function showCartBubble(prefix) {
    const html = (prefix ? prefix + "\n" : "") + cartLines(lang) +
      `\n💰 ${t("ordTotal")}: ₹${cartTotal().toLocaleString("en-IN")}` +
      (lang === "hi" ? "\n(+ / − से quantity बदलिए, ✕ से हटाइए)" : "\n(Use + / − to change quantity, ✕ to remove)");
    if (cartMsgLive && cartMsgEl) {
      cartMsgEl.innerHTML = `<p>${esc(html).replace(/\n/g, "<br>")}</p>`;
      msgs.scrollTop = msgs.scrollHeight;
    } else {
      cartMsgEl = addMsg("bot", html);
      cartMsgLive = true;
    }
    setChips(cartChips());
  }
  function showCartEmpty(text) {
    if (cartMsgLive && cartMsgEl) cartMsgEl.innerHTML = `<p>${esc(text).replace(/\n/g, "<br>")}</p>`;
    else { cartMsgEl = addMsg("bot", text); cartMsgLive = true; }
    setChips(catChips().concat([doneChip()]));
  }
  function addToCart(list) {
    const found = { explicitQty: list.some((f) => f.explicit) };
    list.forEach(({ it, qty, half }) => {
      const full = Number(String(it.price).replace(/\D/g, "")) || 0;
      const price = half ? (halfPriceOf(it) || full) : full;
      const ex = (draft.cart || []).find((c) => c.en === it.name.en && !!c.half === !!half);
      if (ex) { if (found.explicitQty) ex.qty = qty; else ex.qty += qty; }
      else draft.cart.push({ en: it.name.en, hi: it.name.hi, price, qty, half: !!half });
    });
    showCartBubble(lang === "hi" ? "जोड़ दिया ✅" : "Added ✅");
  }
  function contactStep() {
    flow.step = "contact";
    bot(lang === "hi"
      ? `बढ़िया! कुल: ₹${cartTotal().toLocaleString("en-IN")}। अब नाम और मोबाइल नंबर एक साथ लिख दीजिए — जैसे \"रमेश 9876543210\":`
      : `Great! Total: ₹${cartTotal().toLocaleString("en-IN")}. Now write your name and mobile together — e.g. "Ramesh 9876543210":`);
    setChips(null);
  }
  function startOrder() {
    flow = { id: "order", step: "add", ts: Date.now() };
    draft = { type: "food", cart: [] };
    cartMsgEl = null; cartMsgLive = false;
    askAdd(true);
  }
  async function finishOrder() {
    const s = draft;
    const summary = `👤 Name: ${s.name}\n📞 Mobile: ${s.phone}\n🍽 Order:\n${cartLines("en")}\n💰 Total: ₹${cartTotal().toLocaleString("en-IN")}\n📦 Parcel/takeaway (no home delivery)`;
    const waMsg = `Namaste! 🙏 Food order (Maya Sahayak bot se) — Shri Maha Maya Restaurant, Pallu\n${summary}`;
    bot((lang === "hi" ? "Order tayyar! 👇 WhatsApp message bhej dijiye — restaurant ko turant mil jayega:\n" : "Order ready! 👇 Send this WhatsApp message — the restaurant gets it instantly:\n") + summary, actions(waMsg));
    flow = null; draft = {}; cartMsgEl = null; cartMsgLive = false;
    saveEnquiry({ name: s.name, phone: s.phone, type: "food", lang, source: "website-agent", details: summary })
      .then((res) => { if (res.mode === "saved") bot(lang === "hi" ? "✅ Dashboard me bhi save ho gaya." : "✅ Also saved to the hotel dashboard."); });
    setTimeout(defaultChips, 800);
  }

  function finishBooking() {
    const s = draft;
    const summary = `👤 Name: ${s.name}\n📞 Mobile: ${s.phone}\n🛏 Room: ${s.roomName || "-"}\n📅 Dates: ${s.dates || "-"}\n Guests: ${s.guests || "-"}`;
    const wa = `Namaste! 🙏 Room booking request (Maya Sahayak bot se) — Shri Maha Maya Hotel, Pallu\n${summary}`;
    bot((lang === "hi" ? "Booking request tayyar! 👇 WhatsApp message bhej dijiye — front desk turant confirm karega:\n" : "Booking request ready! 👇 Send this WhatsApp message — the front desk will confirm quickly:\n") + summary, actions(wa));
    flow = null; draft = {};
    setTimeout(defaultChips, 800);
    saveEnquiry({ name: s.name, phone: s.phone, type: "room", lang, source: "website-agent", details: summary })
      .then((res) => { if (res.mode === "saved") bot(lang === "hi" ? "✅ Dashboard me bhi save ho gaya." : "✅ Also saved to the hotel dashboard."); });
  }

  /* ---------- master handler ---------- */
  function handle(raw, display, noEcho) {
    const q = norm(raw);
    lastRaw = raw;
    chipsTouched = false;
    setTimeout(chipsSafety, 0);   /* turn ke end me chips galat/stale na rahein */
    if (!noEcho) addMsg("user", display || raw);
    if (!raw || !String(raw).trim()) {
      bot(lang === "hi" ? "कुछ लिखिए ना 😊 — जैसे \"room rate\", \"menu\" या \"timing\"।" : "Please type something 😊 — like \"room rate\", \"menu\" or \"timing\".");
      return;
    }
    /* v30 TTL: adhoora flow 10 min baad khud khatam */
    if (flow && flow.ts && Date.now() - flow.ts > FLOW_TTL) { flow = null; }
    if (parked && parked.ts && Date.now() - parked.ts > FLOW_TTL) { parked = null; }
    if (flow) flow.ts = Date.now();
    /* v30 cancel: kahin bhi, kabhi bhi (flow ya parked) */
    if (!flow && parked && CANCEL_RE.test(q)) {
      const fid = parked.id; parked = null;
      bot(cancelMsg(fid));
      defaultChips();
      return;
    }
    if (flow && CANCEL_RE.test(q)) {
      const fid = flow.id;
      flow = null;
      if (fid === "order") { draft = {}; cartMsgEl = null; cartMsgLive = false; }
      if (fid === "booking") { draft = {}; }
      bot(cancelMsg(fid));
      defaultChips();
      return;
    }
    /* v30 resume parked flow */
    if (!flow && parked && (raw === "RESUME" || /^\s*(continue|continue karo|jaari|haan continue|आगे|जारी)/i.test(q))) {
      flow = parked; parked = null;
      if (flow.id === "booking") bot(flow.step === "room" ? t("bkRoom") : flow.step === "when" ? t("bkWhen") : t("bkContact"));
      else if (flow.id === "order") { showCartBubble(lang === "hi" ? "कार्ट:" : "Cart:"); setChips(cartChips()); }
      else if (flow.id === "lead") bot(flow.step === "name" ? t("leadName") : t("leadPhone"));
      else bot(t("recAsk"));
      return;
    }

    /* flow steps first */
    if (flow && flow.id === "lead") {
      if (flow.step === "name") {
        if (strongNow() && !STEP_PLAUSIBLE["lead:name"](raw, q)) return parkAndAnswer(raw, display);
        draft.name = raw; flow.step = "phone"; bot(t("leadPhone")); setChips(null); return; }
      if (flow.step === "phone") {
        if (!isPhone(raw) && strongNow()) return parkAndAnswer(raw, display);
        if (!isPhone(raw)) { bot(lang === "hi" ? "कृपया सही 10 अंकों का मोबाइल नंबर लिखिए।" : "Please write a valid 10-digit mobile number."); setChips(null); return; }
        draft.phone = raw.replace(/\D/g, "").slice(-10); finishLead(); return;
      }
    }
    if (flow && flow.id === "recommend") {
      let which = null;
      if (raw === "REC:paneer" || /paneer|पनीर/.test(raw)) which = "paneer";
      else if (raw === "REC:masala" || /masala|मसाला/.test(raw)) which = "masala";
      else if (raw === "REC:both" || /both|dono|दोनों|all|सब/.test(raw)) which = "both";
      if (flow.step === "pref") {
        const isCode = raw === "REC:paneer" || raw === "REC:masala" || raw === "REC:both";
        const shortCat = /^(paneer|masala|both|dono|donon|all|sab|सब|दोनों|पनीर|मसाला)(\s*(items?|वाले?|इस?))?$/i.test(raw.trim());
        if (which && !isCode && !shortCat) {
          // "kadai paneer h kya" jaisa dish-sawaal → category nahi, item ka jawab do
          flow = null; return handle(raw, display, true);
        }
        if (!which) {
          const other = detect(raw);
          if (other && other !== "best") { flow = null; return handle(raw, display, true); }
          if (findDish(q).length || findTab(q)) { flow = null; return handle(raw, display, true); }
          bot(t("recAsk")); setChips(recChips()); return;
        }
        flow.step = "full";
        bot(recHits(which));
        if (which !== "both") {
          setTimeout(() => {
            const shownKey = which === "paneer" ? "tab-paneer" : "tab-masala";
            const others = Object.keys(MENU).filter((k) => k !== shownKey).slice(0, 4)
              .map((k) => (lang === "hi" ? MENU[k].title.hi : MENU[k].title.en));
            bot(catFull(shownKey) +
              (lang === "hi" ? `\nऔर श्रेणियाँ: ${others.join(", ")}… "पूरा मेनू देखें" दबाइए।` : `\nOther categories: ${others.join(", ")}… tap "See complete menu".`));
          }, 700);
        }
        setChips([
          { label: lang === "hi" ? "पूरा मेनू देखें" : "See complete menu", send: "REC:full" },
          { label: lang === "hi" ? "ऑर्डर करें" : "Order now", send: "REC:order" },
        ]);
        return;
      }
      if (flow.step === "full") {
        if (raw === "REC:order" || /order|ऑर्डर/.test(raw)) { flow = null; startOrder(); return; }
        if (raw === "REC:full" || /full menu|complete menu|poora|पूरा मेनू|सारा मेनू/.test(raw)) {
          bot(fullMenuMessage()); flow = null; setTimeout(defaultChips, 600); return;
        }
        const o2 = detect(raw);
        if (o2 === "best") { startRecommend(); return; }
        if (o2) { flow = null; return handle(raw, display, true); }
        bot(lang === "hi" ? "😅 Ye samajh nahi aaya। नीचे chips से चुनिए, या 'order' लिखिए — या कोई dish का नाम पूछिए।"
                          : "😅 I didn't catch that. Pick a chip below, type 'order', or ask about any dish.");
        setChips([
          { label: lang === "hi" ? "पूरा मेनू देखें" : "See complete menu", send: "REC:full" },
          { label: lang === "hi" ? "ऑर्डर करें" : "Order now", send: "REC:order" },
        ]);
        return;
      }
    }
    if (flow) {
      if (flow.id === "booking") {
        if (flow.step === "room") {
          let r = raw.startsWith("ROOM:") ? KB.rooms.find((x) => x.id === raw.slice(5)) : findRoom(q);
          if (!r && q) r = null;
          if (!r) {
            if (strongNow()) return parkAndAnswer(raw, display);
            bot(t("bkRoom")); return; }
          draft.roomName = (lang === "hi" ? r.nameHi : r.name) + " (₹" + r.price.toLocaleString("en-IN") + ")";
          flow.step = "when"; bot(t("bkWhen")); return;
        }
        if (flow.step === "when") {
          if (strongNow() && !STEP_PLAUSIBLE["booking:when"](raw, q)) return parkAndAnswer(raw, display);
          const gm = raw.match(/(\d{1,2})\s*(?:log|guests?|people|persons?|members?|व्यक्ति|जन|लोग|बंदे)/i) || raw.match(/[,\s]([1-9])\s*$/);
          draft.guests = gm ? gm[1] : "2";
          draft.dates = (gm ? raw.replace(gm[0], "") : raw).replace(/\s*[,,]\s*/g, " ").replace(/\s{2,}/g, " ").trim() || raw;
          flow.step = "contact"; bot(t("bkContact")); return;
        }
        if (flow.step === "contact") {
          if (strongNow() && !STEP_PLAUSIBLE["booking:contact"](raw, q)) return parkAndAnswer(raw, display);
          const digits = raw.replace(/\D/g, "");
          const ph = digits.slice(-10);
          const okP = digits.length >= 10 && /^[6-9]\d{9}$/.test(ph);
          let nm = raw.replace(/\+?\d[\d\s\-()]{7,}/g, " ").replace(/\s{2,}/g, " ").trim().replace(/^[,\-\s]+|[,\-\s]+$/g, "");
          if (okP && nm.length >= 2) { draft.phone = ph; draft.name = nm; finishBooking(); return; }
          if (okP) { draft.phone = ph; flow.step = "nameOnly"; bot(lang === "hi" ? "नाम भी लिख दीजिए:" : "Your name too, please:"); return; }
          if (nm.length >= 2) { draft.name = nm; flow.step = "phoneOnly"; bot(lang === "hi" ? "कृपया सही 10 अंकों का मोबाइल नंबर लिखिए।" : "Please write a valid 10-digit mobile number."); return; }
          bot(t("bkContact")); return;
        }
        if (flow.step === "nameOnly") {
          if (strongNow()) return parkAndAnswer(raw, display);
          draft.name = raw.trim(); finishBooking(); return; }
        if (flow.step === "phoneOnly") {
          if (!isPhone(raw) && strongNow()) return parkAndAnswer(raw, display);
          if (!isPhone(raw)) { bot(lang === "hi" ? "कृपया सही 10 अंकों का मोबाइल नंबर लिखिए।" : "Please write a valid 10-digit mobile number."); return; }
          draft.phone = raw.replace(/\D/g, "").slice(-10); finishBooking(); return;
        }
      }
      if (flow.id === "order") {
        if (flow.step === "add") {
          if (raw === "ORD:done" || /done|ho gaya|हो गया|complete|cart|कार्ट|send order|भेज/.test(raw) || /^bas$|^बस$/.test(raw)) {
            if (!(draft.cart || []).length) { bot(t("ordEmpty")); askAdd(true); return; }
            contactStep(); return;
          }
          if (raw === "CAT:list") { bot(t("ordCat")); setChips(catChips().concat([doneChip()])); return; }
          if (raw.startsWith("CAT:")) {
            const k = raw.slice(4);
            if (MENU[k]) {
              bot((lang === "hi" ? MENU[k].title.hi : MENU[k].title.en) +
                (lang === "hi" ? " — आइटम बटन पर टैप करके कार्ट में डालिए:" : " — tap an item button to add it to your cart:"));
              setChips(itemChips(k)); return;
            }
          }
          if (raw.startsWith("OPT:")) {
            const p = raw.split(":");
            const it = catItems(p[1]) ? catItems(p[1])[Number(p[2])] : null;
            if (it) {
              const hp = halfPriceOf(it);
              const full = Number(String(it.price).replace(/\D/g, "")) || 0;
              const nm = lang === "hi" ? it.name.hi : it.name.en;
              bot(`${nm} — ` + (hp
                ? (lang === "hi" ? `Full ₹${full} / Half ₹${hp}। चुनिए:` : `Full ₹${full} / Half ₹${hp}. Pick one:`)
                : (lang === "hi" ? `₹${full}। कार्ट में डालें?` : `₹${full}. Add to cart?`)));
              const ch = [{ label: `➕ Full ₹${full}`, send: `ADDH:${p[1]}:${p[2]}:full` }];
              if (hp) ch.push({ label: `➕ Half ₹${hp}`, send: `ADDH:${p[1]}:${p[2]}:half` });
              ch.push({ label: lang === "hi" ? "← आइटम" : "← Items", send: "CAT:" + p[1] });
              setChips(ch); return;
            }
          }
          if (raw.startsWith("ADDH:")) {
            const p = raw.split(":");
            const it = catItems(p[1]) ? catItems(p[1])[Number(p[2])] : null;
            if (it) addToCart([{ it, qty: 1, half: p[3] === "half" }]);
            return;
          }
          if (raw.startsWith("INC:") || raw.startsWith("DEC:")) {
            const i = Number(raw.slice(4));
            const c = (draft.cart || [])[i];
            if (c) {
              c.qty = raw.startsWith("INC:") ? Math.min(20, c.qty + 1) : c.qty - 1;
              if (c.qty <= 0) draft.cart.splice(i, 1);
              if ((draft.cart || []).length) showCartBubble(lang === "hi" ? "कार्ट:" : "Cart:");
              else showCartEmpty(lang === "hi" ? "कार्ट खाली है — श्रेणी चुनिए:" : "Cart is empty — pick a category:");
            }
            return;
          }
          if (raw.startsWith("REM:")) {
            const i = Number(raw.slice(4));
            if ((draft.cart || [])[i]) {
              const c = draft.cart.splice(i, 1)[0];
              if ((draft.cart || []).length) showCartBubble((lang === "hi" ? "हटा दिया ✕ " : "Removed ✕ ") + (lang === "hi" ? c.hi : c.en));
              else showCartEmpty((lang === "hi" ? "हटा दिया ✕ " : "Removed ✕ ") + (lang === "hi" ? c.hi : c.en) +
                (lang === "hi" ? "\nकार्ट खाली है — श्रेणी चुनिए:" : "\nCart is empty — pick a category:"));
            }
            return;
          }
          const tkAdd = raw.includes(":") ? null : findTab(q);
          if (tkAdd) {
            bot(tabAnswer(tkAdd) + (lang === "hi" ? "\nनीचे बटन से जोड़िए, या नाम लिखिए:" : "\nAdd via the buttons below, or type a name:"));
            setChips(itemChips(tkAdd)); return;
          }
          if (raw.startsWith("ADD:") || raw.startsWith("ITEM:")) {
            const p = raw.split(":");
            const it = catItems(p[1])[Number(p[2])];
            if (it) addToCart([{ it, qty: 1 }]);
            return;
          }
          const found = parseOrderText(raw);
          if (found.length) { addToCart(found); return; }
          const oe = detect(raw);
          if (oe && oe !== "order" && oe !== "menu") { flow = null; return handle(raw, display, true); }
          bot(lang === "hi" ? "समझा नहीं 🙏 — श्रेणी चुनिए या व्यंजन का नाम लिखिए (जैसे \"2 थाली\"):" : "Didn't catch 🙏 — pick a category or write the dish name (e.g. \"2 thali\"):");
          setChips(catChips().concat([doneChip()]));
          return;
        }
        if (flow.step === "contact") {
          const digits = (raw.match(/\d{10}/) || [null])[0];
          if (!digits || !isPhone(digits)) { bot(lang === "hi" ? "कृपया नाम के साथ 10 अंकों का सही मोबाइल नंबर लिखिए:" : "Please write your name with a valid 10-digit mobile number:"); setChips(null); return; }
          draft.phone = digits;
          const name = raw.replace(digits, "").replace(/[,.\-+]/g, " ").replace(/\s+/g, " ").trim();
          if (name.length < 2) { flow.step = "nameOnly"; bot(lang === "hi" ? "नाम भी लिख दीजिए:" : "Your name too, please:"); setChips(null); return; }
          draft.name = name; finishOrder(); return;
        }
        if (flow.step === "nameOnly") { draft.name = raw; finishOrder(); return; }
      }
    }

    /* chip shortcuts */
    if (raw === "RESUME" && parked) { const f = parked; parked = null; flow = f;
      if (f.id === "booking") bot(f.step === "room" ? t("bkRoom") : f.step === "when" ? t("bkWhen") : t("bkContact"));
      else if (f.id === "order") { showCartBubble(lang === "hi" ? "कार्ट:" : "Cart:"); setChips(cartChips()); }
      else if (f.id === "lead") bot(f.step === "name" ? t("leadName") : t("leadPhone"));
      else bot(t("recAsk"));
      return; }
    if (raw === "LEAD:start") { startLead(); return; }
    if (raw === "REC:full") { bot(fullMenuMessage()); defaultChips(); return; }
    if (raw === "REC:order") { startOrder(); return; }
    if (raw.startsWith("ROOM:")) { startBooking(); return; }

    let intent = detect(raw);
    if (intent) fallbackStreak = 0;
    /* v30 follow-up memory: "aur sweet wali?" jaise chhote follow-ups */
    if (lastDish) {
      let fu = q.match(/^(?:aur|or|और|then|phir|fir)\s+(.+?)\??$/);
      let tokens = fu ? fu[1] : (/^(sweet|meethi|मीठी|plain|saada|masala|special|namkeen|गुड़|नमकीन)\s*(wali|wala|one)?\??$/.test(q) ? q : null);
      if (tokens) {
        tokens = norm(String(tokens).replace(/\s*(wali|wali|wali\?|one)\??$/, "").trim());
        if (!tokens) { bot(tabAnswer(lastDish.tab)); return; }
        const pool = (MENU[lastDish.tab].featured || []).concat(MENU[lastDish.tab].list || []);
        const hit = pool.find((it) => { const e = norm(it.name.en), h = norm(it.name.hi);
          return (tokens.length > 2 && (e.includes(tokens) || tokens.includes(e))) || (h && h.includes(tokens)); })
          || pool.find((it) => norm(it.name.en).split(" ").some((w) => w.length > 3 && tokens.includes(w)));
        if (hit) { lastDish = { tab: lastDish.tab, item: hit }; bot(menuAnswer([hit])); return; }
      }
    }
    const room = findRoom(q);
    const dishes = findDish(q);
    if (dishes.length && intent === "roomprice") intent = "menu"; // "kadai paneer ka rate" → dish ka rate, room ka nahi
    topic = raw;
    topicType = ["rooms", "roomprice", "booking", "checkin", "occupancy"].includes(intent) ? "room"
      : ["menu", "best", "order"].includes(intent) ? "food"
      : intent === "complaint" ? "complaint" : "general";

    switch (intent) {
      case "greeting": bot(t("greeting")); defaultChips(); return;
      case "thanks": bot(t("thanks")); return;
      case "complaint":
        bot(t("complaint"), actions(raw));
        setChips([{ label: t("leadStaff"), send: "LEAD:start" }]); return;
      case "payment": bot(KB.policies.payment[lang]); return;
      case "policy":
        bot((lang === "hi" ? "एडवांस: " : "Advance: ") + KB.policies.advance[lang] +
            "\n" + (lang === "hi" ? "कैंसलेशन: " : "Cancellation: ") + KB.policies.cancellation[lang]); return;
      case "occupancy":
        bot((lang === "hi" ? "प्रति कमरा मेहमान:\n" : "Guests per room:\n") +
            KB.rooms.map((r) => `• ${lang === "hi" ? r.nameHi : r.name}: ${r.occupancy[lang]}`).join("\n") +
            "\n" + KB.extraBed[lang]); return;
      case "checkin":
        bot((lang === "hi" ? "चेक-इन: " : "Check-in: ") + KB.checkInTime[lang] +
            "\n" + (lang === "hi" ? "चेक-आउट: " : "Check-out: ") + KB.checkOutTime[lang] +
            "\n" + (lang === "hi" ? "चेक-इन पर कोई एक सरकारी फोटो आईडी: " : "One government photo ID at check-in: ") + KB.idProofs.join(", ")); return;
      case "offers":
        if (KB.offers && KB.offers.length) { bot(KB.offers.map((o) => "• " + (lang === "hi" ? o.hi : o.en)).join("\n")); return; }
        bot(lang === "hi" ? "अभी कोई कन्फर्म ऑफर नहीं चल रहा। ग्रुप या स्पेशल रेट के लिए स्टाफ़ से बात कीजिए:" : "No confirmed offer is running right now. For group or special rates please talk to staff:", actions(raw));
        setChips([{ label: t("leadStaff"), send: "LEAD:start" }]); return;
      case "pets": bot(KB.policies.pets[lang]); return;
      case "driver": bot(KB.policies.driverStay[lang], actions(raw)); return;
      case "idproof": bot((lang === "hi" ? "चेक-इन पर कोई एक सरकारी फोटो आईडी: " : "One government photo ID at check-in: ") + KB.idProofs.join(", ")); return;
      case "breakfast": bot(lang === "hi" ? "नहीं, नाश्ता कमरे के किराए में शामिल नहीं — रेस्टोरेंट में सुबह 6:00 बजे से ताज़ा नाश्ता मिलता है।" : "No, breakfast is not included in the room rent — the restaurant serves fresh breakfast from 6:00 AM."); return;
      case "best": startRecommend(); return;
      case "booking": startBooking(); return;
      case "order": {
        const wantsPack = /pack|parcel|takeaway|take away|पैक|पार्सल|टेकअवे/.test(q);
        const asksDel = /delivery|deliver|डिलीवरी|मंगवा/.test(q);
        if (asksDel && !wantsPack) {
          bot(KB.policies.homeDelivery[lang] + (lang === "hi" ? "\nपार्सल ऑर्डर भेजना हो तो बताइए!" : "\nWant to place a parcel order? Just say so!"));
          return;
        }
        if (wantsPack) {
          bot(lang === "hi" ? "हाँ जी, बिल्कुल पैक हो जाएगा! 📦 (होम डिलीवरी नहीं — पार्सल/टेकअवे रेस्टोरेंट से मिलता है।)"
                            : "Yes, absolutely — we'll pack it for you! 📦 (No home delivery; parcel/takeaway from the restaurant.)");
        }
        startOrder(); return;
      }
      case "vacancy": vacancyAnswer(); return;
      case "roomprice": case "rooms":
        if (!room && /(pool|swimming|gym|spa|bar|liquor|casino|स्विमिंग|पूल|जिम|बार|शराब)/.test(q)) {
          bot(lang === "hi"
            ? "यह सुविधा हमारे यहाँ नहीं है / इसकी पक्की जानकारी मेरे पास नहीं है 🙏 — होटल स्टाफ़ से confirm कीजिए (24×7):"
            : "We don't list that facility / I don't have verified info on it 🙏 — please confirm with hotel staff (24×7):",
            actions(raw));
          setChips([{ label: t("leadStaff"), send: "LEAD:start" }]);
          return;
        }
        bot(roomsAnswer(room)); return;
      case "menu": {
        if (/jain|जैन/.test(q)) { bot((lang === "hi" ? KB.policies.pureVegHi : KB.policies.pureVeg) + "\n" + KB.policies.jain[lang]); return; }
        const nq0 = norm(q);
        const exact = dishes.find((d) => {
          const e = norm(d.name.en), hh = norm(d.name.hi);
          return (e.length > 2 && nq0.includes(e)) || (hh.length > 1 && nq0.includes(hh));
        });
        if (exact) { lastDish = { tab: dishTab(exact) || (lastDish && lastDish.tab) || null, item: exact }; bot(menuAnswer(dishes)); return; }
        const tk0 = findTab(q);
        if (tk0) { lastDish = { tab: tk0, item: null }; bot(tabAnswer(tk0)); return; }
        if (dishes.length) lastDish = { tab: dishTab(dishes[0]), item: dishes[0] };
        bot(menuAnswer(dishes.length ? dishes : null)); return;
      }
      case "veg": bot((lang === "hi" ? KB.policies.pureVegHi || KB.policies.pureVeg : KB.policies.pureVeg) + "\n" + KB.policies.jain[lang]); return;
      case "hours": {
        const wK = /kitchen|rasoi|kitchen timing|रसोई|किचन|खाना कब/.test(q);
        const wR = /restaurant|resturant|dining|रेस्टोरेंट|भोजन/.test(q);
        const wD = /front desk|reception|room service|रूम सर्विस|फ्रंट डेस्क|24|hotel|होटल/.test(q);
        if (wK && !wR && !wD) { bot(lang === "hi" ? `किचन (खाना बनने) का समय: ${KB.hours.restaurantHi}।` : `Kitchen hours: ${KB.hours.restaurant}.`); return; }
        if (wR && !wK) { bot(lang === "hi" ? `रेस्टोरेंट खुला रहता है: ${KB.hours.restaurantHi}।` : `The restaurant is open: ${KB.hours.restaurant}.`); return; }
        if (wD && !wR && !wK) { bot(lang === "hi" ? `फ्रंट डेस्क: ${KB.hours.frontDeskHi}। रूम सर्विस: ${KB.hours.roomServiceHi}।` : `Front desk: ${KB.hours.frontDesk}. Room service: ${KB.hours.roomService}.`); return; }
        bot(lang === "hi"
          ? `फ्रंट डेस्क: ${KB.hours.frontDeskHi}। रूम सर्विस: ${KB.hours.roomServiceHi}।\nरेस्टोरेंट/किचन: ${KB.hours.restaurantHi}।`
          : `Front desk: ${KB.hours.frontDesk}. Room service: ${KB.hours.roomService}.\nRestaurant/kitchen: ${KB.hours.restaurant}.`); return;
      }
      case "location":
        bot((lang === "hi" ? KB.contact.addressHi : KB.contact.address) + "\n📍 " + (lang === "hi" ? "नीचे बटन से सटीक पिन खुलेगा:" : "Exact pin via the button below:"),
          [{ label: lang === "hi" ? "गूगल मैप पर देखें" : "Open in Google Maps", href: KB.contact.mapsListing, wa: true },
           { label: lang === "hi" ? "रास्ता (Directions)" : "Directions", href: KB.contact.directions, wa: true }]); return;
      case "amenities": {
        const r0 = findRoom(q);
        if (r0 || /room|rooms|kamra|kamre|कमरा|कमरे/.test(q)) {
          const list = r0 ? [r0] : KB.rooms;
          bot(list.map((r) => `🛏 ${lang === "hi" ? r.nameHi : r.name} (₹${r.price.toLocaleString("en-IN")}/${lang === "hi" ? "रात" : "night"}, ${r.occupancy[lang]}):\n` +
              (lang === "hi" ? r.facilitiesHi : r.facilities).map((f) => "   • " + f).join("\n")).join("\n\n") +
              "\n" + KB.extraBed[lang]);
          return;
        }
        bot((KB.amenities || []).map((a) => "• " + (lang === "hi" ? a.hi : a.en)).join("\n")); return;
      }
      case "review":
        bot((lang === "hi" ? `हमें ${KB.hotel.rating.score}★ रेटिंग मिली है (${KB.hotel.rating.count}+ रिव्यू, ${KB.hotel.rating.source})। आपका अनुभव कैसा रहा? गूगल पर रिव्यू लिखिए:` : `We are rated ${KB.hotel.rating.score}★ (${KB.hotel.rating.count}+ reviews, ${KB.hotel.rating.source}). How was your experience? Review us on Google:`),
          [{ label: lang === "hi" ? "गूगल पर रिव्यू लिखें" : "Write a Google review", href: "https://g.page/r/CQ2AiUx4847ZEBE/review", wa: true }]); return;
      case "contact":
        bot((lang === "hi" ? "हमसे संपर्क कीजिए:" : "Reach us:") + `\n📞 ${KB.contact.phonePrimary}\n📞 ${KB.contact.phoneSecondary}\n📧 ${KB.contact.email}`, actions(raw)); return;
      case "human": {
        const hasEnq = (draft.cart || []).length > 0 || !!draft.roomName || !!draft.name;
        bot((lang === "hi"
          ? "मैं होटल की AI असिस्टेंट हूँ — चैट में लाइव human एजेंट नहीं है। पर स्टाफ़ से तुरंत बात हो सकती है, 24×7:"
          : "I'm the hotel's AI assistant — there is no live human agent in this chat. But you can reach our staff instantly, 24×7:") +
          (hasEnq ? (lang === "hi" ? "\nआपकी चल रही एन्क्वायरी की details WhatsApp message में अपने-आप जुड़ जाएँगी।" : "\nYour ongoing enquiry details will be included in the WhatsApp message automatically.") : ""),
          actions(raw));
        setChips([{ label: lang === "hi" ? "📞 कॉल करें" : "📞 Call now", href: "tel:+91" + KB.contact.phonePrimaryRaw },
                  { label: t("waBtn"), href: waLink(raw), wa: true }]);
        return;
      }
      default:
        { const tkD = findTab(q); if (tkD) { bot(tabAnswer(tkD)); return; } }
        if (dishes.length) { bot(menuAnswer(dishes)); return; }
        if (room) { bot(roomsAnswer(room)); return; }
        const faq = (KB.faq || []).find((f) => q.includes(norm(f.q)) || q.includes(norm(f.qHi)) || norm(f.q).split(" ").some((w) => w.length > 4 && q.includes(w)));
        if (faq) { bot(lang === "hi" ? faq.aHi : faq.a); fallbackStreak = 0; return; }
        fallbackStreak++;
        if (fallbackStreak === 1) {
          bot(t("fallback"), actions(raw));
          setChips([{ label: t("leadStaff"), send: "LEAD:start" }]); return;
        }
        bot(lang === "hi"
          ? "इसकी पक्की जानकारी मेरे पास अभी नहीं है 🙏 — आप होटल स्टाफ़ से confirm कर सकते हैं (24×7)। या नीचे से topic चुनिए:"
          : "I don't have verified information on that 🙏 — hotel staff can confirm it for you (24×7). Or pick a topic below:",
          actions(raw));
        setChips([{ label: lang === "hi" ? "🛏 कमरे और दाम" : "🛏 Rooms & rates", send: "ROOM:start" },
                  { label: lang === "hi" ? "🍽 मेनू" : "🍽 Menu", send: "CAT:list" },
                  { label: t("leadStaff"), send: "LEAD:start" }]);
        return;
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    input.value = "";
    setChips(null);
    handle(v);
  });

  /* language switch live */
  document.addEventListener("smm:lang", (e) => {
    lang = e.detail === "hi" ? "hi" : "en";
    input.placeholder = t("placeholder");
    document.getElementById("agent-status").textContent = t("role");
    fab.setAttribute("aria-label", t("open"));
    const fl = document.getElementById("agent-fab-label");
    if (fl) fl.textContent = t("fabLabel");
    if (opened && !msgs.children.length) addMsg("bot", t("greeting"));
  });

  window.SMM_AGENT = { open: openPanel, handle, version: "30" };
})();
