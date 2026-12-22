import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import {
  BILLBOARD_MAX_BILLBOARDS, BILLBOARD_PRICE_PER_WEEK_GBP, CUSTOM_TOPUP_MAX_GBP, CUSTOM_TOPUP_MIN_GBP,
  TOPUP_GAME_MONEY_PER_GBP, TOPUP_MAX_GBP, TOPUP_MIN_GBP, TOPUP_PACKS,
  billboardQuote, billboardReservationItem, billboardTotal,
  checkoutReturnState, checkoutUrl, customTopupQuote, makeReservation,
  monetisationConfig, reservationClaimable, reservationLive, validStripeLink, validateEnquiry,
} from '../game/monetisation';
import { CITIES } from '../game/cities';

describe('stripe link safety', () => {
  it('accepts only https Stripe-hosted checkout links', () => {
    expect(validStripeLink('https://buy.stripe.com/test_123')).toContain('buy.stripe.com');
    expect(validStripeLink('https://checkout.stripe.com/c/pay/cs_123')).toContain('checkout.stripe.com');
    for (const bad of ['', undefined, null, 'http://buy.stripe.com/x', 'https://buy.stripe.com.evil.example/x', 'https://evil.example/?buy.stripe.com', 'not a url', 'javascript:alert(1)'])
      expect(validStripeLink(bad as string)).toBe('');
  });
  it('no env = graceful no-key config; bad env is ignored, not opened', () => {
    const none = monetisationConfig({});
    expect(none.billboardLink).toBe('');
    expect(Object.values(none.topupLinks)).toEqual(['', '', '', '', '']);
    const bad = monetisationConfig({ VITE_STRIPE_BILLBOARD_LINK: 'https://example.com/pay', VITE_ADS_CONTACT_EMAIL: 'nope' });
    expect(bad.billboardLink).toBe('');
    expect(bad.adsEmail).toBe('');
  });
  it('checkout URL carries the reservation reference', () => {
    const u = checkoutUrl('https://buy.stripe.com/test_123', 'UKL-BB-ABC');
    expect(new URL(u).searchParams.get('client_reference_id')).toBe('UKL-BB-ABC');
    expect(checkoutUrl('https://example.com/pay', 'UKL-BB-ABC')).toBe('');
  });
  it('custom amount prefills Stripe via prefilled_amount (pence), packs do not', () => {
    const custom = new URL(checkoutUrl('https://buy.stripe.com/test_custom', 'UKL-TU-ABC', 'custom_3700p'));
    expect(custom.searchParams.get('prefilled_amount')).toBe('3700'); // £37 typed -> £37.00 on Stripe, not the £5 preset
    expect(custom.searchParams.get('client_reference_id')).toBe('UKL-TU-ABC__custom_3700p');
    const pack = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-TU-ABC', 'gbp5'));
    expect(pack.searchParams.get('prefilled_amount')).toBeNull();
    // Out-of-cap prefills are never emitted.
    expect(new URL(checkoutUrl('https://buy.stripe.com/test_custom', 'UKL-TU-ABC', 'custom_100100p')).searchParams.get('prefilled_amount')).toBeNull();
  });
  it('Stripe receipt email is prefilled only when a signed-in email is passed; anonymous passes nothing', () => {
    const anon = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-TU-ABC', 'gbp5'));
    expect(anon.searchParams.get('prefilled_email')).toBeNull();
    const anonNull = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-TU-ABC', 'gbp5', { prefilledEmail: null }));
    expect(anonNull.searchParams.get('prefilled_email')).toBeNull();
    const signedIn = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-TU-ABC', 'gbp5', { prefilledEmail: ' Dee@Example.com ' }));
    expect(signedIn.searchParams.get('prefilled_email')).toBe('dee@example.com');
    const junk = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-TU-ABC', 'gbp5', { prefilledEmail: 'not-an-email' }));
    expect(junk.searchParams.get('prefilled_email')).toBeNull();
  });
  it('a success return is only ever pending verification, never credit', () => {
    expect(checkoutReturnState('?checkout=success')).toBe('pending-verification');
    expect(checkoutReturnState('?checkout=cancelled')).toBe('cancelled');
    expect(checkoutReturnState('')).toBe('none');
    expect(checkoutReturnState('?checkout=success&credited=9999')).toBe('pending-verification');
  });
});

