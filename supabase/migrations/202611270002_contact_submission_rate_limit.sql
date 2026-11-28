create table public.contact_submission_rate_limits (
  fingerprint text primary key
    check (fingerprint ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null
    check (request_count between 1 and 11),
  updated_at timestamptz not null default now()
);

create index contact_submission_rate_limits_updated_at_idx
  on public.contact_submission_rate_limits (updated_at);

alter table public.contact_submission_rate_limits enable row level security;

revoke all privileges on table public.contact_submission_rate_limits
  from public, anon, authenticated, service_role;

create or replace function public.consume_contact_submission_limit(p_fingerprint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  delete from public.contact_submission_rate_limits
  where updated_at < pg_catalog.now() - interval '1 day';

  insert into public.contact_submission_rate_limits as current_row (
    fingerprint,
    window_started_at,
    request_count,
    updated_at
  ) values (
    p_fingerprint,
    pg_catalog.now(),
    1,
    pg_catalog.now()
  )
  on conflict (fingerprint) do update
  set window_started_at = case
        when current_row.window_started_at <= pg_catalog.now() - interval '15 minutes'
          then pg_catalog.now()
        else current_row.window_started_at
      end,
      request_count = case
        when current_row.window_started_at <= pg_catalog.now() - interval '15 minutes'
          then 1
        else case when current_row.request_count < 11 then current_row.request_count + 1 else 11 end
      end,
      updated_at = case
        when current_row.window_started_at <= pg_catalog.now() - interval '15 minutes'
          or current_row.request_count < 10
          then pg_catalog.now()
        else current_row.updated_at
      end
  returning request_count into current_count;

  return current_count <= 10;
end;
$$;

revoke all on function public.consume_contact_submission_limit(text)
  from public, anon, authenticated;
grant execute on function public.consume_contact_submission_limit(text)
  to service_role;
