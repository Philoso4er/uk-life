import type { Avatar, Facing } from '../game/types';
import { sanitizeAvatar } from '../game/avatar';
import { cityById, isKnownCity } from '../game/cities';
import { cleanMessage, cleanName, MAX_DM, MAX_POST } from './filter';

export interface PlayerState {
  id: string; // per-tab network id
  pid?: string; // stable player id (save id) used to address DMs
  name: string;
  avatar: Avatar;
  x: number;
  y: number;
  facing: Facing;
  moving: boolean;
  /** city id they're in; missing = a pre-stage-3 client, i.e. Peckwell */
  city?: string;
  bike?: boolean;
  /** building id when inside one (x/y are then room coordinates) */
  room?: string;
  /** 0-100, shown on your profile card */
  mood?: number;
  /** short status line (job etc.), shown on your profile card */
  status?: string;
  /** net worth for the leaderboard — only sent if the player opted in */
  worth?: number;
  /** ladder tier name, sent alongside worth */
  tier?: string;
  /** home showcase score 0-100 — only sent while their showcase is open */
  homeScore?: number;
}

/** Things you can do to another player. Canned only: no free text crosses the wire here. */
export const WIRE_ACTS = ['wave', 'compliment', 'drink', 'follow', 'invite', 'accept', 'decline', 'nod'] as const;
export type WireAct = (typeof WIRE_ACTS)[number];

/** Everything social that crosses the wire: Natter posts/replies/likes and private messages. */
/**
 * Natter posts/likes, room chat and tap-to-interact are per-city (tagged with
 * `city`, carried on that city's channel). DMs are global: no city tag, carried
 * on the global channel so they reach you wherever you've travelled to.
 */
export type SocialWire =
  | { t: 'post'; id: string; from: string; name: string; text: string; ts: number; replyTo?: string; avatar?: Avatar; city?: string }
  | { t: 'like'; id: string; from: string; post: string; city?: string }
  /** author deletes their own post (receivers only honour it for the author's posts; old clients ignore it) */
  | { t: 'delete'; id: string; from: string; post: string; city?: string }
  | { t: 'dm'; id: string; from: string; name: string; to: string; text: string; ts: number }
  /** a tap-to-interact action aimed at one player (to = their network id) */
  | { t: 'act'; id: string; from: string; name: string; to: string; kind: WireAct; n?: number; place?: string; city?: string }
  /** room chat: a short line said out loud inside a building, to whoever's in there (room ids are city-scoped) */
  | { t: 'say'; id: string; from: string; name: string; room: string; text: string; ts: number; city?: string };

export const MAX_SAY = 100;

export type NetMode = 'online' | 'local' | 'offline';

export interface NetHandlers {
  onState(p: PlayerState): void;
  onLeave(id: string): void;
  onSocial(m: SocialWire): void;
  onCount(n: number): void;
  /** live headcount per playable city, from the global presence channel */
  onWorldCounts?(counts: Record<string, number>): void;
  onStatus?(s: string): void;
}

export interface Transport {
  readonly mode: NetMode;
  start(me: PlayerState, h: NetHandlers): Promise<void>;
  sendState(p: PlayerState): void;
  sendSocial(m: SocialWire): void;
  /** refresh presence payload without a position broadcast, where supported */
  retrack?(p: PlayerState): void;
  stop(): void;
}

/** One person, however many tabs/sockets they have open: the stable save id
 *  when present, else the per-tab network id. */
export const personKeyOf = (p: Pick<PlayerState, 'id' | 'pid'>): string => p.pid ?? p.id;

/**
 * Is this state *me* — including my other tab? Checkout opens a fresh tab
 * (new per-tab network id, same save id) while the game tab stays alive, and
 * a reconnect/remount can leave a stale presence entry behind; filtering on
 * network id alone showed the player a duplicate of themselves they could
 * message and interact with. The network id is `${saveId}.${rand}`, so the
 * prefix check also catches pre-pid clients.
 */
export function isSelfState(
  me: Pick<PlayerState, 'id' | 'pid'> | null | undefined,
  p: Pick<PlayerState, 'id' | 'pid'>,
): boolean {
  if (!me) return false;
  if (p.id === me.id) return true;
  if (me.pid && (p.pid === me.pid || p.id.startsWith(me.pid + '.'))) return true;
  if (p.pid && me.id.startsWith(p.pid + '.')) return true;
  return false;
}

/**
 * Reduce a Supabase presence state to a headcount + peer list with each
 * person counted once: duplicate tabs/reconnect ghosts of the same save
 * collapse to one, and my own other tab is neither counted twice nor
 * handed back to me as a peer. Freshest meta per person wins.
 */
