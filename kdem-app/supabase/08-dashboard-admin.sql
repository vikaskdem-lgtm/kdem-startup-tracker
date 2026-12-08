-- ============================================================================
-- KDEM Startup Tracker — the dashboard layout is admin-only (build 13)
--
-- Run after 01-table-grants.sql. Changes no data.
--
-- config/dashboard holds which tiles and cards the dashboard shows. Editors
-- may still write every other config row (dropdowns, custom fields, import
-- records) exactly as before. These two RESTRICTIVE policies are ANDed with the
-- existing config_insert / config_update policies, so for the 'dashboard' row
-- the writer must also be an admin. Delete is already admin-only (07).
-- ============================================================================

drop policy if exists config_dashboard_admin_insert on public.config;
create policy config_dashboard_admin_insert on public.config
  as restrictive for insert to authenticated
  with check (key <> 'dashboard' or private.is_admin());

drop policy if exists config_dashboard_admin_update on public.config;
create policy config_dashboard_admin_update on public.config
  as restrictive for update to authenticated
  using (key <> 'dashboard' or private.is_admin())
  with check (key <> 'dashboard' or private.is_admin());
