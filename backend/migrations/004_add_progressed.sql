-- Track whether a settled table has had progression applied (BE-13 worker idempotency)
ALTER TABLE tables_index ADD COLUMN IF NOT EXISTS progressed_at timestamptz;
