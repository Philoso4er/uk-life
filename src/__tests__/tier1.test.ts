import { describe, expect, it } from 'vitest';
import { approachSpeed, clampZoomFactor } from '../game/engine';
import { FAKE_ADS, fakeAdFor } from '../game/render';
import { GUIDE_STEPS } from '../game/guide';
import { ACTIVE_CITY } from '../game/cities';

describe('tier1 movement feel', () => {
  it('accelerates and decelerates smoothly, never overshoots', () => {
    expect(approachSpeed(0, 4.3, 0.016)).toBeGreaterThan(0);
    expect(approachSpeed(0, 4.3, 0.016)).toBeLessThan(4.3);
    expect(approachSpeed(4.3, 0, 0.016)).toBeLessThan(4.3);
    expect(approachSpeed(4.29, 4.3, 1)).toBe(4.3);
    expect(approachSpeed(0.1, 0, 1)).toBe(0);
  });
  it('zoom factor clamps', () => {
    expect(clampZoomFactor(0.1)).toBe(0.65);
    expect(clampZoomFactor(9)).toBe(1.7);
    expect(clampZoomFactor(1)).toBe(1);
  });
});
describe('tier1 billboards', () => {
  it('every slot has an in-world fake ad, none say YOUR AD HERE', () => {
    for (const bb of ACTIVE_CITY.billboards) {
      const ad = fakeAdFor(bb);
      expect(ACTIVE_CITY.fakeAds ?? FAKE_ADS).toContain(ad);
      expect(ad.head).not.toContain('YOUR AD');
    }
  });
});
describe('tier1 onboarding', () => {
  it('guide runs past first shift to social + evening, all any-hour', () => {
    expect(GUIDE_STEPS.map((g) => g.goal)).toEqual(['sausage', 'job', 'shift', 'chat', 'dm', 'pint', 'empire']);
  });
});
