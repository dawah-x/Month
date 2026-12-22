# মাস — বাসার টাকা পয়সার হিসাব

Cloudflare **Worker + D1 (SQLite)** দিয়ে তৈরি একটি পারিবারিক আয়-ব্যয় ট্র্যাকার।
প্রতিদিন কত টাকা আয় হয়েছে আর কত খরচ হয়েছে — সব সেকশন ওয়াইজ হিসাব সহ এখানে থাকবে।
একটি Worker-ই ফ্রন্টএন্ড + ডাটাবেস API + পাসওয়ার্ড গেট সামলায়।

A family household money tracker on **Cloudflare Worker + D1**, with section-wise
income/expense accounting, a password gate, and PWA (installable on mobile).

---

## বৈশিষ্ট্য / Features

- 🔒 **পাসওয়ার্ড গেট** — অ্যাপে ঢুকতে পাসওয়ার্ড লাগে (Cloudflare secret `SITE_PASSWORD`)
- 🗂 **সেকশন ওয়াইজ হিসাব** — আয় ও খরচ আলাদা আলাদা সেকশনে, প্রতিটি সেকশনে একাধিক ক্যাটাগরি
  - **আয়ের সেকশন:** আয়ের উৎস (বেতন, ব্যবসা, ফ্রিল্যান্স, বোনাস, ভাড়া, সুদ/বিনিয়োগ, অনুদান…)
  - **খরচের সেকশন:** খাদ্য, বাসা/আবাসন, যাতায়াত, স্বাস্থ্য, শিক্ষা, পরিবার/শিশু, পোশাক,
    বিনোদন, যোগাযোগ, ধর্ম/দান, ঋণ, বিশেষ অনুষ্ঠান, ব্যক্তিগত, অন্যান্য
- 📊 ড্যাশবোর্ড: মোট আয়, মোট খরচ, ব্যালেন্স, সঞ্চয়ের হার, সেকশন ওয়াইজ বার চার্ট,
  আয়ের উৎস, মাসিক ট্রেন্ড (শেষ ৬ মাস), দৈনিক ব্রেকডাউন
- ➕ নতুন এন্ট্রি যোগ, ✎ এডিট, 🗑 ডিলিট
- 🔍 টাইপ/সেকশন দিয়ে ফিল্টার ও সার্চ
- ⬇ CSV এক্সপোর্ট (মাস অনুযায়ী)
- 📱 **মোবাইল-ফার্স্ট UI + PWA** — ফোনে "অ্যাপ" হিসেবে ইনস্টল করা যায়, অফলাইন ক্যাশ সাপোর্ট

---

## ⚠️ ডিপ্লয়ের পর অবশ্যই করতে হবে (একবার মাত্র)

### ১) পাসওয়ার্ড সেট করো
Cloudflare ড্যাশবোর্ড → Workers & Pages → **month** → **Settings → Variables and Secrets**
→ **Add** → Type: **Secret**, Variable name: `SITE_PASSWORD`, Value: তোমার পাসওয়ার্ড
→ Save & Deploy।

> এই সিক্রেট সেট না করলে ডিফল্ট পাসওয়ার্ড `family` কাজ করবে — **অবশ্যই নিজের
> পাসওয়ার্ড সেট করো।** লোকালে `.dev.vars` ফাইলে `SITE_PASSWORD=...` থাকে (git-এ যায় না)।

### ২) ডাটাবেসে নতুন `section` কলাম যোগ করো (মাইগ্রেশন 0002)
Cloudflare ড্যাশবোর্ড → **D1** → `monthly` → **Console**-এ এই SQL চালাও:

```sql
ALTER TABLE transactions ADD COLUMN section TEXT;
```

(অথবা টার্মিনালে: `npx wrangler d1 migrations apply monthly --remote` — `wrangler login` থাকতে হবে।)

### ৩) github.io লিঙ্ক থেকে অ্যাপ খুলতে রিডাইরেক্ট ঠিক করো
`https://dawah-x.github.io/Month/` লিঙ্কটি রিপোর রুটের **`index.html`** ফাইলটি সার্ভ করে,
যা আসল অ্যাপে পাঠিয়ে দেয়। তোমার **Cloudflare Worker-এর আসল সাবডোমেইন** বসাতে হবে:

1. Cloudflare ড্যাশবোর্ড → Workers & Pages → **month** → Triggers-এ তোমার URL পাবে,
   আকারে: `https://month.<তোমার-সাবডোমেইন>.workers.dev`
