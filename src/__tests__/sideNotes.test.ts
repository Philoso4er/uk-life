import { describe, expect, it } from 'vitest';
import { billboardAt, BILLBOARD_TAP_PAD } from '../game/render';
import { DEFAULT_BILLBOARD_WEEKS, billboardPreviewCopy, billboardQuote } from '../game/monetisation';
import { queuedPopupLabel, shouldShowPopup } from '../game/popupQueue';
import { calmFirstMinute, firstTen } from '../game/firstTen';
import { lifeCardFor, lifeCardText, rollSeed } from '../game/lifecard';
import { newSave } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { cityById } from '../game/cities';

const BORO = cityById('middlesbrough');
const PECK = cityById('peckwell');

describe('billboard tap target', () => {
  const bb = BORO.billboards[0];
  it('hits on the board itself', () => {
    expect(billboardAt(bb.x + bb.w / 2, bb.y + bb.h / 2, BORO)?.id).toBe(bb.id);
  });
  it('hits in the padded forgiveness area (was a miss -> walked to the door)', () => {
    // 0.6 tiles left of the board, 0.5 above, 0.9 below the legs
    expect(billboardAt(bb.x - 0.6, bb.y + bb.h / 2, BORO)?.id).toBe(bb.id);
    expect(billboardAt(bb.x + bb.w + 0.6, bb.y + bb.h / 2, BORO)?.id).toBe(bb.id);
    expect(billboardAt(bb.x + bb.w / 2, bb.y - 0.5, BORO)?.id).toBe(bb.id);
    expect(billboardAt(bb.x + bb.w / 2, bb.y + bb.h + 0.9, BORO)?.id).toBe(bb.id);
  });
  it('still misses well outside the pad', () => {
    expect(billboardAt(bb.x - BILLBOARD_TAP_PAD.x - 0.5, bb.y + bb.h / 2, BORO)).toBeUndefined();
    expect(billboardAt(bb.x + bb.w / 2, bb.y + bb.h + BILLBOARD_TAP_PAD.bottom + 0.5, BORO)).toBeUndefined();
  });
  it('every city board is tappable at its centre', () => {
    for (const city of [BORO, PECK, cityById('london'), cityById('lagos')])
      for (const b of city.billboards) expect(billboardAt(b.x + b.w / 2, b.y + b.h / 2, city)?.id).toBe(b.id);
  });
});

describe('billboard booking defaults + live preview copy', () => {
  it('defaults to 1 week / £25, not the £50 sticker shock', () => {
    expect(DEFAULT_BILLBOARD_WEEKS).toBe(1);
    expect(billboardQuote(DEFAULT_BILLBOARD_WEEKS, 1)?.totalGbp).toBe(25);
  });
  it('preview copy uppercases the headline and falls back honestly', () => {
    expect(billboardPreviewCopy('  Crumbs  ', 'hot rolls this way')).toEqual({ head: 'HOT ROLLS THIS WAY', sub: 'Crumbs' });
    expect(billboardPreviewCopy('', '')).toEqual({ head: 'YOUR HEADLINE HERE', sub: 'Your business name' });
    expect(billboardPreviewCopy('x'.repeat(80), 'y'.repeat(60)).head).toHaveLength(42);
  });
});

describe('pop-up queue (wait until you stop moving)', () => {
  it('queues while moving or travelling, shows when still', () => {
    expect(shouldShowPopup({ moving: true })).toBe(false);
    expect(shouldShowPopup({ moving: false, travelling: true })).toBe(false);
    expect(shouldShowPopup({ moving: false })).toBe(true);
  });
  it('urgent cards bypass the queue', () => {
    expect(shouldShowPopup({ moving: true, travelling: true, urgent: true })).toBe(true);
  });
  it('waiting pill label', () => {
    expect(queuedPopupLabel(0)).toBeNull();
    expect(queuedPopupLabel(1)).toContain('1 update waiting');
    expect(queuedPopupLabel(3)).toContain('3 updates waiting');
  });
});

describe('first 10 minutes: job -> cash -> rent', () => {
  it('fresh life: nothing done, next is the job board, HUD is calm', () => {
    const s = newSave('Test', randomAvatar(), 'middlesbrough');
    const f = firstTen(s, BORO);
    expect(f.steps.map((x) => x.done)).toEqual([false, false, false]);
    expect(f.next).toContain('Jobcentre');
    expect(f.complete).toBe(false);
    expect(calmFirstMinute(s)).toBe(true);
  });
  it('progresses in order and retires when sorted', () => {
    const s = newSave('Test', randomAvatar(), 'middlesbrough');
    s.job = 'barista';
    expect(firstTen(s, BORO).next).toContain('Clock in');
    expect(calmFirstMinute(s)).toBe(false); // full HUD once employed
    s.shifts = 1;
    const f = firstTen(s, BORO);
    expect(f.steps.map((x) => x.done)).toEqual([true, true, false]);
    expect(f.next).toContain('Fleecems');
    expect(f.next).toContain(`£${BORO.homes.flatshare.rent}/wk`);
    s.home = 'flatshare';
    expect(firstTen(s, BORO).complete).toBe(true);
  });
  it('older saves without the guide are never calm', () => {
    const s = newSave('Test', randomAvatar());
    s.flags.guide = 'done';
    expect(calmFirstMinute(s)).toBe(false);
  });
});

describe('shareable starting-roll life card', () => {
  it('is deterministic per save and honest about the starting hand', () => {
    const s = newSave('Dee', randomAvatar(), 'middlesbrough');
    const a = lifeCardFor(s, BORO);
    const b = lifeCardFor(s, BORO);
    expect(a).toEqual(b);
    expect(a.title).toBe('My Boro life');
    expect(a.hand.join(' ')).toContain('£120');
    expect(a.hand.join(' ')).toContain('sofa');
    expect(a.luck).toBeGreaterThanOrEqual(1);
    expect(a.luck).toBeLessThanOrEqual(100);
    expect(a.trait.length).toBeGreaterThan(3);
    expect(a.curse.length).toBeGreaterThan(3);
    expect(a.charm.length).toBeGreaterThan(3);
  });
  it('different lives roll differently (seed actually varies)', () => {
    const seeds = new Set(Array.from({ length: 50 }, (_, i) => rollSeed(`save-${i}`)));
    expect(seeds.size).toBeGreaterThan(45);
    const cards = new Set(
      Array.from({ length: 30 }, (_, i) => {
        const s = { ...newSave('X', randomAvatar(), 'peckwell'), id: `life-${i}` };
        const c = lifeCardFor(s, PECK);
        return `${c.trait}|${c.curse}|${c.charm}|${c.luck}`;
      }),
    );
    expect(cards.size).toBeGreaterThan(20);
  });
  it('share text carries title, roll and link', () => {
    const s = newSave('Dee', randomAvatar(), 'middlesbrough');
    const text = lifeCardText(lifeCardFor(s, BORO));
    expect(text).toContain('My Boro life');
    expect(text).toContain('Starting luck:');
    expect(text).toContain('uklife.vercel.app');
  });
});
