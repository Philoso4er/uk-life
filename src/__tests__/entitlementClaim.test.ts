import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
// @ts-ignore -- plain-JS serverless lib, exercised directly
import { claimState, claimableTopup, handleEntitlements, validClaimId, validReference } from '../../api/_lib/entitlements.js';
import { applyReceipt, pollEntitlementClaims, validReceipt } from '../game/entitlementClaim';
import { loadClaimableReservations, makeReservation, saveReservation, type Reservation } from '../game/monetisation';
import type { SaveState } from '../game/types';

const REF = 'UKL-TU-ABC123-XYZ789XYZ789XYZ7';
const TOKEN = 'A'.repeat(32);
const env = { SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-key' };

interface Row { [k: string]: unknown }
const activeRow = (over: Row = {}): Row => ({
  id: 'ent-1', reference: REF, kind: 'topup', item: 'custom_3700p',
  amount_pence: 3700, game_money: 370, status: 'active',
  claim_id: null, claimed_at: null, created_at: '2026-12-22T18:00:00Z', ...over,
});

/** In-memory PostgREST stand-in honouring the status=eq.active guard. */
function fakeDb(rows: Row[]) {
  const calls: string[] = [];
  const fetchFn = async (url: string, init: { method?: string; body?: string } = {}) => {
    calls.push(`${init.method || 'GET'} ${url}`);
    const u = new URL(url);
    if ((init.method || 'GET') === 'GET') {
      const ref = u.searchParams.get('reference')?.replace('eq.', '');
      return { ok: true, status: 200, json: async () => rows.filter((r) => r.reference === ref), text: async () => '' };
    }
    const id = u.searchParams.get('id')?.replace('eq.', '');
    const wantStatus = u.searchParams.get('status')?.replace('eq.', '');
    const row = rows.find((r) => r.id === id && r.status === wantStatus);
    if (!row) return { ok: true, status: 200, json: async () => [], text: async () => '' };
    Object.assign(row, JSON.parse(init.body || '{}'));
    return { ok: true, status: 200, json: async () => [row], text: async () => '' };
  };
  return { fetchFn, calls };
}

describe('entitlement claim endpoint', () => {
  it('validates reference + claim id, fails closed without store env', async () => {
    expect(validReference(REF)).toBe(true);
    expect(validReference('UKL-TU-ABC123-XYZ789')).toBe(true); // legacy short refs still claim
    expect(validReference('nope')).toBe(false);
    expect(validClaimId(TOKEN)).toBe(true);
    expect(validClaimId('short')).toBe(false);
    expect((await handleEntitlements({ method: 'GET', reference: REF, env: {}, rateStore: new Map() })).status).toBe(503);
    expect((await handleEntitlements({ method: 'POST', reference: REF, claimId: 'x', env, rateStore: new Map() })).status).toBe(400);
  });

  it('GET reports pending -> ready, and reveals no amounts once claimed', async () => {
    const rows: Row[] = [];
    const { fetchFn } = fakeDb(rows);
    const get = () => handleEntitlements({ method: 'GET', reference: REF, env, fetchFn, rateStore: new Map() });
    expect((await get()).body.state).toBe('pending'); // webhook not landed yet
    rows.push(activeRow());
    expect((await get()).body).toMatchObject({ state: 'ready', kind: 'topup', gameMoney: 370 });
    rows[0].status = 'fulfilled';
    const claimed = await get();
    expect(claimed.body.state).toBe('claimed');
    expect(claimed.body.gameMoney).toBeUndefined();
    expect(claimState([activeRow({ status: 'pending_review' })])).toBe('pending_review');
    expect(claimState([activeRow({ status: 'revoked' })])).toBe('revoked');
  });

  it('POST claims atomically once; same token replays receipt, other token gets nothing', async () => {
    const rows = [activeRow()];
    const { fetchFn } = fakeDb(rows);
    const post = (claimId: string) => handleEntitlements({ method: 'POST', reference: REF, claimId, env, fetchFn, rateStore: new Map() });
    const first = await post(TOKEN);
    expect(first.status).toBe(200);
    expect(first.body.receipt).toMatchObject({ entitlementId: 'ent-1', gameMoney: 370, amountPence: 3700 });
    expect(rows[0].status).toBe('fulfilled');
    expect(rows[0].claim_id).toBe(TOKEN);
    // Lost response retry: same receipt, no second transition.
    const retry = await post(TOKEN);
    expect(retry.body.receipt.entitlementId).toBe('ent-1');
    // Leaked reference, wrong token: no receipt, no amounts.
    const thief = await post('B'.repeat(32));
    expect(thief.status).toBe(409);
    expect(thief.body).toEqual({ state: 'already_claimed' });
  });

  it('inflated stored game_money (£10 paid, £10,000 stored) is never claimed', async () => {
    const bad = activeRow({ item: 'custom_1000p', amount_pence: 1000, game_money: 10000 });
    expect(claimableTopup(bad)).toBe(false);
    expect(claimableTopup(activeRow({ item: 'custom_1000p', amount_pence: 1000, game_money: 100 }))).toBe(true);
    expect(claimableTopup(activeRow({ item: 'gbp10', amount_pence: 3000, game_money: 300 }))).toBe(true); // pack quantity
    expect(claimableTopup(activeRow({ item: 'gbp10', amount_pence: 100000, game_money: 10000 }))).toBe(true); // genuinely £1,000 paid
    const rows = [bad];
    const { fetchFn } = fakeDb(rows);
    const r = await handleEntitlements({ method: 'POST', reference: REF, claimId: TOKEN, env, fetchFn, rateStore: new Map() });
    expect(r).toMatchObject({ status: 202, body: { state: 'pending_review' } });
    expect(rows[0].status).toBe('active'); // not transitioned, nothing credited
  });

  it('pending_review / pending are not claimed; rate limit bites', async () => {
    const rows = [activeRow({ status: 'pending_review', game_money: null })];
    const { fetchFn } = fakeDb(rows);
    const r = await handleEntitlements({ method: 'POST', reference: REF, claimId: TOKEN, env, fetchFn, rateStore: new Map() });
    expect(r).toMatchObject({ status: 202, body: { state: 'pending_review' } });
    expect(rows[0].status).toBe('pending_review');
    const store = new Map();
    let last = 0;
    for (let i = 0; i < 25; i++)
      last = (await handleEntitlements({ method: 'GET', reference: REF, env, fetchFn, ip: '1.2.3.4', rateStore: store })).status;
    expect(last).toBe(429);
  });

  it('env fallbacks: VITE_SUPABASE_URL + SUPABASE_SECRET_KEY count as configured; 503 names what is missing', async () => {
    const rows = [activeRow()];
    const { fetchFn } = fakeDb(rows);
    const altEnv = { VITE_SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_x' };
    const ok = await handleEntitlements({ method: 'GET', reference: REF, env: altEnv, fetchFn, rateStore: new Map() });
    expect(ok.body.state).toBe('ready');
    const none = await handleEntitlements({ method: 'GET', reference: REF, env: {}, fetchFn, rateStore: new Map() });
    expect(none).toMatchObject({ status: 503, body: { error: 'claim store not configured', missing: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] } });
    const urlOnly = await handleEntitlements({ method: 'GET', reference: REF, env: { VITE_SUPABASE_URL: 'https://proj.supabase.co' }, fetchFn, rateStore: new Map() });
    expect(urlOnly.body.missing).toEqual(['SUPABASE_SERVICE_ROLE_KEY']);
  });

  it('unmigrated claim columns -> 503 with a clear error', async () => {
    const fetchFn = async () => ({ ok: false, status: 400, json: async () => ({}), text: async () => 'column entitlements.claim_id does not exist' });
    const r = await handleEntitlements({ method: 'GET', reference: REF, env, fetchFn, rateStore: new Map() });
    expect(r).toMatchObject({ status: 503, body: { error: 'claim store not migrated' } });
  });
});

describe('client claim + credit', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    // @ts-ignore -- minimal localStorage stand-in for node test env
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
  });
  const save = (): SaveState => ({ money: 119.81, flags: {} } as SaveState);
  const reservation = (): Reservation => {
    const r = { ...makeReservation('topup', 'custom_3700p', 'Custom £37 top-up', 37), reference: REF, claimToken: TOKEN, status: 'checkout-opened' as const };
    saveReservation(r);
    return r;
  };

  it('polls, credits 10x once, marks reservation claimed; second poll is a no-op', async () => {
    const rows = [activeRow()];
    const { fetchFn: dbFetch } = fakeDb(rows);
    // Route the client's /api/entitlements POST into the server handler.
    const clientFetch = async (_url: string, init: { body: string }) => {
      const { reference, claimId } = JSON.parse(init.body);
      const r = await handleEntitlements({ method: 'POST', reference, claimId, env, fetchFn: dbFetch, rateStore: new Map() });
      return { status: r.status, json: async () => r.body };
    };
    const s = save();
    reservation();
    const outcomes = await pollEntitlementClaims(s, clientFetch as typeof fetch);
    expect(outcomes[0]).toMatchObject({ state: 'credited', gameMoney: 370 });
    expect(s.money).toBe(489.81);
    expect(loadClaimableReservations(Date.now(), s.flags)).toEqual([]); // claimed + applied: stop polling
    const again = await pollEntitlementClaims(s, clientFetch as typeof fetch);
    expect(again).toEqual([]);
    expect(s.money).toBe(489.81);
    // Save replaced by an older cloud copy (flag + credit gone): the
    // same-token receipt replays and re-applies exactly once.
    const replaced = save();
    const recovered = await pollEntitlementClaims(replaced, clientFetch as typeof fetch);
    expect(recovered[0]).toMatchObject({ state: 'credited', gameMoney: 370 });
    expect(replaced.money).toBe(489.81);
  });

  it('legacy reserved reservation (never marked checkout-opened, no claim token) still claims on load', async () => {
    const rows = [activeRow()];
    const { fetchFn: dbFetch } = fakeDb(rows);
    const clientFetch = async (_url: string, init: { body: string }) => {
      const { reference, claimId } = JSON.parse(init.body);
      const r = await handleEntitlements({ method: 'POST', reference, claimId, env, fetchFn: dbFetch, rateStore: new Map() });
      return { status: r.status, json: async () => r.body };
    };
    const legacy = { ...makeReservation('topup', 'custom_3700p', 'Custom £37 top-up', 37), reference: REF, status: 'reserved' as const };
    delete legacy.claimToken;
    saveReservation(legacy);
    const s = save();
    const outcomes = await pollEntitlementClaims(s, clientFetch as typeof fetch);
    expect(outcomes[0]).toMatchObject({ state: 'credited', gameMoney: 370 });
    expect(s.money).toBe(489.81);
  });

  it('server not configured surfaces as error detail, distinct from pending', async () => {
    reservation();
    const clientFetch = async () => ({ status: 503, json: async () => ({ error: 'claim store not configured', missing: ['SUPABASE_SERVICE_ROLE_KEY'] }) });
    const outcomes = await pollEntitlementClaims(save(), clientFetch as unknown as typeof fetch);
    expect(outcomes[0]).toMatchObject({ state: 'error', detail: 'claim store not configured' });
  });

  it('receipt validation + applyReceipt are idempotent and amount-checked', () => {
    const r = reservation();
    const good = { entitlementId: 'ent-1', reference: REF, kind: 'topup', item: 'custom_3700p', amountPence: 3700, gameMoney: 370, claimedAt: null };
    expect(validReceipt(r, good)).not.toBeNull();
    expect(validReceipt(r, { ...good, gameMoney: 9999 })).toBeNull(); // not 10x paid
    expect(validReceipt(r, { ...good, reference: 'UKL-TU-OTHER' })).toBeNull();
    expect(validReceipt(r, { ...good, item: 'custom_100000p' })).toBeNull();
    // £10 reserved but £1,000 paid on Stripe: consistent 10x maths, still
    // rejected — paid must equal reserved, excess goes to manual review.
    const r10 = { ...makeReservation('topup', 'custom_1000p', 'Custom £10 top-up', 10), reference: REF, claimToken: TOKEN, status: 'checkout-opened' as const };
    expect(validReceipt(r10, { entitlementId: 'e2', reference: REF, kind: 'topup', item: 'custom_1000p', amountPence: 100000, gameMoney: 10000, claimedAt: null })).toBeNull();
    expect(validReceipt(r10, { entitlementId: 'e2', reference: REF, kind: 'topup', item: 'custom_1000p', amountPence: 1000, gameMoney: 10000, claimedAt: null })).toBeNull(); // pence x10 bug shape
    const ok10 = validReceipt(r10, { entitlementId: 'e2', reference: REF, kind: 'topup', item: 'custom_1000p', amountPence: 1000, gameMoney: 100, claimedAt: null })!;
    const s10 = save();
    expect(applyReceipt(s10, r10, ok10)).toBe(100); // £10 -> £100 exactly
    expect(applyReceipt(s10, r10, ok10)).toBe(0); // idempotent replay
    const s = save();
    const receipt = validReceipt(r, good)!;
    expect(applyReceipt(s, r, receipt)).toBe(370);
    expect(applyReceipt(s, r, receipt)).toBe(0); // replay never double-credits
    expect(s.money).toBe(489.81);
  });

  it('billboard receipt activates without crediting money', () => {
    const r = { ...makeReservation('billboard', 'multi:London:bb-rye-lane:1b:2w', '1 billboard · 2 weeks', 50), reference: 'UKL-BB-ABC123-XYZ789XYZ789XYZ7', status: 'checkout-opened' as const };
    const receipt = validReceipt(r, {
      entitlementId: 'ent-9', reference: r.reference, kind: 'billboard',
      item: 'multi_London_bb-rye-lane_1b_2w', amountPence: 5000, gameMoney: null, claimedAt: null,
    })!;
    const s = save();
    expect(applyReceipt(s, r, receipt)).toBe(0);
    expect(s.money).toBe(119.81);
    expect(s.flags['billboard:ent-9']).toContain('1 billboard');
  });

  it('claim migration + endpoint carry no secrets and stay server-only', () => {
    const read = (f: string) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
    const sql = read('supabase/migrations/20261222_entitlement_claims.sql');
    expect(sql).toContain('claim_id');
    expect(sql).toContain('revoke all on public.entitlements from anon, authenticated');
    for (const f of ['api/entitlements.js', 'api/_lib/entitlements.js', 'src/game/entitlementClaim.ts']) {
      const s = read(f);
      expect(s).not.toMatch(/sk_(live|test)_[A-Za-z0-9]{8,}/);
      expect(s).not.toMatch(/VITE_[A-Z_]*(SECRET|SERVICE_ROLE)/);
    }
  });
});
