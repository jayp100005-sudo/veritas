-- Grant server-side service_role access to application tables.
-- RLS policies and column grants remain unchanged for anon and authenticated roles.
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.analyses to service_role;
grant select, insert, update, delete on public.api_keys to service_role;
grant select, insert, update, delete on public.api_usage_logs to service_role;
