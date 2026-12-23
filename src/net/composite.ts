import { countByCity } from '../game/worldmap';
import { isSelfState, personKeyOf, type NetHandlers, type PlayerState, type SocialWire, type Transport } from './types';

/**
 * Two channels, one Transport:
 *  - city channel: presence/count, positions, Natter posts/likes, room chat,
 *    tap-to-interact — everything that belongs to the place you're standing in.
 *  - global channel: DMs, plus presence only for the world map's per-city
 *    headcounts. Positions are never broadcast globally; presence is merely
 *    retracked occasionally so local tabs don't expire and a traveller's city
 *    stays current after the remount that intercity travel already performs.
 * Incoming traffic is filtered to match (a post arriving on the global
 * channel is dropped; a DM on the city channel is still accepted so
 * pre-stage-3 clients, which sent DMs there, keep working — the social
 * store dedupes by message id).
 */
export class CompositeTransport implements Transport {
  readonly mode: Transport['mode'];
  private me: PlayerState | null = null;
  private world = new Map<string, { person: string; city: string }>(); // network id -> person + city
  private handlers: NetHandlers | null = null;
  private lastGlobalRetrack = 0;

  constructor(
    private cityT: Transport,
    private globalT: Transport,
  ) {
    this.mode = cityT.mode;
  }

  private emitWorldCounts() {
    if (!this.me || !this.handlers?.onWorldCounts) return;
    // One head per person: duplicate tabs/reconnect ghosts of a save (mine
    // included) collapse, and my current tab's city wins for me.
    const byPerson = new Map<string, string>();
    for (const x of this.world.values()) if (x.person !== personKeyOf(this.me)) byPerson.set(x.person, x.city);
    const states = [{ city: this.me.city }, ...[...byPerson.values()].map((city) => ({ city }))];
    this.handlers.onWorldCounts(countByCity(states));
  }

  async start(me: PlayerState, h: NetHandlers) {
    this.me = me;
    this.handlers = h;
    this.world.clear();
    this.emitWorldCounts();
    await Promise.all([
      this.cityT.start(me, h),
      this.globalT.start(me, {
        onState: (p) => {
          if (isSelfState(this.me, p)) return; // my other tab / reconnect ghost
          this.world.set(p.id, { person: personKeyOf(p), city: p.city ?? 'peckwell' });
          this.emitWorldCounts();
        },
        onLeave: (id) => {
          if (this.world.delete(id)) this.emitWorldCounts();
        },
        onCount: () => {},
        onSocial: (m) => {
          if (m.t === 'dm') h.onSocial(m);
        },
      }),
    ]);
    this.emitWorldCounts();
  }

  sendState(p: PlayerState) {
    const cityChanged = this.me?.city !== p.city;
    this.me = p;
    this.cityT.sendState(p);
    const now = Date.now();
    if (cityChanged || now - this.lastGlobalRetrack > 5000) {
      this.lastGlobalRetrack = now;
      this.globalT.retrack?.(p);
      if (cityChanged) this.emitWorldCounts();
    }
  }

  sendSocial(m: SocialWire) {
    if (m.t === 'dm') this.globalT.sendSocial(m);
    else this.cityT.sendSocial(m);
  }

  stop() {
    this.cityT.stop();
    this.globalT.stop();
    this.world.clear();
  }
}