2. রিপোর রুটের `index.html` ফাইলে `YOUR_SUBDOMAIN`-এর জায়গায় সাবডোমেইনটি বসাও
   (৩ জায়গায় আছে — পুরোটা সার্চ-রিপ্লেস করলেই হবে)।
3. কমিট করে পুশ দিলেই https://dawah-x.github.io/Month/ থেকে সরাসরি অ্যাপ খুলবে।

---

## সেটআপ / Setup

### ১) ডিপেন্ডেন্সি
```bash
npm install
```

### ২) ডাটাবেস (ইতিমধ্যে তৈরি)
নাম `monthly`, id `a45b1ea2-d0a1-4ade-bc02-362daa408520` — `wrangler.toml`-এ সেট করা আছে।

### ৩) টেবিল তৈরি (মাইগ্রেশন)
```bash
npx wrangler d1 migrations apply monthly --local     # লোকাল
npx wrangler d1 migrations apply monthly             # প্রোডাকশন (wrangler login লাগবে)
```
অথবা Cloudflare D1 কনসোলে `migrations/`-এর SQL ফাইলগুলো একে একে চালাও।

### ৪) লোকালে চালান
`.dev.vars` ফাইলে `SITE_PASSWORD=family123` (টেস্ট পাসওয়ার্ড) দেওয়া আছে।
```bash
npm run dev
```
ব্রাউজারে: http://localhost:8787 → পাসওয়ার্ড দিয়ে ঢুকুন।

---

## Cloudflare-এ ডিপ্লয় / Deploy

রিপো Cloudflare-এর সাথে কানেক্ট করা (Worker প্রজেক্ট)। `main`-এ পুশ করলেই অটো-ডিপ্লয় হয়।
D1 বাইন্ডিং: Variable name `DB` → database `monthly` (`wrangler.toml`-এ আছে)।
ম্যানুয়ালি: `npx wrangler deploy`

> **গুরুত্বপূর্ণ:** `wrangler.toml`-এ `[assets] run_worker_first = true` দেওয়া আছে —
> এটা ছাড়া পাসওয়ার্ড গেট বাইপাস হয়ে যাবে (স্ট্যাটিক ফাইল সরাসরি সার্ভ হয়ে যাবে)।

---

## প্রজেক্ট স্ট্রাকচার / Structure
```
src/index.js                    # Worker: password gate + API + static
public/index.html               # অ্যাপ UI (মোবাইল-ফার্স্ট, বটম ন্যাভ)
public/login.html               # পাসওয়ার্ড লগইন পেজ
public/app.js                   # ফ্রন্টএন্ড লজিক + সেকশন/ক্যাটাগরি ট্যাক্সোনমি
public/styles.css
public/manifest.json            # PWA ম্যানিফেস্ট
public/sw.js                    # সার্ভিস ওয়ার্কার (অফলাইন ক্যাশ)
public/icon*.png, icon.svg      # অ্যাপ আইকন (৳)
index.html (রুট)                # github.io → Cloudflare অ্যাপ রিডাইরেক্ট
migrations/0001_init.sql        # transactions টেবিল
migrations/0002_add_section.sql # section কলাম
wrangler.toml                   # Worker + D1 + Assets কনফিগ
```

## API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | `/api/login` | পাসওয়ার্ড দিয়ে লগইন (cookie সেট হয়) |
| GET    | `/api/me` | লগইন আছো কিনা |
| POST   | `/api/logout` | লগআউট |
| GET    | `/api/transactions?month=YYYY-MM&type=&section=` | লিস্ট/ফিল্টার |
| POST   | `/api/transactions` | নতুন এন্ট্রি: `type, amount, section?, category?, note?, txn_date` |
| PUT    | `/api/transactions/:id` | এন্ট্রি আপডেট |
| DELETE | `/api/transactions/:id` | এন্ট্রি মুছুন |
| GET    | `/api/summary?month=YYYY-MM` | সামারি + সেকশন/ক্যাটাগরি ব্রেকডাউন + দৈনিক |
| GET    | `/api/trend?months=6` | মাসিক ট্রেন্ড |

পাসওয়ার্ড ছাড়া API কল করলে `401 unauthorized` আসে।

## মোবাইলে ইনস্টল (PWA)
সাইটটি HTTPS (workers.dev) বলে মোবাইল ব্রাউজারে সরাসরি ইনস্টল করা যায়:
- **Android (Chrome):** অ্যাপের উপরে "⬇ অ্যাপ নামান" বাটন, অথবা ব্রাউজার মেনু → "Install app"
- **iPhone (Safari):** Share ⬆ → "Add to Home Screen"
