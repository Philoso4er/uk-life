import { describe, expect, it, vi } from 'vitest';
import { CompositeTransport } from './composite';
import type { NetHandlers, PlayerState, SocialWire, Transport } from './types';

const state = (id: string, city: string): PlayerState =>
  ({ id, pid: id, name: id, x: 1, y: 2, facing: 'down', moving: false, color: '#fff', skin: 0, hair: 0, hairColor: '#000', hat: 'none', outfit: 'tee', city }) as unknown as PlayerState;

class FakeTransport implements Transport {
  mode = 'local' as const;
  handlers: NetHandlers | null = null;
  sent: PlayerState[] = [];
  retracked: PlayerState[] = [];
  social: SocialWire[] = [];
  async start(_me: PlayerState, h: NetHandlers) {
    this.handlers = h;
  }
  sendState(p: PlayerState) {
    this.sent.push(p);
  }
  retrack(p: PlayerState) {
    this.retracked.push(p);
  }
  sendSocial(m: SocialWire) {
    this.social.push(m);
  }
  stop() {}
}

describe('CompositeTransport world counts', () => {
  it('aggregates global presence by city without leaking positions to the city handlers', async () => {
    const city = new FakeTransport();
    const global = new FakeTransport();
    const t = new CompositeTransport(city, global);
    const onState = vi.fn();
    const onWorldCounts = vi.fn();
    const onSocial = vi.fn();
    await t.start(state('me', 'manchester'), { onState, onLeave: vi.fn(), onCount: vi.fn(), onSocial, onWorldCounts });
    expect(onWorldCounts).toHaveBeenLastCalledWith({ manchester: 1 });

    global.handlers!.onState(state('a', 'middlesbrough'));
    global.handlers!.onState(state('b', 'manchester'));
    global.handlers!.onState(state('me', 'peckwell')); // own echo ignored
    expect(onWorldCounts).toHaveBeenLastCalledWith({ manchester: 2, middlesbrough: 1 });
    expect(onState).not.toHaveBeenCalled();

    global.handlers!.onLeave('a');
    expect(onWorldCounts).toHaveBeenLastCalledWith({ manchester: 2 });

    // DMs still cross the global channel; feed posts do not.
    global.handlers!.onSocial({ t: 'dm', msg: {} } as unknown as SocialWire);
    global.handlers!.onSocial({ t: 'post', post: {} } as unknown as SocialWire);
    expect(onSocial).toHaveBeenCalledTimes(1);
  });

  it('retracks global presence on travel, not on every step', async () => {
    const city = new FakeTransport();
    const global = new FakeTransport();
    const t = new CompositeTransport(city, global);
    const onWorldCounts = vi.fn();
    await t.start(state('me', 'peckwell'), { onState: vi.fn(), onLeave: vi.fn(), onCount: vi.fn(), onSocial: vi.fn(), onWorldCounts });
    t.sendState(state('me', 'peckwell'));
    expect(global.retracked).toHaveLength(1); // first refresh after start
    t.sendState(state('me', 'peckwell'));
    expect(global.retracked).toHaveLength(1); // throttled while walking
    t.sendState(state('me', 'manchester'));
    expect(global.retracked).toHaveLength(2);
    expect(onWorldCounts).toHaveBeenLastCalledWith({ manchester: 1 });
    expect(city.sent).toHaveLength(3);
  });
});
