-- Privacy fix: people can read only their own profile and their own saved chats from the browser.
--
-- Before, anyone whose role was "teacher" and whose own profile had a class code could read the
-- profiles (including emails) and saved chats of everyone with that class code. A college student
-- could join a class and switch their role to teacher to do that. The website doesn't use this:
-- teachers' pages go through the server, which checks who owns the class.
--
-- No data is changed or deleted.

ALTER POLICY profiles_select ON public.profiles
  USING ((SELECT auth.uid()) = id);
ALTER POLICY chat_history_select ON public.chat_history
  USING ((SELECT auth.uid()) = user_id);
