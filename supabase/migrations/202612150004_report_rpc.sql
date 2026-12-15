create function public.take_conversion_slot(p_scope text, p_subject text, p_window timestamptz, p_limit integer)
returns boolean language sql set search_path = pg_catalog as $$
  with accepted as (
    insert into public.conversion_rate_windows as rate (scope, subject, window_start, count)
    values (p_scope, p_subject, p_window, 1)
    on conflict (scope, subject, window_start) do update set count = rate.count + 1 where rate.count < p_limit
    returning 1
  ) select exists (select from accepted);
$$;

create function public.publish_report(p_key uuid, p_hash text, p_slug text, p_snapshot jsonb, p_subject text)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare saved public.reports%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('publish:' || p_key::text, 0));
  select * into saved from public.reports where idempotency_key = p_key;
  if found then
    if saved.request_hash is distinct from p_hash or saved.revoked_at is not null then return jsonb_build_object('status', 'conflict'); end if;
  else
    if not public.take_conversion_slot('publish-ip', p_subject, date_trunc('hour', now(), 'UTC'), 20) then
      return jsonb_build_object('status', 'limited');
    end if;
    insert into public.reports (slug, idempotency_key, request_hash, snapshot, catalog_version, quality_version, consent_version)
    values (p_slug, p_key, p_hash, p_snapshot, p_snapshot->>'catalogVersion', p_snapshot->>'qualityVersion', '2026-12-15.1')
    returning * into saved;
  end if;
  return jsonb_build_object('status', 'ok', 'slug', saved.slug, 'createdAt', saved.created_at);
end;
$$;

create function public.read_public_report(p_slug text) returns jsonb
language sql stable security definer set search_path = pg_catalog as $$
  select jsonb_build_object('snapshot', snapshot, 'createdAt', created_at)
    from public.reports where slug = p_slug and revoked_at is null;
$$;

create function public.create_report_lead(
  p_key uuid, p_hash text, p_slug text, p_email text, p_company text, p_role text,
  p_band text, p_intent text, p_ip text, p_recipient text, p_send boolean
) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  saved public.leads%rowtype;
  report public.reports%rowtype;
  delivery public.email_deliveries%rowtype;
  monthly numeric;
begin
  select * into report from public.reports where slug = p_slug and revoked_at is null for share;
  if not found then return jsonb_build_object('status', 'missing'); end if;
  monthly := (report.snapshot->>'savings')::numeric;
  if p_intent is null or not coalesce((p_intent = 'report_email' and p_send) or
     (p_intent = 'call_interest' and monthly > 1000 and not p_send) or
     (p_intent = 'price_drop_interest' and monthly < 50 and not p_send), false) then
    return jsonb_build_object('status', 'invalid');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('lead-request:' || p_key::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('lead:' || report.id::text || ':' || p_email || ':' || p_intent, 0));
  select * into saved from public.leads where idempotency_key = p_key;
  if found then
    if saved.request_hash is distinct from p_hash then return jsonb_build_object('status', 'conflict'); end if;
    select * into delivery from public.email_deliveries where lead_id = saved.id;
    return jsonb_build_object('status', 'recorded', 'state', coalesce(delivery.state, 'disabled'));
  end if;
  if not public.take_conversion_slot('lead-ip', p_ip, date_trunc('hour', now(), 'UTC'), 3) then
    return jsonb_build_object('status', 'limited');
  end if;
  if exists (select from public.leads where report_id = report.id and email_normalized = p_email and intent = p_intent) then
    return jsonb_build_object('status', 'duplicate');
  end if;
  if p_send and (not public.take_conversion_slot('email-recipient', p_recipient, date_trunc('day', now(), 'UTC'), 2) or
      not public.take_conversion_slot('email-day', 'global', date_trunc('day', now(), 'UTC'), 25)) then
    return jsonb_build_object('status', 'limited');
  end if;
  insert into public.leads (report_id, email_normalized, company, role, spend_band, intent, consent_version, idempotency_key, request_hash)
    values (report.id, p_email, p_company, p_role, p_band, p_intent, '2026-12-15.1', p_key, p_hash) returning * into saved;
  if p_send then
    insert into public.email_deliveries (lead_id) values (saved.id) returning * into delivery;
    return jsonb_build_object('status', 'send', 'deliveryId', delivery.id, 'snapshot', report.snapshot);
  end if;
  return jsonb_build_object('status', 'recorded', 'state', 'disabled');
end;
$$;

create function public.finish_report_delivery(p_id uuid, p_state text, p_message text) returns boolean
language sql security definer set search_path = pg_catalog as $$
  with settled as (
    update public.email_deliveries set state = p_state, provider_message_id = p_message, updated_at = now()
    where id = p_id and state = 'pending' and p_state in ('accepted', 'failed', 'unknown') returning 1
  ) select exists (select from settled) or exists (
    select from public.email_deliveries where id = p_id and p_state in ('accepted', 'failed', 'unknown') and
      state = p_state and provider_message_id is not distinct from p_message
  );
$$;

revoke all on function public.take_conversion_slot(text, text, timestamptz, integer) from public, anon, authenticated, service_role;
revoke all on function public.publish_report(uuid, text, text, jsonb, text), public.read_public_report(text),
  public.create_report_lead(uuid, text, text, text, text, text, text, text, text, text, boolean),
  public.finish_report_delivery(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.publish_report(uuid, text, text, jsonb, text), public.read_public_report(text),
  public.create_report_lead(uuid, text, text, text, text, text, text, text, text, text, boolean),
  public.finish_report_delivery(uuid, text, text) to service_role;
