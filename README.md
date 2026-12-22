# মাস — বাসার টাকা পয়সার হিসাব

পারিবারিক আয়-ব্যয় ট্র্যাকার। **ওয়েবসাইট ঠিকানা একটাই:**
**https://dawah-x.github.io/Month/** — এই লিঙ্ক দিয়েই সব কাজ হবে।

## কীভাবে কাজ করে (আর্কিটেকচার)

```
তোমার ফোনের ব্রাউজার
   │
   ├── https://dawah-x.github.io/Month/   ← ওয়েবসাইটের পেজ (GitHub Pages)
   │        │
   │        └─ পাসওয়ার্ড দিয়ে লগইন করলে ভেতরে ভেতরে কথা হয় ─┐
   │                                                            ▼
   └── Cloudflare Worker API (workers.dev) ──► D1 ডাটাবেস (monthly)
```

- **ফ্রন্টএন্ড (GitHub Pages):** রিপোর রুটের `index.html`, `app.js`, `styles.css` ইত্যাদি।
  তুমি শুধু এই পেজই ব্যবহার করবে — এখান থেকে সরাসরি ঢুকবে, পাসওয়ার্ড স্ক্রিন আসবে।
- **ব্যাকএন্ড (Cloudflare Worker):** `src/index.js` — শুধু API (`/api/*`) সামলায়,
  ডাটাবেস `monthly` (D1)-এ হিসাব জমা থাকে। এই ঠিকানা কোডের ভেতরে `API_BASE`
  হিসেবে দেওয়া আছে (`app.js` ও `login.html`-এ) — তোমাকে এটা ব্যবহার করতে হবে না।
- **পাসওয়ার্ড:** Cloudflare secret `SITE_PASSWORD`। লগইন পেজে পাসওয়ার্ড দিলে
  সার্ভার যাচাই করে একটা টোকেন দেয়, যা ফোনের localStorage-এ থাকে এবং প্রতিটা
  অনুরোধের সাথে পাঠানো হয়। লগআউট বাটনে চাপ দিলে টোকেন মুছে যায়।
  পাসওয়ার্ড বদলালে পুরনো টোকেন অচল হয়ে যায়।

> ⚠️ `SITE_PASSWORD` সেট না করা থাকলে ডিফল্ট পাসওয়ার্ড `family` কাজ করে —
> নিজের পাসওয়ার্ড অবশ্যই সেট করো (Cloudflare → month → Settings →
> Variables and Secrets → Secret, নাম `SITE_PASSWORD`)।

---

## বৈশিষ্ট্য / Features

- 🔒 **পাসওয়ার্ড গেট** — সঠিক পাসওয়ার্ড ছাড়া ডেটা অ্যাক্সেস করা যায় না
- 🌙 **ডার্ক মোড** — উপরের 🌙 বাটনে ডার্ক/লাইট মোড বদলানো যায় (পছন্দ মনে রাখা হয়)
- 📅 **সময়কাল অনুযায়ী হিসাব** — আজ / নির্দিষ্ট এক দিন / পুরো মাস / সব হিসাব;
  লিস্টে প্রতিদিন আলাদা আলাদা গ্রুপে (দিনের মোট আয়, খরচ ও নেটসহ)
- 🗂 **সেকশন ওয়াইজ হিসাব** — আয় ও খরচ আলাদা আলাদা সেকশনে, প্রতিটি সেকশনে একাধিক ক্যাটাগরি
  - **আয়:** বেতন, ব্যবসা, ফ্রিল্যান্স, বোনাস, ভাড়া থেকে আয়, সুদ/বিনিয়োগ, অনুদান/উপহার…
  - **খরচ:** খরচের ১৪টি সেকশন (খাদ্য, বাসা/আবাসন, যাতায়াত, স্বাস্থ্য, শিক্ষা,
    পরিবার/শিশু, পোশাক, বিনোদন, যোগাযোগ, ধর্ম/দান, ঋণ, বিশেষ অনুষ্ঠান, ব্যক্তিগত, অন্যান্য)
- 📊 ড্যাশবোর্ড: hero ব্যালেন্স কার্ড (অ্যানিমেশনসহ), আজকের হিসাব, **সেকশন ওয়াইজ donut চার্ট**,
  আয়ের উৎস, মাসিক ট্রেন্ড (শেষ ৬ মাস), দৈনিক ব্রেকডাউন
- 🎯 **মাসিক বাজেট** — মোট বাজেট + সেকশন অনুযায়ী বাজেট সেট করা যায়; খরচ বাজেট ছাড়ালে সতর্কতা
- ↗ **হিসাব শেয়ার** — নির্বাচিত সময়কালের সামারি WhatsApp ইত্যাদিতে শেয়ার / কপি
- ➕ নতুন এন্ট্রি যোগ (শেষ ব্যবহৃত সেকশন/ক্যাটাগরি মনে রাখে), ✎ এডিট, 🗑 ডিলিট (সুন্দর কনফার্ম মোডাল)
- 🔍 টাইপ/সেকশন দিয়ে ফিল্টার ও সার্চ
- ⬇ CSV এক্সপোর্ট (নির্বাচিত সময়কাল অনুযায়ী)
- 📱 **মোবাইল-ফার্স্ট UI + PWA** — হোম স্ক্রিনে অ্যাপ আকারে ইনস্টল, লং-প্রেস শর্টকাট (যোগ/লিস্ট),
  অফলাইন ক্যাশ, ইন্টারনেট না থাকলে সতর্ক বার

