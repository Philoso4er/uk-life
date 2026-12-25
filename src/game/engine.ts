import { drawAvatar, walkFrame } from './avatar';
import { setRainLevel, sfx } from './audio';
import { makeBots, makeWalkers, updateBot, type Bot } from './bots';
import { hitsAnyVehicle, stepVehicles, vehHalfW, zebraAt, type Car, type Person } from './traffic';
import { catchUp, tick, type GameEvent } from './economy';
import { activeMoodlets, effectiveMood } from './needs';
import { london, now as realNow } from './time';
import { SocialStore } from './social';
import { NpcBrain } from './npcs';
import { findPath, streetGrid, type Grid } from './pathfind';
import { WALL_MOUNTED, atExit, drawFurn, gridOf, interiorFor, interiorsForCity, prerenderInterior, spawnOf, useAt, useMarkerAt, type Interior, type UseSpot } from './interiors';
import { RateLimiter, checkWishes, chatterLine, levelOf, npcKey, npcMood, peekRel, playerKey, staffAvatar, staffKey, wantedPlace, type ActResult, type PersonRef } from './people';
import { facingAway, facingTowards, idleBehaviour, proximityGreet, type Gesture, type Reaction } from './npcReact';
import { placeOpen } from './actions';
import { ladderTier } from './retention'; // also registers the Tier 2 retention tick hook
import { carOf, carRoadworthy, carSpeedMult, carStatus } from './cars'; // also registers the car Monday-bills hook
import { showcaseScore } from './tier3';
import { currentHome, edgeArrow, homeDistance } from './homeNav';
import { gradeFor, loadGraphicsQuality, qualityScale, saveGraphicsQuality, smoothZoom, sunState, worldFromScreen, type GraphicsQuality } from './lighting';
import { newId } from './social';
import { cleanMessage } from '../net/filter';
import { CHUNK_MARGIN, CHUNK_TILES, FONT, billboardAt, chunkRangeForView, drawBillboard, drawPigeon, drawTrain, drawVehicle, makeGlow, prerenderChunk, staticScaleFor } from './render';
import type { Avatar, Facing, JobId, SaveState, HomeId, GoalId } from './types';
import { T, TILE, buildingIn, doorFrontOf, inParkOf, isSolidIn, type Billboard, type Building, type CityDef } from './city';
import { ACTIVE_CITY } from './cities';
import { MAX_SAY, type NetMode, type PlayerState, type SocialWire, type Transport } from '../net/types';

export type ActWire = Extract<SocialWire, { t: 'act' }>;
export interface RoomLine {
  id: string;
  name: string;
  text: string;
  ts: number;
  kind: 'me' | 'player' | 'npc' | 'staff';
}
interface StaffEnt {
  name: string;
  role: string;
  avatar: import('./types').Avatar;
  x: number;
  y: number;
  facing: Facing;
  bubble?: { text: string; until: number };
  gesture?: Gesture;
  gestureUntil?: number;
  gestureStart?: number;
  homeFacing?: Facing;
}
interface Scene {
  b: Building;
  r: Interior;
  grid: Grid;
  canvas: HTMLCanvasElement | null;
  staff: StaffEnt[];
  /** decor signature at bake time (home scene refreshes when it changes) */
  sig: string;
}

export interface EngineCallbacks {
  onInteract(b: Building): void;
  onBillboard(bb: Billboard): void;
  onEvents(ev: GameEvent[]): void;
  /** `done` = drops actually made; `cancelled` when you bailed out early */
  onDeliveryDone(earned: number, onTime: number, total: number, done: number, cancelled: boolean): void;
  onIncoming?(kind: 'dm' | 'post', from: string, text: string): void;
  /** walked up to a use spot inside a building (the till, the bar, the bed…) */
  onUse?(b: Building, use: UseSpot): void;
  /** tapped a person (street or indoors) */
  onPerson?(p: PersonRef): void;
  /** walked into / out of a building */
  onEnter?(b: Building, r: Interior): void;
  onLeave?(b: Building): void;
  /** another player did something to you (wave, drink, invite…); `boost` = it counts for Social */
  onAct?(m: ActWire, from: PersonRef | null, boost: boolean): void;
}

export interface DeliveryView {
  target: string;
  remaining: number;
  index: number;
  total: number;
  earned: number;
}

export interface Snapshot {
  city: string;
  money: number;
  oyster: number;
  energy: number;
  hunger: number;
  social: number;
  hygiene: number;
  warmth: number;
  /** effective mood (base + moodlets) */
  mood: number;
  moodlets: { id: string; name: string; emoji: string; mood: number; desc: string; left: number; dynamic: boolean }[];
  /** real time (ms), for the clock */
  now: number;
  meter: number;
  streak: number;
  job: JobId | null;
  home: HomeId;
  shifts: number;
  rent: number;
  ownsHome: boolean;
  arrears: number;
  umbrella: boolean;
  goals: Partial<Record<GoalId, boolean>>;
  raining: boolean;
  netMode: NetMode;
  netStatus: string;
  online: number;
  /** live players per city from global presence (world map); self included */
  worldCounts: Record<string, number>;
  /** player tile position, for the city minimap marker */
  pos: { x: number; y: number };
  localPeers: number;
  npcs: number;
  nearby: { id: string; name: string; spot: boolean } | null;
  /** player is walking/jogging/riding right now (pop-up cards queue until false) */
  moving: boolean;
  delivery: DeliveryView | null;
  fps: number;
  /** the building you're inside, if any */
  scene: { id: string; title: string } | null;
  /** how many other people are in the room with you */
  here: number;
  /** the use spot you're standing at */
  nearUse: { id: string; label: string; emoji: string } | null;
  /** bumps when the room chat changes */
  chatN: number;
}

interface Remote {
  p: PlayerState;
  rx: number;
  ry: number;
  last: number;
  bubble?: { text: string; until: number };
  room?: string;
}

interface Pigeon {
  x: number;
  y: number;
  fly: number;
  vx: number;
  vy: number;
  flip: boolean;
  phase: number;
}

const PLAYER_SPEED = 4.3; // tiles per second
const JOG_MULT = 1.55;
const R = 0.28;
/** Ease current speed toward target (tiles/s): snappy accel, softer stop. Pure for tests. */
export function approachSpeed(cur: number, target: number, dt: number): number {
  const rate = target > cur ? 22 : 16;
  return cur + Math.max(-rate * dt, Math.min(rate * dt, target - cur));
}
export const clampZoomFactor = (f: number) => Math.max(0.65, Math.min(1.7, f));

/** Canvas backing-store scale: full devicePixelRatio up to 3 (phones are
 *  DPR 3 — capping at 2 was upscaling every frame), bounded by a pixel
 *  budget so a big desktop window doesn't allocate a 30MP canvas. Pure. */
export function effectiveDpr(vw: number, vh: number, devicePixelRatio: number): number {
  const budget = Math.sqrt(9_000_000 / Math.max(1, vw * vh));
  return Math.max(1, Math.min(3, devicePixelRatio || 1, budget));
}

/** Floating-label opacity by zoom: full at/above default framing, fading
 *  out as you zoom out so the street isn't buried under name tags. Pure. */
export function labelAlphaForZoom(zoomFactor: number): number {
  if (zoomFactor >= 0.95) return 1;
  if (zoomFactor <= 0.65) return 0.12;
  return 0.12 + ((zoomFactor - 0.65) / 0.3) * 0.88;
}

/** Does tapping this building mean "go in", or just "walk over there"?
 *  Playtest: zoomed out, tapping to walk past a building clipped the
 *  whole building tile and auto-entered (worse with an NPC on the door).
 *  Zoomed out, only a tap on/near the door itself auto-enters; a tap on
 *  the building body walks to the door front and leaves the "Go in"
 *  button to confirm. Normal zoom keeps tap-building-to-enter. Pure. */
export function buildingTapEnters(b: Building, wx: number, wy: number, zoomFactor: number): boolean {
  if (b.kind === 'spot' || zoomFactor >= 0.85) return true;
  const f = doorFrontOf(b);
  return Math.abs(wx - f.x) <= 1.4 && Math.abs(wy - f.y) <= 2.2;
}

export class Engine {
  save: SaveState;
  /** the city this engine instance is simulating; intercity travel remounts Game with the destination city */
  readonly city: CityDef;
  private ctx: CanvasRenderingContext2D;
  /** baked static-world chunks, LRU by insertion order, pixel-budgeted */
  private chunks = new Map<string, HTMLCanvasElement>();
  private chunkPixels = 0;
  private glow = makeGlow();
  private dpr = 1;
  private zoom = 1;
  private baseZoom = 1;
  private zoomFactor = 1;
  private zoomTargetFactor = 1;
  private vignette: CanvasGradient | null = null;
  private vignetteKey = '';
  quality: GraphicsQuality = loadGraphicsQuality();
  setGraphicsQuality(q: GraphicsQuality) { this.quality = q; saveGraphicsQuality(q); this.chunks.clear(); this.chunkPixels = 0; this.vignetteKey = ''; this.dirty = true; }
  private pointers = new Map<number, { x: number; y: number }>();
  private pinchDist = 0;
  private lastTap = { x: -99, y: -99, t: -9 };
  private jogPath = false;
  private vw = 0;
  private vh = 0;
  private cam = { x: 0, y: 0 };
  private player: { x: number; y: number; facing: Facing; moving: boolean; path: { x: number; y: number }[]; pending: string | null; stuck: number; spd: number; dirX: number; dirY: number };
  private keys = new Set<string>();
  bots: Bot[] = [];
  private remotes = new Map<string, Remote>();
  /** public for debug tooling (shots scripts) */
  vehicles: Car[] = [];
  private pigeons: Pigeon[] = [];
  private train = { x: -9999, next: 6 };
  private railRow = -1;
  private drops: { x: number; y: number; l: number; s: number }[] = [];
  raining = false;
  private rainLevel = 0;
  private t = 0;
  private tickAcc = 0;
  private lastTickReal = 0;
  private weatherAt = 0;
  private indoors = false;
  paused = false;
  private listeners = new Set<() => void>();
  private snap: Snapshot;
  private snapTimer = 0;
  private dirty = true;
  private raf = 0;
  private lastFrame = 0;
  private fps = 60;
  private transport: Transport | null = null;
  private netMode: NetMode = 'offline';
  private netStatus = 'offline';
  private online = 1;
  private worldCounts: Record<string, number> = {};
  private lastSent = { x: 0, y: 0, facing: 'down' as Facing, moving: false, at: 0, room: '' };
  readonly social: SocialStore;
  readonly brain: NpcBrain;
  private delivery: { stops: { name: string; x: number; y: number }[]; index: number; deadline: number; limit: number; earned: number; onTime: number } | null = null;
  private tap: { x: number; y: number; t: number } | null = null;
  private holding: { sx: number; sy: number } | null = null;
  private holdTimer = 0;
  private hoverBillboard: string | null = null;
  private nearby: Building | null = null;
  private bubble: { text: string; until: number } | null = null;
  private disposed = false;
  /** per-tab network id; identity for dedupe is the save id (pid), so the
   *  same save open in two tabs is still one person, never a duplicate self */
  readonly netId: string;
  // ---- interiors & people
  private scene: Scene | null = null;
  private nearUse: UseSpot | null = null;
  private roomCanvases = new Map<string, HTMLCanvasElement>();
  private roomGrids = new Map<string, Grid>();
  /** locals you've invited somewhere: name -> where & until when (real ms) */
  private overrides = new Map<string, { place: string; until: number }>();
  private schedAt = 0;
  private chatterAt = 0;
  /** person whose profile card is open: they stop and face you while it is */
  private engagedKey: string | null = null;
  private engagedActed = false;
  private playerGesture: { kind: Gesture; until: number; start: number } | null = null;
  private reactTickAt = 0;
  /** room chat in the building you're in (cleared when you leave) */
  roomLog: RoomLine[] = [];
  private chatN = 0;
  private actOut = new RateLimiter(6, 60000, 2000);
  private actIn = new RateLimiter(4, 30000);
  private sayOut = new RateLimiter(5, 20000, 1500);
  private sayIn = new RateLimiter(6, 20000);
  private drinkIn = new RateLimiter(3, 3600000);

  constructor(private canvas: HTMLCanvasElement, save: SaveState, private cb: EngineCallbacks, city: CityDef = ACTIVE_CITY) {
    this.city = city;
    this.save = save;
    this.netId = `${save.id}.${Math.random().toString(36).slice(2, 6)}`;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.social = new SocialStore('uklife.social.' + save.id, { id: save.id, name: save.name, avatar: save.avatar }, city.id);
    this.brain = new NpcBrain(this.social, save, city);
    this.brain.onSpeak = (name, text) => {
      const b = this.bots.find((x) => x.name === name);
      if (b) b.bubble = { text: text.length > 90 ? text.slice(0, 88) + '…' : text, until: this.t + 6 };
    };
    const p = this.validSpawn(save.pos.x, save.pos.y);
    this.player = { x: p.x, y: p.y, facing: 'down', moving: false, path: [], pending: null, stuck: 0, spd: 0, dirX: 0, dirY: 1 };
    this.cam = { x: p.x * TILE, y: p.y * TILE };
    this.snap = this.makeSnapshot();
    this.railRow = Array.from({ length: city.size.h }, (_, y) => y).find((y) => city.tiles[y * city.size.w + Math.floor(city.size.w / 2)] === T.Rail) ?? -1;
    this.initVehicles();
    this.initPigeons();
    this.raining = false;
  }

