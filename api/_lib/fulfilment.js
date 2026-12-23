// Stripe webhook fulfilment — server-only logic, shared by api/stripe-webhook.js
// and unit tests. No Stripe SDK, no secret key: signature verification is
// HMAC-SHA256 exactly as Stripe documents it, and the only credential used
// is the Supabase service-role key from a server env var (never VITE_*).
//
// Fail-closed rules:
// - No STRIPE_WEBHOOK_SECRET configured  -> 503, nothing acknowledged.
// - Bad/stale signature                  -> 400, nothing written.
// - Grant event but no Supabase server env -> 503 so Stripe retries later
//   instead of us acknowledging a payment we did not record.
// - Duplicate event/session              -> idempotent (unique constraints +
//   ignore-duplicates), still 200 so Stripe stops retrying.
// - Amount/currency/reference mismatch   -> recorded as pending_review,
//   never active. A human reconciles; the browser is never trusted.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { supabaseEnv } from './entitlements.js';

// Owner-set pricing, mirrored from src/game/monetisation.ts (keep in sync;
// tests cross-check): top-ups are any amount at 10x (£1 real = £10 in-game,
// £1 min / £1,000 max per checkout — custom amount, or a quick pack bought
// in quantity) and every billboard is a fixed £25/week launch rate, with
// multiple billboards per booking (Stripe quantity = billboards x weeks).
export const TOPUP_PRICE_PENCE = { gbp1: 100, gbp5: 500, gbp10: 1000, gbp20: 2000 };
export const TOPUP_GAME_MONEY = { gbp1: 10, gbp5: 50, gbp10: 100, gbp20: 200 };
export const TOPUP_GAME_MONEY_PER_GBP = 10;
export const CUSTOM_TOPUP_MIN_PENCE = 100; // £1
export const CUSTOM_TOPUP_MAX_PENCE = 100000; // £1,000 cap
export const BILLBOARD_PRICE_PER_WEEK_PENCE = 2500;
export const BILLBOARD_WEEKS = [1, 2, 4];
export const BILLBOARD_MAX_BILLBOARDS = 49;
export const SIGNATURE_TOLERANCE_SEC = 300;

/** THE unit conversion, in one place: Stripe amounts are pence, game
 *  money is pounds. £10 paid = 1000p -> 1000/100 = £10 real -> x10 =
 *  £100 in-game. Never multiply pence by the 10x rate directly
 *  (1000p x 10 = a £10,000 credit for a £10 top-up). */
export const gameMoneyForPence = (amountPence) =>
  (amountPence / 100) * TOPUP_GAME_MONEY_PER_GBP;

export function verifyStripeSignature(rawBody, header, secret, nowSec = Math.floor(Date.now() / 1000), toleranceSec = SIGNATURE_TOLERANCE_SEC) {
  if (!secret || !header || typeof rawBody !== 'string') return false;
  let t = '';
  const v1 = [];
  for (const part of String(header).split(',')) {
    const [k, v] = part.split('=', 2);
    if (k?.trim() === 't') t = (v || '').trim();
    if (k?.trim() === 'v1' && v) v1.push(v.trim());
  }
  const ts = Number(t);
  if (!Number.isFinite(ts) || !v1.length) return false;
  if (Math.abs(nowSec - ts) > toleranceSec) return false; // replay window
  const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');
  const expBuf = Buffer.from(expected);
  return v1.some((sig) => {
    const buf = Buffer.from(sig);
    return buf.length === expBuf.length && timingSafeEqual(buf, expBuf);
  });
}

/** client_reference_id we mint in checkoutUrl(): "UKL-BB-…__item-slug".
 *  Older links carry the bare reference; those parse with item ''. */
export function parseClientReference(ref) {
  if (typeof ref !== 'string') return null;
  const m = ref.trim().match(/^(UKL-(BB|TU)-[A-Z0-9-]+?)(?:__([A-Za-z0-9_-]{1,160}))?$/);
  if (!m) return null;
  return { reference: m[1], kind: m[2] === 'BB' ? 'billboard' : 'topup', item: m[3] || '' };
}