---

## ডিপ্লয় / Deploy

`main`-এ মার্জ/পুশ করলেই দুটো জিনিস অটো-আপডেট হয়:

1. **GitHub Pages** — রুটের ফাইলগুলো https://dawah-x.github.io/Month/ -এ লাইভ হয় (~১ মিনিট)।
2. **Cloudflare Worker** — নতুন API কোড ডিপ্লয় হয় (D1 বাইন্ডিং `DB` → `monthly`,
   id `a45b1ea2-d0a1-4ade-bc02-362daa408520`)।

এককালীন প্রয়োজন (একবার করলেই হবে):
- ✅ Cloudflare secret `SITE_PASSWORD` সেট করা (পাসওয়ার্ড)
- ✅ D1 Console-এ `ALTER TABLE transactions ADD COLUMN section TEXT;` চালানো
- ✅ কোডে `API_BASE` (app.js + login.html) আসল workers.dev ঠিকানায় সেট করা

> বাজেটের `settings` টেবিল Worker প্রথমবার ব্যবহারের সময় নিজেই তৈরি করে নেয় —
> আলাদা SQL চালানোর দরকার নেই (migration 0003 শুধু ডকুমেন্টেশনের জন্য)।

## লোকালে চালানো / Local dev

```bash
npm install
npx wrangler d1 migrations apply monthly --local   # লোকাল DB
```
- API সার্ভার: `npm run dev` → http://localhost:8787 (`.dev.vars`-এ টেস্ট পাসওয়ার্ড)
- ফ্রন্টএন্ড: অন্য টার্মিনালে `python3 -m http.server 8080` → http://localhost:8080
  (টেস্টের জন্য `app.js` ও `login.html`-এ `API_BASE = "http://localhost:8787"` করে নাও;
  CORS localhost:8080 আগেই অনুমোদিত আছে)

---

## প্রজেক্ট স্ট্রাকচার / Structure
```
index.html                  # অ্যাপ UI (GitHub Pages) — hero, period bar, donut, বাজেট, শিট মোডাল
login.html                  # পাসওয়ার্ড লগইন পেজ
app.js                      # ফ্রন্টএন্ড লজিক + ট্যাক্সোনমি + API_BASE + টোকেন + ডার্ক মোড + বাজেট
styles.css                  # light/dark থিম, hero, donut, budget, sheets
manifest.json               # PWA ম্যানিফেস্ট (+ শর্টকাট)
sw.js                       # সার্ভিস ওয়ার্কার (অফলাইন ক্যাশ)
icon*.png / icon.svg        # অ্যাপ আইকন (৳)
src/index.js                # Cloudflare Worker: CORS + টোকেন অথ + API (from/to, settings) + D1
migrations/0001_init.sql    # transactions টেবিল
migrations/0002_add_section.sql
migrations/0003_settings.sql
wrangler.toml               # Worker + D1 কনফিগ (ফ্রন্টএন্ড Pages-এ)
```

## API (সব `/api/*`-এ `Authorization: Bearer <token>` লাগে, লগইন ছাড়া)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | `/api/login` | পাসওয়ার্ড → টোকেন |
| GET    | `/api/me` | টোকেন বৈধ কিনা |
| POST   | `/api/logout` | (ক্লায়েন্ট টোকেন মুছে ফেলে) |
| GET    | `/api/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD&type=&section=` | লিস্ট/ফিল্টার (তারিখ অনুযায়ী) |
| POST   | `/api/transactions` | নতুন এন্ট্রি: `type, amount, section?, category?, note?, txn_date` |
| PUT    | `/api/transactions/:id` | এন্ট্রি আপডেট |
| DELETE | `/api/transactions/:id` | এন্ট্রি মুছুন |
| GET    | `/api/summary?from=&to=` (বা পুরনো `?month=YYYY-MM`) | সামারি + সেকশন/ক্যাটাগরি + দৈনিক ব্রেকডাউন |
| GET    | `/api/trend?months=6` | মাসিক ট্রেন্ড |
| GET/PUT | `/api/settings` | বাজেটসহ অ্যাপ সেটিংস (key-value) |

CORS: শুধু `https://dawah-x.github.io` origin অনুমোদিত।

## মোবাইলে ইনস্টল (PWA)
- **Android (Chrome):** অ্যাপের উপরে "⬇ অ্যাপ নামান" বাটন, অথবা ব্রাউজার মেনু → "Install app";
  ইনস্টলের পর আইকন লং-প্রেস করলে **যোগ করুন / লিস্ট** শর্টকাট
- **iPhone (Safari):** Share ⬆ → "Add to Home Screen"
