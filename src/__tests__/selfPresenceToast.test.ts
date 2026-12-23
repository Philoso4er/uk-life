import { describe, expect, it, vi } from 'vitest';
import { randomAvatar } from '../game/avatar';
import { pendingReviewMessage } from '../game/entitlementClaim';
import type { Reservation } from '../game/monetisation';
import { CompositeTransport } from '../net/composite';
import { LocalTransport } from '../net/local';
import { isSelfState, presencePeers, type NetHandlers, type PlayerState, type SocialWire, type Transport } from '../net/types';
import { pushToast, toastDurationMs, type ToastLike } from '../ui/toast';

const player = (id: string, pid: string | undefined, name = 'Dee', city = 'peckwell'): PlayerState =>
  ({ id, pid, name, avatar: randomAvatar(), x: 10, y: 19, facing: 'down', moving: false, city }) as PlayerState;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const handlers = (over: Partial<NetHandlers> = {}): NetHandlers => ({
  onState: () => {}, onLeave: () => {}, onSocial: () => {}, onCount: () => {}, ...over,
});

describe('self-dedupe: my other tab is me, not a second player', () => {
  const me = player('save1.tabA', 'save1');

  it('isSelfState matches by network id, save id, and legacy id prefix', () => {
    expect(isSelfState(me, player('save1.tabA', 'save1'))).toBe(true); // same tab echo
    expect(isSelfState(me, player('save1.tabB', 'save1'))).toBe(true); // checkout-return tab
    expect(isSelfState(me, player('save1.tabB', undefined))).toBe(true); // pre-pid client, id prefix
    expect(isSelfState(player('save1.tabA', undefined), player('save1.tabB', 'save1'))).toBe(true);
    expect(isSelfState(me, player('save2.tabA', 'save2', 'Bob'))).toBe(false);
    expect(isSelfState(null, me)).toBe(false);
  });

  it('presencePeers counts each person once and never returns me as a peer', () => {
    const bobOld = { ...player('save2.old', 'save2', 'Bob'), x: 11 };
    const bobNew = { ...player('save2.new', 'save2', 'Bob'), x: 12 };
    const { count, peers } = presencePeers(
      {
        'save1.tabA': [{ p: me, at: 100 }],
        'save1.tabB': [{ p: player('save1.tabB', 'save1'), at: 200 }], // checkout tab
        'save2.old': [{ p: bobOld, at: 100 }], // reconnect ghost
        'save2.new': [{ p: bobNew, at: 300 }],
      },
      me,
    );
    expect(count).toBe(2); // Dee + Bob, not 4 sockets
    expect(peers).toHaveLength(1);
    expect(peers[0]).toMatchObject({ pid: 'save2', x: 12 }); // freshest meta wins
  });

  it('presencePeers still counts me before my own entry syncs back', () => {
    const { count, peers } = presencePeers({ 'save2.a': [{ p: player('save2.a', 'save2', 'Bob'), at: 1 }] }, me);
    expect(count).toBe(2);
    expect(peers.map((p) => p.pid)).toEqual(['save2']);
  });

  it('LocalTransport: checkout-return tab neither appears nor inflates the count', async () => {
    const room = 'test-self-' + Math.random();
    const tabA = new LocalTransport(room);
    const tabB = new LocalTransport(room); // same save, new tab (checkout return)
    const bob = new LocalTransport(room);
    const seenByA: PlayerState[] = [];
    let countA = 0;
    await tabA.start(player('save1.tabA', 'save1'), handlers({ onState: (p) => seenByA.push(p), onCount: (n) => (countA = n) }));
    await tabB.start(player('save1.tabB', 'save1'), handlers());
    await wait(50);
    expect(seenByA).toHaveLength(0); // no duplicate Dee to message/interact with
    expect(countA).toBe(1); // not "2 online"
    await bob.start(player('save2.tabA', 'save2', 'Bob'), handlers());
    await wait(50);
    expect(seenByA.length).toBeGreaterThan(0);
    expect(seenByA.every((p) => p.pid === 'save2')).toBe(true); // Bob only, never Dee
    expect(countA).toBe(2);
    tabB.stop(); // my other tab closing changes nothing
    await wait(50);
    expect(countA).toBe(2);
    bob.stop();
    await wait(50);
    expect(countA).toBe(1);
    tabA.stop();
  });

  it('CompositeTransport world counts collapse duplicate tabs and ignore my ghost', async () => {
    class Fake implements Transport {
      mode = 'local' as const;
      h: NetHandlers | null = null;
      async start(_me: PlayerState, h: NetHandlers) { this.h = h; }
      sendState() {}
      retrack() {}
      sendSocial(_m: SocialWire) {}
      stop() {}
    }
    const city = new Fake();
    const global = new Fake();
    const t = new CompositeTransport(city, global);
    const onWorldCounts = vi.fn();
    await t.start(player('save1.tabA', 'save1', 'Dee', 'london'), handlers({ onWorldCounts }));
    global.h!.onState(player('save1.tabB', 'save1', 'Dee', 'peckwell')); // my checkout tab, elsewhere
    global.h!.onState(player('save2.old', 'save2', 'Bob', 'london'));
    global.h!.onState(player('save2.new', 'save2', 'Bob', 'london')); // Bob reconnected
    expect(onWorldCounts).toHaveBeenLastCalledWith({ london: 2 }); // Dee + Bob once each
    t.stop();
  });
});

