import { isSelfState, personKeyOf, sanitizePlayer, sanitizeSocial, type NetHandlers, type PlayerState, type SocialWire, type Transport } from './types';

/**
 * Same-browser "multiplayer" over BroadcastChannel. Used when Supabase isn't configured,
 * so two tabs on one machine can see each other. It is also the test double for the
 * realtime code path (same message shapes as the Supabase transport).
 */
export class LocalTransport implements Transport {
  readonly mode = 'local' as const;
  private ch: BroadcastChannel | null = null;
  private seen = new Map<string, { at: number; person: string }>(); // network id -> last seen + person key
  private h!: NetHandlers;
  private me!: PlayerState;
  private timer = 0;
  /** test hook: distinct people, duplicate tabs of one save count once */
  get peers() {
    return new Set([...this.seen.values()].map((x) => x.person)).size;
  }

  private emitCount() {
    this.h.onCount(this.peers + 1);
  }

  constructor(private channelName = 'uklife-peckwell') {}

  async start(me: PlayerState, h: NetHandlers) {
    this.me = me;
    this.h = h;
    if (typeof BroadcastChannel === 'undefined') {
      h.onCount(1);
      return;
    }
    this.ch = new BroadcastChannel(this.channelName);
    this.ch.onmessage = (e: MessageEvent) => this.onMessage(e.data);
    this.post({ t: 'state', p: me });
    this.timer = setInterval(() => this.sweep(), 2000) as unknown as number;
    h.onCount(1);
  }

  private onMessage(d: { t: string; p?: unknown; m?: unknown; id?: string }) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'state') {
      const p = sanitizePlayer(d.p);
      // My other tab (e.g. the checkout-return tab) is me, not a peer.
      if (!p || isSelfState(this.me, p)) return;
      const isNew = !this.seen.has(p.id);
      this.seen.set(p.id, { at: Date.now(), person: personKeyOf(p) });
      this.h.onState(p);
      if (isNew) {
        this.emitCount();
        this.post({ t: 'state', p: this.me }); // say hello back so they see us immediately
      }
    } else if (d.t === 'social') {
      const m = sanitizeSocial(d.m);
      if (m) this.h.onSocial(m);
    } else if (d.t === 'bye' && typeof d.id === 'string') {
      if (isSelfState(this.me, { id: d.id })) return; // my other tab closing
      this.seen.delete(d.id);
      this.h.onLeave(d.id);
      this.emitCount();
    }
  }

  private sweep() {
    const now = Date.now();
    for (const [id, x] of this.seen)
      if (now - x.at > 7000) {
        this.seen.delete(id);
        this.h.onLeave(id);
      }
    this.emitCount();
  }

  private post(msg: unknown) {
    try {
      this.ch?.postMessage(msg);
    } catch {
      /* channel closed */
    }
  }

  sendState(p: PlayerState) {
    this.me = p;
    this.post({ t: 'state', p });
  }
  retrack(p: PlayerState) {
    this.sendState(p);
  }
  sendSocial(m: SocialWire) {
    this.post({ t: 'social', m });
  }
  stop() {
    this.post({ t: 'bye', id: this.me?.id });
    clearInterval(this.timer);
    this.ch?.close();
    this.ch = null;
  }
}
