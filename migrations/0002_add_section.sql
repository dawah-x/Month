-- Add section (category group) to transactions for section-wise accounting.
-- NOTE: the `section` column is now created directly in 0001_init.sql.
-- This file is intentionally a no-op so that re-applying migrations
-- (e.g. Workers Builds auto-applying D1 migrations) stays idempotent
-- instead of failing with "duplicate column name: section".
-- Databases created before this change already have the column (it was
-- added by the original ALTER TABLE statement), so nothing is needed.
SELECT 1;
