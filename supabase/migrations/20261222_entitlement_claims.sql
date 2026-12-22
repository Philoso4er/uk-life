-- UK Life entitlement claims. Run once in Supabase SQL Editor (safe to
-- re-run) so /api/entitlements can atomically move a webhook-verified
-- entitlement active -> fulfilled and bind it to the buyer's claim token.
-- Server-only table, same as 20261222_entitlements_analytics.sql: RLS on,
-- no grants to anon/authenticated — only the service-role key in Vercel
-- server env can read/write via PostgREST.

alter table public.entitlements add column if not exists claim_id text;
alter table public.entitlements add column if not exists claimed_at timestamptz;
create index if not exists entitlements_reference_idx on public.entitlements (reference);
create index if not exists entitlements_claim_idx on public.entitlements (claim_id)
  where claim_id is not null;

alter table public.entitlements enable row level security;
revoke all on public.entitlements from anon, authenticated, public;
-- No policies on purpose: service role bypasses RLS; everyone else gets nothing.