describe('billboard enquiry + reservations', () => {
  it('validates enquiry fields and week options', () => {
    expect(validateEnquiry({ business: 'Crumbs', email: 'a@b.co', headline: 'HOT ROLLS', weeks: 2 })).toEqual([]);
    expect(validateEnquiry({ business: '', email: 'nope', headline: 'x'.repeat(43), weeks: 3 }).length).toBe(4);
  });
  it('billboards are a fixed £25/week launch rate, every slot, every city', () => {
    expect(BILLBOARD_PRICE_PER_WEEK_GBP).toBe(25);
    expect(billboardTotal(1)).toBe(25);
    expect(billboardTotal(2)).toBe(50);
    expect(billboardTotal(4)).toBe(100);
    for (const city of CITIES) for (const bb of city.billboards) expect(bb.price).toBe(25);
  });
  it('multiple billboards: total and Stripe quantity are billboards x weeks', () => {
    expect(billboardTotal(2, 3)).toBe(150); // 3 boards x 2 weeks x £25
    expect(billboardTotal(4, 7)).toBe(700);
    expect(billboardQuote(2, 3)).toEqual({ weeks: 2, billboardCount: 3, quantity: 6, totalGbp: 150, totalPence: 15000 });
    expect(billboardQuote(1, 1)).toMatchObject({ quantity: 1, totalGbp: 25 });
    for (const bad of [[3, 1], [2, 0], [2, -1], [2, 1.5], [2, BILLBOARD_MAX_BILLBOARDS + 1]] as const)
      expect(billboardQuote(bad[0], bad[1])).toBeNull();
    expect(validateEnquiry({ business: 'Crumbs', email: 'a@b.co', headline: 'HOT ROLLS', weeks: 2, billboardCount: 3 })).toEqual([]);
    expect(validateEnquiry({ business: 'Crumbs', email: 'a@b.co', headline: 'HOT ROLLS', weeks: 2, billboardCount: 0 }).length).toBe(1);
    // Slot ids are unique per city, so a multi-slot booking is unambiguous.
    for (const city of CITIES) expect(new Set(city.billboards.map((b) => b.id)).size).toBe(city.billboards.length);
  });
  it('multi-billboard reservation item encodes slots, count and weeks for checkout', () => {
    const item = billboardReservationItem('London', ['bb-rye-lane', 'bb-thames', 'bb-rye-lane'], 2);
    expect(item).toBe('multi:London:bb-rye-lane+bb-thames:2b:2w'); // deduped
    const u = checkoutUrl('https://buy.stripe.com/test_123', 'UKL-BB-ABC123-XYZ789', item);
    expect(new URL(u).searchParams.get('client_reference_id')).toBe('UKL-BB-ABC123-XYZ789__multi_London_bb-rye-lane_bb-thames_2b_2w');
    // A whole city's 7 slots survive slug truncation with the suffix intact.
    const city = CITIES.find((c) => c.id === 'middlesbrough')!;
    const all = billboardReservationItem(city.shortName, city.billboards.map((b) => b.id), 4);
    const slug = new URL(checkoutUrl('https://buy.stripe.com/test_123', 'UKL-BB-ABC123-XYZ789', all)).searchParams.get('client_reference_id')!;
    expect(slug.endsWith('_7b_4w')).toBe(true);
    expect((slug.match(/bb-/g) || []).length).toBe(7);
    expect(slug.length).toBeLessThanOrEqual(200);
  });
  it('reservations expire after 48h and carry a reference', () => {
    const r = makeReservation('billboard', 'Peckwell:bb-1:2w', 'Slot', 50, 1_000_000);
    expect(r.reference).toMatch(/^UKL-BB-[A-Z0-9]+-[A-Z0-9]{16}$/); // ~80-bit random tail: claim lookup key
    expect(r.claimToken).toMatch(/^[A-Z0-9]{32}$/);
    expect(reservationLive(r, 1_000_000 + 47 * 3600_000)).toBe(true);
    expect(reservationLive(r, 1_000_000 + 49 * 3600_000)).toBe(false);
    // Paid money stays claimable long after the 48h hold lapses.
    const opened = { ...r, status: 'checkout-opened' as const };
    expect(reservationClaimable(opened, 1_000_000 + 49 * 3600_000)).toBe(true);
    expect(reservationClaimable(opened, 1_000_000 + 31 * 24 * 3600_000)).toBe(false);
    // Legacy reservations never got marked checkout-opened (pre-claim-flow
    // bundle / SW cache) yet may have been paid: still claim-polled.
    expect(reservationClaimable(r, 1_000_000)).toBe(true);
    expect(reservationClaimable(r, 1_000_000 + 31 * 24 * 3600_000)).toBe(false);
    expect(reservationClaimable({ ...opened, status: 'claimed' as const }, 1_000_000)).toBe(false);
  });
  it('top-up packs are clean 10x: £1 = £10 in-game', () => {
    expect(TOPUP_GAME_MONEY_PER_GBP).toBe(10);
    expect(TOPUP_PACKS.map((p) => [p.id, p.priceGbp, p.gameMoney])).toEqual([
      ['gbp1', 1, 10], ['gbp5', 5, 50], ['gbp10', 10, 100], ['gbp20', 20, 200],
    ]);
    for (const p of TOPUP_PACKS) expect(p.gameMoney).toBe(p.priceGbp * TOPUP_GAME_MONEY_PER_GBP);
  });
  it('custom top-up: £1–£1,000 at 10x, exact pence encoded for checkout', () => {
    expect(CUSTOM_TOPUP_MIN_GBP).toBe(1);
    expect(CUSTOM_TOPUP_MAX_GBP).toBe(1000);
    expect(TOPUP_MIN_GBP).toBe(1); // any top-up: £1 min, £1,000 max per checkout
    expect(TOPUP_MAX_GBP).toBe(1000);
    expect(customTopupQuote('1')).toEqual({ item: 'custom_100p', pricePence: 100, priceGbp: 1, gameMoney: 10 });
    expect(customTopupQuote('1000')).toEqual({ item: 'custom_100000p', pricePence: 100000, priceGbp: 1000, gameMoney: 10000 });
    expect(customTopupQuote('£1,000.00')?.gameMoney).toBe(10000);
    expect(customTopupQuote('25.50')).toMatchObject({ item: 'custom_2550p', priceGbp: 25.5, gameMoney: 255 });
    for (const bad of ['', '0', '0.99', '1000.01', '1001', '-5', '1.234', 'abc', '1e3']) expect(customTopupQuote(bad)).toBeNull();
    const q = customTopupQuote(1000)!;
    const u = checkoutUrl('https://buy.stripe.com/test_custom', 'UKL-TU-ABC123-XYZ789', q.item);
    expect(new URL(u).searchParams.get('client_reference_id')).toBe('UKL-TU-ABC123-XYZ789__custom_100000p');
    const cfg = monetisationConfig({ VITE_STRIPE_TOPUP_LINK_CUSTOM: 'https://buy.stripe.com/test_custom' });
    expect(cfg.topupLinks.custom).toContain('buy.stripe.com');
  });
});

