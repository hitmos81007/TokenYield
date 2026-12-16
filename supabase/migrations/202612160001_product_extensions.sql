create table public.product_rate_windows (
  scope text not null check (scope in ('alert-ip','analytics-ip','analytics-day','comparison-ip','comparison-day')),
  subject text not null check (subject ~ '^[a-f0-9]{64}$' or (scope in ('analytics-day','comparison-day') and subject = 'global')),
  window_start timestamptz not null,
  count integer not null check (count > 0),
  primary key (scope,subject,window_start)
);
alter table public.product_rate_windows enable row level security;
revoke all on public.product_rate_windows from public,anon,authenticated,service_role;

create function public.take_product_slot(p_scope text,p_subject text,p_window timestamptz,p_limit integer)
returns boolean language sql set search_path = pg_catalog as $$
  with accepted as (
    insert into public.product_rate_windows as rate(scope,subject,window_start,count)
      values(p_scope,p_subject,p_window,1)
    on conflict (scope,subject,window_start) do update set count=rate.count+1 where rate.count<p_limit
    returning 1
  ) select exists(select from accepted)
$$;
revoke all on function public.take_product_slot(text,text,timestamptz,integer) from public,anon,authenticated,service_role;

create function public.reserve_model_comparison(p_id uuid, p_subject text, p_max bigint, p_day_limit integer, p_ip_limit integer)
returns text language plpgsql security definer set search_path = pg_catalog as $$
declare outcome text;
begin
  if p_day_limit < 2 or p_ip_limit < 2 then return 'rate_limit'; end if;
  -- An unsuccessful shared reservation rolls back both feature-specific quota changes.
  begin
    if not public.take_product_slot('comparison-day','global',date_trunc('day',now(),'UTC'),3)
      or not public.take_product_slot('comparison-ip',p_subject,date_trunc('day',now(),'UTC'),1) then
      outcome := 'rate_limit'; raise sqlstate 'TY001';
    end if;
    outcome := public.reserve_llm_intake(p_id,p_subject,p_max,1000000,p_day_limit-1,p_ip_limit-1);
    if outcome <> 'reserved' then raise sqlstate 'TY001'; end if;
    update public.llm_budget_days set request_count=request_count+1
      where day=(statement_timestamp() at time zone 'UTC')::date;
    update public.rate_windows set count=count+1 where scope='intake' and subject_hash=p_subject
      and window_start=date_trunc('hour',statement_timestamp(),'UTC');
  exception when sqlstate 'TY001' then
    return outcome;
  end;
  return outcome;
end;
$$;

create table public.price_subscriptions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id),
  email text not null check (length(email) between 3 and 254 and email = lower(email)),
  recipient_hash text not null check (recipient_hash ~ '^[a-f0-9]{64}$'),
  state text not null default 'pending' check (state in ('pending','active','unsubscribed')),
  consent_version text not null default 'price-alerts-2026-12-16.1',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  last_version text not null,
  last_snapshot_report_id uuid not null references public.reports(id),
  last_notification text not null default 'none' check (last_notification in ('none','pending','accepted','failed','unknown')),
  unique (report_id,email)
);
create index active_price_subscriptions on public.price_subscriptions(last_version,id) where state = 'active';

create table public.price_alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.price_subscriptions(id) on delete cascade,
  catalog_version text not null,
  state text not null default 'pending' check (state in ('pending','accepted','failed','unknown')),
  provider_message_id text check (length(provider_message_id) between 1 and 100),
  attempted_at timestamptz not null default now(),
  check ((state = 'accepted') = (provider_message_id is not null)),
  unique(subscription_id,catalog_version)
);

create table public.product_event_totals (
  day date not null,
  cohort text not null check (cohort in ('sample','unclassified')),
  event text not null check (event in ('analysis_started','report_generated','csv_imported','report_published','comparison_completed','call_interest','report_email','price_alert_subscribed')),
  total integer not null check (total > 0),
  primary key (day,cohort,event)
);
alter table public.price_subscriptions enable row level security;
alter table public.price_alert_deliveries enable row level security;
alter table public.product_event_totals enable row level security;
revoke all on public.price_subscriptions,public.price_alert_deliveries,public.product_event_totals from public,anon,authenticated,service_role;

