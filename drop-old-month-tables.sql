-- পুরনো "মাস" অ্যাপের D1 ডাটাবেস (`monthly`) থেকে সব টেবিল মুছে ফেলার SQL।
-- Run this against the OLD database named "monthly" (a45b1ea2-...), NOT the
-- new admission-tracker database:
--   npx wrangler d1 execute monthly --remote --file=drop-old-month-tables.sql
-- or paste it into the D1 console of the `monthly` database in the
-- Cloudflare dashboard (select DB → Console → paste → Execute).
-- After this, the `monthly` database is empty and can be deleted from the
-- dashboard; the old Month Worker can be deleted too.

DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS meals;
DROP TABLE IF EXISTS extra_cooking;
DROP TABLE IF EXISTS bazar_items;
DROP TABLE IF EXISTS bazar_links;
DROP TABLE IF EXISTS home_sales;
DROP TABLE IF EXISTS shopping_items;
DROP TABLE IF EXISTS loans;
DROP TABLE IF EXISTS loan_payments;
