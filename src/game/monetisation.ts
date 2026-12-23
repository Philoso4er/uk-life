// Monetisation prep — billboard booking + game-money top-ups.
//
// SAFETY MODEL (read before wiring real money):
// - The browser only ever sees Stripe *Payment Links* (buy.stripe.com) from
//   VITE_STRIPE_* env vars. No secret key, ever: anything VITE_ is public.
//   A publishable key alone cannot create a Checkout Session, so it is
//   deliberately NOT used here — Payment Links need no backend to *take*
//   payment, but see below for fulfilment.
// - With no links configured the UI is fully graceful: enquiry/reserve works
//   locally, checkout is shown as "not live yet", nothing is charged.
// - Fulfilment must NEVER trust the browser. A ?checkout=success return is
//   forgeable, so it never credits game money or activates a billboard by
//   itself. Stripe's signed webhook writes the entitlement server-side; the
//   browser then claims that entitlement by its unguessable reservation
//   reference + a per-reservation claim token (see entitlementClaim.ts and
//   api/entitlements.js). The server atomically moves active -> fulfilled,
//   so a claim can credit once and retries return the same receipt.

export interface MonetisationConfig {
  /** Stripe Payment Link for billboard weeks (buy.stripe.com/…). */
  billboardLink: string;
  /** Stripe Payment Link per top-up pack id; missing pack = not live. */
  topupLinks: Record<string, string>;
  /** Optional public contact for ad enquiries when checkout is not live. */
  adsEmail: string;
}

const env = (k: string): string => {
  try {
    return ((import.meta.env as Record<string, string | undefined>)[k] || '').trim();
  } catch {
    return '';
  }
};

/** Only genuine Stripe-hosted checkout URLs are ever opened. Anything else
 *  in env (typo, http, lookalike domain) is treated as "not configured" so a
 *  bad env var can never send players to a random payment page. */
export function validStripeLink(raw: string | undefined | null): string {
  if (!raw) return '';
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:') return '';
    if (u.hostname !== 'buy.stripe.com' && u.hostname !== 'checkout.stripe.com') return '';
    return u.toString();
  } catch {
    return '';
  }
}

export function monetisationConfig(from: Record<string, string | undefined> = {
  VITE_STRIPE_BILLBOARD_LINK: env('VITE_STRIPE_BILLBOARD_LINK'),
  VITE_STRIPE_TOPUP_LINK_1: env('VITE_STRIPE_TOPUP_LINK_1'),
  VITE_STRIPE_TOPUP_LINK_5: env('VITE_STRIPE_TOPUP_LINK_5'),
  VITE_STRIPE_TOPUP_LINK_10: env('VITE_STRIPE_TOPUP_LINK_10'),
  VITE_STRIPE_TOPUP_LINK_20: env('VITE_STRIPE_TOPUP_LINK_20'),
  VITE_STRIPE_TOPUP_LINK_CUSTOM: env('VITE_STRIPE_TOPUP_LINK_CUSTOM'),
  VITE_ADS_CONTACT_EMAIL: env('VITE_ADS_CONTACT_EMAIL'),
}): MonetisationConfig {
  return {
    billboardLink: validStripeLink(from.VITE_STRIPE_BILLBOARD_LINK),
    topupLinks: {
      gbp1: validStripeLink(from.VITE_STRIPE_TOPUP_LINK_1),
      gbp5: validStripeLink(from.VITE_STRIPE_TOPUP_LINK_5),
      gbp10: validStripeLink(from.VITE_STRIPE_TOPUP_LINK_10),
      gbp20: validStripeLink(from.VITE_STRIPE_TOPUP_LINK_20),
      custom: validStripeLink(from.VITE_STRIPE_TOPUP_LINK_CUSTOM),
    },
    adsEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((from.VITE_ADS_CONTACT_EMAIL || '').trim()) ? (from.VITE_ADS_CONTACT_EMAIL || '').trim() : '',
  };
}

export const checkoutLive = (cfg: MonetisationConfig) => !!cfg.billboardLink;
export const topupLive = (cfg: MonetisationConfig, packId: string) => !!cfg.topupLinks[packId];

