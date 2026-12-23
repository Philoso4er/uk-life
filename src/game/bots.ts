import { avatarForName, randomAvatar } from './avatar';
import { findPath, streetGrid } from './pathfind';
import { gapClear, hitsAnyVehicle, roadAt, type Car } from './traffic';
import type { Avatar, Facing, Gender } from './types';
import { T, isSolidIn, type CityDef } from './city';
import { ACTIVE_CITY } from './cities';
import type { Gesture, IdleKind } from './npcReact';

export const BOT_NAMES = ['Big Tel', 'Auntie Bev', 'Tomasz', 'Priya', 'Gary & dog', 'Josh (Fleecems)', 'Nan', 'Kev', 'Siobhan', 'Femi', 'Hamza', 'Posh Rupert'];
/** Each local's gender (and so their pronouns and build). Their look is still seeded by name. */
export const NPC_GENDER: Record<string, Gender> = {
  'Big Tel': 'male',
  'Auntie Bev': 'female',
  Tomasz: 'male',
  Priya: 'female',
  'Gary & dog': 'male',
  'Josh (Fleecems)': 'male',
  Nan: 'female',
  Kev: 'male',
  Siobhan: 'female',
  Femi: 'other',
  Hamza: 'other',
  'Posh Rupert': 'male',
};
/** A few locals whose look is part of the joke (Nan is grey, Rupert owns three Barbours, Femi is never without cans). */
const NPC_LOOK: Record<string, Partial<Avatar>> = {
  Nan: { hair: 'bun', hairColor: '#9aa0a6', outfit: 'knit', accessory: 'glasses' },
  'Posh Rupert': { outfit: 'mac', outfitColor: '#3f5a3a', accessory: 'flatcap' },
  Femi: { accessory: 'headphones' },
  'Big Tel': { hair: 'bald', outfit: 'football', beard: 'stubble' },
};
/** A named local's look: seeded by their name (stable forever), built for their gender. */
export const npcAvatar = (name: string, city: CityDef = ACTIVE_CITY): Avatar => ({
  ...avatarForName(name, city.npcs?.gender[name] ?? NPC_GENDER[name]),
  ...(city.npcs?.look?.[name] ?? NPC_LOOK[name]),
});
/** The named locals of a city (its own cast, or Peckwell's defaults). */
export const botNamesFor = (city: CityDef = ACTIVE_CITY): string[] => city.npcs?.personas.map((p) => p.name) ?? BOT_NAMES;

export const BOT_LINES = [
  'Is it me or has it rained every day since 2009',
  '£7.20 for a pint?? In THIS economy??',
  'Anyone know if the 436 is running or is it vibes only',
  'Just watched a fox eat a whole kebab. Respect.',
  'Crumbs & Co. out of vegan sausage rolls AGAIN',
  'My landlord put the rent up again lol. lmao even',
  'Signal failure at Albion Road. Standard.',
  'Lovely weather for ducks',
  'Who keeps putting trolleys in the pond',
  'Proper nippy out today innit',
  'Jobcentre just called number 14. I am number 412.',
  'Meal deal and a sit in the park. Living the dream.',
  'Viewing a "studio" later. It is a cupboard with a hob.',
  'Sorry. Sorry. No, sorry, my fault. Sorry.',
  'Cheers drive!',
  'Did anyone else get the council tax letter or just me',
  'PFC wings at 2am hit different',
  'Mind the gap ladies and gents',
  'The Leaky Brolly quiz tonight, who\u2019s in',
  'Can\u2019t complain. (Proceeds to complain for 20 mins)',
  'You alright? Yeah you? Yeah. Good. Good good.',
  'Fancy a cuppa? Course you do.',
];

export interface Bot {
  id: string;
  name: string;
  avatar: Avatar;
  x: number;
  y: number;
  facing: Facing;
  moving: boolean;
  path: { x: number; y: number }[];
  wait: number;
  speed: number;
  bubble?: { text: string; until: number };
  /** unnamed passer-by: no name tag, doesn't post or count as a regular */
  ambient?: boolean;
  /** idle pose: scrolling their phone */
  phone?: boolean;
  /** road index being crossed (-1 = on the pavement) */
  crossing: number;
  /** seconds spent waiting at the kerb for a gap */
  kerb: number;
  /** road they're waiting to cross, -1 if not waiting */
  waitRoad: number;
  /** building they're inside (x/y are then room coordinates), or null on the street */
  inside?: string | null;
  /** building they're walking to */
  goal?: string | null;
  /** seconds left standing still reacting to the player (engine faces them at you) */
  pause?: number;
  /** current gesture animation + engine-time it ends */
  gesture?: Gesture;
  gestureUntil?: number;
  gestureStart?: number;
  /** engine-time until which they blank you (turned away, keep walking) */
  avertUntil?: number;
  /** engine-time until which they tag along behind the player */
  followUntil?: number;
  /** engine-time they may next greet the player unprompted */
  greetAt?: number;
  /** idle behaviour in progress + engine-time it ends */
  idleKind?: IdleKind;
  idleUntil?: number;
  /** name of a nearby local they're chatting with while idle */
  chatWith?: string;
}

/** What a walker needs to know about the street. */
export interface StreetView {
  vehicles: Car[];
}

const freshBot = (id: string, name: string, avatar: Avatar, x: number, y: number, speed: number, ambient = false): Bot => ({
  id,
  name,
  avatar,
  x,
  y,
  facing: 'down',
  moving: false,
  path: [],
  wait: Math.random() * 3,
  speed,
  ambient,
  crossing: -1,
  kerb: 0,
  waitRoad: -1,
});

