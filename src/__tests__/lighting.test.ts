import { describe, expect, it } from 'vitest';
import { gradeFor, lowerPoint, raisePoint, screenFromWorld, smoothZoom, sunState, worldFromScreen } from '../game/lighting';

describe('sunState', () => {
  it('midday summer is full day, short shadows, no glow', () => {
    const s = sunState(13, 7);
    expect(s.dark).toBe(0);
    expect(s.glow).toBe(0);
    expect(Math.abs(s.shadowX)).toBeLessThan(6);
    expect(s.shadowAlpha).toBeGreaterThan(0.15);
  });
  it('midnight is dark with glowing windows and no sun shadow', () => {
    const s = sunState(0, 12);
    expect(s.dark).toBe(1);
    expect(s.glow).toBe(1);
    expect(s.shadowAlpha).toBe(0);
  });
  it('morning shadows point west, evening east, dusk is warm and long', () => {
    expect(sunState(8, 7).shadowX).toBeLessThan(0);
    expect(sunState(19, 7).shadowX).toBeGreaterThan(0);
    const dusk = sunState(20.5, 7);
    expect(dusk.warmth).toBeGreaterThan(0.5);
    expect(Math.hypot(dusk.shadowX, dusk.shadowY)).toBeGreaterThan(Math.hypot(sunState(13, 7).shadowX, sunState(13, 7).shadowY));
  });
  it('winter dusk comes earlier than summer dusk', () => {
    expect(sunState(18, 12).dark).toBeGreaterThan(sunState(18, 7).dark);
  });
  it('night grade stays readable (alpha capped)', () => {
    expect(gradeFor(sunState(0, 12)).alpha).toBeLessThanOrEqual(0.45);
    expect(gradeFor(sunState(13, 7)).alpha).toBe(0);
    expect(gradeFor(sunState(13, 7), 1).alpha).toBeGreaterThan(0);
  });
});

describe('projection + camera mapping', () => {
  it('oblique raise/lower round-trips exactly', () => {
    const p = raisePoint(100, 200, 48);
    expect(lowerPoint(p.x, p.y, 48)).toEqual({ x: 100, y: 200 });
    expect(p.y).toBeLessThan(200);
  });
  it('screen<->world round-trips at several zooms/cameras', () => {
    for (const zoom of [0.5, 1, 1.7, 3.2]) {
      const w = worldFromScreen(123, 456, 800, 600, 390, 844, zoom);
      const s = screenFromWorld(w.x, w.y, 800, 600, 390, 844, zoom);
      expect(s.x).toBeCloseTo(123, 6);
      expect(s.y).toBeCloseTo(456, 6);
    }
  });
  it('zoom smoothing converges without overshoot', () => {
    let z = 1;
    for (let i = 0; i < 120; i++) z = smoothZoom(z, 1.7, 1 / 60);
    expect(z).toBeCloseTo(1.7, 3);
    expect(smoothZoom(1.7, 1.7, 0.016)).toBe(1.7);
  });
});