  // ------------------------------------------------------------ lifecycle
  async start(transport: Transport) {
    this.resize();
    try {
      await Promise.all([document.fonts?.load(`700 12px "Rubik"`), document.fonts?.load(`500 12px "Rubik"`)]);
    } catch {
      /* fallback font is fine */
    }
    // static world bakes lazily per visible chunk at display scale (render.ts)
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('mousemove', this.onHover);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.transport = transport;
    this.netMode = transport.mode;
    const regulars = makeBots(transport.mode === 'online' ? 6 : 12, [this.save.name], this.city);
    for (const b of regulars) this.brain.setAvatar(b.name, b.avatar);
    this.bots = [...regulars, ...makeWalkers(transport.mode === 'online' ? 4 : 6, this.city)];
    this.scheduleLocals(true);
    this.social.sender = (m) => this.transport?.sendSocial(m);
    this.social.onIncoming = (kind, a, text) => this.cb.onIncoming?.(kind, a.name, text);
    const out: GameEvent[] = [];
    catchUp(this.save, out);
    this.lastTickReal = realNow();
    if (out.length) this.cb.onEvents(out);
    this.brain.seed(this.npcCtx());
    this.netStatus = transport.mode === 'online' ? 'connecting' : transport.mode;
    try {
      await transport.start(this.playerState(), {
        onState: (p) => {
          if (p.id === this.netId || p.pid === this.save.id) {
            // Me in another tab (checkout return) or a reconnect ghost:
            // never render/interact with myself, and purge any copy that
            // slipped in before this guard existed.
            for (const [id, r] of this.remotes) if (r.p.pid === this.save.id) this.remotes.delete(id);
            return;
          }
          if ((p.city ?? 'peckwell') !== this.city.id) return; // another city's player, not a ghost here
          if (p.pid) this.social.upsertAuthor({ id: p.pid, name: p.name, handle: '@' + p.name.replace(/[^\w]/g, '').slice(0, 14), kind: 'player', avatar: p.avatar });
          // Same person, new tab/socket: one body, freshest state wins.
          if (p.pid) for (const [id, old] of this.remotes) if (id !== p.id && old.p.pid === p.pid) this.remotes.delete(id);
          const r = this.remotes.get(p.id);
          if (r) {
            if ((r.room ?? '') !== (p.room ?? '')) {
              // walked through a door: jump, don't glide across the map
              r.rx = p.x;
              r.ry = p.y;
              this.dirty = true;
            }
            r.p = p;
            r.room = p.room;
            r.last = performance.now();
          } else this.remotes.set(p.id, { p, rx: p.x, ry: p.y, last: performance.now(), room: p.room });
        },
        onLeave: (id) => this.remotes.delete(id),
        onSocial: (m) => {
          if (m.t === 'act') return this.receiveAct(m);
          if (m.t === 'say') return this.receiveSay(m);
          this.social.receive(m);
          if (m.t === 'post' && !m.replyTo && !this.social.isMuted(m.from)) {
            for (const r of this.remotes.values()) if (r.p.pid === m.from) r.bubble = { text: m.text, until: this.t + 6 };
          }
        },
        onCount: (n) => {
          this.online = n;
          this.dirty = true;
        },
        onWorldCounts: (counts) => {
          this.worldCounts = counts;
          this.dirty = true;
        },
        onStatus: (s) => {
          this.netStatus = s === 'SUBSCRIBED' ? 'online' : s.toLowerCase();
          this.dirty = true;
        },
      });
    } catch (e) {
      console.warn('Realtime unavailable, carrying on in offline mode', e);
      this.netStatus = 'error';
    }
    this.dirty = true;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('mousemove', this.onHover);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.transport?.stop();
    this.social.persist();
  }

  // ------------------------------------------------------------ store
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getSnapshot = () => this.snap;
  /** call after mutating `save` from the UI */
  touch() {
    this.dirty = true;
    this.flush();
  }
  private flush() {
    this.snap = this.makeSnapshot();
    this.dirty = false;
    this.listeners.forEach((l) => l());
  }
  private makeSnapshot(): Snapshot {
    const s = this.save;
    const d = this.delivery;
    return {
      city: this.city.id,
      money: s.money,
      oyster: s.oyster,
      energy: s.energy,
      hunger: s.hunger,
      social: s.social,
      hygiene: s.hygiene,
      warmth: s.warmth,
      mood: effectiveMood(s, this.raining),
      moodlets: activeMoodlets(s, this.raining).map((m) => ({ id: m.def.id, name: m.def.name, emoji: m.def.emoji, mood: m.def.mood, desc: m.def.desc, left: m.left, dynamic: m.dynamic })),
      now: realNow(),
      meter: s.meter,
      streak: s.streak.count,
      job: s.job,
      home: s.home,
      shifts: s.shifts,
      rent: s.rent,
      ownsHome: s.ownsHome,
      arrears: s.arrears,
      umbrella: s.umbrellaUntil > s.life,
      goals: { ...s.goals },
      raining: this.raining,
      netMode: this.netMode,
      netStatus: this.netStatus,
      online: this.online,
      worldCounts: { ...this.worldCounts },
      pos: { x: this.player.x, y: this.player.y },
      localPeers: this.remotes.size,
      npcs: this.bots.length,
      nearby: this.nearby ? { id: this.nearby.id, name: this.nearby.name, spot: this.nearby.kind === 'spot' } : null,
      moving: this.player.moving,
      delivery: d ? { target: d.stops[d.index].name, remaining: Math.max(0, d.deadline - this.t), index: d.index, total: d.stops.length, earned: d.earned } : null,
      fps: Math.round(this.fps),
      scene: this.scene ? { id: this.scene.b.id, title: this.scene.r.title } : null,
      here: this.scene ? this.hereNow().length : 0,
      nearUse: this.nearUse ? { id: this.nearUse.id, label: this.nearUse.label, emoji: this.nearUse.emoji } : null,
      chatN: this.chatN,
    };
  }

