# মাস — বাসার টাকা পয়সার হিসাব

Cloudflare **Worker + D1 (SQLite)** দিয়ে তৈরি একটি সহজ হাউসহোল্ড ফাইন্যান্স ট্র্যাকার।
প্রতিদিন কত টাকা আয় হয়েছে আর কত খরচ হয়েছে — সব এখানে থাকবে। Pages Functions-এর
দরকার নেই; একটি Worker-ই ফ্রন্টএন্ড + ডাটাবেস API সামলায়।

A simple household money tracker built on **Cloudflare Worker + D1**. One Worker
serves the static frontend and the JSON API backed by a real SQLite database on
Cloudflare. No Pages Functions required.

---

## বৈশিষ্ট্য / Features
- ✅ নতুন আয়/খরচ যোগ করুন (date, type, amount, category, note)
- 📊 মাস অনুযায়ী সামারি: মোট আয়, মোট খরচ, বর্তমান ব্যালেন্স
- 📅 দৈনিক ব্রেকডাউন (প্রতিদিন কত আয় ও খরচ)
- 🔍 টাইপ ও ক্যাটাগরি/নোট দিয়ে খোঁজা
- 🗑 যেকোনো এন্ট্রি ডিলিট করুন

---

## সেটআপ / Setup

### 1. ডিপেন্ডেন্সি ইনস্টল
```bash
npm install
```

### 2. ডাটাবেস (ইতিমধ্যে তৈরি)
ডাটাবেস নাম `monthly`, id `68f9955a-b75c-41fa-a6d6-6ebac7c93b59` —
`wrangler.toml`-এ সেট করা আছে।

### 3. টেবিল তৈরি (মাইগ্রেশন)
```bash
# লোকাল টেস্টের জন্য
npx wrangler d1 migrations apply monthly --local

# প্রোডাকশন (Cloudflare-এ রিয়েল ডাটাবেস)
npx wrangler d1 migrations apply monthly
```
রিমোটে চালাতে `CLOUDFLARE_API_TOKEN` লাগবে (বা লোকালে `wrangler login` করা থাকতে হবে)।
অথবা Cloudflare ড্যাশবোর্ডের D1 কনসোলে `migrations/0001_init.sql` ফাইলের SQL পেস্ট করেও
চালাতে পারো।

### 4. লোকালে চালান
```bash
npm run dev
```
তারপর ব্রাউজারে যান: http://localhost:8787

---

## Cloudflare-এ ডিপ্লয় / Deploy to Cloudflare

রিপোটি Cloudflare-এর সাথে কানেক্ট করা আছে (Worker প্রজেক্ট)। নিচের স্টেপগুলো করো:

1. **D1 বাইন্ডিং যোগ করো** — Cloudflare ড্যাশবোর্ড → Worker প্রজেক্ট →
   **Settings → Bindings (বা Resources)** → Add → D1 database:
   - Variable name: `DB`
   - D1 database: `monthly`
2. **প্রোডাকশন ডাটাবেসে টেবিল তৈরি** করো (উপরের স্টেপ ৩ বা D1 কনসোল)।
3. **ডিপ্লয়**: `wrangler.toml` ও কোড পুশ করলে Cloudflare অটো-ডিপ্লয় করবে:
   ```bash
   git add -A && git commit -m "Month app (Worker + D1)" && git push
   ```
   অথবা ম্যানুয়ালি: `npx wrangler deploy`

---

## প্রজেক্ট স্ট্রাকচার / Structure
```
public/index.html, styles.css, app.js   # স্ট্যাটিক ফ্রন্টএন্ড
src/index.js                            # Worker: API + স্ট্যাটিক সার্ভ
migrations/0001_init.sql                # D1 স্কিমা
wrangler.toml                           # Worker + D1 + Assets কনফিগ
```

## API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/transactions?month=YYYY-MM&type=income\|expense` | লিস্ট/ফিল্টার |
| POST   | `/api/transactions` | নতুন এন্ট্রি (JSON: `type, amount, category?, note?, txn_date`) |
| DELETE | `/api/transactions/:id` | এন্ট্রি মুছুন |
| GET    | `/api/summary?month=YYYY-MM` | সামারি + দৈনিক ব্রেকডাউন |
