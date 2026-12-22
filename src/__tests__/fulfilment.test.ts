import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
// @ts-ignore -- plain-JS serverless lib, exercised directly
import { BILLBOARD_PRICE_PER_WEEK_PENCE, CUSTOM_TOPUP_MAX_PENCE, CUSTOM_TOPUP_MIN_PENCE, TOPUP_GAME_MONEY, TOPUP_PRICE_PENCE, entitlementFromEvent, handleStripeWebhook, parseClientReference, verifyStripeSignature } from '../../api/_lib/fulfilment.js';
// @ts-ignore -- plain-JS serverless lib, exercised directly
import { handleAnalytics, validateAnalyticsEvent } from '../../api/_lib/analyticsCollector.js';
import { BILLBOARD_PRICE_PER_WEEK_GBP, CUSTOM_TOPUP_MAX_PENCE as CLIENT_CUSTOM_MAX_PENCE, CUSTOM_TOPUP_MIN_PENCE as CLIENT_CUSTOM_MIN_PENCE, TOPUP_PACKS, checkoutUrl } from '../game/monetisation';
import { sanitizeProps, validAnalyticsUrl } from '../game/analytics';

const SECRET = 'test-webhook-secret';
const NOW = 1_800_000_000;
const sign = (body: string, ts = NOW, secret = SECRET) =>
  `t=${ts},v1=${createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex')}`;

const sessionEvent = (over: Record<string, unknown> = {}) => ({
  id: 'evt_1', type: 'checkout.session.completed',
  data: { object: {
    id: 'cs_1', payment_intent: 'pi_1', payment_status: 'paid', currency: 'gbp',
    amount_total: 500, client_reference_id: 'UKL-TU-ABC123-XYZ789__gbp5',
    customer_details: { email: 'buyer@example.co.uk' }, ...over,
  } },
});

describe('stripe signature verification', () => {
  it('accepts a genuine fresh signature, rejects tampered/stale/wrong-secret', () => {
    const body = JSON.stringify(sessionEvent());
    expect(verifyStripeSignature(body, sign(body), SECRET, NOW)).toBe(true);
    expect(verifyStripeSignature(body + ' ', sign(body), SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, sign(body, NOW - 301), SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, sign(body, NOW, 'other-secret'), SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, '', SECRET, NOW)).toBe(false);
    expect(verifyStripeSignature(body, sign(body), '', NOW)).toBe(false);
  });
});

