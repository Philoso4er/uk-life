// Client side of entitlement claiming. The browser never decides it was
// paid: it asks /api/entitlements to claim the webhook-verified row for a
// locally stored reservation (reference + per-reservation claim token),
// and only credits from the server's receipt. Crediting is idempotent —
// the entitlement id is recorded on the reservation AND in the save — so
// polling retries, StrictMode double-effects and lost responses can never
// credit twice.
import {
  ensureClaimToken, loadClaimableReservations, reservationAbandoned, saveReservation,
  type Reservation,
} from './monetisation';
import type { SaveState } from './types';

export interface ClaimReceipt {
  entitlementId: string;
  reference: string;
  kind: 'billboard' | 'topup';
  item: string;
  amountPence: number | null;
  gameMoney: number | null;
  claimedAt: string | null;
}

export type ClaimOutcome =
  | { state: 'credited'; reservation: Reservation; receipt: ClaimReceipt; gameMoney: number }
  | { state: 'billboard-activated'; reservation: Reservation; receipt: ClaimReceipt }
  | { state: 'already-applied'; reservation: Reservation; receipt: ClaimReceipt }
  | { state: 'pending' | 'pending_review' | 'revoked' | 'already_claimed' | 'expired'; reservation: Reservation }
  | { state: 'error'; reservation: Reservation; detail?: string };

type FetchFn = typeof fetch;

/**
 * Plain-English manual-review explanation. A bare "didn't match" flashing
 * past left the buyer unsure whether their (successful) top-up had failed:
 * name the reservation it belongs to, say nothing extra credited for *this*
 * one, and — when another reservation just credited in the same poll — say
 * so, because that mismatch is a separate earlier attempt, not the top-up
 * that just landed.
 */
export function pendingReviewMessage(r: Reservation, opts: { otherCredited?: boolean } = {}): string {
  const total = `£${r.totalGbp.toFixed(2).replace(/\.00$/, '')}`;
  const what = r.kind === 'billboard' ? `billboard booking (${r.label})` : `top-up (${r.label})`;
  const separate = opts.otherCredited
    ? ' Your other payment credited fine — this is a separate earlier attempt.'
    : '';
  return `⚠️ Manual review: the payment for your reserved ${total} ${what} didn't match that reserved total, so nothing extra has credited for it yet.${separate} It stays claimable if approved — keep your reference: ${r.reference} (tap to dismiss)`;
}

const slug = (item: string) => item.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 160);

/** A receipt is only honoured if it is for this reservation, this kind and
 *  this item, with a sane amount — a confused/hostile endpoint response
 *  must not mint money. Top-up credit is re-derived as 10x amount paid. */
export function validReceipt(r: Reservation, raw: unknown): ClaimReceipt | null {
  if (!raw || typeof raw !== 'object') return null;
  const x = raw as Record<string, unknown>;
  if (typeof x.entitlementId !== 'string' || !x.entitlementId) return null;
  if (x.reference !== r.reference || x.kind !== r.kind) return null;
  if (typeof x.item !== 'string' || x.item !== slug(r.item)) return null;
  const amountPence = typeof x.amountPence === 'number' ? x.amountPence : null;
  const gameMoney = typeof x.gameMoney === 'number' ? x.gameMoney : null;
  if (r.kind === 'topup') {
    if (!amountPence || !Number.isInteger(amountPence) || amountPence < 100 || amountPence > 100_000) return null;
    // £1 real = £10 in-game: gameMoney = (pence/100) x 10. A receipt
    // claiming £10,000 for a 1000p (£10) payment is rejected outright.
    if (gameMoney === null || Math.abs(gameMoney - (amountPence / 100) * 10) > 0.001) return null;
    // Paid must equal what was reserved. If Stripe's total came out at
    // £1,000 on a £10 reservation (mispriced link, quantity fat-finger,
    // prefill surprise) that is manual review, never a £10,000 credit.
    const reservedPence = Math.round(r.totalGbp * 100);
    if (!Number.isFinite(reservedPence) || reservedPence <= 0 || amountPence !== reservedPence) return null;
  }
  return {
    entitlementId: x.entitlementId,
    reference: r.reference,
    kind: r.kind,
    item: x.item,
    amountPence,
    gameMoney,
    claimedAt: typeof x.claimedAt === 'string' ? x.claimedAt : null,
  };
}

/** Apply a validated receipt to the save exactly once. Returns the game
 *  money credited (0 for billboards / already-applied). Pure apart from
 *  mutating the save object the caller then writes. */