/** Named regulars. Each name always has the same face, so the feed, DMs and the street agree. */
export function makeBots(n: number, exclude: string[] = [], city: CityDef = ACTIVE_CITY): Bot[] {
  const ex = new Set(exclude.map((x) => x.trim().toLowerCase()));
  const names = botNamesFor(city).filter((x) => !ex.has(x.toLowerCase()))
    .sort(() => Math.random() - 0.5)
    .slice(0, n);
  return names.map((name, i) => {
    const s = city.npcSpots[(i * 5) % city.npcSpots.length];
    return freshBot('npc-' + i, name, npcAvatar(name, city), s.x, s.y, 1.6 + Math.random() * 1.1);
  });
}

/** Unnamed passers-by who mostly just walk the high streets (and cross them). */
export function makeWalkers(n: number, city: CityDef = ACTIVE_CITY): Bot[] {
  return Array.from({ length: n }, (_, i) => {
    const s = pavementPoint(city);
    return freshBot('walker-' + i, '', randomAvatar(), s.x, s.y, 1.5 + Math.random() * 1.0, true);
  });
}

function pavementPoint(city: CityDef) {
  const { w: W, h: H } = city.size;
  // bias towards the main roads so people actually cross them
  const rows = city.traffic.pavementRows ?? city.traffic.roads.flatMap((r) => [r.y0 - 1, r.y1]);
  for (let k = 0; k < 200; k++) {
    const y = Math.random() < 0.75 && rows.length ? rows[Math.floor(Math.random() * rows.length)] : Math.floor(Math.random() * H);
    const x = 1 + Math.floor(Math.random() * (W - 2));
    const t = city.tiles[y * W + x];
    if ((t === T.Pave || t === T.Plaza) && roadAt(y + 0.5, city) < 0 && !isSolidIn(city, x, y)) return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: city.spawn.x, y: city.spawn.y };
}

/** Distance from the kerb edge that walkers wait at. */
export const KERB = 0.35;

export function updateBot(b: Bot, dt: number, street: StreetView, city: CityDef = ACTIVE_CITY) {
  const ROADS = city.traffic.roads;
  if ((b.pause ?? 0) > 0) {
    // stopped mid-street reacting to the player: don't wander off mid-wave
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
    b.phone = false;
    const target = b.ambient && Math.random() < 0.8 ? pavementPoint(city) : city.npcSpots[Math.floor(Math.random() * city.npcSpots.length)];
    const p = findPath(b.x, b.y, target.x + (Math.random() - 0.5) * 0.6, target.y, 'ped', streetGrid(city), city);
    b.path = p ?? [];
    if (!b.path.length) b.wait = 1;
    return;
  }
  const t = b.path[0];
  const dx = t.x - b.x;
  const dy = t.y - b.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, b.speed * dt);
  const nx = d > 0 ? b.x + (dx / d) * step : t.x;
  const ny = d > 0 ? b.y + (dy / d) * step : t.y;

  // ---- road crossing: stop at the kerb, look both ways, go when there's a gap
  if (b.crossing < 0) {
    const r = ROADS.findIndex((rd) => Math.min(b.y, t.y) < rd.y1 && Math.max(b.y, t.y) >= rd.y0);
    if (r >= 0) {
      const rd = ROADS[r];
      const fromNorth = b.y < rd.y0;
      const kerbLine = fromNorth ? rd.y0 - KERB : rd.y1 + KERB;
      const atKerb = fromNorth ? ny >= kerbLine : ny <= kerbLine;
      if (atKerb) {
        // where we'll come out the other side
        const far = fromNorth ? rd.y1 : rd.y0;
        const k = Math.abs(dy) > 1e-3 ? (far - b.y) / dy : 1;
        const exitX = k >= 0 && k <= 1 ? b.x + dx * k : t.x;
        if (gapClear(street.vehicles, r, b.x, exitX, b.speed, rd.y1 - rd.y0 + KERB * 2, city)) {
          b.crossing = r;
          b.kerb = 0;
          b.waitRoad = -1;
        } else {
          b.kerb += dt;
          b.waitRoad = r;
          b.moving = false;
          // look right, look left, look right again
          b.facing = Math.floor(b.kerb / 0.8) % 2 === 0 ? 'right' : 'left';
          if (b.kerb > 25) {
            // sod this, I'll go another way
            b.path = [];
            b.kerb = 0;
            b.waitRoad = -1;
            b.wait = 1;
          }
          return;
        }
      }
    }
  } else if (roadAt(b.y, city) < 0) {
    const rd = ROADS[b.crossing];
    if (b.y < rd.y0 - KERB - 0.05 || b.y > rd.y1 + KERB + 0.05) b.crossing = -1;
  }

  // ---- never walk into a vehicle
  if (hitsAnyVehicle(street.vehicles, nx, ny, 0.08) && !hitsAnyVehicle(street.vehicles, b.x, b.y, 0.08)) {
    b.moving = false;
    return;
  }

  if (d <= b.speed * dt) {
    b.x = t.x;
    b.y = t.y;
    b.path.shift();
    if (!b.path.length) {
      b.wait = b.ambient ? 0.5 + Math.random() * 3 : 2 + Math.random() * 7; // stop for a chat / to look at phone
      b.phone = Math.random() < 0.45;
    }
  } else {
    b.x = nx;
    b.y = ny;
    b.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  b.moving = true;
}
