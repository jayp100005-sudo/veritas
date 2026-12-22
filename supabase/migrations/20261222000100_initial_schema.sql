create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  input_type text not null check (input_type in ('text', 'url')),
  input_text text,
  source_url text,
  result jsonb not null,
  verdict text not null,
  credibility_score integer not null check (credibility_score between 0 and 100),
  model text not null,
  latency_ms integer not null check (latency_ms >= 0),
  created_at timestamptz not null default now(),
  constraint analyses_input_matches_type check (
    (input_type = 'text' and nullif(btrim(input_text), '') is not null)
    or (input_type = 'url' and nullif(btrim(source_url), '') is not null)
  )
);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}',
  rate_limit_per_min integer not null default 20 check (rate_limit_per_min > 0),
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.api_usage_logs (
  id uuid primary key default gen_random_uuid(),
  api_key_id uuid not null references public.api_keys (id) on delete cascade,
  endpoint text not null,
  status_code integer not null check (status_code between 100 and 599),
  latency_ms integer not null check (latency_ms >= 0),
  created_at timestamptz not null default now()
);

create index analyses_user_created_at_idx on public.analyses (user_id, created_at desc);
create index api_keys_user_created_at_idx on public.api_keys (user_id, created_at desc);
create index api_usage_logs_key_created_at_idx on public.api_usage_logs (api_key_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.analyses enable row level security;
alter table public.api_keys enable row level security;
alter table public.api_usage_logs enable row level security;

create policy "Profiles are readable by their owner"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "Users can delete their own profile"
  on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

create policy "Users can read their own analyses"
  on public.analyses for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own analyses"
  on public.analyses for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own analyses"
  on public.analyses for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own analyses"
  on public.analyses for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own API keys"
  on public.api_keys for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own API keys"
  on public.api_keys for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own API keys"
  on public.api_keys for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own API keys"
  on public.api_keys for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read usage for their own API keys"
  on public.api_usage_logs for select to authenticated
  using (
    exists (
      select 1
      from public.api_keys
      where api_keys.id = api_usage_logs.api_key_id
        and api_keys.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.analyses to authenticated;
grant select, insert, update, delete on public.api_keys to authenticated;
grant select on public.api_usage_logs to authenticated;
revoke all on public.profiles, public.analyses, public.api_keys, public.api_usage_logs from anon;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), '')
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
