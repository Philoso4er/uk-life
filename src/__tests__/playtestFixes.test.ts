// Orbit playtest fixes (2026-12-23): stale billboard copy is UI text
// (covered by review), the rest is pinned here.
import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../game/actions';
import { randomAvatar } from '../game/avatar';
import { cityById } from '../game/cities';
import { newSave, shiftPay } from '../game/economy';
import { buildingTapEnters } from '../game/engine';
import { firstTen } from '../game/firstTen';
import { guideStepsFor, jobcentreShutAt } from '../game/guide';
import {
  PENDING_EXPIRY_MS, makeReservation, reservationAbandoned, reservationClaimable,
} from '../game/monetisation';
import type { LondonTime } from '../game/time';

const PECK = cityById('peckwell');
const at = (dayIdx: number, hh: number): LondonTime =>
  ({ dayIdx, day: 'Mon', hh, mm: 0, month: 12, dateKey: '2026-12-23', label: '' });

describe('abandoned checkouts expire instead of piling up pending', () => {
  const t0 = 1_000_000_000;
  it('never-opened reservation abandons when the 48h hold lapses', () => {
    const r = makeReservation('topup', 'gbp1', '£1 top-up', 1, t0);
    expect(reservationAbandoned(r, t0 + 47 * 3600_000)).toBe(false);
    expect(reservationAbandoned(r, t0 + 49 * 3600_000)).toBe(true);
    expect(reservationClaimable(r, t0 + 49 * 3600_000)).toBe(false);
  });
  it('legacy no-token reservation keeps its 30-day claim window', () => {
    const r = { ...makeReservation('topup', 'gbp1', '£1 top-up', 1, t0), claimToken: undefined };
    expect(reservationAbandoned(r, t0 + 49 * 3600_000)).toBe(false);
    expect(reservationClaimable(r, t0 + 49 * 3600_000)).toBe(true);
  });
  it('opened checkout expires only after 72h of observed pending, never on age alone', () => {
    const opened = { ...makeReservation('billboard', 'multi:x', 'board', 25, t0), status: 'checkout-opened' as const };
    // Returning a month later, first poll must still claim a paid row.
    expect(reservationAbandoned(opened, t0 + 29 * 24 * 3600_000)).toBe(false);
    const pending = { ...opened, firstPendingAt: t0, pendingChecks: 3 };
    expect(reservationAbandoned(pending, t0 + PENDING_EXPIRY_MS - 1)).toBe(false);
    expect(reservationAbandoned(pending, t0 + PENDING_EXPIRY_MS)).toBe(true);
    expect(reservationClaimable(pending, t0 + PENDING_EXPIRY_MS)).toBe(false);
  });
});

describe('late-night new player: kiosk route, no waiting for morning', () => {
  it('jobcentre shut at 3am and weekends, open weekday daytime', () => {
    expect(jobcentreShutAt(at(2, 3))).toBe(true);
    expect(jobcentreShutAt(at(5, 11))).toBe(true); // Saturday
    expect(jobcentreShutAt(at(2, 11))).toBe(false);
  });
  it('guide job step names the 24/7 kiosk at night', () => {
    const step = guideStepsFor(PECK).find((g) => g.goal === 'job')!;
    // Text reads real London time; whichever it is now, it must mention
    // the kiosk route rather than only the shut building.
    expect(step.text(newSave('T', randomAvatar()))).toContain('kiosk');
  });
  it('first-ten nudge names the kiosk at 3am', () => {
    const s = newSave('T', randomAvatar());
    expect(firstTen(s, PECK, at(2, 3)).next).toContain('kiosk outside (24/7)');
    expect(firstTen(s, PECK, at(2, 11)).next).toContain('job board');
  });
});

describe('early money: starter shift no longer pays ~£77', () => {
  it('perfect barista shift lands in the £35-46 band, poor shift still pays', () => {
    const barista = PECK.jobs.barista;
    const perfect = shiftPay(barista, 1, 1.05); // typical good-mood mult
    expect(perfect).toBeGreaterThanOrEqual(35);
    expect(perfect).toBeLessThanOrEqual(46);
    expect(shiftPay(barista, 0)).toBeGreaterThan(15);
    // Two perfect shifts no longer cover a week's £165 flatshare rent.
    expect(perfect * 2).toBeLessThan(PECK.homes.flatshare.rent);
  });
});

describe('accidental doorways at low zoom', () => {
  const crumbs = PECK.buildings.find((b) => b.id === 'crumbs')!;
  it('zoomed out, body tap walks there without auto-entering', () => {
    expect(buildingTapEnters(crumbs, crumbs.x + 0.5, crumbs.y + 0.5, 0.65)).toBe(false);
  });
  it('zoomed out, door tap still enters; normal zoom unchanged', () => {
    const doorX = crumbs.x + crumbs.door + 0.5;
    const doorY = crumbs.y + crumbs.h + 0.55;
    expect(buildingTapEnters(crumbs, doorX, doorY - 1, 0.65)).toBe(true);
    expect(buildingTapEnters(crumbs, crumbs.x + 0.5, crumbs.y + 0.5, 1)).toBe(true);
  });
});

describe('Breakfast of champions: any Crumbs meal counts', () => {
  it('steak bake and doughnut tick the goal, not just sausage rolls', () => {
    for (const id of ['sroll', 'vroll', 'steak', 'donut'])
      expect(ACTIONS.find((a) => a.id === id)?.goal, id).toBe('sausage');
  });
  it('guide says any bite counts', () => {
    const step = guideStepsFor(PECK).find((g) => g.goal === 'sausage')!;
    expect(step.text(newSave('T', randomAvatar()))).toContain('any bite counts');
  });
});
