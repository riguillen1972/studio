-- Teacher approval: a new teacher can look around, but can't make a class (or its class code) until
-- they're approved. Teachers who prove they own a school email are approved automatically; an app
-- owner decides the rest. Run only after the owner says OK, and just BEFORE the code goes live.
--
--   1. teacher_approvals: one row per teacher who asked, was approved, or already teaches today.
--   2. app_admins: the accounts that may approve teachers. It starts empty; the owner's account is
--      added separately.
--   3. school_domains: school email domains an owner trusts, on top of the built-in k12.<state>.us.
--   4. Everyone who is already a teacher is approved, so nobody loses their class.
--   5. Signing up with a class code only joins the class if its teacher is approved. The rest of the
--      sign-up function is unchanged.
--
-- The tables can be read and written only by the server. No existing data is changed or deleted.

CREATE TABLE IF NOT EXISTS public.teacher_approvals (
  teacher_id   UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  -- How they were approved: already a teacher, by school email, or by an owner
  method       TEXT CHECK (method IN ('existing', 'school_email', 'owner')),
  email_domain TEXT,
  school_name  TEXT,
  school_email TEXT,
  message      TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at   TIMESTAMPTZ,
  decided_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.app_admins (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_domains (
  domain     TEXT PRIMARY KEY CHECK (domain = lower(domain)),
  added_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teacher_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_domains ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.teacher_approvals, public.app_admins, public.school_domains FROM anon, authenticated;

INSERT INTO public.teacher_approvals (teacher_id, status, method, decided_at)
SELECT p.id, 'approved', 'existing', now()
FROM public.profiles p JOIN auth.users u ON u.id = p.id
WHERE p.role = 'teacher'
ON CONFLICT (teacher_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_role TEXT := new.raw_user_meta_data->>'role';
  v_grade TEXT := new.raw_user_meta_data->>'grade_level';
  v_code TEXT := upper(nullif(trim(new.raw_user_meta_data->>'class_code'), ''));
  v_class_id UUID;
BEGIN
  IF v_code IS NOT NULL AND coalesce(v_role, '') <> 'teacher' THEN
    SELECT c.id INTO v_class_id
    FROM public.classes c
    JOIN public.teacher_approvals a ON a.teacher_id = c.teacher_id AND a.status = 'approved'
    WHERE c.join_code = v_code;
  END IF;

  IF v_class_id IS NOT NULL THEN
    INSERT INTO public.enrollments (class_id, student_id)
    VALUES (v_class_id, new.id)
    ON CONFLICT (class_id, student_id) DO NOTHING;
  END IF;

  INSERT INTO public.profiles (id, display_name, email, role, grade_level, career_field, class_code)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    v_role,
    v_grade,
    new.raw_user_meta_data->>'career_field',
    CASE WHEN v_class_id IS NOT NULL THEN v_code END
  );
  RETURN new;
END;
$function$;
