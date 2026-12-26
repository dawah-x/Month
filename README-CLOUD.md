# ☁️ ক্লাউড ডাটাবেস সেটআপ (Cloudflare D1) — Admission Tracker

ওয়েবসাইটের ডেটা এখন **Cloudflare D1** ডাটাবেসে সেভ হয় (লগইন করলে)। এই গাইড অনুযায়ী **একবার** সেটআপ করলেই হবে — প্রায় ৫–১০ মিনিট।

> ⚠️ আমি (Arena এজেন্ট) আপনার Cloudflare অ্যাকাউন্টে লগইন করতে পারি না, তাই ডিপ্লয়টা আপনাকেই করতে হবে। কোড, SQL, কনফিগ — সব repo-তে তৈরি রাখা আছে।

## যা যা তৈরি আছে repo-তে

| ফাইল | কাজ |
|---|---|
| `src/index.js` | Worker API (লগইন + ডেটা GET/PUT) |
| `wrangler.toml` | Worker + D1 বাইন্ডিং কনফিগ |
| `migrations/0001_admission_tracker.sql` | নতুন ডাটাবেস টেবিল (subjects, tasks, sessions, exams, mocks, reviews, routine_marks…) |
| `drop-old-month-tables.sql` | **পুরনো "মাস" অ্যাপের সব টেবিল মুছে ফেলার SQL** (পুরনো `monthly` ডাটাবেসের জন্য) |

নতুন টেবিলগুলো Worker নিজে থেকেও প্রথম ব্যবহারে তৈরি করে নেয়, তাই মাইগ্রেশন চালানো ঐচ্ছিক — তবু ধাপ ৩ অনুযায়ী চালিয়ে নিলে ভালো।

---

## 🖥️ সবচেয়ে সহজ পথ — ড্যাশবোর্ড দিয়ে (CLI/কম্পিউটার ছাড়া, ফোন থেকে করা যাবে)

কম্পিউটার বা টার্মিনাল লাগবে না। dash.cloudflare.com-এ লগইন করে এই ৪ ধাপ করুন:

### A) নতুন ডাটাবেস বানানো
Workers & Pages → **D1** → **Create database** → নাম দিন **`admission-tracker`** → Create।
(টেবিলগুলো আলাদা করে বানানোর দরকার নেই — Worker প্রথম লগইনে নিজে থেকে তৈরি করে নেবে। চাইলে পরে D1 Console-এ `migrations/0001_admission_tracker.sql` পেস্ট করেও বানিয়ে নেওয়া যায়।)

### B) Worker বানিয়ে কোড বসানো
Workers & Pages → **Create** → **Worker** → নাম দিন **`admission-tracker-api`** → Create Worker → **Edit code** →
`src/index.js` ফাইলের পুরো কোড কপি করে এখানে পেস্ট করুন (পুরনো কোড মুছে) → **Deploy**।

### C) ডাটাবেস বাইন্ডিং + পাসওয়ার্ড
ওই Worker-এর পেজে:
1. **Settings → Bindings → Add binding → D1 database** → Variable name: **`DB`** → ডাটাবেস: `admission-tracker` → Save
2. **Settings → Variables and Secrets → Add** → Type: **Secret** → Variable name: **`SITE_PASSWORD`** → Value: আপনার পছন্দের পাসওয়ার্ড → Save

### D) ওয়েবসাইটে যুক্ত করা
Worker পেজের Overview-তে যে **`*.workers.dev`** লিংকটা দেখাবে সেটাই আপনার API ঠিকানা।
ওয়েবসাইট খুলুন → 👤 প্রোফাইল → ☁️ ক্লাউড সিঙ্ক কার্ডে লিংকটা বসিয়ে সেভ করুন → পাসওয়ার্ড দিয়ে **লগইন**।
প্রথম লগইনেই ওয়েবসাইটের বর্তমান সব ইনফরমেশন (পরীক্ষার সূচি, রুটিনসহ সব) অটোমেটিক ডাটাবেসে সেভ হয়ে যাবে, এরপর প্রতিটা পরিবর্তনও।

> যাচাই: ব্রাউজারে `<workers.dev-লিংক>/api/health` খুললে `{"ok":true}` আসা উচিত।

---
নিচের CLI পদ্ধতিটা বিকল্প — কম্পিউটার থাকলে সেটাও ব্যবহার করা যায়।

## ধাপ ১ — Wrangler ইনস্টল ও লগইন (আপনার কম্পিউটারে)

Node.js থাকলে টার্মিনালে:

```bash
npm install -g wrangler
wrangler login        # ব্রাউজারে আপনার Cloudflare অ্যাকাউন্ট দিয়ে লগইন হবে
```