/** Decide what an event means. Pure — no I/O — so it is fully unit-tested. */
export function entitlementFromEvent(event) {
  const type = event?.type;
  const obj = event?.data?.object || {};
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    const parsed = parseClientReference(obj.client_reference_id);
    const amount = Number(obj.amount_total);
    const currency = String(obj.currency || '').toLowerCase();
    const reasons = [];
    if (!parsed) reasons.push('unrecognised client_reference_id');
    if (obj.payment_status !== 'paid') reasons.push(`payment_status=${obj.payment_status || 'unknown'}`);
    if (currency !== 'gbp') reasons.push(`currency=${currency || 'unknown'}`);
    if (!Number.isInteger(amount) || amount <= 0) reasons.push('bad amount_total');
    let gameMoney = null;
    if (parsed?.kind === 'topup') {
      const custom = /^custom_(\d+)p$/.exec(parsed.item);
      if (custom) {
        const expected = Number(custom[1]);
        if (!Number.isSafeInteger(expected) || expected < CUSTOM_TOPUP_MIN_PENCE || expected > CUSTOM_TOPUP_MAX_PENCE)
          reasons.push('custom topup amount outside £1-£1000 cap');
        else if (amount !== expected)
          reasons.push(`custom topup amount ${amount} != ${expected}`);
        else gameMoney = gameMoneyForPence(amount); // 1000p (£10) -> £100 in-game
      } else {
        // Quick packs may be bought in quantity on Stripe (adjustable
        // quantity): any exact multiple of the pack price is a valid
        // top-up, credited at 10x the total paid, still capped at
        // £1,000 per checkout like a custom amount.
        const packPrice = TOPUP_PRICE_PENCE[parsed.item];
        if (!packPrice) reasons.push('topup pack not in reference');
        else if (!Number.isInteger(amount) || amount < packPrice || amount % packPrice !== 0)
          reasons.push(`topup amount ${amount} is not a multiple of pack ${packPrice}`);
        else if (amount > CUSTOM_TOPUP_MAX_PENCE)
          reasons.push('topup amount over £1000 cap');
        else gameMoney = gameMoneyForPence(amount); // 10x total paid, quantity included
      }
    }
    if (parsed?.kind === 'billboard') {
      // Multi-billboard item slug ends "_<count>b_<weeks>w" (e.g.
      // multi_London_bb-rye-lane_bb-thames_2b_2w); legacy single-slot
      // slugs end "_<weeks>w" and count as 1 billboard. Either way the
      // fixed £25/week rate is validated without trusting the browser:
      // amount must equal £25 x billboards x weeks (the Stripe quantity).
      const multi = /_(\d+)b_(\d+)w$/.exec(parsed.item);
      const legacyWeeks = Number(/_(\d+)w$/.exec(parsed.item)?.[1]);
      const billboards = multi ? Number(multi[1]) : 1;
      const weeks = multi ? Number(multi[2]) : legacyWeeks;
      if (!BILLBOARD_WEEKS.includes(weeks)) reasons.push('billboard weeks not in reference');
      else if (!Number.isInteger(billboards) || billboards < 1 || billboards > BILLBOARD_MAX_BILLBOARDS)
        reasons.push('billboard count outside 1-49');
      else if (multi && (parsed.item.match(/bb-/g) || []).length !== billboards)
        reasons.push('billboard slot list does not match count in reference');
      else if (amount !== BILLBOARD_PRICE_PER_WEEK_PENCE * billboards * weeks)
        reasons.push(`billboard amount ${amount} != ${BILLBOARD_PRICE_PER_WEEK_PENCE * billboards * weeks} (${billboards} billboards x ${weeks} weeks)`);
    }
    return {
      action: 'grant',
      row: {
        stripe_event_id: String(event.id || ''),
        checkout_session_id: String(obj.id || ''),
        payment_intent_id: typeof obj.payment_intent === 'string' ? obj.payment_intent : null,
        reference: parsed?.reference || String(obj.client_reference_id || '').slice(0, 200) || null,
        kind: parsed?.kind || 'unknown',
        item: parsed?.item || '',
        amount_pence: Number.isInteger(amount) ? amount : null,
        // Only an otherwise-valid top-up carries creditable game money;
        // mismatches stay pending_review with nothing to claim.
        game_money: reasons.length ? null : gameMoney,
        currency: currency || null,
        customer_email: obj.customer_details?.email || obj.customer_email || null,
        status: reasons.length ? 'pending_review' : 'active',
        review_reason: reasons.join('; ') || null,
      },
    };
  }
  if (type === 'charge.refunded' || type === 'charge.dispute.created') {
    const pi = typeof obj.payment_intent === 'string' ? obj.payment_intent : null;
    // A dispute object carries the charge id, not always the payment intent;
    // without a PI we cannot match safely, so ask for manual review instead
    // of guessing (and never ack-and-forget a chargeback).
    if (!pi) return { action: 'review', reason: `${type} without payment_intent`, eventId: String(event.id || '') };
    return { action: 'revoke', paymentIntentId: pi, eventId: String(event.id || ''), reason: type };
  }
  return { action: 'ignore', reason: `unhandled type ${type || 'unknown'}` };
}

