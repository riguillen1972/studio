-- The private key that connects the owner's Claude account to StudyChalk. Run only after the owner says OK.
-- Adds one table that only the server can use. It stores a SHA-256 fingerprint, never the key itself.
-- No existing data is changed or deleted.

CREATE TABLE IF NOT EXISTS public.connector_keys (
  user_id      UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash     TEXT NOT NULL UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

ALTER TABLE public.connector_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.connector_keys FROM anon, authenticated;