/** Append our reservation reference so a payment can be reconciled in the
 *  Stripe dashboard / webhook. Payment Links support client_reference_id.
 *  Customer-sets-price links also support prefilled_amount (smallest
 *  currency unit), so a custom top-up opens on Stripe at the amount typed
 *  in-game instead of the link's stored preset. The buyer can still edit
 *  it there; the webhook exact-pence check remains the guard. */
export function checkoutUrl(
  link: string,
  reference: string,
  item = '',
  opts: { prefilledAmountPence?: number; prefilledEmail?: string | null } = {},
): string {
  const valid = validStripeLink(link);
  if (!valid) return '';
  const u = new URL(valid);
  // Encode the item (top-up pack id / billboard slot) so the webhook can
  // validate amount against pack without trusting the browser later.
  // client_reference_id allows alphanumerics, dashes, underscores only.
  // 160 leaves room for a multi-billboard slot list (7 slots in a city)
  // while reference + slug stays inside Stripe's 200-char limit.
  const slug = item.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 160);
  u.searchParams.set('client_reference_id', (slug ? `${reference}__${slug}` : reference).slice(0, 200));
  const customPence = Number(/^custom_(\d+)p$/.exec(item)?.[1]);
  const prefill = opts.prefilledAmountPence ?? (Number.isSafeInteger(customPence) ? customPence : undefined);
  if (prefill !== undefined && Number.isSafeInteger(prefill) && prefill >= 100 && prefill <= 100_000)
    u.searchParams.set('prefilled_amount', String(prefill));
  // Receipt-email prefill ONLY for a signed-in account email, passed in by
  // the caller. Anonymous checkout passes nothing: whatever email they
  // type on Stripe's page is for the receipt alone and must never create
  // or link a UK Life account.
  const email = (opts.prefilledEmail || '').trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    u.searchParams.set('prefilled_email', email);
  return u.toString();
}

// ------------------------------------------------------------- top-up packs
export interface TopupPack {
  id: string;
  label: string;
  /** real price in GBP */
  priceGbp: number;
  /** in-game pounds credited AFTER verified payment (webhook), never before */
  gameMoney: number;
  blurb: string;
}

/** Owner-set exchange rate: £1 real = £10 in-game (10x), every pack. */
export const TOPUP_GAME_MONEY_PER_GBP = 10;

export const TOPUP_PACKS: TopupPack[] = [
  { id: 'gbp1', label: '£1 top-up', priceGbp: 1, gameMoney: 10, blurb: 'Bus fares, wings, breathing room.' },
  { id: 'gbp5', label: '£5 top-up', priceGbp: 5, gameMoney: 50, blurb: 'A proper little cushion. Still not real.' },
  { id: 'gbp10', label: '£10 top-up', priceGbp: 10, gameMoney: 100, blurb: 'Rent-week energy, landlord permitting.' },
  { id: 'gbp20', label: '£20 top-up', priceGbp: 20, gameMoney: 200, blurb: 'Sofa-escape fund, topped.' },
];

/** Custom top-ups use the same 10x rate, capped to limit fat-finger / abuse risk. */
export const CUSTOM_TOPUP_MIN_GBP = 1;
export const CUSTOM_TOPUP_MAX_GBP = 1000;
export const CUSTOM_TOPUP_MIN_PENCE = CUSTOM_TOPUP_MIN_GBP * 100;
export const CUSTOM_TOPUP_MAX_PENCE = CUSTOM_TOPUP_MAX_GBP * 100;
/** Any top-up — custom amount or a quick pack bought in quantity — is
 *  £1 minimum, £1,000 maximum per checkout, credited at 10x total paid. */
export const TOPUP_MIN_GBP = CUSTOM_TOPUP_MIN_GBP;
export const TOPUP_MAX_GBP = CUSTOM_TOPUP_MAX_GBP;
export const TOPUP_MIN_PENCE = CUSTOM_TOPUP_MIN_PENCE;
export const TOPUP_MAX_PENCE = CUSTOM_TOPUP_MAX_PENCE;

export interface CustomTopupQuote {
  /** Reservation/checkout item slug, e.g. custom_100000p for £1,000. */
  item: string;
  pricePence: number;
  priceGbp: number;
  gameMoney: number;
}