(Node না থাকলে: https://nodejs.org থেকে LTS নামিয়ে নিন।)

## ধাপ ২ — নতুন D1 ডাটাবেস বানানো

```bash
wrangler d1 create admission-tracker
```

আউটপুটে একটা `database_id` (uuid-এর মতো) আসবে — সেটা কপি করে `wrangler.toml` ফাইলে `database_id = "PUT_YOUR_DATABASE_ID_HERE"`-এর জায়গায় বসান, তারপর ফাইলটা GitHub-এ আপডেট করুন (বা কমিট করুন)।

## ধাপ ৩ — নতুন টেবিল তৈরি (মাইগ্রেশন)

```bash
wrangler d1 migrations apply admission-tracker --remote
```

## ধাপ ৪ — পুরনো "মাস" ডাটাবেসের টেবিল মুছে ফেলা

পুরনো `monthly` ডাটাবেসের (a45b1ea2-…) সব সেকশন (transactions, settings, meals, loans ইত্যাদি) মুছতে:

```bash
wrangler d1 execute monthly --remote --file=drop-old-month-tables.sql
```

এরপর চাইলে Cloudflare ড্যাশবোর্ড থেকে পুরনো `monthly` ডাটাবেসটা আর পুরনো Month Worker-টাও ডিলিট করে দিতে পারেন।

> **ড্যাশবোর্ড দিয়ে করতে চাইলে:** dash.cloudflare.com → Workers & Pages → D1 → `monthly` ডাটাবেস সিলেক্ট → **Console** ট্যাবে `drop-old-month-tables.sql`-এর লেখা পেস্ট করে Execute চাপুন। একইভাবে নতুন `admission-tracker` ডাটাবেসের Console-এ `migrations/0001_admission_tracker.sql` পেস্ট করলেও টেবিল তৈরি হয়ে যাবে।

## ধাপ ৫ — পাসওয়ার্ড সেট করা (গুরুত্বপূর্ণ)

```bash
wrangler secret put SITE_PASSWORD
```
আপনার পছন্দের পাসওয়ার্ড দিন (টাইপ করলে দেখা যাবে না — স্বাভাবিক)।  
এই পাসওয়ার্ডটা ওয়েবসাইটের প্রোফাইল → ☁️ ক্লাউড সিঙ্ক কার্ডে লগইন করতে ব্যবহার হবে। পাসওয়ার্ড কোডে/রিপোতে রাখবেন না!

## ধাপ ৬ — Worker ডিপ্লয়

```bash
wrangler deploy
```

আউটপুটে এরকম একটা লিংক আসবে: `https://admission-tracker-api.<your-subdomain>.workers.dev`

## ধাপ ৭ — ওয়েবসাইটে যুক্ত করা

1. https://dawah-x.github.io/Month/ খুলুন → **👤 প্রোফাইল** ট্যাব
2. **☁️ ক্লাউড সিঙ্ক** কার্ডে ধাপ ৬-এর লিংকটা বসিয়ে **সেভ করুন**
3. পাসওয়ার্ড দিয়ে **ক্লাউডে লগইন** চাপুন → "ক্লাউডে লগইন হয়েছে ✓"

এবার থেকে প্রতিটা সেভ অটোমেটিক ক্লাউডে যাবে, আর অন্য ডিভাইসে লগইন করলেই একই ডেটা পাবেন।

---

## কাজ না করলে

- **লগইন ফেইল:** API ঠিকানায় `https://` আছে কিনা, ধাপ ৫-এর পাসওয়ার্ড ঠিক কিনা দেখুন। ব্রাউজারে সরাসরি `<api-link>/api/health` খুললে `{"ok":true}` আসা উচিত।
- **ক্লাউড বন্ধ দেখালে:** API ঠিকানা সেভ হয়নি — আবার সেভ করে লগইন করুন।
- লগইন না করলে অ্যাপ আগের মতোই এই ব্রাউজারের localStorage-এ কাজ করে — কোনো ডেটা হারায় না।
- লোকাল টেস্ট: `wrangler dev` চালিয়ে Worker লোকালে পরীক্ষা করা যায় (`.dev.vars`-এ `SITE_PASSWORD=...` দিতে হবে — এই ফাইলটা git-এ যাবে না)।

## ✅ স্থানীয় যাচাই সম্পন্ন (২৬ ডিসেম্বর ২০২৬)

একই `wrangler.toml` + `migrations/0001_admission_tracker.sql` + `src/index.js` দিয়ে লোকাল মোডে (`wrangler dev --local`) পুরো সিস্টেম চালিয়ে যাচাই করা হয়েছে:

- SQL চালিয়ে সব ১০টি টেবিল তৈরি হয়েছে (subjects, topics, tasks, sessions, manual_logs, exams, mocks, reviews, routine_marks, meta)
- ভুল পাসওয়ার্ডে লগইন 401, সঠিক পাসওয়ার্ডে টোকেন মিলেছে, টোকেন ছাড়া ডেটা GET 401
- PUT দিয়ে সাবজেক্ট/টাস্ক/সেশন/পরীক্ষা/রুটিন-মার্ক সেভ করে GET-এ হুবহু ফেরত পাওয়া গেছে; SQL SELECT-এ টেবিলের রো (subjects=1, tasks=1, sessions=1, exams=1, routine_marks=2, meta) নিশ্চিত করা হয়েছে

অর্থাৎ উপরের ধাপ ২–৬ (ডাটাবেস তৈরি + মাইগ্রেশন/ডিপ্লয়) করলেই একইভাবে আপনার ক্লাউডে সব কাজ করবে।

