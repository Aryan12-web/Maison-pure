-- Run against a disposable/local Supabase database after migrations 001-003.
-- Connect as a database administrator. The transaction is rolled back.
begin;

delete from public.contact_submission_rate_limits
where fingerprint in (repeat('a', 64), repeat('b', 64));

insert into public.contact_submission_rate_limits (
  fingerprint,
  window_started_at,
  request_count,
  updated_at
) values (
  repeat('b', 64),
  now() - interval '16 minutes',
  11,
  now()
);

do $$
declare
  allowed boolean;
  attempt integer;
  original_window timestamptz;
  current_window timestamptz;
  current_requests integer;
  expired_window timestamptz;
begin
  if public.consume_contact_submission_limit(null::text) then
    raise exception 'NULL fingerprint must be rejected';
  end if;
  if public.consume_contact_submission_limit('short') then
    raise exception 'short fingerprint must be rejected';
  end if;
  if public.consume_contact_submission_limit(repeat('A', 64)) then
    raise exception 'uppercase fingerprint must be rejected';
  end if;

  for attempt in 1..10 loop
    allowed := public.consume_contact_submission_limit(repeat('a', 64));
    if not allowed then
      raise exception 'request % should be accepted', attempt;
    end if;
  end loop;

  select window_started_at into original_window
  from public.contact_submission_rate_limits
  where fingerprint = repeat('a', 64);

  if public.consume_contact_submission_limit(repeat('a', 64)) then
    raise exception 'request 11 should be rejected';
  end if;
  if public.consume_contact_submission_limit(repeat('a', 64)) then
    raise exception 'request 12 should remain rejected';
  end if;

  select window_started_at, request_count into current_window, current_requests
  from public.contact_submission_rate_limits
  where fingerprint = repeat('a', 64);

  if current_window is distinct from original_window or current_requests <> 11 then
    raise exception 'blocked calls changed/reset the current window or exceeded the counter cap';
  end if;

  select window_started_at into expired_window
  from public.contact_submission_rate_limits
  where fingerprint = repeat('b', 64);

  if not public.consume_contact_submission_limit(repeat('b', 64)) then
    raise exception 'an expired 15-minute window should reset and accept a request';
  end if;

  select window_started_at, request_count into current_window, current_requests
  from public.contact_submission_rate_limits
  where fingerprint = repeat('b', 64);
  if current_window <= expired_window or current_requests <> 1 then
    raise exception 'expired window did not reset to request count 1';
  end if;
end;
$$;

rollback;
