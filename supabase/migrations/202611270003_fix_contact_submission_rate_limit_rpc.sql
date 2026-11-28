-- Safe repair for environments where 202611270002 may already be applied.
-- CREATE OR REPLACE preserves the existing function identity, ownership, and
-- privileges. This migration does not drop, recreate, or alter the rate table.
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

-- Reassert the intended API grants after replacing the function body.
revoke all on function public.consume_contact_submission_limit(text)
  from public, anon, authenticated;
grant execute on function public.consume_contact_submission_limit(text)
  to service_role;
