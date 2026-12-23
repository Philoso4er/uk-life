import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { ACTIVE_CITY } from '../game/cities';
import { getSupabaseClient } from './client';
import { isSelfState, presencePeers, sanitizePlayer, sanitizeSocial, type NetHandlers, type PlayerState, type SocialWire, type Transport } from './types';

/**
 * Real multiplayer via Supabase Realtime: Presence (who's online + count) and
 * Broadcast (positions + Natter posts/likes + DMs). No database tables needed.
 * DMs ride the same public channel with a `to` field and are dropped by everyone
 * else's client; they are private-ish, not end-to-end encrypted (the UI says so).
 */
export class SupabaseTransport implements Transport {
  readonly mode = 'online' as const;
  private client: SupabaseClient | null = null;
  private ch: RealtimeChannel | null = null;
  private me!: PlayerState;
  private ready = false;

  constructor(private room = ACTIVE_CITY.channel) {}

  async start(me: PlayerState, h: NetHandlers) {
    this.me = me;
    this.client = await getSupabaseClient();
    if (!this.client) return;
    const ch = this.client.channel(this.room, {
      config: { presence: { key: me.id }, broadcast: { self: false, ack: false } },
    });
    this.ch = ch;
    ch.on('presence', { event: 'sync' }, () => {
      // Dedupe by person, not socket: my checkout-return tab (and any
      // reconnect ghost) shares my save id, so it must not appear as a
      // second player or inflate the online count.
      const { count, peers } = presencePeers(ch.presenceState<{ p: PlayerState; at?: number }>(), this.me);
      h.onCount(count);
      for (const p of peers) h.onState(p);
    });
    ch.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      if (!key || key === this.me.id) return;
      // My other tab closing is not a peer leaving.
      const left = (leftPresences ?? []).map((m) => sanitizePlayer((m as { p?: unknown })?.p)).filter(Boolean) as PlayerState[];
      if (left.length && left.every((p) => isSelfState(this.me, p))) return;
      h.onLeave(key);
    });
    ch.on('broadcast', { event: 'pos' }, ({ payload }) => {
      const p = sanitizePlayer(payload);
      if (p && !isSelfState(this.me, p)) h.onState(p);
    });
    ch.on('broadcast', { event: 'social' }, ({ payload }) => {
      const m = sanitizeSocial(payload);
      if (m) h.onSocial(m);
    });
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          resolve();
        }
      };
      ch.subscribe(async (status) => {
        h.onStatus?.(status);
        if (status === 'SUBSCRIBED') {
          this.ready = true;
          await ch.track({ p: this.me, at: Date.now() });
          finish();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this.ready = false;
          finish();
        }
      });
      setTimeout(finish, 8000);
    });
  }

  sendState(p: PlayerState) {
    this.me = p;
    if (!this.ready || !this.ch) return;
    void this.ch.send({ type: 'broadcast', event: 'pos', payload: p });
  }

  /** Presence payload refresh (name/avatar changes); cheap to call occasionally. */
  retrack(p: PlayerState) {
    this.me = p;
    if (this.ready) void this.ch?.track({ p, at: Date.now() });
  }

  sendSocial(m: SocialWire) {
    if (!this.ready || !this.ch) return;
    void this.ch.send({ type: 'broadcast', event: 'social', payload: m });
  }

  stop() {
    if (this.ch) void this.client?.removeChannel(this.ch);
    this.ch = null;
    this.ready = false;
  }
}
