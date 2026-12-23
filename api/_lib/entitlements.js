// Entitlement claim endpoint logic — server-only, shared by
// api/entitlements.js and unit tests.
//
// Flow: Stripe's signed webhook (api/_lib/fulfilment.js) writes an
// `active` entitlement keyed by the reservation reference. The browser
// that made the reservation then claims it here:
//   GET  /api/entitlements?reference=UKL-TU-…   -> status only, no secrets
//   POST /api/entitlements { reference, claimId } -> atomically moves
//        active -> fulfilled and returns the receipt (game_money etc.).
// The claimId is a per-reservation random token that never leaves the
// buyer's device except to this endpoint. It is stored on the row, so:
//   - retrying with the same claimId returns the same receipt (a lost
//     response can't lose the money; the client credits idempotently);
//   - a different claimId gets already_claimed and no amounts, so a leaked
//     reference alone can't steal or even inspect a fulfilled entitlement.
// Only the service-role key (server env, never VITE_*) touches the table.
// Rate-limited per IP and per reference+IP; references are ~80-bit random.

const REFERENCE_RE = /^UKL-(BB|TU)-[A-Z0-9]+(?:-[A-Z0-9]+)?$/;
const CLAIM_ID_RE = /^[A-Za-z0-9_-]{16,80}$/;
const SELECT_FIELDS = 'id,reference,kind,item,amount_pence,game_money,status,claim_id,claimed_at,created_at';

export const validReference = (ref) =>
  typeof ref === 'string' && ref.length <= 80 && REFERENCE_RE.test(ref);
export const validClaimId = (id) => typeof id === 'string' && CLAIM_ID_RE.test(id);

// --- tiny in-memory rate limiter (per serverless instance; enough to make
// reference guessing and claim spam pointless alongside 80-bit references)
const WINDOW_MS = 60_000;
const LIMITS = { ip: 60, refIp: 20 };
const defaultStore = new Map();

export function rateLimited(store, key, limit, now) {
  const hits = (store.get(key) || []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  store.set(key, hits);
  if (store.size > 5000) store.clear(); // crude bound; limits reset, fine
  return hits.length > limit;
}

/** Server Supabase env, tolerant of the names people actually set:
 *  VITE_SUPABASE_URL is already in Vercel for the browser build and is
 *  equally visible to functions; Supabase renamed service-role to
 *  "secret key", so accept that spelling too. Names only in diagnostics,
 *  never values. */
export function supabaseEnv(env) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_KEY || '';
  return url && key ? { url, key } : null;
}

export function missingSupabaseEnv(env) {
  const missing = [];
  if (!(env.SUPABASE_URL || env.VITE_SUPABASE_URL)) missing.push('SUPABASE_URL');
  if (!(env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_KEY))
    missing.push('SUPABASE_SERVICE_ROLE_KEY');
  return missing;
}

