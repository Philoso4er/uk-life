import { describe, expect, it } from 'vitest';
import { effectiveDpr, labelAlphaForZoom } from '../game/engine';
import { CHUNK_TILES, chunkRangeForView, staticScaleFor } from '../game/render';
import { spriteScaleFor } from '../game/avatar';
import { TILE } from '../game/city';

describe('2D sharpness pass', () => {
  it('uses full DPR 3 on phones instead of capping at 2', () => {
    expect(effectiveDpr(390, 844, 3)).toBe(3);
    expect(effectiveDpr(390, 844, 2)).toBe(2);
    expect(effectiveDpr(390, 844, 1)).toBe(1);
  });

  it('bounds the backing store by pixel budget on big windows', () => {
    const dpr = effectiveDpr(2560, 1440, 2);
    expect(dpr).toBeLessThan(2);
    expect(2560 * 1440 * dpr * dpr).toBeLessThanOrEqual(9_000_001);
    expect(effectiveDpr(8000, 8000, 3)).toBe(1);
  });

  it('bakes static chunks at or above display scale, quantised, capped', () => {
    // phone default framing: dpr 3 x zoom ~1.16
    expect(staticScaleFor(3 * 1.16)).toBe(3.5);
    expect(staticScaleFor(2)).toBe(2);
    expect(staticScaleFor(1)).toBe(2); // floor: never below the old bake
    expect(staticScaleFor(3 * 1.97)).toBe(4); // zoomed right in: capped
    for (const s of [2.1, 2.6, 3.2, 3.9]) expect(staticScaleFor(s)).toBeGreaterThanOrEqual(s);
  });

  it('bakes sprites at or above display scale (never upscales a character)', () => {
    expect(spriteScaleFor(2.32)).toBe(2.5);
    expect(spriteScaleFor(3.48)).toBe(3.5);
    expect(spriteScaleFor(0.8)).toBe(1);
    for (const s of [1.1, 1.9, 2.7, 4.2, 5.9]) expect(spriteScaleFor(s)).toBeGreaterThanOrEqual(s);
  });

  it('fades floating labels out as you zoom out', () => {
    expect(labelAlphaForZoom(1)).toBe(1);
    expect(labelAlphaForZoom(1.7)).toBe(1);
    expect(labelAlphaForZoom(0.65)).toBeCloseTo(0.12);
    const mid = labelAlphaForZoom(0.8);
    expect(mid).toBeGreaterThan(0.12);
    expect(mid).toBeLessThan(1);
    // monotonic
    expect(labelAlphaForZoom(0.7)).toBeLessThan(labelAlphaForZoom(0.85));
  });

  it('chunk range covers the view and clamps to the city', () => {
    const cs = CHUNK_TILES * TILE;
    const r = chunkRangeForView({ x0: cs - 10, y0: 0, x1: cs + 10, y1: 100 }, 64, 60);
    expect(r.cx0).toBe(0);
    expect(r.cx1).toBe(1);
    expect(r.cy0).toBe(0);
    const edge = chunkRangeForView({ x0: -500, y0: -500, x1: 99999, y1: 99999 }, 64, 60);
    expect(edge).toEqual({ cx0: 0, cy0: 0, cx1: 7, cy1: 7 });
  });
});
