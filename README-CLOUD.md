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