/** Parse a player-entered real-money amount. Accepts pounds and pence
 *  ("25", "25.50", optionally with £/commas); rejects anything outside
 *  £1–£1,000 or with more than 2 decimal places. */
export function customTopupQuote(raw: string | number): CustomTopupQuote | null {
  const text = String(raw).trim().replace(/^£/, '').replace(/[\s,]/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [pounds, pence = ''] = text.split('.');
  const pricePence = Number(pounds) * 100 + Number(pence.padEnd(2, '0'));
  if (!Number.isSafeInteger(pricePence) || pricePence < CUSTOM_TOPUP_MIN_PENCE || pricePence > CUSTOM_TOPUP_MAX_PENCE) return null;
  return {
    item: `custom_${pricePence}p`,
    pricePence,
    priceGbp: pricePence / 100,
    // £1 real = £10 in-game, so pence / 10 (e.g. 100000p -> £10,000).
    gameMoney: pricePence / 10,
  };
}

export const gbp = (n: number) => `£${n.toFixed(2)}`;

// -------------------------------------------------------- billboard enquiry
/** Fixed launch rate for every billboard slot, every city. */
export const BILLBOARD_PRICE_PER_WEEK_GBP = 25;
export const BILLBOARD_WEEKS = [1, 2, 4] as const;
/** Booking dialog opens on 1 week (£25) — a 2-week default read as a £50
 *  sticker shock before the buyer had chosen anything. */
export const DEFAULT_BILLBOARD_WEEKS = 1;

/** What the buyer's ad will look like on the board, updated live as they
 *  type. Falls back to honest placeholder copy, never invented claims. */
export function billboardPreviewCopy(business: string, headline: string): { head: string; sub: string } {
  const head = headline.trim().toUpperCase().slice(0, 42) || 'YOUR HEADLINE HERE';
  const sub = business.trim().slice(0, 60) || 'Your business name';
  return { head, sub };
}
/** Sanity cap for one booking (7 slots x 7 cities today). Stripe quantity
 *  on the £25 link = billboards x weeks, so max quantity is 49 x 4 = 196. */
export const BILLBOARD_MAX_BILLBOARDS = 49;

export interface BillboardEnquiry {
  business: string;
  email: string;
  headline: string;
  weeks: number;
  /** How many billboards (slots) in this booking; defaults to 1. */
  billboardCount?: number;
}

export function validateEnquiry(e: BillboardEnquiry): string[] {
  const errs: string[] = [];
  if (e.business.trim().length < 2) errs.push('Tell us the business name (2+ characters).');
  if (e.business.trim().length > 60) errs.push('Business name is too long (60 max).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.email.trim())) errs.push('That contact email doesn’t look right.');
  if (e.headline.trim().length < 3) errs.push('Give the ad a headline (3+ characters).');
  if (e.headline.trim().length > 42) errs.push('Headline must fit the board (42 characters max).');
  if (!(BILLBOARD_WEEKS as readonly number[]).includes(e.weeks)) errs.push('Pick 1, 2 or 4 weeks.');
  const count = e.billboardCount ?? 1;
  if (!Number.isInteger(count) || count < 1 || count > BILLBOARD_MAX_BILLBOARDS)
    errs.push(`Pick between 1 and ${BILLBOARD_MAX_BILLBOARDS} billboards.`);
  return errs;
}

export const billboardTotal = (weeks: number, billboardCount = 1, pricePerWeek: number = BILLBOARD_PRICE_PER_WEEK_GBP) =>
  Math.round(pricePerWeek * weeks * billboardCount * 100) / 100;

export interface BillboardQuote {
  weeks: number;
  billboardCount: number;
  /** Stripe Payment Link quantity: one £25 unit per billboard-week. */
  quantity: number;
  totalGbp: number;
  totalPence: number;
}

export function billboardQuote(weeks: number, billboardCount: number): BillboardQuote | null {
  if (!(BILLBOARD_WEEKS as readonly number[]).includes(weeks)) return null;
  if (!Number.isInteger(billboardCount) || billboardCount < 1 || billboardCount > BILLBOARD_MAX_BILLBOARDS) return null;
  const quantity = billboardCount * weeks;
  return { weeks, billboardCount, quantity, totalGbp: billboardTotal(weeks, billboardCount), totalPence: quantity * BILLBOARD_PRICE_PER_WEEK_GBP * 100 };
}

/** Reservation/checkout item for a (possibly multi-slot) billboard booking,
 *  e.g. "multi:London:bb-rye-lane+bb-thames:2b:2w". checkoutUrl() slugifies
 *  it to "multi_London_bb-rye-lane_bb-thames_2b_2w"; the webhook reads the
 *  trailing "<count>b_<weeks>w" and validates amount = £25 x count x weeks
 *  plus that the encoded slot list really has <count> slots. */
export function billboardReservationItem(cityName: string, slotIds: string[], weeks: number): string {
  const slots = [...new Set(slotIds.map((x) => x.trim()).filter(Boolean))];
  return `multi:${cityName}:${slots.join('+')}:${slots.length}b:${weeks}w`;
}

// -------------------------------------------------------------- reservations
export interface Reservation {
  reference: string;
  kind: 'billboard' | 'topup';
  /** multi:city:slot+slot:<count>b:<weeks>w for billboards; pack id or custom_<pence>p for top-ups */
  item: string;
  label: string;
  totalGbp: number;
  createdAt: number;
  expiresAt: number;
  status: 'reserved' | 'checkout-opened' | 'pending-verification' | 'claimed' | 'pending-review' | 'revoked' | 'expired';
  /** First time the server answered "pending" (no entitlement row). An
   *  abandoned checkout is expired once pending has been observed across
   *  PENDING_EXPIRY_MS — Stripe's webhook retries for ~3 days, so a paid
   *  checkout will have landed long before then. */
  firstPendingAt?: number;
  pendingChecks?: number;
  /** Per-reservation secret sent only to /api/entitlements when claiming.
   *  The server binds the fulfilled entitlement to it, so retrying a claim
   *  whose response was lost returns the same receipt — and nobody else
   *  can claim with just a leaked reference. Never put it in a Stripe URL. */
  claimToken?: string;
  /** Entitlement ids already applied to the save on this device. */
  claimedEntitlementIds?: string[];
  claimedAt?: number;
}

export const RESERVATION_MS = 48 * 60 * 60 * 1000;
/** A paid entitlement must stay claimable long after the 48h slot hold. */
export const CLAIM_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const STORE_KEY = 'uklife.reservations.v1';
const TOKEN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomToken(chars: number): string {
  try {
    const bytes = new Uint8Array(chars);
    globalThis.crypto.getRandomValues(bytes);
    return [...bytes].map((b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');
  } catch {
    // Very old browser without WebCrypto: still better than nothing, and
    // the server-side amount/reference validation remains the real guard.
    return Array.from({ length: chars }, () => TOKEN_ALPHABET[Math.floor(Math.random() * TOKEN_ALPHABET.length)]).join('');
  }
}

export function makeClaimToken(): string {
  return randomToken(32);
}

/** Reference doubles as the claim lookup key, so it carries ~80 bits of
 *  randomness (16 base36 chars) on top of the timestamp. Older 6-char
 *  references already in the wild still parse and claim normally. */
export function makeReference(kind: Reservation['kind'], now = Date.now()): string {
  const tag = kind === 'billboard' ? 'BB' : 'TU';
  return `UKL-${tag}-${now.toString(36).toUpperCase()}-${randomToken(16)}`;
}

export function makeReservation(kind: Reservation['kind'], item: string, label: string, totalGbp: number, now = Date.now()): Reservation {
  return {
    reference: makeReference(kind, now), kind, item, label, totalGbp,
    createdAt: now, expiresAt: now + RESERVATION_MS, status: 'reserved',
    claimToken: makeClaimToken(),
  };
}

export const reservationLive = (r: Reservation, now = Date.now()) => r.expiresAt > now;

/** How long observed-pending may run before a checkout counts abandoned. */
export const PENDING_EXPIRY_MS = 72 * 60 * 60 * 1000;

/** Abandoned checkouts must not pile up as forever-pending rows/polls:
 *  - 'reserved' with a claim token = minted by the current flow but the
 *    Stripe link was never opened, so it cannot have been paid; the 48h
 *    hold lapsing abandons it. (Legacy no-token reservations keep the
 *    30-day claim window: they may have paid before tokens existed.)
 *  - checkout opened but the server has said "pending" across 72h of
 *    checks: no payment landed, stop polling. Age alone never expires
 *    one — a buyer returning after a month must still claim a paid row
 *    on first poll. */
export const reservationAbandoned = (r: Reservation, now = Date.now()) =>
  r.status === 'expired' ||
  (r.status === 'reserved' && !!r.claimToken && now >= r.expiresAt) ||
  ((r.status === 'checkout-opened' || r.status === 'pending-verification') &&
    !!r.firstPendingAt && now - r.firstPendingAt >= PENDING_EXPIRY_MS);

/** Payment may exist and not yet claimed/closed. Includes plain 'reserved':
 *  reservations minted before the claim flow shipped (or by a service-worker
 *  cached older bundle) never got marked checkout-opened, yet the buyer may
 *  well have paid — asking the server is harmless, unpaid just reads
 *  'pending' and credits nothing. Deliberately ignores the 48h hold
 *  expiry: money paid is money owed. */
export const reservationClaimable = (r: Reservation, now = Date.now()) =>
  (r.status === 'reserved' || r.status === 'checkout-opened' ||
    r.status === 'pending-verification' || r.status === 'pending-review') &&
  !reservationAbandoned(r, now) &&
  now - r.createdAt < CLAIM_WINDOW_MS;

function readStore(): Reservation[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const arr = raw ? (JSON.parse(raw) as Reservation[]) : [];
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.reference === 'string') : [];
  } catch {
    return [];
  }
}

const keepReservation = (x: Reservation, now: number) =>
  !reservationAbandoned(x, now) &&
  (reservationLive(x, now) || reservationClaimable(x, now) ||
    (x.status === 'claimed' && now - x.createdAt < CLAIM_WINDOW_MS));

export function saveReservation(r: Reservation): Reservation[] {
  const now = Date.now();
  const all = [...readStore().filter((x) =>
    x.reference !== r.reference && keepReservation(x, now) &&
    // Re-reserving the same thing supersedes the never-opened earlier
    // attempt instead of stacking pending rows for every tap.
    !(r.status === 'reserved' && x.status === 'reserved' && x.kind === r.kind && x.item === r.item),
  ), r].slice(-20);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    /* private mode: reservation still shows for this session */
  }
  return all;
}

export function loadReservations(now = Date.now()): Reservation[] {
  return readStore().filter((r) => reservationLive(r, now));
}

/** Reservations the claim poller should ask the server about, newest first.
 *  Includes claimed reservations whose entitlement id is missing from the
 *  save's flags (e.g. a cloud download replaced the credited save): the
 *  same-token claim replays the receipt and re-applies it exactly once. */
export function loadClaimableReservations(now = Date.now(), appliedFlags: Record<string, unknown> = {}): Reservation[] {
  const stored = readStore();
  const kept = stored.filter((x) => keepReservation(x, now) ||
    (x.status === 'claimed' && now - x.createdAt < CLAIM_WINDOW_MS &&
      (x.claimedEntitlementIds || []).some((id) => !appliedFlags[`entitlement:${id}`])));
  if (kept.length !== stored.length) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(kept)); } catch { /* private mode */ }
  }
  return kept
    .filter((r) =>
      reservationClaimable(r, now) ||
      (r.status === 'claimed' && now - r.createdAt < CLAIM_WINDOW_MS &&
        (r.claimedEntitlementIds || []).some((id) => !appliedFlags[`entitlement:${id}`])))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Legacy reservations predate claim tokens; mint + persist one on demand. */
export function ensureClaimToken(r: Reservation): Reservation {
  if (r.claimToken) return r;
  const withToken = { ...r, claimToken: makeClaimToken() };
  saveReservation(withToken);
  return withToken;
}

/** A checkout return URL proves nothing (anyone can type it), so it only
 *  ever yields "pending verification" — never credit, never activation. */
export function checkoutReturnState(search: string): 'none' | 'pending-verification' | 'cancelled' {
  const p = new URLSearchParams(search);
  const v = p.get('checkout');
  if (v === 'success') return 'pending-verification';
  if (v === 'cancelled' || v === 'cancel') return 'cancelled';
  return 'none';
}
