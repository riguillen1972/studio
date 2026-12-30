-- Teacher invites: a confirmed teacher can give a coworker a one-time code that confirms them too.
-- Run only after the owner says OK, just before the code that uses it goes live.
--
-- Adds one private table (server only) and allows 'coworker' as a way of being confirmed.
-- No existing data is changed or deleted.

CREATE TABLE IF NOT EXISTS public.teacher_invites (
  code       TEXT PRIMARY KEY,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '14 days',
  used_by    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_teacher_invites_created_by ON public.teacher_invites(created_by, created_at DESC);

ALTER TABLE public.teacher_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.teacher_invites FROM anon, authenticated;

ALTER TABLE public.teacher_approvals DROP CONSTRAINT IF EXISTS teacher_approvals_method_check;
ALTER TABLE public.teacher_approvals ADD CONSTRAINT teacher_approvals_method_check
  CHECK (method IN ('existing', 'school_email', 'owner', 'coworker'));