describe('entitlement decisions', () => {
  it('parses references with and without item slug', () => {
    expect(parseClientReference('UKL-TU-ABC__gbp5')).toEqual({ reference: 'UKL-TU-ABC', kind: 'topup', item: 'gbp5' });
    expect(parseClientReference('UKL-BB-ABC')).toEqual({ reference: 'UKL-BB-ABC', kind: 'billboard', item: '' });
    expect(parseClientReference('nope')).toBeNull();
    const u = checkoutUrl('https://buy.stripe.com/test_123', 'UKL-BB-ABC', 'London:bb-3:2w');
    expect(new URL(u).searchParams.get('client_reference_id')).toBe('UKL-BB-ABC__London_bb-3_2w');
  });
  it('paid top-up at pack price -> active; wrong amount/currency/unpaid -> pending_review', () => {
    expect(entitlementFromEvent(sessionEvent()).row.status).toBe('active');
    expect(entitlementFromEvent(sessionEvent({ amount_total: 100 })).row.status).toBe('pending_review'); // £1 pack price on a £5 pack
    expect(entitlementFromEvent(sessionEvent({ currency: 'usd' })).row.status).toBe('pending_review');
    expect(entitlementFromEvent(sessionEvent({ payment_status: 'unpaid' })).row.status).toBe('pending_review');
    expect(entitlementFromEvent(sessionEvent({ client_reference_id: 'forged' })).row.status).toBe('pending_review');
  });
  it('webhook pricing mirrors the client packs and £25/week billboards', () => {
    for (const p of TOPUP_PACKS) {
      expect(TOPUP_PRICE_PENCE[p.id]).toBe(p.priceGbp * 100);
      expect(TOPUP_GAME_MONEY[p.id]).toBe(p.gameMoney);
      expect(p.gameMoney).toBe(p.priceGbp * 10);
    }
    expect(BILLBOARD_PRICE_PER_WEEK_PENCE).toBe(BILLBOARD_PRICE_PER_WEEK_GBP * 100);
    const bb = (amount: number, ref: string) => entitlementFromEvent(sessionEvent({ amount_total: amount, client_reference_id: ref })).row.status;
    expect(bb(2500, 'UKL-BB-ABC123-XYZ789__London_bb-3_1w')).toBe('active');
    expect(bb(5000, 'UKL-BB-ABC123-XYZ789__London_bb-3_2w')).toBe('active');
    expect(bb(10000, 'UKL-BB-ABC123-XYZ789__London_bb-3_4w')).toBe('active');
    expect(bb(2500, 'UKL-BB-ABC123-XYZ789__London_bb-3_2w')).toBe('pending_review'); // underpaid weeks
    expect(bb(7500, 'UKL-BB-ABC123-XYZ789__London_bb-3_3w')).toBe('pending_review'); // 3w not sold
    expect(bb(5000, 'UKL-BB-ABC123-XYZ789__London_bb-3')).toBe('pending_review'); // weeks missing
  });
  it('custom top-up: exact pence within £1–£1,000 cap -> active at 10x; mismatch/over-cap -> review, no game money', () => {
    expect(CUSTOM_TOPUP_MIN_PENCE).toBe(CLIENT_CUSTOM_MIN_PENCE);
    expect(CUSTOM_TOPUP_MAX_PENCE).toBe(CLIENT_CUSTOM_MAX_PENCE);
    const custom = (amount: number, item: string) =>
      entitlementFromEvent(sessionEvent({ amount_total: amount, client_reference_id: `UKL-TU-ABC123-XYZ789__${item}` })).row;
    expect(custom(100000, 'custom_100000p')).toMatchObject({ status: 'active', game_money: 10000 }); // £1,000 -> £10,000
    expect(custom(100, 'custom_100p')).toMatchObject({ status: 'active', game_money: 10 });
    expect(custom(2550, 'custom_2550p')).toMatchObject({ status: 'active', game_money: 255 });
    expect(custom(99900, 'custom_100000p')).toMatchObject({ status: 'pending_review', game_money: null }); // paid less than reserved
    expect(custom(100100, 'custom_100100p')).toMatchObject({ status: 'pending_review', game_money: null }); // over £1,000 cap
    expect(custom(99, 'custom_99p')).toMatchObject({ status: 'pending_review', game_money: null }); // under £1 floor
    expect(custom(500, 'custom_abc')).toMatchObject({ status: 'pending_review', game_money: null });
    expect(entitlementFromEvent(sessionEvent()).row.game_money).toBe(50); // fixed £5 pack also records 10x
  });
  it('refund revokes by payment intent; dispute without PI goes to review; others ignored', () => {
    expect(entitlementFromEvent({ id: 'e', type: 'charge.refunded', data: { object: { payment_intent: 'pi_1' } } }))
      .toMatchObject({ action: 'revoke', paymentIntentId: 'pi_1' });
    expect(entitlementFromEvent({ id: 'e', type: 'charge.dispute.created', data: { object: {} } }).action).toBe('review');
    expect(entitlementFromEvent({ id: 'e', type: 'invoice.paid', data: { object: {} } }).action).toBe('ignore');
  });
});

