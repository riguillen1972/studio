-- Close the Supabase Security Advisor warnings
--   "Public Can Execute SECURITY DEFINER Function" and
--   "Signed-In Users Can Execute SECURITY DEFINER Function" on public.guard_profile_changes().
--
-- guard_profile_changes() is the trigger that protects plan, billing and class columns on
-- profiles. It is only meant to run automatically as a trigger. Postgres checks EXECUTE on a
-- trigger function only when the trigger is created, not each time it fires, so taking EXECUTE
-- away from browser roles does not stop the trigger: every profile insert/update is still
-- guarded exactly as before. It only stops anyone calling the function directly through the API.
--
-- Run only after Richard says OK. Safe to re-run.

REVOKE EXECUTE ON FUNCTION public.guard_profile_changes() FROM PUBLIC, anon, authenticated;
