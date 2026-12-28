-- 1. Five access rules looked up the signed-in user again for every row. Wrapped in a select, the
--    lookup runs once per query. Who can see or change what stays exactly the same.
ALTER POLICY "Teachers can manage their own avatar configs" ON public.avatar_configs
  USING (teacher_id = (SELECT auth.uid()));
ALTER POLICY "Teachers can manage their own session records" ON public.session_records
  USING (teacher_id = (SELECT auth.uid()));
ALTER POLICY "Teachers can view their own session counts" ON public.monthly_session_counts
  USING (teacher_id = (SELECT auth.uid()));
ALTER POLICY "Users can view their own progress" ON public.progress_logs
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can insert their own progress" ON public.progress_logs
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- 2. Focus Mode saves a finished session from the browser, but the table had no rules, so every save
--    was refused. Let signed-in users add their own sessions (add only: no reading, changing or deleting).
CREATE POLICY "Users can add their own focus sessions" ON public.focus_sessions
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
