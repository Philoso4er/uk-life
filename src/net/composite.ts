import type { NetHandlers, PlayerState, SocialWire, Transport } from './types';

/**
 * Two channels, one Transport:
 *  - city channel: presence/count, positions, Natter posts/likes, room chat,
 *    tap-to-interact — everything that belongs to the place you're standing in.
 *  - global channel: DMs only, so a message reaches you in any city.
 * Incoming traffic is filtered to match (a post arriving on the global
 * channel is dropped; a DM on the city channel is still accepted so
 * pre-stage-3 clients, which sent DMs there, keep working — the social
 * store dedupes by message id).
 */
export class CompositeTransport implements Transport {
  readonly mode: Transport['mode'];

  constructor(
    private cityT: Transport,
    private globalT: Transport,
  ) {
    this.mode = cityT.mode;
  }

  async start(me: PlayerState, h: NetHandlers) {
    await Promise.all([
      this.cityT.start(me, h),
      this.globalT.start(me, {
        onState: () => {},
        onLeave: () => {},
        onCount: () => {},
        onSocial: (m) => {
          if (m.t === 'dm') h.onSocial(m);
        },
      }),
    ]);
  }

  sendState(p: PlayerState) {
    this.cityT.sendState(p);
  }

  sendSocial(m: SocialWire) {
    if (m.t === 'dm') this.globalT.sendSocial(m);
    else this.cityT.sendSocial(m);
  }

  stop() {
    this.cityT.stop();
    this.globalT.stop();
  }
}
