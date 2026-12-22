-- UK Life fulfilment + analytics store. Run once in Supabase SQL Editor
-- BEFORE setting Stripe Payment Links / ANALYTICS_COLLECTOR_ENABLED.
-- Safe to re-run. Both tables are server-only: RLS on, no grants to
-- anon/authenticated — only the service-role key (Vercel server env,
-- never VITE_*, never in the browser) can read/write via PostgREST.

create table if not exists public.entitlements (
  id                  uuid primary key default gen_random_uuid(),
  stripe_event_id     text not null unique,          -- idempotency key
  checkout_session_id text unique,
  payment_intent_id   text,
  reference           text,                          -- UKL-BB-… / UKL-TU-…
  kind                text not null default 'unknown'
                      check (kind in ('billboard', 'topup', 'unknown')),
  item                text not null default '',      -- pack id / billboard slot slug
  amount_pence        int,
  game_money          numeric(12,2),                 -- top-ups only: 10x real GBP, set only when valid
  currency            text,
  customer_email      text,                          -- for fulfilment/refund contact only
  status              text not null default 'pending_review'
                      check (status in ('active', 'pending_review', 'revoked', 'fulfilled')),
  review_reason       text,
  claim_id            text,                          -- buyer's claim token, set on fulfilment
  claimed_at          timestamptz,
  revoked_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
-- If an earlier version of this migration already ran:
alter table public.entitlements add column if not exists game_money numeric(12,2);
alter table public.entitlements add column if not exists claim_id text;
alter table public.entitlements add column if not exists claimed_at timestamptz;
create index if not exists entitlements_pi_idx on public.entitlements (payment_intent_id);
create index if not exists entitlements_reference_idx on public.entitlements (reference);
create index if not exists entitlements_status_idx on public.entitlements (status, created_at desc);

create table if not exists public.analytics_events (
  id         bigint generated always as identity primary key,
  event      text not null check (event ~ '^[a-z][a-z0-9_]{0,63}$'),
  anon_hash  text not null,                          -- sha256(salt:anon), never raw id
  props      jsonb not null default '{}'::jsonb,
  client_ts  timestamptz,
  created_at timestamptz not null default now(),
  constraint props_is_object check (jsonb_typeof(props) = 'object'),
  constraint props_small check (pg_column_size(props) < 2048)
);
create index if not exists analytics_events_event_idx on public.analytics_events (event, created_at desc);

alter table public.entitlements enable row level security;
alter table public.analytics_events enable row level security;
revoke all on public.entitlements from anon, authenticated, public;
revoke all on public.analytics_events from anon, authenticated, public;
-- No policies on purpose: service role bypasses RLS; everyone else gets nothing.
