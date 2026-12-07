-- ============================================================================
-- KDEM Startup Tracker — private helper functions used by the RLS policies.
--
-- Run AFTER schema.sql, 03-performance.sql and 04-final-cleanup.sql,
-- and BEFORE 05-harden.sql and 07-admin-delete.sql (both reference these).
--
-- Lifted verbatim from a pg_dump of the live project wxmsxjkkpyrpqsxiavol
-- (7 Dec 2026). They were created directly in the database and never written
-- to the repo, which meant the schema could not be rebuilt from the files.
--
-- `private` is deliberately NOT an exposed Data API schema: keeping these off
-- /rest/v1/rpc is the point of putting them here. Never add it to the list.
-- ============================================================================

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.is_admin() returns boolean
    language sql stable security definer
    set search_path to 'public'
    as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function private.is_editor() returns boolean
    language sql stable security definer
    set search_path to 'public'
    as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('admin','editor')
  );
$$;

-- Live privileges on the source: {postgres=X, authenticated=X}.
revoke all on function private.is_admin()  from public, anon;
revoke all on function private.is_editor() from public, anon;
grant execute on function private.is_admin()  to authenticated;
grant execute on function private.is_editor() to authenticated;

-- handle_new_user() is the auth.users trigger function (created in schema.sql).
-- Live privileges on the source: {postgres=X, service_role=X}. Supabase's
-- default privileges grant new public functions to anon and authenticated,
-- which would publish it as a callable SECURITY DEFINER endpoint.
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to service_role;
