create function public.reserve_llm_intake(
  p_id uuid, p_subject text, p_max bigint, p_cap bigint, p_day_limit integer, p_ip_limit integer
) returns text
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  utc_day date := (statement_timestamp() at time zone 'UTC')::date;
  ip_hour timestamptz := date_trunc('hour', statement_timestamp(), 'UTC');
  budget public.llm_budget_days%rowtype;
  ip_count integer;
begin
  if p_id is null or p_subject is null or p_subject !~ '^[a-f0-9]{64}$'
    or p_cap is null or p_cap not between 1 and 5000000
    or p_max is null or p_max not between 1 and p_cap
    or p_day_limit is null or p_day_limit not between 1 and 10000
    or p_ip_limit is null or p_ip_limit not between 1 and 100 then
    raise exception 'Invalid reservation settings';
  end if;

  insert into public.llm_budget_days(day, cap_microusd)
    values (utc_day, p_cap) on conflict (day) do nothing;
  select * into strict budget from public.llm_budget_days where day = utc_day for update;

  if budget.request_count >= p_day_limit or
    budget.settled_microusd + budget.reserved_microusd + p_max > least(p_cap, budget.cap_microusd) then
    return 'budget_exhausted';
  end if;

  insert into public.rate_windows(scope, subject_hash, window_start, count)
    values ('intake', p_subject, ip_hour, 1)
    on conflict (scope, subject_hash, window_start) do update
      set count = rate_windows.count + 1 where rate_windows.count < p_ip_limit
      returning count into ip_count;
  if ip_count is null then
    return 'rate_limit';
  end if;

  insert into public.llm_reservations(id, day, reserved_microusd) values (p_id, utc_day, p_max);
  update public.llm_budget_days set
    reserved_microusd = reserved_microusd + p_max,
    request_count = request_count + 1
    where day = utc_day;
  return 'reserved';
end;
$$;

create function public.settle_llm_intake(p_id uuid, p_actual bigint) returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  reservation public.llm_reservations%rowtype;
begin
  select * into reservation from public.llm_reservations where id = p_id;
  if not found then
    return false;
  end if;
  -- Always lock budget first. Concurrent settlements then re-read the reservation.
  perform 1 from public.llm_budget_days where day = reservation.day for update;
  select * into strict reservation from public.llm_reservations where id = p_id for update;
  if reservation.state = 'settled' then
    return p_actual is not distinct from reservation.settled_microusd;
  end if;
  if p_actual is null or p_actual not between 0 and reservation.reserved_microusd then
    update public.llm_reservations set state = 'unknown' where id = p_id;
    return p_actual is null;
  end if;
  update public.llm_budget_days set
    reserved_microusd = reserved_microusd - reservation.reserved_microusd,
    settled_microusd = settled_microusd + p_actual where day = reservation.day;
  update public.llm_reservations set state = 'settled', settled_microusd = p_actual,
    settled_at = statement_timestamp() where id = p_id;
  return true;
end;
$$;

revoke all on function public.reserve_llm_intake(uuid, text, bigint, bigint, integer, integer) from public, anon, authenticated;
revoke all on function public.settle_llm_intake(uuid, bigint) from public, anon, authenticated;
grant execute on function public.reserve_llm_intake(uuid, text, bigint, bigint, integer, integer) to service_role;
grant execute on function public.settle_llm_intake(uuid, bigint) to service_role;