export function applyReceipt(save: SaveState, r: Reservation, receipt: ClaimReceipt): number {
  const flag = `entitlement:${receipt.entitlementId}`;
  // The save flag is the idempotency record. (Not the reservation's
  // claimed ids: if the save was replaced by an older cloud copy, the
  // flag is gone and the receipt must re-apply, not stay lost.)
  if (save.flags[flag]) return 0;
  save.flags[flag] = true;
  if (receipt.kind === 'billboard') {
    // Record the activation on the save (slot list + label) so the booking
    // is visibly live in-game; creative scheduling/moderation stays manual.
    save.flags[`billboard:${receipt.entitlementId}`] = r.label.slice(0, 200);
    return 0;
  }
  // Derive from pence paid, not the receipt's gameMoney field.
  const credit = Math.round(((receipt.amountPence || 0) / 100) * 10 * 100) / 100;
  save.money = Math.round((save.money + credit) * 100) / 100;
  return credit;
}

async function claimOne(r0: Reservation, save: SaveState, fetchFn: FetchFn): Promise<ClaimOutcome> {
  const r = ensureClaimToken(r0);
  let res: Response;
  try {
    res = await fetchFn('/api/entitlements', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reference: r.reference, claimId: r.claimToken }),
    });
  } catch {
    return { state: 'error', reservation: r };
  }
  const body = (await res.json().catch(() => null)) as { state?: string; receipt?: unknown; error?: string } | null;
  if (res.status === 200 && body?.state === 'claimed') {
    const receipt = validReceipt(r, body.receipt);
    if (!receipt) return { state: 'error', reservation: r };
    const already = !!save.flags[`entitlement:${receipt.entitlementId}`];
    const credited = applyReceipt(save, r, receipt);
    const done: Reservation = {
      ...r,
      status: 'claimed',
      claimedAt: Date.now(),
      claimedEntitlementIds: [...new Set([...(r.claimedEntitlementIds || []), receipt.entitlementId])],
    };
    saveReservation(done);
    if (already) return { state: 'already-applied', reservation: done, receipt };
    return receipt.kind === 'billboard'
      ? { state: 'billboard-activated', reservation: done, receipt }
      : { state: 'credited', reservation: done, receipt, gameMoney: credited };
  }
  if (body?.state === 'revoked') {
    const closed: Reservation = { ...r, status: 'revoked' };
    saveReservation(closed);
    return { state: 'revoked', reservation: closed };
  }
  // pending_review stays claimable: a human may activate it later, and the
  // next game load should pick that up without the buyer doing anything.
  if (body?.state === 'pending_review') return { state: 'pending_review', reservation: r };
  if (body?.state === 'already_claimed') {
    // Claimed under a different token (e.g. another device): close locally
    // so we stop polling; the credit lives wherever it was claimed.
    const closed: Reservation = { ...r, status: 'claimed', claimedAt: Date.now() };
    saveReservation(closed);
    return { state: 'already_claimed', reservation: closed };
  }
  if (body?.state === 'pending') {
    // No entitlement row. Track observed-pending so an abandoned checkout
    // expires (72h of pending checks) instead of polling for 30 days;
    // a paid checkout's webhook lands well inside that window.
    const now = Date.now();
    const seen: Reservation = {
      ...r,
      firstPendingAt: r.firstPendingAt ?? now,
      pendingChecks: (r.pendingChecks ?? 0) + 1,
    };
    if (reservationAbandoned(seen, now)) {
      const expired: Reservation = { ...seen, status: 'expired' };
      saveReservation(expired);
      return { state: 'expired', reservation: expired };
    }
    saveReservation(seen);
    return { state: 'pending', reservation: seen };
  }
  // 503 'claim store not configured / not migrated' etc.: surface the
  // server's reason so the UI can tell "server not switched on yet"
  // apart from "waiting for Stripe's webhook".
  return { state: 'error', reservation: r, detail: body?.error };
}

/** One poll across every claimable reservation on this device. Caller
 *  writes the save afterwards if anything credited/activated. */
export async function pollEntitlementClaims(
  save: SaveState,
  fetchFn: FetchFn = fetch,
  now = Date.now(),
): Promise<ClaimOutcome[]> {
  const outcomes: ClaimOutcome[] = [];
  for (const r of loadClaimableReservations(now, save.flags)) outcomes.push(await claimOne(r, save, fetchFn));
  return outcomes;
}

/** Retry schedule after a checkout return: webhook usually lands in
 *  seconds, but give it ~2 minutes before going quiet (the next game
 *  load polls again regardless). */
export const CLAIM_RETRY_DELAYS_MS = [0, 2_000, 5_000, 10_000, 20_000, 40_000, 60_000];