export function presencePeers(
  state: Record<string, { p?: unknown; at?: number }[]>,
  me: Pick<PlayerState, 'id' | 'pid'>,
): { count: number; peers: PlayerState[] } {
  const people = new Map<string, { p: PlayerState; at: number }>();
  for (const metas of Object.values(state)) {
    for (const meta of metas) {
      const p = sanitizePlayer(meta?.p);
      if (!p) continue;
      const key = personKeyOf(p);
      const at = typeof meta?.at === 'number' ? meta.at : 0;
      const prev = people.get(key);
      if (!prev || at >= prev.at) people.set(key, { p, at });
    }
  }
  const peers = [...people.values()].map((x) => x.p).filter((p) => !isSelfState(me, p));
  // +1 for me: my own presence entry may not have synced back yet, and my
  // duplicate tabs must not inflate the count beyond one.
  return { count: peers.length + 1, peers };
}

const FACINGS: Facing[] = ['down', 'up', 'left', 'right'];
const okId = (v: unknown, max = 48): v is string => typeof v === 'string' && v.length > 0 && v.length <= max && /^[\w.:-]+$/.test(v);

/** Never trust the wire. */
export function sanitizePlayer(raw: unknown): PlayerState | null {
  const p = raw as Partial<PlayerState> | null;
  if (!p || !okId(p.id)) return null;
  // unknown city = a newer build's city we can't render; drop rather than
  // show their ghost at Peckwell coordinates. Missing city = legacy Peckwell.
  if (p.city != null && !isKnownCity(p.city)) return null;
  const city = cityById(typeof p.city === 'string' ? p.city : 'peckwell');
  const x = Number(p.x);
  const y = Number(p.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > city.size.w || y > city.size.h) return null;
  return {
    id: p.id,
    pid: okId(p.pid) ? p.pid : undefined,
    name: cleanName(String(p.name ?? '')),
    avatar: sanitizeAvatar(p.avatar),
    x,
    y,
    facing: FACINGS.includes(p.facing as Facing) ? (p.facing as Facing) : 'down',
    moving: !!p.moving,
    city: city.id,
    bike: !!p.bike,
    room: okId(p.room, 24) ? p.room : undefined,
    mood: Number.isFinite(Number(p.mood)) && p.mood != null ? Math.max(0, Math.min(100, Math.round(Number(p.mood)))) : undefined,
    status: typeof p.status === 'string' ? cleanMessage(p.status, 40) || undefined : undefined,
    worth: Number.isFinite(Number(p.worth)) && p.worth != null ? Math.max(0, Math.min(10_000_000, Math.round(Number(p.worth)))) : undefined,
    tier: typeof p.tier === 'string' ? cleanMessage(p.tier, 32) || undefined : undefined,
    homeScore: Number.isFinite(Number(p.homeScore)) && p.homeScore != null ? Math.max(0, Math.min(100, Math.round(Number(p.homeScore)))) : undefined,
  };
}

export function sanitizeSocial(raw: unknown): SocialWire | null {
  const m = raw as Record<string, unknown> | null;
  if (!m || typeof m !== 'object' || !okId(m.id) || !okId(m.from)) return null;
  // the sender's own idea of time is ignored: stamp on receipt, so nobody can pin a post to the top forever
  const ts = Date.now();
  if (m.t === 'post') {
    const text = cleanMessage(String(m.text ?? ''), MAX_POST);
    if (!text) return null;
    return { t: 'post', id: m.id, from: m.from, name: cleanName(String(m.name ?? '')), text, ts, replyTo: okId(m.replyTo) ? m.replyTo : undefined, avatar: m.avatar ? sanitizeAvatar(m.avatar) : undefined, city: okId(m.city, 32) ? (m.city as string) : undefined };
  }
  if (m.t === 'like') return okId(m.post) ? { t: 'like', id: m.id, from: m.from, post: m.post, city: okId(m.city, 32) ? (m.city as string) : undefined } : null;
  if (m.t === 'delete') return okId(m.post) ? { t: 'delete', id: m.id, from: m.from, post: m.post, city: okId(m.city, 32) ? (m.city as string) : undefined } : null;
  if (m.t === 'dm') {
    if (!okId(m.to)) return null;
    const text = cleanMessage(String(m.text ?? ''), MAX_DM);
    if (!text) return null;
    return { t: 'dm', id: m.id, from: m.from, name: cleanName(String(m.name ?? '')), to: m.to, text, ts };
  }
  if (m.t === 'act') {
    if (!okId(m.to) || !WIRE_ACTS.includes(m.kind as WireAct)) return null;
    const n = Number(m.n);
    return { t: 'act', id: m.id, from: m.from, name: cleanName(String(m.name ?? '')), to: m.to, kind: m.kind as WireAct, n: Number.isInteger(n) && n >= 0 && n < 20 ? n : undefined, place: okId(m.place, 24) ? m.place : undefined, city: okId(m.city, 32) ? (m.city as string) : undefined };
  }
  if (m.t === 'say') {
    if (!okId(m.room, 24)) return null;
    const text = cleanMessage(String(m.text ?? ''), MAX_SAY);
    if (!text) return null;
    return { t: 'say', id: m.id, from: m.from, name: cleanName(String(m.name ?? '')), room: m.room, text, ts, city: okId(m.city, 32) ? (m.city as string) : undefined };
  }
  return null;
}