describe('webhook handler (env-gated, fail-closed, idempotent)', () => {
  const env = { STRIPE_WEBHOOK_SECRET: SECRET, SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-key' };
  it('no secret configured -> 503, nothing acknowledged', async () => {
    const body = JSON.stringify(sessionEvent());
    expect((await handleStripeWebhook({ rawBody: body, signature: sign(body), env: {}, nowSec: NOW })).status).toBe(503);
  });
  it('bad signature -> 400 and no store write', async () => {
    let called = false;
    const body = JSON.stringify(sessionEvent());
    const r = await handleStripeWebhook({ rawBody: body, signature: 't=1,v1=deadbeef', env, nowSec: NOW, fetchFn: async () => { called = true; } });
    expect(r.status).toBe(400); expect(called).toBe(false);
  });
  it('grant writes once; replay is a duplicate 200', async () => {
    const seen = new Set<string>(); const writes: string[] = [];
    const fetchFn = async (_url: string, init: { body: string }) => {
      const row = JSON.parse(init.body); writes.push(row.stripe_event_id);
      const dup = seen.has(row.stripe_event_id); seen.add(row.stripe_event_id);
      return { ok: true, json: async () => (dup ? [] : [row]) };
    };
    const body = JSON.stringify(sessionEvent());
    const a = await handleStripeWebhook({ rawBody: body, signature: sign(body), env, nowSec: NOW, fetchFn });
    const b = await handleStripeWebhook({ rawBody: body, signature: sign(body), env, nowSec: NOW, fetchFn });
    expect(a).toMatchObject({ status: 200, body: { granted: 'active', duplicate: false } });
    expect(b).toMatchObject({ status: 200, body: { duplicate: true } });
    expect(writes).toEqual(['evt_1', 'evt_1']); // second insert ignored by unique constraint
  });
  it('grant without store env -> 503 so Stripe retries; ignored type -> 200', async () => {
    const body = JSON.stringify(sessionEvent());
    expect((await handleStripeWebhook({ rawBody: body, signature: sign(body), env: { STRIPE_WEBHOOK_SECRET: SECRET }, nowSec: NOW })).status).toBe(503);
    const ping = JSON.stringify({ id: 'evt_2', type: 'ping', data: { object: {} } });
    expect((await handleStripeWebhook({ rawBody: ping, signature: sign(ping), env: { STRIPE_WEBHOOK_SECRET: SECRET }, nowSec: NOW })).status).toBe(200);
  });
});

describe('analytics collector', () => {
  it('off by default: drops with 204, writes nothing', async () => {
    let called = false;
    const r = await handleAnalytics({ bodyText: JSON.stringify({ event: 'app_open', anon: 'abcdefgh1234', props: {} }), env: {}, fetchFn: async () => { called = true; } });
    expect(r.status).toBe(204); expect(called).toBe(false);
  });
  it('validator strips PII props and rejects bad events', () => {
    const clean = validateAnalyticsEvent({ event: 'app_open', anon: 'abcdefgh1234', ts: 1_700_000_000_000, props: { city: 'lagos', email: 'a@b.co', returning: true, note: 'x@y.z' } });
    expect(clean.props).toEqual({ city: 'lagos', returning: true });
    expect(validateAnalyticsEvent({ event: 'Bad Event!', anon: 'abcdefgh1234' })).toBeNull();
    expect(validateAnalyticsEvent({ event: 'app_open', anon: 'x' })).toBeNull();
  });
  it('client URL validation + prop sanitising match the collector', () => {
    expect(validAnalyticsUrl('/api/analytics')).toBe('/api/analytics');
    expect(validAnalyticsUrl('https://example.com/collect')).toContain('https://');
    expect(validAnalyticsUrl('http://example.com/collect')).toBe('');
    expect(validAnalyticsUrl('//evil.example/collect')).toBe('');
    expect(sanitizeProps({ city: 'london', email: 'a@b.co', n: 3 })).toEqual({ city: 'london', n: 3 });
  });
  it('enabled collector stores hashed anon id only', async () => {
    let stored: Record<string, unknown> = {};
    const env = { ANALYTICS_COLLECTOR_ENABLED: '1', SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', ANALYTICS_HASH_SALT: 'salt' };
    const r = await handleAnalytics({
      bodyText: JSON.stringify({ event: 'app_open', anon: 'abcdefgh1234', props: { returning: false } }),
      env, fetchFn: async (_u: string, init: { body: string }) => { stored = JSON.parse(init.body); return { ok: true }; },
    });
    expect(r.status).toBe(204);
    expect(stored.event).toBe('app_open');
    expect(String(stored.anon_hash)).toMatch(/^[a-f0-9]{32}$/);
    expect(JSON.stringify(stored)).not.toContain('abcdefgh1234');
  });
});

describe('server surface hygiene', () => {
  it('migration is server-only and docs/env carry no real secrets', () => {
    const read = (f: string) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
    const sql = read('supabase/migrations/20261222_entitlements_analytics.sql');
    expect(sql).toContain('enable row level security');
    expect(sql).toContain('revoke all on public.entitlements from anon, authenticated');
    expect(sql).toContain('game_money');
    for (const f of ['api/stripe-webhook.js', 'api/analytics.js', 'api/_lib/fulfilment.js', 'api/_lib/analyticsCollector.js', '.env.example']) {
      const s = read(f);
      expect(s).not.toMatch(/sk_(live|test)_[A-Za-z0-9]{8,}/);
      expect(s).not.toMatch(/whsec_[A-Za-z0-9]{16,}/);
      expect(s).not.toMatch(/VITE_[A-Z_]*(SECRET|SERVICE_ROLE)/);
    }
  });
});