async function supabase(fetchFn, env, path, init = {}) {
  const sb = supabaseEnv(env);
  return fetchFn(`${sb.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: sb.key,
      authorization: `Bearer ${sb.key}`,
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

/** Claim-time re-validation: never trust the stored game_money. A top-up
 *  row is only claimable if amount_pence is a sane GBP top-up for its
 *  item (custom = exact pence encoded in the item; pack = exact multiple
 *  of the pack price, £1,000 cap) AND stored game_money equals
 *  amount_pence/100 x 10. Anything else (e.g. game_money 10000 stored
 *  against a 1000p payment) stays unclaimed for manual review instead
 *  of minting 100x. Mirrors api/_lib/fulfilment.js pricing. */
const TOPUP_PRICE_PENCE = { gbp1: 100, gbp5: 500, gbp10: 1000, gbp20: 2000 };
export function claimableTopup(row) {
  if (row.kind !== 'topup') return true;
  const amount = Number(row.amount_pence);
  if (!Number.isInteger(amount) || amount < 100 || amount > 100_000) return false;
  const custom = /^custom_(\d+)p$/.exec(row.item || '');
  if (custom) { if (amount !== Number(custom[1])) return false; }
  else {
    const packPrice = TOPUP_PRICE_PENCE[row.item];
    if (!packPrice || amount < packPrice || amount % packPrice !== 0) return false;
  }
  const expected = (amount / 100) * 10; // pence -> pounds -> 10x
  return row.game_money !== null && row.game_money !== undefined &&
    Math.abs(Number(row.game_money) - expected) < 0.001;
}

const receipt = (row) => ({
  entitlementId: row.id,
  reference: row.reference,
  kind: row.kind,
  item: row.item,
  amountPence: row.amount_pence,
  // Recomputed from pence, not copied from the row: £10 = 1000p -> £100.
  gameMoney: row.kind === 'topup' ? (Number(row.amount_pence) / 100) * 10
    : row.game_money === null || row.game_money === undefined ? null : Number(row.game_money),
  claimedAt: row.claimed_at || null,
});

/** What the client should do next, from the rows for one reference. */
export function claimState(rows) {
  if (!rows.length) return 'pending'; // webhook hasn't landed (or never will)
  if (rows.some((r) => r.status === 'active')) return 'ready';
  if (rows.some((r) => r.status === 'fulfilled')) return 'claimed';
  if (rows.some((r) => r.status === 'pending_review')) return 'pending_review';
  if (rows.some((r) => r.status === 'revoked')) return 'revoked';
  return 'pending';
}

async function fetchRows(fetchFn, env, reference) {
  const res = await supabase(
    fetchFn, env,
    `entitlements?reference=eq.${encodeURIComponent(reference)}&select=${SELECT_FIELDS}&order=created_at.asc&limit=5`,
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    // 42703 = undefined column: claim migration not run yet.
    const notMigrated = res.status === 400 && /claim_id|claimed_at|42703/.test(text);
    return { error: notMigrated ? 'claim store not migrated' : 'entitlement lookup failed', status: notMigrated ? 503 : 502 };
  }
  const rows = await res.json().catch(() => null);
  if (!Array.isArray(rows)) return { error: 'entitlement lookup failed', status: 502 };
  return { rows };
}

export async function handleEntitlements({
  method = 'GET', reference = '', claimId = '', env = process.env,
  fetchFn = fetch, ip = 'unknown', now = Date.now(), rateStore = defaultStore,
} = {}) {
  if (!validReference(reference)) return { status: 400, body: { error: 'invalid reference' } };
  if (rateLimited(rateStore, `ip:${ip}`, LIMITS.ip, now) ||
      rateLimited(rateStore, `ref:${ip}:${reference}`, LIMITS.refIp, now))
    return { status: 429, body: { error: 'too many requests' } };
  if (!supabaseEnv(env))
    return { status: 503, body: { error: 'claim store not configured', missing: missingSupabaseEnv(env) } };

  try {
    if (method === 'GET') {
      const found = await fetchRows(fetchFn, env, reference);
      if (found.error) return { status: found.status, body: { error: found.error } };
      const state = claimState(found.rows);
      const row = found.rows.find((r) => r.status === 'active') || found.rows[0];
      return {
        status: 200,
        body: {
          state,
          // Amounts only while unclaimed; once fulfilled, GET reveals
          // nothing beyond "claimed" (the receipt needs the claim token).
          ...(state === 'ready' && row
            ? { kind: row.kind, item: row.item, gameMoney: row.game_money === null ? null : Number(row.game_money) }
            : {}),
        },
      };
    }

    if (method !== 'POST') return { status: 405, body: { error: 'method not allowed' } };
    if (!validClaimId(claimId)) return { status: 400, body: { error: 'invalid claim id' } };

    const found = await fetchRows(fetchFn, env, reference);
    if (found.error) return { status: found.status, body: { error: found.error } };
    const rows = found.rows;

    const mine = rows.find((r) => r.status === 'fulfilled' && r.claim_id === claimId);
    if (mine) return { status: 200, body: { state: 'claimed', receipt: receipt(mine) } };

    const active = rows.find((r) => r.status === 'active');
    if (active && !claimableTopup(active))
      return { status: 202, body: { state: 'pending_review' } }; // inflated/inconsistent row: human review, no credit
    if (!active) {
      const state = claimState(rows);
      if (state === 'claimed') return { status: 409, body: { state: 'already_claimed' } };
      return { status: 202, body: { state } }; // pending / pending_review / revoked
    }

    // Atomic unclaimed -> claimed: the status=eq.active filter means only
    // one concurrent claim can win; the loser re-reads and sees whose it is.
    const claimedAt = new Date(now).toISOString();
    const res = await supabase(
      fetchFn, env,
      `entitlements?id=eq.${encodeURIComponent(active.id)}&status=eq.active`,
      {
        method: 'PATCH',
        headers: { prefer: 'return=representation' },
        body: JSON.stringify({ status: 'fulfilled', claim_id: claimId, claimed_at: claimedAt, updated_at: claimedAt }),
      },
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const notMigrated = res.status === 400 && /claim_id|claimed_at|42703/.test(text);
      return { status: notMigrated ? 503 : 502, body: { error: notMigrated ? 'claim store not migrated' : 'claim failed' } };
    }
    const updated = await res.json().catch(() => []);
    if (Array.isArray(updated) && updated.length === 1)
      return { status: 200, body: { state: 'claimed', receipt: receipt(updated[0]) } };

    // Lost the race (or the row changed under us): re-read once.
    const again = await fetchRows(fetchFn, env, reference);
    if (again.error) return { status: again.status, body: { error: again.error } };
    const winner = again.rows.find((r) => r.status === 'fulfilled' && r.claim_id === claimId);
    if (winner) return { status: 200, body: { state: 'claimed', receipt: receipt(winner) } };
    if (again.rows.some((r) => r.status === 'fulfilled'))
      return { status: 409, body: { state: 'already_claimed' } };
    return { status: 202, body: { state: claimState(again.rows) } };
  } catch {
    return { status: 502, body: { error: 'claim store unreachable' } };
  }
}