async function supabase(fetchFn, env, path, init) {
  const sb = supabaseEnv(env);
  if (!sb) return null;
  const res = await fetchFn(`${sb.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: sb.key,
      authorization: `Bearer ${sb.key}`,
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  });
  return res;
}

/** Full webhook handling with injected fetch/env for tests.
 *  Returns { status, body } — the route wrapper just sends it. */
export async function handleStripeWebhook({ rawBody, signature, env = process.env, fetchFn = fetch, nowSec } = {}) {
  const secret = env.STRIPE_WEBHOOK_SECRET || '';
  if (!secret) return { status: 503, body: { error: 'webhook not configured' } };
  if (!verifyStripeSignature(rawBody, signature, secret, nowSec))
    return { status: 400, body: { error: 'invalid signature' } };

  let event;
  try { event = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  if (!event?.id || !event?.type) return { status: 400, body: { error: 'invalid event' } };

  const decision = entitlementFromEvent(event);
  if (decision.action === 'ignore') return { status: 200, body: { received: true, ignored: decision.reason } };
  if (!supabaseEnv(env)) return { status: 503, body: { error: 'fulfilment store not configured' } };

  try {
    if (decision.action === 'grant') {
      const res = await supabase(fetchFn, env, 'entitlements?on_conflict=stripe_event_id', {
        method: 'POST',
        headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify(decision.row),
      });
      if (!res.ok) return { status: 502, body: { error: 'entitlement write failed' } };
      const rows = await res.json().catch(() => []);
      return { status: 200, body: { received: true, granted: decision.row.status, duplicate: Array.isArray(rows) && rows.length === 0 } };
    }
    if (decision.action === 'revoke') {
      const res = await supabase(fetchFn, env, `entitlements?payment_intent_id=eq.${encodeURIComponent(decision.paymentIntentId)}&status=neq.revoked`, {
        method: 'PATCH',
        headers: { prefer: 'return=representation' },
        body: JSON.stringify({ status: 'revoked', review_reason: decision.reason, revoked_at: new Date().toISOString() }),
      });
      if (!res.ok) return { status: 502, body: { error: 'revoke failed' } };
      const rows = await res.json().catch(() => []);
      return { status: 200, body: { received: true, revoked: Array.isArray(rows) ? rows.length : 0 } };
    }
    // review: record it so a chargeback is never silently dropped
    const res = await supabase(fetchFn, env, 'entitlements?on_conflict=stripe_event_id', {
      method: 'POST',
      headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({
        stripe_event_id: decision.eventId, checkout_session_id: null, payment_intent_id: null,
        reference: null, kind: 'unknown', item: '', amount_pence: null, game_money: null, currency: null,
        customer_email: null, status: 'pending_review', review_reason: decision.reason,
      }),
    });
    if (!res.ok) return { status: 502, body: { error: 'review write failed' } };
    return { status: 200, body: { received: true, review: decision.reason } };
  } catch {
    return { status: 502, body: { error: 'fulfilment store unreachable' } };
  }
}