describe('landing/SEO + legal pages', () => {
  const read = (f: string) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  it('index has seven-city title, OG/Twitter, canonical, JSON-LD, noscript', () => {
    const html = read('index.html');
    for (const city of ['Peckwell', 'Middlesbrough', 'Manchester', 'Hartlepool', 'Sunderland', 'London', 'Lagos']) expect(html).toContain(city);
    for (const needle of ['og:image', 'twitter:card', 'rel="canonical"', 'application/ld+json', '<noscript>', '/privacy.html', '/terms.html']) expect(html).toContain(needle);
    expect(fs.existsSync(new URL('../../public/og.png', import.meta.url))).toBe(true);
    expect(read('public/robots.txt')).toContain('sitemap.xml');
    expect(read('public/sitemap.xml')).toContain('privacy.html');
  });
  it('static legal pages match the in-game promises', () => {
    const privacy = read('public/privacy.html');
    const terms = read('public/terms.html');
    const legal = read('src/ui/Legal.tsx');
    for (const needle of ['never sell', 'game money is not real money', 'Stripe']) { expect(privacy).toContain(needle); expect(legal).toContain(needle); }
    for (const needle of ['no cash value', 'labelled as advertising', 'fictional']) { expect(terms).toContain(needle); expect(legal).toContain(needle); }
  });
  it('no secret keys anywhere in the new monetisation surface', () => {
    for (const f of ['src/game/monetisation.ts', 'src/ui/Monetisation.tsx', '.env.example', 'docs/monetisation-and-launch.md']) {
      const s = read(f);
      expect(s).not.toMatch(/sk_(live|test)_[A-Za-z0-9]{8,}/);
      expect(s).not.toMatch(/whsec_[A-Za-z0-9]{8,}/);
    }
  });
});