describe('payment toasts stay readable', () => {
  it('duration scales with length and important messages get a floor', () => {
    expect(toastDurationMs('Saved.')).toBe(3800);
    const mismatch = pendingReviewMessage(
      { kind: 'topup', label: '£5 top-up', totalGbp: 5, reference: 'UKL-TU-ABC123-XYZ789' } as Reservation,
      { otherCredited: true },
    );
    expect(toastDurationMs(mismatch, { important: true })).toBeGreaterThanOrEqual(9000);
    expect(toastDurationMs('x'.repeat(500), { important: true })).toBe(14000); // capped
    expect(toastDurationMs('a'.repeat(120))).toBeGreaterThan(toastDurationMs('a'.repeat(20)));
  });

  it('routine toasts never evict an important one', () => {
    const imp: ToastLike = { id: 1, text: 'payment', important: true };
    const routine: ToastLike = { id: 2, text: 'moodlet' };
    const another: ToastLike = { id: 3, text: 'weather' };
    // payment + routine on screen: next routine evicts the routine, not payment
    expect(pushToast([imp, routine], another).map((t) => t.id)).toEqual([1, 3]);
    // screen full of payment messages: routine is dropped
    const imp2: ToastLike = { id: 4, text: 'credited', important: true };
    expect(pushToast([imp, imp2], another).map((t) => t.id)).toEqual([1, 4]);
    // new payment message evicts routine first, else oldest
    expect(pushToast([routine, another], imp).map((t) => t.id)).toEqual([3, 1]);
    expect(pushToast([imp, imp2], { id: 5, text: 'review', important: true }).map((t) => t.id)).toEqual([4, 5]);
  });

  it('mismatch message names the reservation and separates it from a landed top-up', () => {
    const r = { kind: 'topup', label: '£5 top-up', totalGbp: 5, reference: 'UKL-TU-ABC123-XYZ789' } as Reservation;
    const withCredit = pendingReviewMessage(r, { otherCredited: true });
    expect(withCredit).toContain('reserved £5');
    expect(withCredit).toContain('separate earlier attempt');
    expect(withCredit).toContain('UKL-TU-ABC123-XYZ789');
    expect(pendingReviewMessage(r)).not.toContain('separate earlier attempt');
    const bb = pendingReviewMessage({ kind: 'billboard', label: 'Broadway Rooftop', totalGbp: 25, reference: 'UKL-BB-X' } as Reservation);
    expect(bb).toContain('billboard booking (Broadway Rooftop)');
    expect(bb).toContain('£25');
  });
});
