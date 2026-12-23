-- Keep API-key hashes and rate-limit state private from browser sessions.
revoke all on public.api_keys from anon, authenticated;
grant select (id, user_id, name, key_prefix, scopes, rate_limit_per_min,
  last_used_at, revoked_at, created_at) on public.api_keys to authenticated;

create table public.api_key_rate_events (
  id bigint generated always as identity primary key,
  api_key_id uuid not null references public.api_keys (id) on delete cascade,
  occurred_at timestamptz not null default clock_timestamp()
);

create index api_key_rate_events_key_time_idx
  on public.api_key_rate_events (api_key_id, occurred_at desc);

alter table public.api_key_rate_events enable row level security;
revoke all on public.api_key_rate_events from anon, authenticated;
grant all on public.api_key_rate_events to service_role;
grant usage, select on sequence public.api_key_rate_events_id_seq to service_role;

create or replace function public.consume_api_key_rate_limit(
  p_api_key_id uuid,
  p_limit integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
  v_oldest timestamptz;
  v_reset timestamptz;
begin
  if p_limit < 1 then
    raise exception 'rate limit must be positive';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_api_key_id::text, 0)
  );

  delete from public.api_key_rate_events
  where api_key_id = p_api_key_id
    and occurred_at <= v_now - interval '60 seconds';

  select count(*)::integer, min(occurred_at)
    into v_count, v_oldest
  from public.api_key_rate_events
  where api_key_id = p_api_key_id
    and occurred_at > v_now - interval '60 seconds';

  if v_count >= p_limit then
    v_reset := v_oldest + interval '60 seconds';
    return pg_catalog.jsonb_build_object(
      'allowed', false,
      'limit', p_limit,
      'remaining', 0,
      'reset_at', v_reset
    );
  end if;

  insert into public.api_key_rate_events (api_key_id, occurred_at)
  values (p_api_key_id, v_now);

  v_reset := coalesce(v_oldest + interval '60 seconds', v_now + interval '60 seconds');
  return pg_catalog.jsonb_build_object(
    'allowed', true,
    'limit', p_limit,
    'remaining', p_limit - v_count - 1,
    'reset_at', v_reset
  );
end;
$$;

revoke all on function public.consume_api_key_rate_limit(uuid, integer)
  from public, anon, authenticated;
grant execute on function public.consume_api_key_rate_limit(uuid, integer)
  to service_role;
