-- ============================================================================
-- KDEM Startup Tracker — table privileges for the Supabase API roles.
--
-- Run LAST, after 07-admin-delete.sql.
--
-- Copied from a pg_dump of the live project wxmsxjkkpyrpqsxiavol (7 Dec 2026).
-- Projects created recently do not grant new tables in `public` to anon,
-- authenticated and service_role automatically. Without these lines every
-- read and write from the app fails with "permission denied for table ...".
--
-- Access is still controlled row by row by the RLS policies on each table:
-- these grants only let a role reach the table at all. anon has no policy on
-- any table, so it sees and changes nothing.
-- ============================================================================

GRANT ALL ON TABLE public.config TO anon;
GRANT ALL ON TABLE public.config TO authenticated;
GRANT ALL ON TABLE public.config TO service_role;
GRANT ALL ON TABLE public.email_queue TO anon;
GRANT ALL ON TABLE public.email_queue TO authenticated;
GRANT ALL ON TABLE public.email_queue TO service_role;
GRANT ALL ON TABLE public.profiles TO anon;
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.startups TO anon;
GRANT ALL ON TABLE public.startups TO authenticated;
GRANT ALL ON TABLE public.startups TO service_role;
GRANT ALL ON TABLE public.startups_backup_20261013 TO anon;
GRANT ALL ON TABLE public.startups_backup_20261013 TO authenticated;
GRANT ALL ON TABLE public.startups_backup_20261013 TO service_role;
