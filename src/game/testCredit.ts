// Owner test credit: a single-use-per-save £1bn game-money credit for
// testing, redeemed with a private code. Only the SHA-256 hash of the code
// ships in the bundle — the code itself is never in the repo or the client.
// This is game money only; it cannot create real-money entitlements
// (those are server-verified via Stripe webhooks, untouched by this).
import type { SaveState } from './types';

export const TEST_CREDIT_AMOUNT = 1_000_000_000;
const CODE_HASH = 'f1a65d3118c0729fcc89129d8ea65241041da3680ad5fa105fac43899e34fcb9';
const FLAG = 'testCredit1bn';

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Redeem the owner test code. Returns an error string, or null on success. */
export async function redeemTestCredit(s: SaveState, code: string): Promise<string | null> {
  if (s.flags[FLAG]) return 'Test credit already redeemed on this life.';
  const normalized = code.trim().toUpperCase();
  if (!normalized) return 'Enter a code.';
  let hash: string;
  try {
    hash = await sha256Hex(normalized);
  } catch {
    return 'Could not check that code here.';
  }
  if (hash !== CODE_HASH) return 'That code is not recognised.';
  s.money = Math.round((s.money + TEST_CREDIT_AMOUNT) * 100) / 100;
  s.flags[FLAG] = true;
  return null;
}