create function public.record_product_event(p_subject text,p_event text,p_cohort text) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
begin
  if p_subject !~ '^[a-f0-9]{64}$' or p_event is null or p_cohort is null
    or p_cohort not in ('sample','unclassified') or p_event not in
      ('analysis_started','report_generated','csv_imported','report_published','comparison_completed','call_interest','report_email','price_alert_subscribed') then
    return false;
  end if;
  if not public.take_product_slot('analytics-ip',p_subject,date_trunc('hour',now(),'UTC'),30)
    or not public.take_product_slot('analytics-day','global',date_trunc('day',now(),'UTC'),5000) then return false; end if;
  insert into public.product_event_totals as totals(day,cohort,event,total)
    values ((now() at time zone 'UTC')::date,p_cohort,p_event,1)
    on conflict (day,cohort,event) do update set total = totals.total + 1;
  return true;
end;
$$;

create function public.read_product_totals() returns jsonb language sql stable security definer set search_path = pg_catalog as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.day desc,t.cohort,t.event),'[]'::jsonb)
    from public.product_event_totals t where t.day >= (now() at time zone 'UTC')::date - 29
$$;

create function public.start_price_subscription(p_slug text,p_email text,p_subject text,p_recipient text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare r public.reports%rowtype; s public.price_subscriptions%rowtype; delivery uuid;
begin
  if not public.take_product_slot('alert-ip',p_subject,date_trunc('hour',now(),'UTC'),4) then
    return jsonb_build_object('status','limited');
  end if;
  select * into r from public.reports where slug = p_slug and revoked_at is null;
  if not found then return jsonb_build_object('status','missing'); end if;
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || r.id::text || ':' || p_email,0));
  select * into s from public.price_subscriptions where report_id = r.id and email = p_email;
  if found then return jsonb_build_object('status','recorded'); end if;
  if not public.take_conversion_slot('email-recipient',p_recipient,date_trunc('day',now(),'UTC'),2)
    or not public.take_conversion_slot('email-day','global',date_trunc('day',now(),'UTC'),25) then
    return jsonb_build_object('status','limited');
  end if;
  insert into public.price_subscriptions(report_id,email,recipient_hash,last_version,last_snapshot_report_id)
    values(r.id,p_email,p_recipient,r.catalog_version,r.id) returning * into s;
  insert into public.price_alert_deliveries(subscription_id,catalog_version)
    values(s.id,'confirmation') returning id into delivery;
  return jsonb_build_object('status','send','id',s.id,'delivery',delivery);
end;
$$;

create function public.manage_price_subscription(p_id uuid,p_confirm boolean) returns jsonb
language plpgsql security definer set search_path = pg_catalog as $$
declare report_key uuid; is_sample boolean;
begin
  if p_confirm then
    update public.price_subscriptions s set state='active',confirmed_at=coalesce(confirmed_at,now())
      from public.reports r where s.id=p_id and s.report_id=r.id and r.revoked_at is null and s.state in ('pending','active')
        and (s.confirmed_at is not null or s.created_at > now() - interval '24 hours')
      returning s.report_id into report_key;
  else
    update public.price_subscriptions set state='unsubscribed' where id=p_id returning report_id into report_key;
  end if;
  if report_key is null then return null; end if;
  select exists(select 1 from jsonb_array_elements(snapshot->'workloads') w where w->'original'->>'sample'='true')
    into is_sample from public.reports where id=report_key;
  return jsonb_build_object('sample',coalesce(is_sample,false));
end;
$$;

