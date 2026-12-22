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
//   forgeable, so this module never credits game money or activates a
//   billboard. Real fulfilment = Stripe webhook (checkout.session.completed)
//   on a server/edge function verifying the signature, then writing the
//   entitlement. Until that exists, payments (if links are ever set) land in
//   "pending verification" and a human reconciles them. See
//   docs/monetisation-and-launch.md.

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
 *  Stripe dashboard / webhook. Payment Links support client_reference_id. */
export function checkoutUrl(link: string, reference: string, item = ''): string {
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
  status: 'reserved' | 'checkout-opened' | 'pending-verification';
}

export const RESERVATION_MS = 48 * 60 * 60 * 1000;
const STORE_KEY = 'uklife.reservations.v1';

export function makeReference(kind: Reservation['kind'], now = Date.now(), rand = Math.random): string {
  const tag = kind === 'billboard' ? 'BB' : 'TU';
  const body = Math.floor(rand() * 36 ** 6).toString(36).toUpperCase().padStart(6, '0');
  return `UKL-${tag}-${now.toString(36).toUpperCase()}-${body}`;
}

export function makeReservation(kind: Reservation['kind'], item: string, label: string, totalGbp: number, now = Date.now()): Reservation {
  return { reference: makeReference(kind, now), kind, item, label, totalGbp, createdAt: now, expiresAt: now + RESERVATION_MS, status: 'reserved' };
}

export const reservationLive = (r: Reservation, now = Date.now()) => r.expiresAt > now;

function readStore(): Reservation[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const arr = raw ? (JSON.parse(raw) as Reservation[]) : [];
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.reference === 'string') : [];
  } catch {
    return [];
  }
}

export function saveReservation(r: Reservation): Reservation[] {
  const all = [...readStore().filter((x) => x.reference !== r.reference && reservationLive(x)), r].slice(-10);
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

/** A checkout return URL proves nothing (anyone can type it), so it only
 *  ever yields "pending verification" — never credit, never activation. */
export function checkoutReturnState(search: string): 'none' | 'pending-verification' | 'cancelled' {
  const p = new URLSearchParams(search);
  const v = p.get('checkout');
  if (v === 'success') return 'pending-verification';
  if (v === 'cancelled' || v === 'cancel') return 'cancelled';
  return 'none';
}
