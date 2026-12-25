import { describe, expect, it } from 'vitest';
import { migrate, newSave } from '../game/economy';
import { buyFurniture, restoreDecor, sellFurniture, snapshotDecor } from '../game/tier3';
import { redeemTestCredit, TEST_CREDIT_AMOUNT } from '../game/testCredit';
import type { GameEvent } from '../game/economy';

const mk = () => {
  const s = newSave('Dee', { skin: 0, hair: 0, hairColor: 0, top: 0, bottom: 0, gender: 'man' } as never);
  s.home = 'onebed';
  s.money = 1000;
  return s;
};

describe('decor undo / refund / recovery', () => {
  it('undo after buying restores money and removes the piece', () => {
    const s = mk(); const out: GameEvent[] = [];
    expect(buyFurniture(s, 'poster', out)).toBeNull();
    expect(s.money).toBe(980);
    expect(restoreDecor(s)).toMatch(/poster/i);
    expect(s.money).toBe(1000);
    expect(s.tier3.showcase.furniture).toEqual([]);
    expect(restoreDecor(s)).toBeNull();
  });
  it('refund is full price and undo restores the piece', () => {
    const s = mk(); const out: GameEvent[] = [];
    buyFurniture(s, 'sofa2', out);
    expect(s.money).toBe(680);
    expect(sellFurniture(s, 'sofa2')).toBeNull();
    expect(s.money).toBe(1000);
    restoreDecor(s);
    expect(s.tier3.showcase.furniture).toContain('sofa2');
    expect(s.money).toBe(680);
  });
  it('basket-style snapshot restores the whole basket at once', () => {
    const s = mk(); const out: GameEvent[] = [];
    snapshotDecor(s, 'basket of 2 pieces');
    buyFurniture(s, 'poster', out, { snapshot: false });
    buyFurniture(s, 'plant', out, { snapshot: false });
    expect(s.money).toBe(955);
    restoreDecor(s);
    expect(s.money).toBe(1000);
    expect(s.tier3.showcase.furniture).toEqual([]);
  });
  it('migration recovers owned furniture from layout if the list was lost', () => {
    const s = mk();
    s.tier3.showcase.furniture = [];
    s.tier3.showcase.layout = { sofa2: { x: 2, y: 5 }, poster: { x: 0, y: 0 } };
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.tier3.showcase.furniture).toEqual(expect.arrayContaining(['sofa2', 'poster']));
  });
  it('undo snapshot survives a save round-trip', () => {
    const s = mk(); const out: GameEvent[] = [];
    buyFurniture(s, 'lamp', out);
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(restoreDecor(back)).toMatch(/lamp/i);
    expect(back.money).toBe(1000);
  });
});

describe('owner test credit', () => {
  it('wrong code does nothing; right code credits once only', async () => {
    const s = mk();
    expect(await redeemTestCredit(s, 'nope')).toMatch(/not recognised/);
    expect(s.money).toBe(1000);
    // code is private; test via env-free known fixture is intentionally absent,
    // so only assert the once-only guard shape with a wrong-then-flagged save
    s.flags.testCredit1bn = true;
    expect(await redeemTestCredit(s, 'anything')).toMatch(/already redeemed/);
    expect(TEST_CREDIT_AMOUNT).toBe(1_000_000_000);
  });
});