create function public.list_price_subscriptions(p_version text,p_after uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog as $$
  select coalesce(jsonb_agg(to_jsonb(batch) order by batch.id),'[]'::jsonb) from (
    select s.id,s.last_version,r.snapshot previous,original.snapshot original,original.slug
    from public.price_subscriptions s join public.reports original on original.id=s.report_id
      join public.reports r on r.id=s.last_snapshot_report_id
    where s.state='active' and p_version ~ '^usd-[0-9]{4}-[0-9]{2}-[0-9]{2}\.[0-9]{1,4}$'
      and s.last_version ~ '^usd-[0-9]{4}-[0-9]{2}-[0-9]{2}\.[0-9]{1,4}$'
      and (split_part(s.last_version,'.',1),lpad(split_part(s.last_version,'.',2),4,'0')) <
        (split_part(p_version,'.',1),lpad(split_part(p_version,'.',2),4,'0'))
      and original.revoked_at is null and r.revoked_at is null
      and (p_after is null or s.id > p_after)
    order by s.id limit 5
  ) batch
$$;

create function public.claim_price_notification(p_id uuid,p_version text,p_previous text,p_slug text,p_snapshot jsonb,p_notify boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare s public.price_subscriptions%rowtype; r public.reports%rowtype; new_report_id uuid; delivery uuid;
begin
  select * into s from public.price_subscriptions where id=p_id for update;
  if not found or s.state <> 'active' or s.last_version <> p_previous
    or (split_part(s.last_version,'.',1),lpad(split_part(s.last_version,'.',2),4,'0')) >=
      (split_part(p_version,'.',1),lpad(split_part(p_version,'.',2),4,'0')) then
    return jsonb_build_object('status','skip');
  end if;
  select * into r from public.reports where id=s.report_id and revoked_at is null for share;
  if not found then return jsonb_build_object('status','skip'); end if;
  if p_snapshot->>'catalogVersion' is distinct from p_version then raise exception 'Catalog version mismatch'; end if;
  if p_notify and (not public.take_conversion_slot('email-recipient',s.recipient_hash,date_trunc('day',now(),'UTC'),2)
    or not public.take_conversion_slot('email-day','global',date_trunc('day',now(),'UTC'),25)) then
    return jsonb_build_object('status','limited');
  end if;
  if p_notify then
    insert into public.price_alert_deliveries(subscription_id,catalog_version)
      values(s.id,p_version) on conflict do nothing returning id into delivery;
    if delivery is null then return jsonb_build_object('status','skip'); end if;
    insert into public.reports(slug,idempotency_key,request_hash,snapshot,catalog_version,quality_version,consent_version)
      values (p_slug,gen_random_uuid(),repeat('0',64),p_snapshot,p_version,p_snapshot->>'qualityVersion',s.consent_version)
      returning id into new_report_id;
  end if;
  update public.price_subscriptions set last_version=p_version,
    last_snapshot_report_id=coalesce(new_report_id,last_snapshot_report_id),
    last_notification=case when p_notify then 'pending' else last_notification end where id=s.id;
  if not p_notify then return jsonb_build_object('status','evaluated'); end if;
  return jsonb_build_object('status','send','delivery',delivery,'email',s.email);
end;
$$;

create function public.price_delivery_allowed(p_id uuid) returns boolean
language sql stable security definer set search_path = pg_catalog as $$
  select exists(select 1 from public.price_alert_deliveries d
    join public.price_subscriptions s on s.id=d.subscription_id join public.reports r on r.id=s.report_id
    where d.id=p_id and d.state='pending' and r.revoked_at is null and
      ((d.catalog_version='confirmation' and s.state='pending') or (d.catalog_version=s.last_version and s.state='active')))
$$;

create function public.finish_price_delivery(p_id uuid,p_state text,p_message text) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
declare entry public.price_alert_deliveries%rowtype;
begin
  if p_state not in ('accepted','failed','unknown') or p_state is null then return false; end if;
  update public.price_alert_deliveries set state=p_state,provider_message_id=p_message
    where id=p_id and state='pending' returning * into entry;
  if not found then return false; end if;
  update public.price_subscriptions set last_notification=p_state
    where id=entry.subscription_id and last_version=entry.catalog_version;
  return true;
end;
$$;

revoke all on function public.reserve_model_comparison(uuid,text,bigint,integer,integer), public.record_product_event(text,text,text),
  public.read_product_totals(),public.start_price_subscription(text,text,text,text),public.manage_price_subscription(uuid,boolean),
  public.list_price_subscriptions(text,uuid),public.claim_price_notification(uuid,text,text,text,jsonb,boolean),
  public.finish_price_delivery(uuid,text,text),public.price_delivery_allowed(uuid) from public,anon,authenticated;
grant execute on function public.reserve_model_comparison(uuid,text,bigint,integer,integer), public.record_product_event(text,text,text),
  public.read_product_totals(),public.start_price_subscription(text,text,text,text),public.manage_price_subscription(uuid,boolean),
  public.list_price_subscriptions(text,uuid),public.claim_price_notification(uuid,text,text,text,jsonb,boolean),
  public.finish_price_delivery(uuid,text,text),public.price_delivery_allowed(uuid) to service_role;
