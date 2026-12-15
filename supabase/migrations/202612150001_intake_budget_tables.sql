create table public.rate_windows (
  scope text not null check (scope in ('intake', 'lead', 'publish')),
  subject_hash text not null check (subject_hash ~ '^[a-f0-9]{64}$'),
  window_start timestamptz not null,
  count integer not null check (count > 0),
  primary key (scope, subject_hash, window_start)
);

create table public.llm_budget_days (
  day date primary key,
  cap_microusd bigint not null check (cap_microusd between 1 and 5000000),
  reserved_microusd bigint not null default 0 check (reserved_microusd >= 0),
  settled_microusd bigint not null default 0 check (settled_microusd >= 0),
  request_count integer not null default 0 check (request_count >= 0),
  check (reserved_microusd + settled_microusd <= cap_microusd)
);

create table public.llm_reservations (
  id uuid primary key,
  day date not null references public.llm_budget_days(day),
  reserved_microusd bigint not null check (reserved_microusd between 1 and 5000000),
  settled_microusd bigint check (settled_microusd between 0 and reserved_microusd),
  state text not null default 'reserved' check (state in ('reserved', 'unknown', 'settled')),
  created_at timestamptz not null default statement_timestamp(),
  settled_at timestamptz,
  check ((state = 'settled') = (settled_microusd is not null and settled_at is not null))
);

create index rate_windows_cleanup_idx on public.rate_windows(window_start);
create index llm_reservations_day_idx on public.llm_reservations(day);

alter table public.rate_windows enable row level security;
alter table public.llm_budget_days enable row level security;
alter table public.llm_reservations enable row level security;
revoke all on public.rate_windows, public.llm_budget_days, public.llm_reservations
  from public, anon, authenticated, service_role;
