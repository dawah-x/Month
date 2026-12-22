-- Add section (category group) to transactions for section-wise accounting.
ALTER TABLE transactions ADD COLUMN section TEXT;