  // ------------------------------------------------------------ public API
  teleport(x: number, y: number) {
    if (this.scene) this.exitScene();
    const p = this.validSpawn(x, y);
    this.player.x = p.x;
    this.player.y = p.y;
    this.player.path = [];
    this.player.pending = null;
    this.cam.x = p.x * TILE;
    this.cam.y = p.y * TILE;
    this.save.pos = { x: p.x, y: p.y };
    this.sendNet(true);
  }
  setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.keys.clear();
      this.player.path = [];
      this.player.pending = null;
      this.holding = null;
    }
  }
  setRain(on: boolean) {
    this.raining = on;
    this.dirty = true;
  }
  get playerPos() {
    return { x: this.player.x, y: this.player.y };
  }

  walkTo(x: number, y: number, pending: string | null = null) {
    const path = this.scene ? findPath(this.player.x, this.player.y, x, y, 'plain', this.scene.grid) : findPath(this.player.x, this.player.y, x, y, 'player', streetGrid(this.city), this.city);
    this.player.path = path ?? [];
    this.player.pending = path ? pending : null;
    this.player.stuck = 0;
  }

  /**
   * Tap an interactive thing indoors: walk to the nearest reachable open
   * tile beside it (its fixed stand point may be covered by decor), then
   * open it. Already beside it = open straight away. False = boxed in.
   */
  walkToUse(u: UseSpot): boolean {
    const sc = this.scene;
    if (!sc) return false;
    const p = this.player;
    const furn = sc.r.furn.filter((f) => f.use === u.id);
    const seeds: [number, number][] = [[u.at[0], u.at[1]], ...furn.map((f) => [f.x + f.w / 2, f.y + f.h / 2] as [number, number])];
    // candidate stand tiles: rings expanding out from the thing itself
    const cand = new Map<string, { x: number; y: number }>();
    for (const [sx, sy] of seeds)
      for (let rad = 0; rad <= 3; rad++)
        for (let dy = -rad; dy <= rad; dy++)
          for (let dx = -rad; dx <= rad; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
            const tx = Math.floor(sx) + dx, ty = Math.floor(sy) + dy;
            if (!sc.grid.solid(tx, ty)) cand.set(tx + ',' + ty, { x: tx + 0.5, y: ty + 0.5 });
          }
    let best: { x: number; y: number }[] | null = null;
    for (const c of cand.values()) {
      if (Math.hypot(c.x - p.x, c.y - p.y) < 0.9 && seeds.some(([sx, sy]) => Math.hypot(sx - p.x, sy - p.y) < 2.2)) { best = []; break; }
      const path = findPath(p.x, p.y, c.x, c.y, 'plain', sc.grid);
      if (path && (!best || path.length < best.length)) best = path;
      if (best && best.length <= 1) break;
    }
    if (!best) {
      this.bubble = { text: `Can't reach the ${u.label.toLowerCase()} — it's boxed in. Move some decor? 🏡`, until: this.t + 2.6 };
      this.dirty = true;
      return false;
    }
    p.path = best;
    p.pending = 'use:' + u.id;
    p.stuck = 0;
    if (!best.length) this.arriveUse(u);
    return true;
  }
  private arriveUse(u: UseSpot) {
    if (!this.scene) return;
    this.player.pending = null;
    this.player.facing = u.face;
    this.nearUse = u;
    this.cb.onUse?.(this.scene.b, u);
  }

  /** Walk home: pathfind to your front door and go in (tap-to-walk rules,
   *  no teleport). Works rented/owned/sofa. False during a delivery shift. */
  goHome(): boolean {
    if (this.delivery) return false;
    const home = currentHome(this.save);
    if (this.scene?.b.id === home.building.id) return true; // already home
    if (this.scene) this.exitScene();
    this.homeFocusUntil = 0;
    this.walkTo(home.door.x, home.door.y, home.building.id);
    return this.player.path.length > 0 || Math.hypot(this.player.x - home.door.x, this.player.y - home.door.y) < 1.6;
  }
  /** Walk to a building's door and go in (place sheet / wants / jobs board). */
  walkToBuilding(id: string): boolean {
    if (this.delivery) return false;
    const b = buildingIn(this.city, id);
    if (!b) return false;
    if (this.scene?.b.id === id) return true;
    if (this.scene) this.exitScene();
    const f = doorFrontOf(b);
    this.walkTo(f.x, f.y, b.id);
    return this.player.path.length > 0 || Math.hypot(this.player.x - f.x, this.player.y - f.y) < 1.6;
  }
  /** Centre the camera on your home door for a few seconds (Show on map). */
  focusHome() {
    if (this.scene) this.exitScene();
    const home = currentHome(this.save);
    this.cam.x = home.door.x * TILE;
    this.cam.y = home.door.y * TILE;
    this.homeFocusUntil = this.t + 4;
    this.dirty = true;
  }
  get homeInfo() { return currentHome(this.save); }

  /** First-session guide: point at this building (null to stop). */
  setGuideTarget(id: string | null) {
    this.guideTarget = id ? buildingIn(this.city, id) ?? null : null;
  }
  private guideTarget: Building | null = null;
  /** camera holds on your home door until this engine-time (Show on map) */
  private homeFocusUntil = 0;
  private lastWalkFrame = -1;

  interactNearby() {
    if (this.paused) return;
    if (this.scene) {
      if (this.nearUse) this.cb.onUse?.(this.scene.b, this.nearUse);
      return;
    }
    if (this.nearby) this.arriveDoor(this.nearby);
  }

  // ------------------------------------------------------------ interiors
  /** Can you walk into this building (vs. just getting its menu)? */
  canEnter(b: Building) {
    return !this.delivery && !!interiorFor(b, this.save, this.city) && placeOpen(b.id, london(), this.city);
  }
  private arriveDoor(b: Building) {
    if (this.canEnter(b)) this.enterBuilding(b);
    else this.cb.onInteract(b);
  }
  get inside() {
    return this.scene?.b ?? null;
  }
  get room() {
    return this.scene?.r ?? null;
  }
  /** Everything about a room that decor can change, as one comparable string. */
  private roomSig(r: Interior) {
    return `${r.id}:${r.title}:${r.wallC}:${r.floor}:${r.floorC.join('/')}:${r.wallPattern ?? ''}:${r.accentC ?? ''}:${r.lightOverlay ?? ''}:${r.furn.map((f) => `${f.k}@${f.x},${f.y},${f.w}x${f.h},${f.c ?? ''},${f.label ?? ''}`).join('|')}`;
  }
  private bakeRoom(r: Interior) {
    // bake the room at display scale (was fixed 2x — soft on DPR-3 phones),
    // keyed by scale bucket, LRU-capped so touring interiors can't grow forever
    const roomScale = staticScaleFor(this.dpr * this.zoom);
    const roomKey = `${this.roomSig(r)}@${roomScale}`;
    let canvas = this.roomCanvases.get(roomKey) ?? null;
    if (canvas) {
      this.roomCanvases.delete(roomKey);
      this.roomCanvases.set(roomKey, canvas);
    } else if (typeof document !== 'undefined') {
      canvas = prerenderInterior(r, roomScale);
      this.roomCanvases.set(roomKey, canvas);
      while (this.roomCanvases.size > 6) this.roomCanvases.delete(this.roomCanvases.keys().next().value!);
    }
    return canvas;
  }
  /**
   * Decor bought/arranged on the phone while standing inside your home
   * must show up without leaving and re-entering: the scene was a snapshot
   * from entry, so the room stayed empty/default. Rebuild it in place
   * whenever the decor signature moves.
   */
  refreshHomeScene() {
    const sc = this.scene;
    if (!sc || sc.b.kind !== 'home') return false;
    const r = interiorFor(sc.b, this.save, this.city);
    if (!r || this.roomSig(r) === sc.sig) return false;
    sc.r = r;
    sc.sig = this.roomSig(r);
    sc.grid = gridOf(r);
    sc.canvas = this.bakeRoom(r);
    this.nearUse = null;
    // never leave the player standing inside a newly-placed piece
    const p = this.player;
    if (sc.grid.solid(Math.floor(p.x), Math.floor(p.y))) {
      outer: for (let rad = 1; rad < 6; rad++)
        for (let dy = -rad; dy <= rad; dy++)
          for (let dx = -rad; dx <= rad; dx++)
            if (!sc.grid.solid(Math.floor(p.x) + dx, Math.floor(p.y) + dy)) { p.x += dx; p.y += dy; break outer; }
      p.path = [];
      p.pending = null;
      p.moving = false;
    }
    this.dirty = true;
    return true;
  }
  enterBuilding(b: Building) {
    const r = interiorFor(b, this.save, this.city);
    if (!r) return false;
    const canvas = this.bakeRoom(r);
    const staff = r.staff.map((st) => ({ name: st.name, role: st.role, avatar: staffAvatar(st), x: st.at[0], y: st.at[1], facing: st.face, homeFacing: st.face }));
    this.scene = { b, r, grid: gridOf(r), canvas, staff, sig: this.roomSig(r) };
    const sp = spawnOf(r);
    const p = this.player;
    p.x = sp.x;
    p.y = sp.y;
    if (this.scene.grid.solid(Math.floor(p.x), Math.floor(p.y))) {
      outer: for (let rad = 1; rad < 7; rad++)
        for (let dy = -rad; dy <= rad; dy++)
          for (let dx = -rad; dx <= rad; dx++)
            if (!this.scene.grid.solid(Math.floor(sp.x) + dx, Math.floor(sp.y) + dy)) { p.x = Math.floor(sp.x) + dx + 0.5; p.y = Math.floor(sp.y) + dy + 0.5; break outer; }
    }
    p.facing = 'up';
    p.path = [];
    p.pending = null;
    p.moving = false;
    this.cam.x = p.x * TILE;
    this.cam.y = p.y * TILE;
    const f = doorFrontOf(b);
    this.save.pos = { x: f.x, y: f.y };
    this.nearby = null;
    this.roomLog = [];
    this.chatN++;
    this.chatterAt = this.t + 4;
    sfx.pop();
    this.sendNet(true);
    this.dirty = true;
    this.cb.onEnter?.(b, r);
    return true;
  }
  /** Walk back out onto the street, just outside the same door. */
  leaveBuilding() {
    const b = this.exitScene();
    if (b) this.cb.onLeave?.(b);
  }
  private exitScene() {
    const sc = this.scene;
    if (!sc) return null;
    this.scene = null;
    this.nearUse = null;
    const f = doorFrontOf(sc.b);
    const p = this.player;
    const pos = this.validSpawn(f.x, f.y);
    p.x = pos.x;
    p.y = pos.y;
    p.facing = sc.b.face === 'N' ? 'up' : 'down';
    p.path = [];
    p.pending = null;
    this.cam.x = p.x * TILE;
    this.cam.y = p.y * TILE;
    this.save.pos = { x: p.x, y: p.y };
    this.roomLog = [];
    this.chatN++;
    this.sendNet(true);
    this.dirty = true;
    return sc.b;
  }
  private gridFor(id: string) {
    let g = this.roomGrids.get(id);
    if (!g) {
      g = gridOf(interiorsForCity(this.city)[id]);
      this.roomGrids.set(id, g);
    }
    return g;
  }

  // ------------------------------------------------------------ people
  private botRef(b: Bot): PersonRef {
    return { key: npcKey(b.name), kind: 'npc', name: b.name, avatar: b.avatar, place: b.inside ?? null };
  }
  private remoteRef(r: Remote): PersonRef {
    return { key: playerKey(r.p.pid ?? r.p.id), kind: 'player', name: r.p.name, avatar: r.p.avatar, netId: r.p.id, pid: r.p.pid, place: r.p.room ?? null, mood: r.p.mood, status: r.p.status, homeScore: r.p.homeScore };
  }
  private staffRef(st: StaffEnt): PersonRef {
    return { key: staffKey(st.name), kind: 'staff', name: st.name, avatar: st.avatar, place: this.scene?.b.id ?? null, role: st.role };
  }
  /** Everyone in the building with you (staff, locals, real players). */
  hereNow(): PersonRef[] {
    const sc = this.scene;
    if (!sc) return [];
    const out: PersonRef[] = sc.staff.map((st) => this.staffRef(st));
    for (const b of this.bots) if (b.inside === sc.b.id) out.push(this.botRef(b));
    for (const r of this.remotes.values()) if (r.p.room === sc.b.id) out.push(this.remoteRef(r));
    return out;
  }
  /** People inside a building (not counting staff), for the street badges. */
  occupancy(id: string) {
    let n = 0;
    for (const b of this.bots) if (b.inside === id) n++;
    for (const r of this.remotes.values()) if (r.p.room === id) n++;
    return n;
  }
  /** Find a person by their key (for refreshing a profile card). */
  personByKey(key: string): PersonRef | null {
    if (key.startsWith('staff:')) {
      const st = this.scene?.staff.find((x) => staffKey(x.name) === key);
      return st ? this.staffRef(st) : null;
    }
    if (key.startsWith('npc:')) {
      const b = this.bots.find((x) => !x.ambient && npcKey(x.name) === key);
      return b ? this.botRef(b) : null;
    }
    for (const r of this.remotes.values()) if (playerKey(r.p.pid ?? r.p.id) === key) return this.remoteRef(r);
    return null;
  }
  private personAt(wx: number, wy: number): PersonRef | null {
    const sc = this.scene;
    let best: { y: number; ref: () => PersonRef } | null = null;
    const hit = (x: number, y: number, ref: () => PersonRef) => {
      if (Math.abs(wx - x) < 0.45 && wy > y - 1.55 && wy < y + 0.25 && (!best || y > best.y)) best = { y, ref };
    };
    if (sc) {
      for (const st of sc.staff) hit(st.x, st.y, () => this.staffRef(st));
      for (const b of this.bots) if (b.inside === sc.b.id) hit(b.x, b.y, () => this.botRef(b));
      for (const r of this.remotes.values()) if (r.p.room === sc.b.id) hit(r.rx, r.ry, () => this.remoteRef(r));
    } else {
      for (const b of this.bots) if (!b.ambient && !b.inside) hit(b.x, b.y, () => this.botRef(b));
      for (const r of this.remotes.values()) if (!r.p.room) hit(r.rx, r.ry, () => this.remoteRef(r));
    }
    return best ? (best as { ref: () => PersonRef }).ref() : null;
  }
  /** Pop a speech/emote bubble over someone. Locals/staff stop and face you. */
  emote(who: PersonRef, text: string) {
    const bubble = { text: text.length > 90 ? text.slice(0, 88) + '…' : text, until: this.t + 5 };
    if (who.kind === 'staff') {
      const st = this.scene?.staff.find((x) => x.name === who.name);
      if (st) {
        st.bubble = bubble;
        st.facing = facingTowards(st.x, st.y, this.player.x, this.player.y);
      }
    } else if (who.kind === 'npc') {
      const b = this.bots.find((x) => x.name === who.name);
      if (b) {
        b.bubble = bubble;
        if ((b.inside ?? null) === (this.scene?.b.id ?? null)) {
          b.pause = Math.max(b.pause ?? 0, 3.5);
          b.moving = false;
          b.phone = false;
          b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
        }
      }
    } else for (const r of this.remotes.values()) if (r.p.id === who.netId) r.bubble = bubble;
  }

  /** Profile card opened: they stop where they are and look at you. */
  engage(who: PersonRef) {
    this.engagedKey = who.key;
    this.engagedActed = false;
    this.faceTowards(who);
    if (who.kind === 'npc') {
      const b = this.bots.find((x) => x.name === who.name);
      if (b && (b.inside ?? null) === (this.scene?.b.id ?? null)) {
        b.moving = false;
        b.phone = false;
        b.idleKind = undefined;
        b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
      }
    } else if (who.kind === 'staff') {
      const st = this.scene?.staff.find((x) => x.name === who.name);
      if (st) st.facing = facingTowards(st.x, st.y, this.player.x, this.player.y);
    }
  }
  /** Card closed: a goodbye wave if you actually interacted, then life resumes. */
  disengage(who: PersonRef) {
    if (this.engagedKey !== who.key) return;
    this.engagedKey = null;
    const lvl = levelOf(peekRel(this.save, who.key)?.pts ?? 0).i;
    if (who.kind === 'npc') {
      const b = this.bots.find((x) => x.name === who.name);
      if (b && (b.inside ?? null) === (this.scene?.b.id ?? null)) {
        if (this.engagedActed && lvl >= 1 && (b.avertUntil ?? 0) <= this.t) {
          b.gesture = 'wave';
          b.gestureStart = this.t;
          b.gestureUntil = this.t + 1.6;
          b.pause = Math.max(b.pause ?? 0, 1.4);
          b.bubble = { text: lvl >= 3 ? 'See you soon!' : 'See you!', until: this.t + 2.6 };
          b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
        } else b.pause = Math.max(b.pause ?? 0, 0.4);
      }
    } else if (who.kind === 'staff') {
      const st = this.scene?.staff.find((x) => x.name === who.name);
      if (st) {
        if (this.engagedActed) {
          st.gesture = 'wave';
          st.gestureStart = this.t;
          st.gestureUntil = this.t + 1.6;
        }
        if (st.homeFacing) st.facing = st.homeFacing;
      }
    }
    this.engagedActed = false;
  }
  /** You gesture too: wave back, laugh at your own joke… */
  doGesture(kind: Gesture, secs = 1.6) {
    this.playerGesture = { kind, start: this.t, until: this.t + secs };
  }
  /**
   * Play an interaction result in the world: you act, they stop, turn to
   * you, gesture and reply — or blank you and keep walking. Good mates
   * may tag along afterwards.
   */
  reactTo(who: PersonRef, r: ActResult) {
    this.engagedActed = true;
    this.faceTowards(who);
    if (r.playerLine) this.say(r.playerLine);
    const reaction: Reaction | undefined = r.reaction;
    // your half of it
    if (reaction?.stance !== 'ignore') {
      if (r.playerLine === '👋') this.doGesture('wave', 1.8);
      else if (reaction?.gesture === 'laugh') this.doGesture('laugh', 2);
      else if (reaction?.gesture === 'heart') this.doGesture('heart', 1.8);
    } else this.doGesture('shrug', 1.4);
    if (who.kind === 'player' || !reaction) {
      if (r.reply) this.emote(who, r.reply);
      return;
    }
    const bubble = r.reply ? { text: r.reply.length > 90 ? r.reply.slice(0, 88) + '…' : r.reply, until: this.t + Math.max(3.5, reaction.hold + 1.5) } : undefined;
    if (who.kind === 'staff') {
      const st = this.scene?.staff.find((x) => x.name === who.name);
      if (st) {
        st.bubble = bubble;
        st.facing = facingTowards(st.x, st.y, this.player.x, this.player.y);
        st.gesture = reaction.gesture;
        st.gestureStart = this.t;
        st.gestureUntil = this.t + Math.max(1.6, reaction.hold);
      }
      return;
    }
    const b = this.bots.find((x) => x.name === who.name);
    if (!b || (b.inside ?? null) !== (this.scene?.b.id ?? null)) return;
    if (reaction.stance === 'ignore') {
      // blanked: turn away and keep walking, card or no card
      b.pause = 0;
      b.avertUntil = this.t + 3;
      b.gesture = 'none';
      b.facing = facingAway(facingTowards(b.x, b.y, this.player.x, this.player.y));
      b.bubble = undefined;
      return;
    }
    b.bubble = bubble;
    b.pause = Math.max(b.pause ?? 0, reaction.hold);
    b.moving = false;
    b.phone = false;
    b.idleKind = undefined;
    b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
    b.gesture = reaction.gesture;
    b.gestureStart = this.t;
    b.gestureUntil = this.t + Math.max(1.6, reaction.hold);
    if (reaction.follow) {
      b.followUntil = this.t + 28;
      b.goal = null;
      b.path = [];
    }
    this.dirty = true;
  }
  /** Face someone you're talking to. */
  faceTowards(who: PersonRef) {
    let x: number | null = null;
    let y = 0;
    if (who.kind === 'staff') {
      const st = this.scene?.staff.find((s) => s.name === who.name);
      if (st) [x, y] = [st.x, st.y];
    } else if (who.kind === 'npc') {
      const b = this.bots.find((s) => s.name === who.name);
      if (b && (b.inside ?? null) === (this.scene?.b.id ?? null)) [x, y] = [b.x, b.y];
    }
    if (x == null) return;
    const dx = x - this.player.x;
    const dy = y - this.player.y;
    this.player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  /** Send a canned action to another player. Returns an error, or null when sent. */
  sendAct(who: PersonRef, kind: ActWire['kind'], extra: { n?: number; place?: string } = {}): string | null {
    if (who.pid === this.save.id || who.netId === this.netId) return 'That’s you.';
    if (!who.netId) return 'They’ve gone.';
    if (!this.transport) return 'Not connected.';
    if (!this.actOut.ok('all')) return 'Easy, tiger. Give it a few seconds.';
    this.transport.sendSocial({ t: 'act', id: newId(), from: this.save.id, name: this.save.name, to: who.netId, kind, city: this.city.id, ...extra });
    return null;
  }
  private receiveAct(m: ActWire) {
    if ((m.city ?? 'peckwell') !== this.city.id) return;
    if (m.to !== this.netId || m.from === this.save.id || this.social.isMuted(m.from)) return;
    if (!this.actIn.ok(m.from)) return;
    let ref: PersonRef | null = null;
    for (const r of this.remotes.values())
      if (r.p.pid === m.from) {
        ref = this.remoteRef(r);
        r.bubble = { text: { wave: '👋', nod: '🙂', compliment: '💐', drink: '🍺', follow: '➕', invite: '📍', accept: '👍', decline: '🙅' }[m.kind], until: this.t + 4 };
      }
    const boost = m.kind === 'drink' ? this.drinkIn.ok(m.from) : true;
    this.cb.onAct?.(m, ref, boost);
  }
  /** Say something out loud in the room you're in (everyone inside sees it). */
  sayInRoom(raw: string): string | null {
    const sc = this.scene;
    if (!sc) return 'You’re not inside anywhere.';
    const text = cleanMessage(raw, MAX_SAY);
    if (!text) return 'Say something first.';
    if (!this.sayOut.ok('all')) return 'Let someone else get a word in.';
    const line: RoomLine = { id: newId(), name: this.save.name, text, ts: Date.now(), kind: 'me' };
    this.pushRoom(line);
    this.say(text);
    this.transport?.sendSocial({ t: 'say', id: line.id, from: this.save.id, name: this.save.name, room: sc.b.id, text, ts: line.ts, city: this.city.id });
    return null;
  }
  private receiveSay(m: Extract<SocialWire, { t: 'say' }>) {
    const sc = this.scene;
    if ((m.city ?? 'peckwell') !== this.city.id) return;
    if (!sc || m.room !== sc.b.id || m.from === this.save.id || this.social.isMuted(m.from)) return;
    if (!this.sayIn.ok(m.from)) return;
    if (this.roomLog.some((l) => l.id === m.id)) return;
    this.pushRoom({ id: m.id, name: m.name, text: m.text, ts: Date.now(), kind: 'player' });
    for (const r of this.remotes.values()) if (r.p.pid === m.from) r.bubble = { text: m.text, until: this.t + 6 };
  }
  private pushRoom(l: RoomLine) {
    this.roomLog = [...this.roomLog.slice(-29), l];
    this.chatN++;
    this.dirty = true;
  }
  /** Invite a local somewhere: they'll head there for the next half hour. */
  inviteLocal(name: string, place: string) {
    this.overrides.set(name, { place, until: Date.now() + 30 * 60000 });
    this.schedAt = 0;
  }

  /** Send locals to (and from) the places on their routine. */
  private scheduleLocals(initial = false) {
    const t = london();
    for (const b of this.bots) {
      if (b.ambient) continue;
      if (!initial && (this.engagedKey === npcKey(b.name) || (b.followUntil ?? 0) > this.t || (b.pause ?? 0) > 0)) continue;
      const want = wantedPlace(b.name, t, this.overrides.get(b.name), Date.now(), this.city);
      if (b.inside && b.inside !== want) {
        // out the door
        const f = doorFrontOf(buildingIn(this.city, b.inside));
        b.inside = null;
        b.x = f.x;
        b.y = f.y;
        b.path = [];
        b.wait = 0.4;
        b.bubble = undefined;
      }
      if (!want || b.inside === want) {
        if (!want) b.goal = null;
        continue;
      }
      if (initial || !interiorsForCity(this.city)[want]) {
        this.botEnter(b, want);
        continue;
      }
      if (b.goal !== want) {
        b.goal = want;
        b.path = [];
        b.wait = Math.min(b.wait, 0.5);
      }
    }
  }
  private botEnter(b: Bot, place: string) {
    const r = interiorsForCity(this.city)[place];
    b.goal = null;
    b.path = [];
    if (!r) return;
    b.inside = place;
    const g = this.gridFor(place);
    const taken = this.bots.filter((o) => o !== b && o.inside === place).map((o) => [o.x, o.y]);
    const free = r.hang.filter(([x, y]) => !taken.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < 0.6) && !g.solid(Math.floor(x), Math.floor(y)));
    const sp = spawnOf(r);
    const [x, y] = free.length ? free[Math.floor(Math.random() * free.length)] : [sp.x, sp.y - 1];
    b.x = x;
    b.y = y;
    b.facing = 'down';
    b.moving = false;
    b.pause = 0;
    b.followUntil = 0;
    b.gesture = 'none';
    b.wait = 4 + Math.random() * 10;
    b.phone = Math.random() < 0.3;
    this.dirty = true;
  }
  private updateIndoorBot(b: Bot, dt: number) {
    const r = interiorsForCity(this.city)[b.inside!];
    if (!r) {
      b.inside = null;
      return;
    }
    if ((b.pause ?? 0) > 0) {
      b.pause = Math.max(0, (b.pause ?? 0) - dt);
      b.moving = false;
      b.phone = false;
      return;
    }
    if (b.wait > 0) {
      b.wait -= dt;
      b.moving = false;
      return;
    }
    if (!b.path.length) {
      const taken = this.bots.filter((o) => o !== b && o.inside === b.inside).map((o) => [o.x, o.y]);
      const free = r.hang.filter(([x, y]) => !taken.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < 0.7) && Math.hypot(x - b.x, y - b.y) > 0.5);
      if (!free.length) {
        b.wait = 5;
        return;
      }
      const [hx, hy] = free[Math.floor(Math.random() * free.length)];
      b.path = findPath(b.x, b.y, hx, hy, 'plain', this.gridFor(b.inside!)) ?? [];
      if (!b.path.length) b.wait = 4;
      return;
    }
    const t = b.path[0];
    const dx = t.x - b.x;
    const dy = t.y - b.y;
    const d = Math.hypot(dx, dy);
    const step = b.speed * 0.6 * dt;
    if (d <= step) {
      b.x = t.x;
      b.y = t.y;
      b.path.shift();
      if (!b.path.length) {
        b.wait = 8 + Math.random() * 16;
        b.facing = Math.random() < 0.6 ? 'down' : Math.random() < 0.5 ? 'left' : 'right';
        b.phone = Math.random() < 0.3;
      }
    } else {
      b.x += (dx / d) * step;
      b.y += (dy / d) * step;
      b.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    }
    b.moving = true;
  }
  /** Locals heading somewhere walk to its door, then go in. */
  private steerLocal(b: Bot) {
    if (!b.goal || b.inside) return;
    const f = doorFrontOf(buildingIn(this.city, b.goal));
    if (Math.hypot(b.x - f.x, b.y - f.y) < 0.7) return this.botEnter(b, b.goal);
    if (!b.path.length && b.wait <= 0) {
      const path = findPath(b.x, b.y, f.x, f.y, 'ped', streetGrid(this.city), this.city);
      if (path) b.path = path;
      else this.botEnter(b, b.goal); // can't find a way: they pop in anyway
    }
  }
  /**
   * Ambient social life, a few times a second: mates greet you first when
   * you pass, strangers mostly glance, and waiting locals do idle things
   * (phone, stretch, hum, chat to each other) instead of standing frozen.
   */
  private npcSocialTick() {
    const here = this.scene?.b.id ?? null;
    const t = london();
    for (const b of this.bots) {
      if ((b.inside ?? null) !== here) continue;
      if (this.engagedKey === npcKey(b.name) || (b.pause ?? 0) > 0 || (b.followUntil ?? 0) > this.t) continue;
      const dist = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      // --- greet first when you pass close
      if (!b.ambient && dist < 2.7 && this.t >= (b.greetAt ?? 0) && !this.player.moving) {
        const lvl = levelOf(peekRel(this.save, npcKey(b.name))?.pts ?? 0).i;
        const mood = npcMood(b.name, t, this.raining).v;
        const greet = proximityGreet({ name: b.name, mood, level: lvl, playerName: this.save.name });
        b.greetAt = this.t + 50 + Math.random() * 40;
        if (greet) {
          b.pause = Math.max(b.pause ?? 0, greet.hold);
          b.moving = false;
          b.phone = false;
          b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
          b.gesture = greet.gesture;
          b.gestureStart = this.t;
          b.gestureUntil = this.t + Math.max(1.6, greet.hold);
          if (greet.line) b.bubble = { text: greet.line, until: this.t + 4 };
          continue;
        }
        // no greeting: a glance as you pass, then back to their day
        if (dist < 1.8 && Math.random() < 0.5) b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
      }
      // --- idle behaviour while waiting (street or indoors)
      if (!b.moving && b.wait > 0.6 && (b.idleUntil ?? 0) <= this.t && Math.random() < 0.3) {
        const mate = this.bots.find((x) => x !== b && !x.ambient && (x.inside ?? null) === here && Math.hypot(x.x - b.x, x.y - b.y) < 1.9 && !x.moving);
        const idle = idleBehaviour({ name: b.name, ambient: b.ambient, nearbyMate: !!mate, raining: this.raining && !here });
        b.idleKind = idle.kind;
        b.idleUntil = this.t + idle.secs;
        b.phone = idle.kind === 'phone';
        if (idle.gesture !== 'none') {
          b.gesture = idle.gesture;
          b.gestureStart = this.t;
          b.gestureUntil = this.t + idle.secs;
        }
        if (idle.bubble && !b.bubble) b.bubble = { text: idle.bubble, until: this.t + 3 };
        if (idle.kind === 'chatMate' && mate) {
          b.chatWith = mate.name;
          b.facing = facingTowards(b.x, b.y, mate.x, mate.y);
          mate.facing = facingTowards(mate.x, mate.y, b.x, b.y);
          mate.pause = Math.max(mate.pause ?? 0, idle.secs * 0.8);
          b.bubble = { text: chatterLine(here ?? 'pub', false, this.city), until: this.t + 3.6 };
          // mate answers a beat later
          const replyAt = this.t + 2;
          const check = () => {
            if (this.t >= replyAt) mate.bubble = { text: chatterLine(here ?? 'pub', false, this.city), until: this.t + 3.2 };
            else setTimeout(check, 400);
          };
          setTimeout(check, 400);
        }
      }
    }
  }

  /** A good mate tagging along: trot after you, stop when you stop, wave off at the end. */
  private followPlayer(b: Bot, dt: number) {
    const dist = Math.hypot(b.x - this.player.x, b.y - this.player.y);
    if (dist > 9 || (b.followUntil ?? 0) - this.t < 0.01) {
      b.followUntil = 0;
      b.path = [];
      if (dist <= 9) {
        b.gesture = 'wave';
        b.gestureStart = this.t;
        b.gestureUntil = this.t + 1.6;
        b.bubble = { text: 'Right, I’m off. See you!', until: this.t + 3 };
        b.pause = Math.max(b.pause ?? 0, 1.2);
      }
      return;
    }
    if (dist < 1.25) {
      b.moving = false;
      b.path = [];
      b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
      return;
    }
    // repath towards a spot just behind/beside you
    if (!b.path.length || Math.random() < dt * 0.8) {
      const tx = this.player.x - this.player.dirX * 1.1;
      const ty = this.player.y - this.player.dirY * 1.1;
      const path = b.inside
        ? findPath(b.x, b.y, tx, ty, 'plain', this.gridFor(b.inside))
        : findPath(b.x, b.y, tx, ty, 'ped', streetGrid(this.city), this.city);
      if (path?.length) b.path = path;
    }
    const target = b.path[0] ?? { x: this.player.x, y: this.player.y };
    const dx = target.x - b.x;
    const dy = target.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.12) {
      b.path.shift();
      return;
    }
    const speed = Math.min(4.1, Math.max(b.speed, dist * 1.5));
    const step = Math.min(d, speed * dt);
    b.x += (dx / d) * step;
    b.y += (dy / d) * step;
    b.facing = facingTowards(b.x, b.y, b.x + dx, b.y + dy);
    b.moving = true;
    b.phone = false;
  }

  /** Background chatter in the room you're in: the "chat spot". */
  private roomChatter() {
    const sc = this.scene;
    if (!sc || this.t < this.chatterAt) return;
    this.chatterAt = this.t + 9 + Math.random() * 10;
    const locals = this.bots.filter((b) => b.inside === sc.b.id);
    const useStaff = !locals.length || Math.random() < 0.3;
    if (useStaff && sc.staff.length && sc.b.kind !== 'home') {
      const st = sc.staff[Math.floor(Math.random() * sc.staff.length)];
      const text = chatterLine(sc.b.id, true, this.city);
      st.bubble = { text, until: this.t + 5 };
      this.pushRoom({ id: newId(), name: st.name, text, ts: Date.now(), kind: 'staff' });
    } else if (locals.length) {
      const b = locals[Math.floor(Math.random() * locals.length)];
      const text = chatterLine(sc.b.id, false, this.city);
      b.bubble = { text, until: this.t + 5 };
      this.pushRoom({ id: newId(), name: b.name, text, ts: Date.now(), kind: 'npc' });
    }
  }

  /** Show a speech bubble over your own head (after posting on Natter). */
  say(text: string) {
    this.bubble = { text: text.length > 90 ? text.slice(0, 88) + '…' : text, until: this.t + 6 };
  }
  /** True while you're inside a building's menu (keeps you dry). */
  setIndoors(v: boolean) {
    this.indoors = v;
  }
  /** NPC regulars (and real players) hanging around a place, e.g. for getting a round in. */
  peopleNear(placeId: string, r = 9) {
    const b = buildingIn(this.city, placeId);
    if (!b) return 0;
    const f = doorFrontOf(b);
    let n = this.bots.filter((x) => !x.ambient && (x.inside ? x.inside === placeId : Math.hypot(x.x - f.x, x.y - f.y) < r)).length;
    for (const x of this.remotes.values()) if (x.p.room ? x.p.room === placeId : Math.hypot(x.rx - f.x, x.ry - f.y) < r) n++;
    return n;
  }
  /** Real players currently in Peckwell (for starting DMs). */
  onlinePlayers() {
    const byPid = new Map<string, { pid: string; name: string; avatar: Avatar }>();
    for (const r of this.remotes.values())
      if (r.p.pid && r.p.pid !== this.save.id) byPid.set(r.p.pid, { pid: r.p.pid, name: r.p.name, avatar: r.p.avatar });
    return [...byPid.values()];
  }
  /** Online players who opted into the ladder (net worth shared via presence). */
  ladderPlayers() {
    const byPerson = new Map<string, { name: string; worth: number }>();
    for (const r of this.remotes.values())
      if (r.p.worth != null && r.p.pid !== this.save.id) byPerson.set(r.p.pid ?? r.p.id, { name: r.p.name, worth: r.p.worth });
    return [...byPerson.values()];
  }
  npcCtx() {
    const t = london();
    const f = this.save.flags;
    // date-stamped flags only count on the day they were set
    return { raining: this.raining, hh: t.hh, dayIdx: t.dayIdx, flags: { ...f, strike: f.strike === t.dateKey, heatwave: f.heatwave === t.dateKey } };
  }

  startDelivery() {
    if (this.scene) this.exitScene(); // the bike's outside
    const pfc = doorFrontOf(buildingIn(this.city, this.city.jobs.rider.building));
    const pool = [...this.city.deliveryDoors].sort(() => Math.random() - 0.5).slice(0, 3);
    this.delivery = { stops: pool, index: 0, deadline: 0, limit: 0, earned: 0, onTime: 0 };
    this.setDropTimer(pfc.x, pfc.y);
    this.dirty = true;
  }
  cancelDelivery() {
    if (!this.delivery) return;
    const d = this.delivery;
    this.delivery = null;
    this.cb.onDeliveryDone(d.earned, d.onTime, d.stops.length, d.index, true);
  }
  private setDropTimer(fx: number, fy: number) {
    const d = this.delivery!;
    const s = d.stops[d.index];
    const path = findPath(fx, fy, s.x, s.y, 'plain', streetGrid(this.city), this.city);
    let len = 0;
    let px = fx;
    let py = fy;
    for (const pt of path ?? []) {
      len += Math.hypot(pt.x - px, pt.y - py);
      px = pt.x;
      py = pt.y;
    }
    if (!path) len = Math.hypot(s.x - fx, s.y - fy) * 1.4;
    d.limit = Math.round(8 + len / 4.6);
    d.deadline = this.t + d.limit;
  }

  // ------------------------------------------------------------ input
  private resize = () => {
    this.dpr = effectiveDpr(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
    this.canvas.style.width = this.vw + 'px';
    this.canvas.style.height = this.vh + 'px';
    const tileCss = Math.max(30, Math.min(50, Math.min(this.vw, this.vh) / 10.5));
    this.baseZoom = tileCss / TILE;
    this.zoom = this.baseZoom * this.zoomFactor;
  };

  private typing() {
    const el = document.activeElement as HTMLElement | null;
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }
  private onKeyDown = (e: KeyboardEvent) => {
    if (this.typing() || this.paused) return;
    const k = e.key.toLowerCase();
    if (k === 'shift') this.keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      this.keys.add(k);
      this.player.path = [];
      this.player.pending = null;
      e.preventDefault();
    }
    if (k === 'e' || k === 'enter' || k === ' ') {
      if (this.nearby || this.nearUse) {
        e.preventDefault();
        this.interactNearby();
      }
    }
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
  private onBlur = () => this.keys.clear();

  private screenToWorld(sx: number, sy: number) {
    return worldFromScreen(sx, sy, this.cam.x, this.cam.y, this.vw, this.vh, this.zoom, TILE);
  }
  /** Zoom buttons / pinch / wheel. factor 1 = default framing. */
  setZoomFactor(f: number) {
    this.zoomTargetFactor = clampZoomFactor(f);
    this.dirty = true;
  }
  zoomBy(mult: number) { this.setZoomFactor(this.zoomTargetFactor * mult); }
  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    e.preventDefault();
    this.zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1);
  };
  private onPointerDown = (e: PointerEvent) => {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.holding = null;
      return;
    }
    if (this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const w = this.screenToWorld(sx, sy);
    // double-tap a destination to jog there (Shift also jogs)
    this.jogPath = this.t - this.lastTap.t < 0.4 && Math.hypot(w.x - this.lastTap.x, w.y - this.lastTap.y) < 2.5;
    this.lastTap = { x: w.x, y: w.y, t: this.t };
    const who = this.personAt(w.x, w.y);
    if (who) {
      this.cb.onPerson?.(who);
      return;
    }
    if (this.scene) {
      const r = this.scene.r;
      const u = useAt(r, w.x, w.y);
      if (u) {
        this.walkToUse(u);
        this.tap = { x: u.at[0], y: u.at[1], t: this.t };
        return;
      }
      if (w.y > r.h - 1.25 && Math.abs(w.x - (r.exit + 0.5)) < 1.3) {
        this.walkTo(r.exit + 0.5, r.h - 0.3, 'exit');
        this.tap = { x: r.exit + 0.5, y: r.h - 0.5, t: this.t };
        return;
      }
      this.walkTo(w.x, w.y);
      this.tap = { x: w.x, y: w.y, t: this.t };
      this.holding = { sx, sy };
      return;
    }
    const bb = billboardAt(w.x, w.y, this.city);
    if (bb) {
      this.cb.onBillboard(bb);
      return;
    }
    const tx = Math.floor(w.x);
    const ty = Math.floor(w.y);
    const b = this.city.buildings.find((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) ?? this.city.spots.find((sp) => Math.hypot(sp.x - w.x, sp.y - 0.6 - w.y) < 0.9);
    if (b) {
      const f = doorFrontOf(b);
      if (buildingTapEnters(b, w.x, w.y, this.zoomFactor)) {
        this.walkTo(f.x, f.y, b.id);
      } else {
        // Zoomed-out body tap: walk to the door, don't auto-enter.
        this.walkTo(f.x, f.y);
        this.bubble = { text: `Tap “Go in” at ${b.name.split(' · ')[0]} when you arrive 🚪`, until: this.t + 2.6 };
        this.dirty = true;
      }
      this.tap = { x: f.x, y: f.y, t: this.t };
      return;
    }
    this.walkTo(w.x, w.y);
    this.tap = { x: w.x, y: w.y, t: this.t };
    this.holding = { sx, sy };
  };
  private onPointerMove = (e: PointerEvent) => {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinchDist > 0 && d > 0) this.zoomBy(d / this.pinchDist);
      this.pinchDist = d;
      return;
    }
    if (!this.holding) return;
    const rect = this.canvas.getBoundingClientRect();
    this.holding = { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  };
  private onPointerUp = (e?: PointerEvent) => {
    if (e) this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinchDist = 0;
    this.holding = null;
  };
  private onHover = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const w = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    if (this.scene) {
      this.canvas.style.cursor = this.personAt(w.x, w.y) || useAt(this.scene.r, w.x, w.y) ? 'pointer' : 'default';
      return;
    }
    const bb = billboardAt(w.x, w.y, this.city);
    this.hoverBillboard = bb?.id ?? null;
    const tx = Math.floor(w.x);
    const ty = Math.floor(w.y);
    const onBuilding = !!this.personAt(w.x, w.y) || this.city.buildings.some((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) || this.city.spots.some((sp) => Math.hypot(sp.x - w.x, sp.y - 0.6 - w.y) < 0.9);
    this.canvas.style.cursor = bb || onBuilding ? 'pointer' : 'default';
  };

  // ------------------------------------------------------------ simulation
  private frame = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (dt > 0) this.fps = this.fps * 0.95 + (1 / dt) * 0.05;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private validSpawn(x: number, y: number) {
    if (!this.blocked(x, y)) return { x, y };
    for (let r = 1; r < 8; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) if (!this.blocked(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    return { x: 5, y: 9.5 };
  }

  private blocked(x: number, y: number) {
    const g = this.scene?.grid;
    if (g) return g.solid(Math.floor(x - R), Math.floor(y - 0.22)) || g.solid(Math.floor(x + R), Math.floor(y - 0.22)) || g.solid(Math.floor(x - R), Math.floor(y + 0.12)) || g.solid(Math.floor(x + R), Math.floor(y + 0.12));
    return isSolidIn(this.city, Math.floor(x - R), Math.floor(y - 0.22)) || isSolidIn(this.city, Math.floor(x + R), Math.floor(y - 0.22)) || isSolidIn(this.city, Math.floor(x - R), Math.floor(y + 0.12)) || isSolidIn(this.city, Math.floor(x + R), Math.floor(y + 0.12));
  }

  private update(dt: number) {
    this.t += dt;
    this.refreshHomeScene();
    const p = this.player;
    const wasMoving = p.moving;
    const events: GameEvent[] = [];

    // ---- player movement
    let vx = 0;
    let vy = 0;
    if (!this.paused) {
      if (this.keys.has('arrowleft') || this.keys.has('a')) vx -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) vx += 1;
      if (this.keys.has('arrowup') || this.keys.has('w')) vy -= 1;
      if (this.keys.has('arrowdown') || this.keys.has('s')) vy += 1;
      if (this.holding) {
        this.holdTimer -= dt;
        if (this.holdTimer <= 0) {
          this.holdTimer = 0.15;
          const w = this.screenToWorld(this.holding.sx, this.holding.sy);
          if (Math.hypot(w.x - p.x, w.y - p.y) > 0.6) this.walkTo(w.x, w.y);
        }
      }
      if (!vx && !vy && p.path.length) {
        const tgt = p.path[0];
        const dx = tgt.x - p.x;
        const dy = tgt.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.12) {
          p.path.shift();
          if (!p.path.length && p.pending) {
            const pend = p.pending;
            p.pending = null;
            if (this.scene) {
              const u = pend.startsWith('use:') ? this.scene.r.uses.find((x) => 'use:' + x.id === pend) : null;
              if (u) this.arriveUse(u);
            } else {
              const b = this.city.places.find((b) => b.id === pend);
              if (b) this.arriveDoor(b);
            }
          }
        } else {
          vx = dx / d;
          vy = dy / d;
        }
      }
    }
    const len = Math.hypot(vx, vy);
    if (len > 0) {
      const jogging = this.keys.has('shift') || (this.jogPath && p.path.length > 0);
      const tired = this.save.hunger < 8 || this.save.energy < 8;
      // your own car: outdoors you're driving (faster than a jog, tired or not); indoors it's parked outside
      const driving = this.scene ? 1 : carSpeedMult(this.save);
      const target = PLAYER_SPEED * (this.delivery ? 1.7 : Math.max(jogging && !tired ? JOG_MULT : 1, driving)) * (tired && driving <= 1 ? 0.7 : 1);
      const remaining = p.path.length ? p.path.reduce((a, pt, i) => a + Math.hypot(pt.x - (i ? p.path[i - 1].x : p.x), pt.y - (i ? p.path[i - 1].y : p.y)), 0) : 99;
      p.spd = approachSpeed(p.spd, Math.min(target, Math.max(1.6, remaining * 3)), dt);
      const step = Math.min(p.spd * dt, p.path.length ? Math.hypot(p.path[0].x - p.x, p.path[0].y - p.y) : 99);
      p.dirX = vx / len; p.dirY = vy / len;
      const mx = (vx / len) * step;
      const my = (vy / len) * step;
      const ox = p.x;
      const oy = p.y;
      let carBlocked = false;
      const car = (x: number, y: number) => {
        // never walk into a vehicle (but always allow stepping out of one)
        const hit = hitsAnyVehicle(this.vehicles, x, y) && !hitsAnyVehicle(this.vehicles, p.x, p.y);
        if (hit) carBlocked = true;
        return hit;
      };
      const trapped = this.blocked(p.x, p.y); // decor landed on you: always allow stepping out
      if ((trapped || !this.blocked(p.x + mx, p.y)) && !car(p.x + mx, p.y)) p.x += mx;
      if ((trapped || !this.blocked(p.x, p.y + my)) && !car(p.x, p.y + my)) p.y += my;
      const MW = this.scene ? this.scene.r.w : this.city.size.w;
      const MH = this.scene ? this.scene.r.h : this.city.size.h;
      p.x = Math.max(0.4, Math.min(MW - 0.4, p.x));
      p.y = Math.max(0.4, Math.min(MH - 0.2, p.y));
      const moved = Math.hypot(p.x - ox, p.y - oy);
      if (p.path.length && moved < step * 0.2) {
        // waiting for a bus to pass isn't "stuck"; only give up if it's been a while
        p.stuck += carBlocked ? dt * 0.15 : dt;
        if (p.stuck > 0.6) {
          p.path = [];
          p.pending = null;
          p.stuck = 0;
          this.bubble = { text: carBlocked ? 'Oi — bus! 🚌' : `Blocked. Classic ${this.city.shortName}.`, until: this.t + 2.2 };
          this.dirty = true;
        }
      } else p.stuck = 0;
      p.moving = moved > 0.0005;
      // footsteps land on frames 0 and 4 of the walk cycle
      const wf = walkFrame(this.t);
      if (p.moving && !this.delivery && wf !== this.lastWalkFrame && (wf === 0 || wf === 4)) sfx.step(!this.scene && this.city.tiles[Math.floor(p.y) * this.city.size.w + Math.floor(p.x)] === T.Grass ? 'grass' : 'pave');
      this.lastWalkFrame = wf;
      if (Math.abs(vx) > Math.abs(vy) * 1.1) p.facing = vx > 0 ? 'right' : 'left';
      else p.facing = vy > 0 ? 'down' : 'up';
      if (!this.scene) {
        this.save.pos.x = p.x;
        this.save.pos.y = p.y;
      } else if (atExit(this.scene.r, p.x, p.y)) this.leaveBuilding();
    } else { p.moving = false; p.spd = approachSpeed(p.spd, 0, dt); this.jogPath = false; }
    // Snapshot must flip moving promptly: queued pop-up cards surface on stop.
    if (p.moving !== wasMoving) this.dirty = true;

    // ---- clock + needs (real UK time; your personal clock runs faster while you're out and about)
    this.tickAcc += dt;
    if (this.tickAcc >= 0.5) {
      this.tickAcc = 0;
      const tNow = realNow();
      const dtMs = Math.max(0, Math.min(5000, tNow - this.lastTickReal));
      this.lastTickReal = tNow;
      tick(this.save, { raining: this.raining, outdoors: !this.indoors && !this.scene, inPark: inParkOf(this.city, p.x, p.y), onShift: !!this.delivery, dtMs, active: !this.paused }, events);
      this.social.pump(Date.now());
      if (this.bots.length) this.brain.tick(this.npcCtx());
      setRainLevel(this.rainLevel * (this.indoors || this.scene ? 0.3 : 1));
      if (this.t >= this.schedAt) {
        this.schedAt = this.t + 3;
        this.scheduleLocals();
        checkWishes(this.save, events, this.city);
      }
      this.roomChatter();
      if (tNow > this.weatherAt) {
        if (this.weatherAt) this.rollWeather();
        this.weatherAt = tNow + 120000;
      }
      this.dirty = true;
    }

    // ---- delivery shift
    if (this.delivery && this.paused) this.delivery.deadline += dt; // the clock stops while a card is up
    if (this.delivery && !this.paused) {
      const d = this.delivery;
      const s = d.stops[d.index];
      if (Math.hypot(s.x - p.x, s.y - p.y) < 1.3) {
        const left = d.deadline - this.t;
        const pay = left > 0 ? 7 + Math.round(5 * (left / d.limit) * 100) / 100 : 2.5;
        if (left > 0) d.onTime++;
        d.earned = Math.round((d.earned + pay) * 100) / 100;
        events.push({ type: 'toast', text: left > 0 ? `Delivered to ${s.name}! +£${pay.toFixed(2)} (tip included)` : `Late to ${s.name}. "Chips were cold." +£2.50`, tone: left > 0 ? 'good' : 'bad' });
        d.index++;
        if (d.index >= d.stops.length) {
          this.delivery = null;
          this.cb.onDeliveryDone(d.earned, d.onTime, d.stops.length, d.stops.length, false);
        } else this.setDropTimer(p.x, p.y);
      }
      this.dirty = true;
    }

    // ---- nearby door (or, indoors, the thing you're standing at)
    let best: Building | null = null;
    let bd = 1.25;
    if (this.scene) {
      let nu: UseSpot | null = null;
      let nd = 1.35;
      for (const u of this.scene.r.uses) {
        // stand point, or simply standing beside the thing itself
        let d = Math.hypot(u.at[0] - p.x, u.at[1] - p.y);
        for (const f of this.scene.r.furn) {
          if (f.use !== u.id) continue;
          const dx = Math.max(f.x - p.x, 0, p.x - (f.x + f.w));
          const dy = Math.max(f.y - p.y, 0, p.y - (f.y + f.h));
          d = Math.min(d, Math.hypot(dx, dy) + 0.4);
        }
        if (d < nd) {
          nd = d;
          nu = u;
        }
      }
      if (nu !== this.nearUse) {
        this.nearUse = nu;
        this.dirty = true;
      }
    }
    for (const b of this.scene ? [] : this.city.places) {
      const f = doorFrontOf(b);
      const d = Math.hypot(f.x - p.x, (f.y - p.y) * 1.3);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    if (best !== this.nearby) {
      this.nearby = best;
      this.dirty = true;
    }

    // ---- NPCs & remote players
    const street = { vehicles: this.vehicles };
    if (this.t >= this.reactTickAt) {
      this.reactTickAt = this.t + 0.45;
      this.npcSocialTick();
    }
    for (const b of this.bots) {
      const sameArea = (b.inside ?? null) === (this.scene?.b.id ?? null);
      if (sameArea && !b.ambient && this.engagedKey === npcKey(b.name) && (b.avertUntil ?? 0) <= this.t) {
        // card open: they stay put and keep looking at you
        b.moving = false;
        b.phone = false;
        if ((b.pause ?? 0) > 0) b.pause = Math.max(0, (b.pause ?? 0) - dt);
        b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
        continue;
      }
      if (sameArea && (b.followUntil ?? 0) > this.t && (b.pause ?? 0) <= 0) {
        this.followPlayer(b, dt);
        continue;
      }
      if (sameArea && (b.pause ?? 0) > 0) {
        // mid-reaction: stopped, facing you (pause itself ticks in updateBot/indoor)
        b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
      }
      if (b.inside) this.updateIndoorBot(b, dt);
      else {
        if ((b.pause ?? 0) <= 0) this.steerLocal(b);
        if (!b.inside) updateBot(b, dt, street, this.city);
      }
      // idle facing behaviours while waiting around
      if (sameArea && !b.moving && b.idleKind && (b.idleUntil ?? 0) > this.t && this.engagedKey !== npcKey(b.name)) {
        if (b.idleKind === 'lookAround') b.facing = (['left', 'down', 'right', 'up'] as Facing[])[Math.floor(this.t / 0.9) % 4];
        else if (b.idleKind === 'windowShop') b.facing = 'up';
        else if (b.idleKind === 'chatMate' && b.chatWith) {
          const mate = this.bots.find((x) => x.name === b.chatWith);
          if (mate) b.facing = facingTowards(b.x, b.y, mate.x, mate.y);
        } else if (b.idleKind === 'peopleWatch') b.facing = facingTowards(b.x, b.y, this.player.x, this.player.y);
      }
    }
    const now = performance.now();
    for (const [id, r] of this.remotes) {
      const k = Math.min(1, dt * 10);
      if (Math.hypot(r.p.x - r.rx, r.p.y - r.ry) > 5) {
        r.rx = r.p.x;
        r.ry = r.p.y;
      } else {
        r.rx += (r.p.x - r.rx) * k;
        r.ry += (r.p.y - r.ry) * k;
      }
      if (this.netMode !== 'online' && now - r.last > 8000) this.remotes.delete(id);
    }

    this.updateAmbient(dt);
    this.sendNet(false);

    // ---- camera (zoom eases toward its target; tap mapping uses the
    // live zoom, so what you tap is what you get at every frame)
    if (this.zoomFactor !== this.zoomTargetFactor) {
      this.zoomFactor = smoothZoom(this.zoomFactor, this.zoomTargetFactor, dt);
      this.zoom = this.baseZoom * this.zoomFactor;
    }
    const look = p.moving ? Math.min(1, p.spd / PLAYER_SPEED) * 26 : 0;
    const focusing = !this.scene && this.t < this.homeFocusUntil && !p.moving;
    const homeDoor = focusing ? currentHome(this.save).door : null;
    const tx = homeDoor ? homeDoor.x * TILE : p.x * TILE + p.dirX * look;
    const ty = homeDoor ? homeDoor.y * TILE : p.y * TILE - 10 + p.dirY * look;
    const k = 1 - Math.pow(0.0015, dt);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
    const halfW = this.vw / 2 / this.zoom;
    const halfH = this.vh / 2 / this.zoom;
    const ww = (this.scene ? this.scene.r.w : this.city.size.w) * TILE;
    const wh = (this.scene ? this.scene.r.h + 0.6 : this.city.size.h) * TILE;
    this.cam.x = halfW * 2 >= ww ? ww / 2 : Math.max(halfW, Math.min(ww - halfW, this.cam.x));
    this.cam.y = halfH * 2 >= wh ? wh / 2 : Math.max(halfH, Math.min(wh - halfH, this.cam.y));

    if (events.length) this.cb.onEvents(events);
    this.snapTimer -= dt;
    if (this.dirty && this.snapTimer <= 0) {
      this.snapTimer = 0.2;
      this.flush();
    }
  }

  private rollWeather() {
    const was = this.raining;
    if (this.save.flags.heatwave === london().dateKey) this.raining = false;
    else if (this.raining) {
      if (Math.random() < 0.3) this.raining = false;
    } else if (Math.random() < 0.14) this.raining = true;
    if (was !== this.raining) {
      this.dirty = true;
      this.cb.onEvents([{ type: 'toast', text: this.raining ? (this.save.umbrellaUntil > this.save.life ? 'It\u2019s started raining. Good thing you\u2019ve got a brolly.' : 'It\u2019s started raining. Of course it has. (🧣 Warmth drains in the rain: get a brolly, a coat, or get inside.)') : 'Rain\u2019s stopped. Brief moment of national joy.', tone: 'info' }]);
    }
  }

  private playerState(): PlayerState {
    const s = this.save;
    return {
      id: this.netId,
      pid: s.id,
      name: s.name,
      avatar: s.avatar,
      x: +this.player.x.toFixed(2),
      y: +this.player.y.toFixed(2),
      facing: this.player.facing,
      moving: this.player.moving,
      city: this.city.id,
      bike: !!this.delivery,
      room: this.scene?.b.id,
      mood: Math.round(effectiveMood(s, this.raining)),
      status: (s.job ? `${this.city.jobs[s.job].title}${s.jobLevel > 1 ? ` (level ${s.jobLevel})` : ''}` : 'Looking for work') + carStatus(s),
      // leaderboard presence: only broadcast if the player opted in
      ...(s.retention.ladderOptIn ? { worth: ladderTier(s).worth, tier: ladderTier(s).name } : {}),
      // home showcase: only broadcast while open for drop-ins
      ...(s.tier3?.showcase.open ? { homeScore: showcaseScore(s) } : {}),
    };
  }

  private sendNet(force: boolean) {
    if (!this.transport) return;
    const now = performance.now();
    const p = this.player;
    const l = this.lastSent;
    const changed = Math.hypot(p.x - l.x, p.y - l.y) > 0.05 || p.facing !== l.facing || p.moving !== l.moving || (this.scene?.b.id ?? '') !== l.room;
    const interval = this.netMode === 'online' ? 200 : 100; // ~5 msgs/s while moving keeps Supabase quotas sane
    if (force || (changed && now - l.at > interval) || now - l.at > 2500) {
      this.transport.sendState(this.playerState());
      this.lastSent = { x: p.x, y: p.y, facing: p.facing, moving: p.moving, at: now, room: this.scene?.b.id ?? '' };
    }
  }

  // ------------------------------------------------------------ ambient life
  private initVehicles() {
    // lanes come from the city def (they drive on the LEFT here); 'high' is
    // the busier road, 'albion' the quieter one
    const roads = this.city.traffic.roads;
    const laneY = (road: 'high' | 'albion', dir: 1 | -1) => {
      const r = roads[road === 'high' ? roads.length - 1 : 0] ?? roads[0];
      return r.lanes.find((l) => l.dir === dir)?.y ?? r.lanes[0].y;
    };
    const v = (x: number, dir: 1 | -1, road: 'high' | 'albion', kind: Car['kind'], color: string, speed: number): Car => ({
      x,
      dir,
      y: laneY(road, dir),
      kind,
      color,
      speed,
      cur: speed,
    });
    this.vehicles = [
      v(6, -1, 'high', 'bus', '#d42020', 4.2),
      v(28, -1, 'high', 'cab', '#1b1b1b', 5.2),
      v(48, -1, 'high', 'car', '#e0b021', 4.8),
      v(14, 1, 'high', 'van', '#f2f2f2', 4.1),
      v(38, 1, 'high', 'car', '#3a6fd8', 5),
      v(55, 1, 'high', 'cab', '#1b1b1b', 5.4),
      v(30, -1, 'albion', 'car', '#2f8f4e', 3.6),
      v(10, 1, 'albion', 'car', '#9b59b6', 3.9),
      v(45, 1, 'albion', 'van', '#c0c6cc', 3.4),
    ];
  }

  private initPigeons() {
    const spots = this.city.id === 'peckwell'
      ? [[8, 19], [15, 22.6], [27.5, 18.7], [33, 23], [44, 22.8], [52, 19.2], [5, 22.7], [38.5, 19], [54, 27], [47, 28]]
      : this.city.npcSpots.slice(0, 10).map((p) => [p.x, p.y]);
    this.pigeons = spots.map(([x, y], i) => ({ x, y, fly: 0, vx: 0, vy: 0, flip: i % 2 === 0, phase: Math.random() * 6 }));
  }

  /** Everyone on foot, for the drivers. */
  private pedestrians(): Person[] {
    const out: Person[] = this.scene ? [] : [{ x: this.player.x, y: this.player.y }];
    for (const b of this.bots) if (!b.inside) out.push(b);
    for (const r of this.remotes.values()) if (!r.p.room) out.push({ x: r.rx, y: r.ry });
    return out;
  }

  /** Someone's on a zebra, or waiting at its kerb wanting to cross: traffic should stop. */
  private zebraDemand(): boolean[] {
    const p = this.player;
    return this.city.traffic.zebras.map((z, i) => {
      const rd = this.city.traffic.roads[z.road];
      const inX = (x: number) => x >= z.x0 - 0.15 && x < z.x1 + 0.15;
      const onIt = (x: number, y: number) => inX(x) && y >= rd.y0 - 0.1 && y < rd.y1 + 0.1;
      if (!this.scene && onIt(p.x, p.y)) return true;
      // you at the kerb, facing the road
      if (!this.scene && inX(p.x) && ((p.y >= rd.y0 - 0.9 && p.y < rd.y0 && p.facing === 'down') || (p.y >= rd.y1 && p.y < rd.y1 + 0.9 && p.facing === 'up'))) return true;
      for (const b of this.bots) {
        if (b.inside) continue;
        if (onIt(b.x, b.y)) return true;
        if (b.waitRoad === z.road && zebraAt(b.x, z.road, this.city) === i) return true;
      }
      for (const r of this.remotes.values()) if (!r.p.room && onIt(r.rx, r.ry)) return true;
      return false;
    });
  }

  private updateAmbient(dt: number) {
    // traffic: brake for anyone in the road, stop at zebras when someone's crossing or waiting
    stepVehicles(this.vehicles, this.pedestrians(), this.zebraDemand(), dt, this.city);
    // pigeons
    for (const g of this.pigeons) {
      if (g.fly > 0) {
        g.fly -= dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (g.fly <= 0) {
          if (isSolidIn(this.city, Math.floor(g.x), Math.floor(g.y)) || g.x < 1 || g.x > this.city.size.w - 1 || g.y < 3 || g.y > this.city.size.h - 1) g.fly = 0.6;
        }
      } else {
        const scare = (!this.scene && Math.hypot(g.x - this.player.x, g.y - this.player.y) < 1.4) || this.bots.some((b) => !b.inside && Math.hypot(g.x - b.x, g.y - b.y) < 0.9);
        if (scare) {
          const a = Math.atan2(g.y - this.player.y, g.x - this.player.x) + (Math.random() - 0.5);
          g.vx = Math.cos(a) * 4;
          g.vy = Math.sin(a) * 4;
          g.flip = g.vx < 0;
          g.fly = 1.2 + Math.random();
        } else if (Math.random() < dt * 0.4) {
          g.flip = !g.flip;
          g.x += (g.flip ? -1 : 1) * 0.1;
        }
      }
    }
    // train
    if (this.train.x > -9000) {
      this.train.x += 360 * dt;
      if (this.train.x > this.city.size.w * TILE + 50) {
        this.train.x = -9999;
        this.train.next = this.t + 30 + Math.random() * 40;
      }
    } else if (this.railRow >= 0 && this.t > this.train.next) this.train.x = -560;
    // rain
    this.rainLevel += ((this.raining ? 1 : 0) - this.rainLevel) * Math.min(1, dt * 0.8);
    const want = Math.round(((this.vw * this.vh) / 5200) * this.rainLevel);
    while (this.drops.length < want) this.drops.push({ x: Math.random() * this.vw, y: Math.random() * this.vh, l: 10 + Math.random() * 12, s: 650 + Math.random() * 350 });
    if (this.drops.length > want) this.drops.length = want;
    for (const d of this.drops) {
      d.y += d.s * dt;
      d.x -= d.s * 0.18 * dt;
      if (d.y > this.vh) {
        d.y = -20;
        d.x = Math.random() * (this.vw + 100);
      }
    }
  }

  // ------------------------------------------------------------ rendering
  /** Blit the baked static-world chunks covering the viewport, baking any
   *  missing ones at the current display scale (see render.ts). LRU with a
   *  ~20MP budget (~80MB worst case, typically far less). */
  private drawStaticChunks(left: number, top: number, displayScale: number) {
    const ctx = this.ctx;
    const scale = staticScaleFor(displayScale);
    const view = { x0: left, y0: top, x1: left + this.vw / this.zoom, y1: top + this.vh / this.zoom };
    const { cx0, cy0, cx1, cy1 } = chunkRangeForView(view, this.city.size.w, this.city.size.h);
    const cs = CHUNK_TILES * TILE;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let cy = cy0; cy <= cy1; cy++)
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = `${cx},${cy}@${scale}`;
        let chunk = this.chunks.get(key);
        if (chunk) {
          this.chunks.delete(key);
          this.chunks.set(key, chunk); // LRU refresh
        } else {
          chunk = prerenderChunk(this.city, cx, cy, scale);
          this.chunks.set(key, chunk);
          this.chunkPixels += chunk.width * chunk.height;
          while (this.chunkPixels > 20_000_000 && this.chunks.size > 1) {
            const oldest = this.chunks.keys().next().value!;
            if (oldest === key) break;
            const evicted = this.chunks.get(oldest)!;
            this.chunkPixels -= evicted.width * evicted.height;
            this.chunks.delete(oldest);
          }
        }
        // source: chunk proper (skip the baked margin); dest: device px
        const dx = (cx * cs - left) * displayScale;
        const dy = (cy * cs - top) * displayScale;
        const dw = cs * displayScale;
        ctx.drawImage(chunk, CHUNK_MARGIN * scale, CHUNK_MARGIN * scale, cs * scale, cs * scale, dx, dy, dw, dw);
      }
  }

  private render() {
    if (this.scene) return this.renderRoom(this.scene);
    const ctx = this.ctx;
    const S = this.dpr * this.zoom;
    const left = this.cam.x - this.vw / 2 / this.zoom;
    const top = this.cam.y - this.vh / 2 / this.zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#3d6b33';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawStaticChunks(left, top, S);
    ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
    const viewR = left + this.vw / this.zoom;
    const viewB = top + this.vh / this.zoom;
    const labelAlpha = labelAlphaForZoom(this.zoomFactor);
    const vis = (x: number, y: number, m = 80) => x > left - m && x < viewR + m && y > top - m && y < viewB + m;

    // 2.5D sun: long soft shadows from buildings/trees, direction and
    // length by hour; drifting cloud shadows; wet sheen in rain.
    {
      const c0 = london();
      const sun = sunState(c0.hh + c0.mm / 60, c0.month);
      if (sun.shadowAlpha > 0.01 && qualityScale(this.quality) > 0) {
        ctx.fillStyle = `rgba(16,22,34,${Math.min(0.4, sun.shadowAlpha * qualityScale(this.quality)).toFixed(3)})`;
        for (const b of this.city.buildings) {
          if (!vis(b.x * TILE, b.y * TILE, 260)) continue;
          const bx = b.x * TILE, by = (b.y + b.h) * TILE, bw = b.w * TILE;
          const hgt = b.kind === 'home' ? 2.2 : 1.7;
          ctx.beginPath();
          ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by);
          ctx.lineTo(bx + bw + sun.shadowX * hgt, by + sun.shadowY * hgt);
          ctx.lineTo(bx + sun.shadowX * hgt, by + sun.shadowY * hgt);
          ctx.closePath(); ctx.fill();
        }
        for (const t of this.city.trees) {
          if (!vis(t.x * TILE, t.y * TILE, 160)) continue;
          ctx.beginPath();
          ctx.ellipse(t.x * TILE + sun.shadowX * 1.4, t.y * TILE + t.r * TILE * 0.55 + sun.shadowY * 1.4, t.r * TILE * 1.05, t.r * TILE * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // cloud shadows: two big soft ellipses drifting with time (parallax feel)
      ctx.fillStyle = `rgba(20,30,50,${(0.055 * qualityScale(this.quality)).toFixed(3)})`;
      for (let i = 0; i < 2; i++) {
        const cx = left + ((this.t * (7 + i * 4) + i * 900) % (this.vw / this.zoom + 700)) - 350;
        const cy = top + ((i * 613 + this.t * 2.2) % (this.vh / this.zoom + 500)) - 250;
        ctx.beginPath(); ctx.ellipse(cx, cy, 260, 110, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      if (this.rainLevel > 0.05) {
        ctx.fillStyle = `rgba(170,200,235,${(this.rainLevel * 0.07).toFixed(3)})`;
        ctx.fillRect(left, top, this.vw / this.zoom, this.vh / this.zoom);
      }
    }
    if (this.train.x > -9000) drawTrain(ctx, this.train.x, this.railRow);

    // tap marker
    // spot markers (park bits, bus stop)
    for (const sp of this.city.spots) if (vis(sp.x * TILE, sp.y * TILE)) this.spotMarker(sp, this.nearby === sp, Math.max(0.35, labelAlpha));

    if (this.tap && this.t - this.tap.t < 0.6) {
      const k = (this.t - this.tap.t) / 0.6;
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.tap.x * TILE, this.tap.y * TILE, 6 + k * 10, 3 + k * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // nearby door highlight
    if (this.nearby) {
      const f = doorFrontOf(this.nearby);
      ctx.fillStyle = `rgba(255,230,90,${0.25 + Math.sin(this.t * 5) * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(f.x * TILE, (f.y - 0.1) * TILE, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // YOUR HOME pin: always on, any zoom, day or night — you should never
    // have to hunt for the place you just bought.
    {
      const home = currentHome(this.save);
      const b = home.building;
      const bounce = Math.abs(Math.sin(this.t * 2.6)) * -5;
      const hx = Math.max(left + 84 / this.zoom, Math.min(viewR - 84 / this.zoom, (b.x + b.w / 2) * TILE));
      // clamp below the HUD so the pin never hides behind it
      const hy = Math.max(top + 158 / this.zoom, b.y * TILE - 14 + bounce);
      // door ring
      ctx.strokeStyle = 'rgba(255,210,63,0.95)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(home.door.x * TILE, home.door.y * TILE, 17 + Math.sin(this.t * 3) * 2, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (vis(hx, hy, 160)) {
        const label = `🏠 ${home.label}`;
        ctx.font = `800 10px ${FONT}`;
        const w = Math.min(230, ctx.measureText(label).width + 18);
        ctx.fillStyle = '#ffd23f';
        ctx.strokeStyle = '#3a2a00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hx - w / 2, hy - 13, w, 20, 10);
        ctx.stroke(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx - 7, hy + 7); ctx.lineTo(hx + 7, hy + 7); ctx.lineTo(hx, hy + 17); ctx.closePath();
        ctx.stroke(); ctx.fill();
        ctx.fillStyle = '#1b1b1b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, hx, hy - 2.5, w - 10);
        ctx.textBaseline = 'alphabetic';
      }
    }
    // delivery target
    if (this.delivery) {
      const s = this.delivery.stops[this.delivery.index];
      const bounce = Math.sin(this.t * 6) * 4;
      ctx.fillStyle = 'rgba(25,169,116,0.35)';
      ctx.beginPath();
      ctx.ellipse(s.x * TILE, s.y * TILE, 18 + bounce, 9 + bounce / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#19a974';
      ctx.beginPath();
      ctx.moveTo(s.x * TILE - 8, s.y * TILE - 46 + bounce);
      ctx.lineTo(s.x * TILE + 8, s.y * TILE - 46 + bounce);
      ctx.lineTo(s.x * TILE, s.y * TILE - 34 + bounce);
      ctx.fill();
      ctx.fillRect(s.x * TILE - 4, s.y * TILE - 58 + bounce, 8, 12);
    }

    // guide arrow bobbing over the door you're meant to go to
    const gt = !this.delivery && this.guideTarget ? doorFrontOf(this.guideTarget) : null;
    if (gt && this.nearby !== this.guideTarget) {
      const bounce = Math.abs(Math.sin(this.t * 3.2)) * -7;
      const gx = gt.x * TILE;
      const gy = gt.y * TILE - 30 + bounce;
      ctx.fillStyle = 'rgba(255,210,63,0.28)';
      ctx.beginPath();
      ctx.ellipse(gx, gt.y * TILE, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#3a2a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx - 9, gy - 12);
      ctx.lineTo(gx - 4, gy - 12);
      ctx.lineTo(gx - 4, gy - 22);
      ctx.lineTo(gx + 4, gy - 22);
      ctx.lineTo(gx + 4, gy - 12);
      ctx.lineTo(gx + 9, gy - 12);
      ctx.lineTo(gx, gy);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }

    for (const bb of this.city.billboards) if (vis(bb.x * TILE, bb.y * TILE, 200)) drawBillboard(ctx, bb, this.t, this.hoverBillboard === bb.id, this.city, labelAlpha);

    // pigeons (grounded)
    for (const g of this.pigeons) if (g.fly <= 0 && vis(g.x * TILE, g.y * TILE)) drawPigeon(ctx, g.x * TILE, g.y * TILE, this.t + g.phase, false, g.flip);

    // people, y-sorted
    type Ent = { y: number; draw: () => void; tag: () => void };
    const ents: Ent[] = [];
    const umbrella = this.raining && this.save.umbrellaUntil > this.save.life;
    const p = this.player;
    ents.push({
      y: p.y,
      draw: () => {
        ctx.save();
        ctx.translate(p.x * TILE, p.y * TILE);
        const myCar = !this.scene && !this.delivery && carRoadworthy(this.save) && !carOf(this.save)?.car.parked ? carOf(this.save) : null;
        if (myCar) {
          // driven sprite: your actual car under you outdoors, nose along travel
          const ang = Math.atan2(p.dirY || 0, p.dirX || 1);
          ctx.save(); ctx.rotate(ang);
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 8, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = myCar.def.clout >= 4 ? '#c62828' : myCar.def.clout >= 3 ? '#1565c0' : '#546e7a';
          ctx.beginPath(); ctx.roundRect(-32, -14, 64, 28, 10); ctx.fill();
          ctx.fillStyle = '#b3e5fc'; ctx.beginPath(); ctx.roundRect(-12, -10, 26, 20, 6); ctx.fill();
          ctx.fillStyle = '#111';
          for (const [wx, wy] of [[-20, -15], [20, -15], [-20, 15], [20, 15]] as const) { ctx.beginPath(); ctx.arc(wx, wy, 6, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#fff9c4'; ctx.beginPath(); ctx.arc(31, -8, 3.5, 0, Math.PI * 2); ctx.arc(31, 8, 3.5, 0, Math.PI * 2); ctx.fill();
          if (p.moving) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '13px sans-serif'; ctx.fillText('💨', -46, 5); }
          ctx.restore();
          ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(myCar.def.emoji, 0, -34);
        }
        drawAvatar(ctx, this.save.avatar, { facing: p.facing, moving: p.moving, t: this.t, bike: !!this.delivery, umbrella, ...this.gestureOpts(this.playerGesture?.kind, this.playerGesture?.start, this.playerGesture?.until) });
        ctx.restore();
      },
      tag: () => this.nameTag(p.x, p.y, this.save.name, 'me', this.bubble, undefined, Math.max(0.6, labelAlpha)),
    });
    for (const b of this.bots) {
      if (b.inside || !vis(b.x * TILE, b.y * TILE)) continue;
      ents.push({
        y: b.y,
        draw: () => {
          ctx.save();
          ctx.translate(b.x * TILE, b.y * TILE);
          drawAvatar(ctx, b.avatar, { facing: b.facing, moving: b.moving, t: this.t + b.speed * 3, phone: !b.moving && b.wait > 0 && b.phone, ...this.gestureOpts(b.gesture, b.gestureStart, b.gestureUntil) });
          ctx.restore();
        },
        tag: () => (b.ambient ? (b.bubble && b.bubble.until > this.t ? this.nameTag(b.x, b.y, '', 'npc', b.bubble, undefined, 0) : undefined) : this.nameTag(b.x, b.y, b.name, 'npc', b.bubble, undefined, labelAlpha)),
      });
    }
    for (const r of this.remotes.values()) {
      if (r.p.room || !vis(r.rx * TILE, r.ry * TILE)) continue;
      ents.push({
        y: r.ry,
        draw: () => {
          ctx.save();
          ctx.translate(r.rx * TILE, r.ry * TILE);
          drawAvatar(ctx, r.p.avatar, { facing: r.p.facing, moving: r.p.moving, t: this.t, bike: r.p.bike });
          ctx.restore();
        },
        tag: () => this.nameTag(r.rx, r.ry, r.p.name, 'player', r.bubble, undefined, labelAlpha),
      });
    }
    for (const v of this.vehicles) {
      if (!vis(v.x * TILE, v.y * TILE, 140)) continue;
      ents.push({ y: v.y + vehHalfW(v.kind), draw: () => drawVehicle(ctx, v, this.city), tag: () => {} });
    }
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) e.draw();

    // flying pigeons above people
    for (const g of this.pigeons) if (g.fly > 0 && vis(g.x * TILE, g.y * TILE)) drawPigeon(ctx, g.x * TILE, g.y * TILE, this.t, true, g.flip);

    // day/dusk/night grading + lamp, window and shopfront glow
    {
      const c = london();
      const sun = sunState(c.hh + c.mm / 60, c.month);
      const grade = gradeFor(sun, this.rainLevel);
      if (grade.alpha > 0.01) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(${grade.color},${grade.alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }
      if (sun.glow > 0.03) {
        ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = sun.glow * 0.8;
        for (const l of this.city.lamps) if (vis(l.x * TILE, l.y * TILE, 140)) ctx.drawImage(this.glow, l.x * TILE - 78, l.y * TILE - 98, 156, 156);
        // lit windows + shopfronts spill warm light onto the pavement
        ctx.globalAlpha = sun.glow * 0.34 * qualityScale(this.quality);
        for (const b of this.city.buildings) {
          if (!vis(b.x * TILE, b.y * TILE, 200)) continue;
          const gx = (b.x + b.w / 2) * TILE;
          const gy = (b.y + b.h) * TILE - 12;
          const gw = Math.max(90, b.w * TILE * 0.9);
          ctx.drawImage(this.glow, gx - gw / 2, gy - gw / 2, gw, gw);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // vignette (cached gradient, rebuilt only on resize)
      const vk = `${this.canvas.width}x${this.canvas.height}`;
      if (this.vignetteKey !== vk) {
        this.vignetteKey = vk;
        const vg = ctx.createRadialGradient(this.canvas.width / 2, this.canvas.height / 2, Math.min(this.canvas.width, this.canvas.height) * 0.42, this.canvas.width / 2, this.canvas.height / 2, Math.max(this.canvas.width, this.canvas.height) * 0.78);
        vg.addColorStop(0, 'rgba(8,10,20,0)');
        vg.addColorStop(1, 'rgba(8,10,20,0.26)');
        this.vignette = vg;
      }
      if (qualityScale(this.quality) > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = qualityScale(this.quality);
        ctx.fillStyle = this.vignette!;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.globalAlpha = 1;
      }
    }

    // name tags & bubbles on top of the lighting
    ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
    for (const e of ents) e.tag();
    // "👥 3" over this.city.buildings with people inside
    for (const b of this.city.buildings) {
      const n = this.occupancy(b.id);
      if (!n) continue;
      const f = doorFrontOf(b);
      if (vis(f.x * TILE, f.y * TILE)) this.badge(f.x + 0.85, f.y - 1.3, `👥 ${n}`, labelAlpha);
    }

    // rain (screen space)
    if (this.drops.length) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.strokeStyle = 'rgba(190,210,235,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const d of this.drops) {
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.l * 0.18, d.y + d.l);
      }
      ctx.stroke();
    }

    // off-screen home arrow (persistent, under delivery/guide priority):
    // 🏠 + distance at the screen edge whenever home is out of view.
    if (!this.delivery && !gt) {
      const home = currentHome(this.save);
      const sx = (home.door.x * TILE - left) * this.zoom;
      const sy = (home.door.y * TILE - top) * this.zoom;
      const arrow = edgeArrow({ x: sx, y: sy }, this.vw, this.vh);
      if (arrow) {
        const dist = Math.round(homeDistance(this.player, home));
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.save();
        ctx.translate(arrow.x, arrow.y);
        ctx.fillStyle = '#ffd23f';
        ctx.strokeStyle = '#3a2a00';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-34, -16, 68, 32, 16); ctx.stroke(); ctx.fill();
        ctx.save(); ctx.rotate(arrow.angle);
        ctx.fillStyle = '#1b1b1b';
        ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(14, -6); ctx.lineTo(17, 0); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.font = `800 11px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1b1b1b';
        ctx.fillText(`🏠 ${dist}`, -6, 0.5);
        ctx.restore();
        ctx.textBaseline = 'alphabetic';
      }
    }
    // off-screen pointer to the delivery drop (or the guide's next stop)
    const pointAt = this.delivery ? this.delivery.stops[this.delivery.index] : gt;
    if (pointAt) {
      const s = pointAt;
      const sx = (s.x * TILE - left) * this.zoom;
      const sy = (s.y * TILE - top) * this.zoom;
      const m = 40;
      if (sx < 0 || sy < 0 || sx > this.vw || sy > this.vh) {
        const cx = this.vw / 2;
        const cy = this.vh / 2;
        const a = Math.atan2(sy - cy, sx - cx);
        const ex = Math.max(m, Math.min(this.vw - m, cx + Math.cos(a) * this.vw));
        const ey = Math.max(m + 90, Math.min(this.vh - m - 70, cy + Math.sin(a) * this.vh));
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(ex, ey);
        ctx.rotate(a);
        ctx.fillStyle = this.delivery ? '#19a974' : '#ffd23f';
        ctx.strokeStyle = this.delivery ? '#fff' : '#3a2a00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-10, -13);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-10, 13);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
      }
    }
  }

  private badge(x: number, y: number, text: string, alpha = 1) {
    if (alpha <= 0.02) return;
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.font = `700 8px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 10;
    ctx.fillStyle = 'rgba(25,169,116,0.95)';
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x * TILE - w / 2, y * TILE - 8, w, 13, 6.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(text, x * TILE, y * TILE + 1.8);
    ctx.globalAlpha = 1;
  }

  /** Inside a building: the room, its furniture, and everyone in it. */
  private renderRoom(sc: Scene) {
    const ctx = this.ctx;
    const r = sc.r;
    const S = this.dpr * this.zoom;
    const left = this.cam.x - this.vw / 2 / this.zoom;
    const top = this.cam.y - this.vh / 2 / this.zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#15171d';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
    if (sc.canvas) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(sc.canvas, 0, 0, r.w * TILE, r.h * TILE);
    }
    // a glimpse of the street through the door
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(r.exit * TILE, r.h * TILE, TILE, 0.6 * TILE);
    // tap ripple
    if (this.tap && this.t - this.tap.t < 0.6) {
      const k = (this.t - this.tap.t) / 0.6;
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.tap.x * TILE, this.tap.y * TILE, 6 + k * 10, 3 + k * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // where you'd stand to use something
    if (this.nearUse) {
      const [ux, uy] = this.nearUse.at;
      ctx.fillStyle = `rgba(255,230,90,${0.28 + Math.sin(this.t * 5) * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(ux * TILE, uy * TILE, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    type Ent = { y: number; draw: () => void; tag?: () => void };
    const ents: Ent[] = [];
    const SEAT = ['chair', 'stool', 'bench', 'armchair', 'sofa'];
    for (const f of r.furn) {
      if (f.k === 'rug' || WALL_MOUNTED.includes(f.k)) continue;
      ents.push({ y: SEAT.includes(f.k) ? f.y + 0.5 : f.y + f.h - 0.05, draw: () => drawFurn(ctx, f, this.t) });
    }
    const person = (x: number, y: number, a: import('./types').Avatar, facing: Facing, moving: boolean, t: number, tag: () => void, phone = false, gesture?: { gesture?: Gesture; gestureT?: number }) =>
      ents.push({
        y,
        draw: () => {
          ctx.save();
          ctx.translate(x * TILE, y * TILE);
          drawAvatar(ctx, a, { facing, moving, t, phone, ...gesture });
          ctx.restore();
        },
        tag,
      });
    for (const st of sc.staff) person(st.x, st.y, st.avatar, st.facing, false, this.t, () => this.nameTag(st.x, st.y, st.name, 'npc', st.bubble, st.role), false, this.gestureOpts(st.gesture, st.gestureStart, st.gestureUntil));
    for (const b of this.bots) if (b.inside === r.id) person(b.x, b.y, b.avatar, b.facing, b.moving, this.t + b.speed * 3, () => this.nameTag(b.x, b.y, b.name, 'npc', b.bubble), !b.moving && b.phone, this.gestureOpts(b.gesture, b.gestureStart, b.gestureUntil));
    for (const rm of this.remotes.values()) if (rm.p.room === r.id) person(rm.rx, rm.ry, rm.p.avatar, rm.p.facing, rm.p.moving, this.t, () => this.nameTag(rm.rx, rm.ry, rm.p.name, 'player', rm.bubble));
    const p = this.player;
    person(p.x, p.y, this.save.avatar, p.facing, p.moving, this.t, () => this.nameTag(p.x, p.y, this.save.name, 'me', this.bubble), false, this.gestureOpts(this.playerGesture?.kind, this.playerGesture?.start, this.playerGesture?.until));
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) e.draw();
    // a little warmth (or chill) to the light
    if (r.mood) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = r.mood === 'warm' ? 'rgba(255,170,70,0.07)' : r.mood === 'cool' ? 'rgba(120,170,255,0.05)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
    }
    if (r.lightOverlay) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = r.lightOverlay;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
    }
    // 2.5D interior light: window shaft by time of day, warm pools at
    // lamps/TV/fire, soft vignette. Additive, capped, readability first.
    {
      const c = london();
      const sun = sunState(c.hh + c.mm / 60, c.month);
      ctx.globalCompositeOperation = 'lighter';
      for (const f of qualityScale(this.quality) > 0 ? r.furn : []) {
        const fx = (f.x + f.w / 2) * TILE, fy = (f.y + f.h / 2) * TILE;
        if (f.k === 'window') {
          const a = (1 - sun.dark) * 0.16 + sun.warmth * 0.10;
          if (a > 0.01) {
            const sh = ctx.createLinearGradient(fx, 40, fx + 70, 40 + TILE * 4.2);
            sh.addColorStop(0, `rgba(255,236,180,${a.toFixed(3)})`);
            sh.addColorStop(1, 'rgba(255,236,180,0)');
            ctx.fillStyle = sh;
            ctx.beginPath();
            ctx.moveTo(fx - f.w * TILE * 0.42, 44);
            ctx.lineTo(fx + f.w * TILE * 0.42, 44);
            ctx.lineTo(fx + f.w * TILE * 0.42 + 86, 44 + TILE * 4.2);
            ctx.lineTo(fx - f.w * TILE * 0.42 + 86, 44 + TILE * 4.2);
            ctx.closePath(); ctx.fill();
          }
        } else if (f.k === 'lamp' || f.k === 'fire' || f.k === 'tv' || f.k === 'gaming' || f.k === 'screens') {
          ctx.globalAlpha = 0.16 + sun.dark * 0.30;
          ctx.drawImage(this.glow, fx - 62, fy - 72, 124, 124);
          ctx.globalAlpha = 1;
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (sun.dark > 0.05) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(10,14,38,${(sun.dark * 0.16).toFixed(3)})`;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.setTransform(S, 0, 0, S, -left * S, -top * S);
      }
    }
    // markers over things you can use
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const u of r.uses) {
      const mk = useMarkerAt(r, u);
      const mx = mk.x * TILE;
      const my = mk.y * TILE + Math.sin(this.t * 2.4 + mx) * 2;
      const near = this.nearUse === u;
      ctx.globalAlpha = near ? 1 : 0.82 * Math.max(0.55, labelAlphaForZoom(this.zoomFactor));
      ctx.fillStyle = near ? '#ffd23f' : 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.roundRect(mx - 9, my - 9, 18, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillText(u.emoji, mx, my + 1);
    }
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'alphabetic';
    for (const e of ents) e.tag?.();
    // the way out
    ctx.font = `700 7px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('▼ EXIT', (r.exit + 0.5) * TILE, (r.h + 0.35) * TILE);
  }

  private spotMarker(sp: Building, near: boolean, alpha = 1) {
    const ctx = this.ctx;
    ctx.globalAlpha = near ? 1 : alpha;
    const x = sp.x * TILE;
    const y = (sp.y - 1.25) * TILE + Math.sin(this.t * 2.4 + sp.x) * 2.5;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, sp.y * TILE + 2, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = near ? '#ffd23f' : 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 11, 22, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 10);
    ctx.lineTo(x + 4, y + 10);
    ctx.lineTo(x, y + 15);
    ctx.fill();
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText(sp.emoji ?? '⭐', x, y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }

  private gestureOpts(g?: Gesture, start?: number, until?: number): { gesture?: Gesture; gestureT?: number } {
    if (!g || g === 'none' || (until ?? 0) <= this.t) return {};
    return { gesture: g, gestureT: Math.max(0, this.t - (start ?? this.t)) };
  }
  private nameTag(x: number, y: number, name: string, kind: 'me' | 'npc' | 'player', bubble?: { text: string; until: number } | null, role?: string, alpha = 1) {
    const ctx = this.ctx;
    const px = x * TILE;
    const py = y * TILE - 50;
    ctx.font = `600 8.5px ${FONT}`;
    ctx.textAlign = 'center';
    const label = kind === 'npc' ? `${name} · ${role ? (role.length <= 14 ? role : 'staff') : 'NPC'}` : name;
    const w = ctx.measureText(label).width + 10;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = kind === 'me' ? 'rgba(255,210,63,0.95)' : kind === 'npc' ? 'rgba(30,30,40,0.55)' : 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.roundRect(px - w / 2, py - 9, w, 12, 6);
    ctx.fill();
    ctx.fillStyle = kind === 'npc' ? '#f0f0f0' : '#1b1b1b';
    ctx.fillText(label, px, py);
    ctx.globalAlpha = 1;
    if (bubble && bubble.until > this.t) {
      const alpha = Math.min(1, (bubble.until - this.t) * 2);
      ctx.globalAlpha = alpha;
      ctx.font = `500 8px ${FONT}`;
      const lines = wrap(ctx, bubble.text, 120);
      const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 12;
      const bh = lines.length * 10 + 6;
      const by = py - 14 - bh;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px - bw / 2, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 4, by + bh);
      ctx.lineTo(px + 4, by + bh);
      ctx.lineTo(px, by + bh + 5);
      ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      lines.forEach((l, i) => ctx.fillText(l, px, by + 11 + i * 10));
      ctx.globalAlpha = 1;
    }
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}
