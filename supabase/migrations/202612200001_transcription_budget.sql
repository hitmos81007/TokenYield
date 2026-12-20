create table public.transcription_rate_days (
  day date not null,
  subject text not null check (subject = 'global' or subject ~ '^[a-f0-9]{64}$'),
  request_count integer not null check (request_count between 1 and 25),
  primary key (day,subject)
);
alter table public.transcription_rate_days enable row level security;
revoke all on public.transcription_rate_days from public,anon,authenticated,service_role;

create function public.reserve_transcription(p_id uuid, p_subject text, p_max bigint, p_day_limit integer, p_ip_limit integer)
returns text language plpgsql security definer set search_path = pg_catalog as $$
declare
  outcome text;
  utc_day date := (statement_timestamp() at time zone 'UTC')::date;
begin
  if p_max is distinct from 334::bigint then return 'budget_exhausted'; end if;
  begin
    -- At most 25 × 334 microUSD per UTC day, inside the shared $1 cap.
    if p_subject is null or p_subject !~ '^[a-f0-9]{64}$' then return 'rate_limit'; end if;
    insert into public.transcription_rate_days as rate values (utc_day,'global',1)
      on conflict (day,subject) do update set request_count=rate.request_count+1 where rate.request_count<25;
    if not found then outcome := 'rate_limit'; raise sqlstate 'TY001'; end if;
    insert into public.transcription_rate_days as rate values (utc_day,p_subject,1)
      on conflict (day,subject) do update set request_count=rate.request_count+1 where rate.request_count<3;
    if not found then outcome := 'rate_limit'; raise sqlstate 'TY001'; end if;
    outcome := public.reserve_llm_intake(p_id,p_subject,p_max,1000000,p_day_limit,p_ip_limit);
    if outcome <> 'reserved' then raise sqlstate 'TY001'; end if;
  exception when sqlstate 'TY001' then
    return outcome;
  end;
  return outcome;
end;
$$;

revoke all on function public.reserve_transcription(uuid,text,bigint,integer,integer) from public,anon,authenticated;
grant execute on function public.reserve_transcription(uuid,text,bigint,integer,integer) to service_role;
