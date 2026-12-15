create table public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[A-Za-z0-9_-]{24}$'),
  idempotency_key uuid not null unique,
  request_hash text not null check (request_hash ~ '^[a-f0-9]{64}$'),
  snapshot jsonb not null check (snapshot @> '{"schemaVersion": 1}' and octet_length(snapshot::text) <= 131072),
  catalog_version text not null check (length(catalog_version) between 1 and 80),
  quality_version text not null check (length(quality_version) between 1 and 80),
  consent_version text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create function public.keep_report_immutable() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if (to_jsonb(old) - 'revoked_at') is distinct from (to_jsonb(new) - 'revoked_at') or
     (old.revoked_at is not null and old.revoked_at is distinct from new.revoked_at) then
    raise exception 'Report snapshot is immutable';
  end if;
  return new;
end;
$$;
create trigger immutable_report before update on public.reports for each row execute function public.keep_report_immutable();

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  email_normalized text not null check (length(email_normalized) between 3 and 254 and email_normalized = lower(email_normalized)),
  company text check (length(company) between 1 and 100),
  role text check (length(role) between 1 and 80),
  spend_band text check (spend_band in ('under-100', '100-999', '1000-9999', '10000-plus')),
  intent text not null check (intent in ('report_email', 'call_interest', 'price_drop_interest')),
  consent_version text not null,
  consent_at timestamptz not null default now(),
  idempotency_key uuid not null unique,
  request_hash text not null check (request_hash ~ '^[a-f0-9]{64}$'),
  unique (report_id, email_normalized, intent)
);

create table public.email_deliveries (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads(id) on delete cascade,
  state text not null default 'pending' check (state in ('pending', 'accepted', 'failed', 'unknown', 'delivered')),
  provider_message_id text check (length(provider_message_id) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((state in ('accepted', 'delivered')) = (provider_message_id is not null))
);

create table public.conversion_rate_windows (
  scope text not null check (scope in ('publish-ip', 'lead-ip', 'email-recipient', 'email-day')),
  subject text not null check (subject ~ '^[a-f0-9]{64}$' or (scope = 'email-day' and subject = 'global')),
  window_start timestamptz not null,
  count integer not null check (count > 0),
  primary key (scope, subject, window_start)
);

create index reports_retention_idx on public.reports (created_at);
create index leads_retention_idx on public.leads (consent_at);
create index conversion_rate_retention_idx on public.conversion_rate_windows (window_start);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.email_deliveries enable row level security;
alter table public.conversion_rate_windows enable row level security;
revoke all on public.reports, public.leads, public.email_deliveries, public.conversion_rate_windows from public, anon, authenticated, service_role;
revoke all on function public.keep_report_immutable() from public, anon, authenticated, service_role;
