import type { Avatar, CityLifeState, GoalId, HomeId, JobId, SaveState, SkillId } from './types';
import { venueOf, type CityDef, type Job } from './city';
import { ACTIVE_CITY, CITIES, cityById, isKnownCity } from './cities';
import { sanitizeAvatar } from './avatar';
import { addDays, london, now, rentKey } from './time';
import { addMoodlet, applyFx, clamp, passTime } from './needs';
import { policyCouncilTaxMult, policyRentMult } from './mayor';

export { clamp };

export const DAY_MIN = 1440;
export const money = (n: number) => (n < 0 ? '-' : '') + '£' + Math.abs(n).toFixed(2).replace(/\.00$/, '');
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const chance = (p: number) => Math.random() < p;

/** Real seconds an action takes, given its nominal in-game minutes (fast-forwarded life). */
export const actionSecs = (mins: number) => Math.round(Math.max(4, Math.min(40, 4 + 0.11 * mins)));
/** While you're actually playing, your personal clock runs at 4x real time. */
export const LIFE_SPEED_ACTIVE = 4;
export const CATCHUP_CAP_MIN = 12 * 60;

// Homes/jobs are per-city data (see cities/peckwell.ts); re-exported here so
// existing imports keep working. Same HomeId/JobId tiers in every city.
export type { Home, Job } from './city';
export const HOMES = ACTIVE_CITY.homes;
export const JOBS = ACTIVE_CITY.jobs;
export const LEVEL_XP = [0, 20, 50, 95, 155];
export const LEVEL_PAY = [1, 1.25, 1.55, 1.9, 2.35];
export const SHIFT_COOLDOWN_MIN = 45;
export const MAX_SHIFTS_PER_DAY = 4;
export const jobTitle = (s: SaveState, city: CityDef = cityById(s.city)) => (s.job ? city.jobs[s.job].titles[Math.max(0, Math.min(4, s.jobLevel - 1))] : 'Unemployed');
/** Flat intercity train fare (paid from money, not the travel card). */
export const INTERCITY_FARE = 24.5;
/** Global expansion: flights to/from Lagos cost more than the advance single. */
export const FLIGHT_FARE = 149;
export const isFlight = (fromId: string, toId: string) => (fromId === 'lagos') !== (toId === 'lagos');
export const intercityFare = (fromId: string, toId: string) => (isFlight(fromId, toId) ? FLIGHT_FARE : INTERCITY_FARE);
export const levelPay = (s: SaveState) => LEVEL_PAY[Math.max(0, Math.min(4, s.jobLevel - 1))];
export const nextLevelXp = (s: SaveState) => (s.jobLevel >= 5 ? null : LEVEL_XP[s.jobLevel]);
/** Career depth: each job trains a signature skill; seniority makes shifts cheaper on needs. */
export const JOB_SKILL: Record<JobId, import('./types').SkillId> = { barista:'charm', rider:'fitness', temp:'brains', bus:'graft', nurse:'charm', teacher:'brains', dj:'charm', mechanic:'graft', council:'brains', trainer:'fitness', paramedic:'graft', postie:'fitness', chef:'graft', sparky:'brains', estate:'charm', streamer:'charm' };
export const SKILL_LABEL: Record<import('./types').SkillId, string> = { fitness: '💪 Fitness', charm: '😏 Charm', brains: '🧠 Brains', graft: '🛠️ Graft' };
export const careerPerk = (level: number) => level>=5?'Top of ladder: shifts cost 24% less energy/hunger, signature skill trains fast':level>=4?'Senior: shifts cost 18% less energy/hunger':level>=3?'Established: shifts cost 12% less energy/hunger':level>=2?'Settled in: shifts cost 6% less energy/hunger':'New starter: full graft, signature skill trains each shift';
export const shiftNeedFactor = (level:number)=>1-0.06*Math.max(0,Math.min(4,level-1));

export function shiftAvailability(s: SaveState, t = now()): { ok: boolean; reason?: string } {
  const today = london(t).dateKey;
  const done = s.shiftDay === today ? s.shiftsToday : 0;
  if (done >= MAX_SHIFTS_PER_DAY) return { ok: false, reason: `You’ve done ${MAX_SHIFTS_PER_DAY} shifts today. Even Linda goes home eventually. Back tomorrow.` };
  const wait = s.lastShiftAt + SHIFT_COOLDOWN_MIN * 60000 - t;
  if (wait > 0) return { ok: false, reason: `On your break. Next shift on the rota in ${Math.ceil(wait / 60000)} min.` };
  if (s.energy < 20) return { ok: false, reason: 'Too knackered to work (need ⚡20+). Coffee or a kip first.' };
  return { ok: true };
}

export function shiftPay(job: Job, score: number, mult = 1) {
  // score 0..1 -> between 40% and 82% of base pay, then level and mood
  // multipliers. Playtest: a perfect 35s barista shift paid ~£77 against
  // £165/wk rent (two shifts = rent, too generous). Now a perfect starter
  // shift lands ~£40-46 in Peckwell; promotions (levelPay up to x2.35)
  // are where the real money is, so early game stays brisk, not grindy.
  return Math.round(job.pay * (0.4 + 0.42 * Math.max(0, Math.min(1, score))) * mult * 100) / 100;
}

// ------------------------------------------------------------------ goals
/** Goal list worded for the city you're in (pub name, travel card, parmo…). */
export function goalsFor(city: CityDef = ACTIVE_CITY): { id: GoalId; label: string }[] {
  const pub = city.guide?.pubName ?? 'The Leaky Brolly';
  const card = city.economy.currencyLabel === 'Oyster' ? 'your Oyster' : `your ${city.economy.currencyLabel}`;
  const sofa = city.homes.sofa.landlord;
  return [
    { id: 'job', label: 'Get a job at Jobcentre Minus' },
    { id: 'shift', label: 'Finish your first shift' },
    { id: 'sausage', label: 'Eat something from Crumbs & Co.' },
    ...(city.buildings.some((b) => venueOf(b) === 'takeaway') ? [{ id: 'parmo' as GoalId, label: 'Eat a parmo (garlic sauce mandatory)' }] : []),
    ...(city.buildings.some((b) => venueOf(b) === 'chippy') ? [{ id: 'parmo' as GoalId, label: 'Eat fish and chips (salt and vinegar mandatory)' }] : []),
    ...(city.buildings.some((b) => venueOf(b) === 'kebab') ? [{ id: 'parmo' as GoalId, label: 'Eat a rice and three (Curry Mile-ish)' }] : []),
    { id: 'chat', label: 'Post something on Natter (📱)' },
    { id: 'ducks', label: city.strings.ducksGoal ?? 'Feed the ducks at the park pond' },
    { id: 'pint', label: `Have a pint at ${pub}` },
    { id: 'dm', label: 'Slide into someone’s DMs (Messages)' },
    { id: 'tube', label: `Tap in with ${card} at a station` },
    { id: 'rent', label: `Rent your own place (sorry, ${sofa})` },
    { id: 'quiz', label: 'Win the pub quiz' },
    { id: 'promo', label: 'Get promoted' },
    { id: 'empire', label: 'Own a business (📱 Empire — market stall first)' },
    { id: 'rentday', label: 'Survive rent day (real Monday, 09:00)' },
  ];
}
export const GOALS: { id: GoalId; label: string }[] = goalsFor();

// ------------------------------------------------------------------ events between economy and UI
export type Tone = 'good' | 'bad' | 'info';
export type GameEvent =
  | { type: 'toast'; text: string; tone?: Tone }
  | { type: 'phone'; from: string; text: string; tone?: Tone; lines?: { label: string; amount: number }[]; quiet?: boolean }
  | { type: 'goal'; id: GoalId }
  | { type: 'passout' }
  | { type: 'moodlet'; id: string }
  | { type: 'gossip'; key: string }
  | { type: 'card'; id: string }
  | { type: 'post'; text: string }
  | { type: 'streak'; count: number; title: string; text: string }
  | { type: 'summary'; title: string; lines: string[] };

export function completeGoal(s: SaveState, id: GoalId, out: GameEvent[]) {
  if (s.goals[id]) return;
  s.goals[id] = true;
  out.push({ type: 'goal', id });
}
export function gainMoodlet(s: SaveState, id: string, out: GameEvent[], mins?: number) {
  if (addMoodlet(s, id, mins)) out.push({ type: 'moodlet', id });
}
export function gainSkill(s: SaveState, k: SkillId, amt: number) {
  s.skills[k] = Math.min(10, Math.round((s.skills[k] + amt) * 100) / 100);
}

// ------------------------------------------------------------------ state
export const SAVE_KEY = 'uklife.save.v1'; // key kept so old saves are found; contents are now version 3

const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);


// ------------------------------------------------------------------ per-city life
/** A fresh start in a city: spawn point, someone's sofa, no job. */
export function defaultCityLife(city: CityDef): CityLifeState {
  return { pos: { ...city.spawn }, home: 'sofa', ownsHome: false, rent: 0, arrears: 0, meter: 0, heating: false, damp: 0, job: null, jobLevel: 1, jobXp: 0, mortgageBalance: 0, mortgageWeekly: 0 };
}

/**
 * Snapshot the live mirrors (s.pos/home/job/…) into the per-city maps for
 * s.city. Called on save and before travelling, so the maps never go stale.
 */
export function syncCityLife(s: SaveState) {
  // no known-city guard here: switchCity must be able to park a life in a
  // destination def; migrate() is what repairs unknown city ids on load.
  if (s.home === 'sofa') s.ownsHome = false; // a sofa is never owned
  s.posByCity[s.city] = { ...s.pos };
  s.homeByCity[s.city] = s.home;
  s.jobByCity[s.city] = s.job;
  s.cityLife[s.city] = {
    pos: { ...s.pos },
    home: s.home,
    ownsHome: s.ownsHome,
    rent: s.rent,
    arrears: s.arrears,
    meter: s.meter,
    heating: s.heating,
    damp: s.damp,
    job: s.job,
    jobLevel: s.jobLevel,
    jobXp: s.jobXp,
    mortgageBalance: s.ownsHome ? s.mortgageBalance : 0,
    mortgageWeekly: s.ownsHome ? s.mortgageWeekly : 0,
  };
}

/**
 * Travel: park the current city's life, load the destination's (or a fresh
 * start there). Money, skills, relationships, goals etc. are global — one
 * character, free to travel. Returns false if already there.
 */
export function switchCity(s: SaveState, dest: CityDef): boolean {
  syncCityLife(s);
  if (dest.id === s.city) return false;
  const life = s.cityLife[dest.id] ?? defaultCityLife(dest);
  s.city = dest.id;
  s.pos = { ...life.pos };
  s.home = life.home;
  s.ownsHome = life.ownsHome && life.home !== 'sofa';
  s.rent = life.rent;
  s.arrears = life.arrears;
  s.meter = life.meter;
  s.heating = life.heating;
  s.damp = life.damp;
  s.job = life.job;
  s.jobLevel = life.jobLevel;
  s.jobXp = life.jobXp;
  s.mortgageBalance = life.mortgageBalance ?? 0;
  s.mortgageWeekly = life.mortgageWeekly ?? 0;
  syncCityLife(s);
  return true;
}

export function newSave(name: string, avatar: Avatar, cityId: string = ACTIVE_CITY.id): SaveState {
  const t = now();
  const city = cityById(cityId);
  return {
    version: 3,
    city: city.id,
    posByCity: { [city.id]: { ...city.spawn } },
    homeByCity: { [city.id]: 'sofa' },
    jobByCity: { [city.id]: null },
    cityLife: { [city.id]: defaultCityLife(city) },
    id: rid(),
    name,
    avatar,
    money: 120,
    oyster: 5.6,
    energy: 80,
    hunger: 60,
    social: 60,
    hygiene: 75,
    warmth: 70,
    mood: 65,
    moodlets: [],
    skills: { fitness: 0, charm: 0, brains: 0, graft: 0 },
    life: 0,
    lastSeen: t,
    job: null,
    jobLevel: 1,
    jobXp: 0,
    shifts: 0,
    shiftDay: '',
    shiftsToday: 0,
    lastShiftAt: 0,
    home: 'sofa',
    ownsHome: false,
    mortgageBalance: 0,
    mortgageWeekly: 0,
    rent: 0,
    arrears: 0,
    lastBillKey: rentKey(t),
    umbrellaUntil: 0,
    inv: { teabags: 0, coat: false, veg: 0 },
    cooldowns: {},
    goals: {},
    pos: { ...city.spawn },
    stats: { earned: 0, rentPaid: 0, sausageRolls: 0, pints: 0, tubeTrips: 0, actions: 0, quizWins: 0, ducksFed: 0, posts: 0 },
    streak: { day: '', count: 0, best: 0 },
    meter: 0,
    heating: false,
    damp: 0,
    lastDailyKey: london(t).dateKey,
    flags: { guide: 'on' }, // brand-new players get the first-session guide (older saves don't)
    eventLog: {},
    nextEventAt: t + 3 * 60000,
    uc: { claiming: false, appt: '', attended: false, searches: 0, weekEarned: 0, sanctioned: false },
    rel: {},
    follows: [],
    wishes: {},
    owned: { items: [], btl: 0, allotment: null, hustle: null },
    retention: {
      daily: { day: '', base: {}, done: [], bonus: false },
      week: { key: '', baseEarned: 0, payday: false },
      mayor: { term: '', vote: '', standing: false, lastWinner: '', lastTerm: '', platform: '', campaignBoosts: {}, campaignDone: {}, activePolicy: null },
      ladderOptIn: true,
      ladderSeen: 0,
    },
    tier3: { businesses: [], showcase: { open: false, furniture: [], visits: 0, likes: 0 } },
    casino: { day: '', staked: 0, returned: 0, plays: 0, lossStreak: 0, cooldownUntil: 0, selfExcludedUntil: 0 },
    dating: { mode: 'dating', swiped: {}, matches: {}, partner: null, partnerSince: '', superDay: '', lastTickDay: '', timeDay: '', favourDay: '', likes: 0 },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Fill anything missing (or the wrong type) from the defaults. Never throws. */
function fillDefaults<T>(def: T, raw: unknown): T {
  if (!isObj(def) || !isObj(raw)) {
    if (typeof def === 'number') return (Number.isFinite(raw as number) ? raw : def) as T;
    if (typeof def === typeof raw) return raw as T;
    if (def === null) return (raw ?? null) as T; // nullable objects (allotment, hustle, job)
    return def;
  }
  const out: Record<string, unknown> = { ...raw };
  for (const [k, v] of Object.entries(def)) {
    if (Array.isArray(v)) out[k] = Array.isArray(raw[k]) ? raw[k] : v;
    else if (isObj(v) && Object.keys(v).length === 0) out[k] = isObj(raw[k]) ? raw[k] : v; // free-form maps
    else out[k] = fillDefaults(v, raw[k]);
  }
  return out as T;
}

/** One per-city life entry, repaired. Unknown cities/junk values fall back to a fresh start there. */
function sanitizeCityLife(raw: unknown, cityId: string): CityLifeState {
  const city = cityById(cityId);
  const d = defaultCityLife(city);
  if (!isObj(raw)) return d;
  const pos = isObj(raw.pos) && Number.isFinite(raw.pos.x) && Number.isFinite(raw.pos.y)
    ? { x: Math.max(0, Math.min(city.size.w, Number(raw.pos.x))), y: Math.max(0, Math.min(city.size.h, Number(raw.pos.y))) }
    : d.pos;
  const num = (v: unknown, fallback: number) => (Number.isFinite(v) ? Math.max(0, Number(v)) : fallback);
  const home = typeof raw.home === 'string' && raw.home in city.homes ? (raw.home as HomeId) : 'sofa';
  return {
    pos,
    home,
    ownsHome: raw.ownsHome === true && home !== 'sofa',
    rent: num(raw.rent, 0),
    arrears: Math.round(num(raw.arrears, 0)),
    meter: num(raw.meter, 0),
    heating: raw.heating === true,
    damp: Math.min(100, num(raw.damp, 0)),
    job: typeof raw.job === 'string' && raw.job in city.jobs ? (raw.job as JobId) : null,
    jobLevel: Math.max(1, Math.min(5, Math.round(num(raw.jobLevel, 1)))),
    jobXp: num(raw.jobXp, 0),
    mortgageBalance: raw.ownsHome === true && home !== 'sofa' ? num(raw.mortgageBalance, 0) : 0,
    mortgageWeekly: raw.ownsHome === true && home !== 'sofa' ? num(raw.mortgageWeekly, 0) : 0,
  };
}

/** Turn whatever is in localStorage into a valid current save (or null). Handles v1/v2 saves. */
export function migrate(raw: unknown): SaveState | null {
  if (!isObj(raw) || typeof raw.name !== 'string' || !isObj(raw.avatar)) return null;
  // saves from before gender/pronouns existed: Other + they/them (we never guess from a name), plus a one-off nudge
  const hadGender = 'gender' in (raw.avatar as object);
  const base = newSave(raw.name, raw.avatar as unknown as Avatar);
  if (raw.version === 1) {
    // v1 ran a 3-minute fake day; v2 runs on real UK time. Keep money, job, home and progress.
    const v1 = raw as Record<string, unknown>;
    const brolly = Number(v1.umbrellaUntil) > Number(v1.minutes);
    const shifts = Number(v1.shifts) || 0;
    const migrated: Record<string, unknown> = {
      ...base,
      id: typeof v1.id === 'string' ? v1.id : base.id,
      money: Number(v1.money) || 0,
      oyster: Number(v1.oyster) || 0,
      energy: Number(v1.energy) || 60,
      hunger: Number(v1.hunger) || 60,
      mood: Number(v1.mood) || 60,
      job: v1.job ?? null,
      shifts,
      jobXp: Math.min(40, shifts * 6),
      jobLevel: shifts >= 4 ? 2 : 1,
      home: v1.home ?? 'sofa',
      rent: Number(v1.rent) || 0,
      arrears: Number(v1.arrears) || 0,
      umbrellaUntil: brolly ? 2 * DAY_MIN : 0,
      goals: isObj(v1.goals) ? v1.goals : {},
      pos: isObj(v1.pos) ? v1.pos : base.pos,
      stats: { ...base.stats, ...(isObj(v1.stats) ? v1.stats : {}) },
      meter: v1.home && v1.home !== 'sofa' ? 10 : 0,
      flags: { migratedFromV1: true },
    };
    raw = migrated;
  }
  const hadGuide = isObj(raw) && isObj((raw as Record<string, unknown>).flags) && 'guide' in ((raw as Record<string, unknown>).flags as object);
  const s = fillDefaults(base, raw);
  s.version = 3;
  // the first-session guide is only for brand-new characters, not people who've been here a while
  if (!hadGuide) delete s.flags.guide;
  // avatars from older versions get the new fields (beard) and lose anything unknown
  s.avatar = sanitizeAvatar(s.avatar);
  if (!hadGender) s.flags.identityPrompt = true;
  if (!(s.home in HOMES)) s.home = 'sofa';
  if (s.job && !(s.job in JOBS)) s.job = null;
  s.jobLevel = Math.max(1, Math.min(5, Math.round(s.jobLevel)));
  for (const k of ['energy', 'hunger', 'social', 'hygiene', 'warmth', 'mood'] as const) s[k] = clamp(s[k]);
  s.moodlets = s.moodlets.filter((m) => m && typeof m.id === 'string' && Number.isFinite(m.until));
  if (s.lastSeen > now() + 60000) s.lastSeen = now();
  // phase 3 shapes: an early hustle placeholder had a different shape
  if (s.owned.hustle && (!Array.isArray(s.owned.hustle.stock) || !Array.isArray(s.owned.hustle.listings))) s.owned.hustle = null;
  if (s.owned.allotment && (typeof s.owned.allotment.crop !== 'string' || !Number.isFinite(s.owned.allotment.planted))) s.owned.allotment = null;
  s.owned.btl = Math.max(0, Math.min(3, Math.round(s.owned.btl)));
  s.flags.lowballOpen = false; // a haggling card can't survive a reload
  // tier 3 shapes: businesses/showcase from older or junk saves get repaired
  if (!isObj(s.tier3)) s.tier3 = { businesses: [], showcase: { open: false, furniture: [], visits: 0, likes: 0 } };
  s.tier3.businesses = (Array.isArray(s.tier3.businesses) ? s.tier3.businesses : [])
    .filter((b) => isObj(b) && ['stall', 'cafe', 'shop', 'pub', 'gym'].includes(String(b.type)) && isKnownCity(b.city))
    .slice(0, 6)
    .map((b) => ({
      id: typeof b.id === 'string' && b.id ? b.id : rid(),
      type: b.type,
      city: b.city as string,
      name: typeof b.name === 'string' && b.name ? b.name.slice(0, 48) : 'My business',
      priceTier: ([0, 1, 2].includes(b.priceTier as number) ? b.priceTier : 1) as 0 | 1 | 2,
      staff: Math.max(0, Math.min(3, Math.round(Number(b.staff) || 0))),
      reputation: Math.max(0, Math.min(100, Number(b.reputation) || 50)),
      opened: typeof b.opened === 'string' ? b.opened : '',
      lastNet: Number.isFinite(b.lastNet) ? Number(b.lastNet) : 0,
      weeks: Math.max(0, Math.round(Number(b.weeks) || 0)),
    }));
  if (!isObj(s.tier3.showcase)) s.tier3.showcase = { open: false, furniture: [], visits: 0, likes: 0 };
  s.tier3.showcase.open = s.tier3.showcase.open === true;
  s.tier3.showcase.furniture = Array.isArray(s.tier3.showcase.furniture) ? [...new Set(s.tier3.showcase.furniture.filter((x) => typeof x === 'string'))] : [];
  s.tier3.showcase.visits = Math.max(0, Math.round(Number(s.tier3.showcase.visits) || 0));
  s.tier3.showcase.likes = Math.max(0, Math.round(Number(s.tier3.showcase.likes) || 0));
  // room view (wall/layout): shape-check here, room.ts validates ids/bounds/overlap
  for (const k of ['wall', 'floor', 'theme', 'lighting'] as const) {
    const v = s.tier3.showcase[k];
    if (typeof v !== 'string' || !v) delete s.tier3.showcase[k];
    else s.tier3.showcase[k] = v.slice(0, 24);
  }
  if (s.tier3.showcase.layout !== undefined) {
    const rawLayout: unknown = s.tier3.showcase.layout;
    if (!isObj(rawLayout)) delete s.tier3.showcase.layout;
    else {
      const clean: Record<string, { x: number; y: number; rot?: boolean }> = {};
      for (const [id, p] of Object.entries(rawLayout).slice(0, 48)) {
        if (isObj(p) && Number.isFinite(p.x) && Number.isFinite(p.y)) {
          clean[id.slice(0, 32)] = { x: Math.round(Number(p.x)), y: Math.round(Number(p.y)), ...(p.rot === true ? { rot: true } : {}) };
        }
      }
      s.tier3.showcase.layout = clean;
    }
  }
  // recovery: a layout referencing pieces proves ownership — if the
  // furniture list was ever lost/overwritten, restore it from the layout
  if (s.tier3.showcase.layout) {
    for (const id of Object.keys(s.tier3.showcase.layout)) {
      if (!s.tier3.showcase.furniture.includes(id)) s.tier3.showcase.furniture.push(id);
    }
  }
  // decor undo snapshot: keep only well-shaped ones
  const undo = s.tier3.showcase.undo as unknown;
  if (undo !== undefined) {
    if (!isObj(undo) || !Number.isFinite(undo.money) || !Array.isArray(undo.furniture)) delete s.tier3.showcase.undo;
    else {
      s.tier3.showcase.undo = {
        money: Number(undo.money),
        furniture: [...new Set((undo.furniture as unknown[]).filter((x) => typeof x === 'string'))] as string[],
        ...(isObj(undo.layout) ? { layout: undo.layout as Record<string, { x: number; y: number; rot?: boolean }> } : {}),
        label: typeof undo.label === 'string' ? undo.label.slice(0, 80) : 'decor change',
        at: Number.isFinite(undo.at) ? Number(undo.at) : 0,
      };
    }
  }
  if (!Number.isFinite(s.mortgageBalance)) s.mortgageBalance = 0;
  if (!Number.isFinite(s.mortgageWeekly)) s.mortgageWeekly = 0;
  // v3: per-city life. v1/v2 saves were all Peckwell; their pos/home/job
  // mirrors become Peckwell's entry. Unknown city ids are dropped.
  if (!isKnownCity(s.city)) s.city = ACTIVE_CITY.id;
  const city = cityById(s.city);
  if (!Number.isFinite(s.pos?.x) || !Number.isFinite(s.pos?.y)) s.pos = { ...city.spawn };
  const life: Record<string, CityLifeState> = {};
  const seen = new Set<string>([s.city, ...Object.keys(s.cityLife ?? {}), ...Object.keys(s.posByCity ?? {}), ...Object.keys(s.homeByCity ?? {}), ...Object.keys(s.jobByCity ?? {})]);
  for (const id of seen) {
    if (!isKnownCity(id)) continue;
    const entry = sanitizeCityLife(s.cityLife?.[id], id);
    // partial entries may only have the flat maps; honour those
    if (!isObj(s.cityLife?.[id])) {
      if (isObj(s.posByCity?.[id])) entry.pos = sanitizeCityLife({ pos: s.posByCity[id] }, id).pos;
      if (typeof s.homeByCity?.[id] === 'string' && s.homeByCity[id] in cityById(id).homes) entry.home = s.homeByCity[id];
      if (s.jobByCity && id in s.jobByCity) entry.job = typeof s.jobByCity[id] === 'string' && s.jobByCity[id]! in cityById(id).jobs ? s.jobByCity[id] : null;
    }
    life[id] = entry;
  }
  s.cityLife = life;
  s.posByCity = {};
  s.homeByCity = {};
  s.jobByCity = {};
  for (const [id, entry] of Object.entries(life)) {
    s.posByCity[id] = { ...entry.pos };
    s.homeByCity[id] = entry.home;
    s.jobByCity[id] = entry.job;
  }
  syncCityLife(s); // live mirrors win for the city you're in
  return s;
}

export function loadSave(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}
/** Cloud-sync hook: notified after every local write (see net/sync.ts). */
export const saveListeners = new Set<(s: SaveState) => void>();
export function writeSave(s: SaveState) {
  try {
    s.lastSeen = now();
    syncCityLife(s);
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* private mode / quota: carry on regardless */
  }
  saveListeners.forEach((fn) => { try { fn(s); } catch { /* sync must never break play */ } });
}

// ------------------------------------------------------------------ landlords
export const LANDLORD_OK: Record<Exclude<HomeId, 'sofa'>, string[]> = {
  flatshare: [
    'Hiya! Rent received, cheers 👍 Just FYI the boiler is "being looked at". Nigel',
    'Payment received. Please stop leaving passive aggressive notes about the bins on the fridge, it’s upsetting Tomasz. Nigel',
    'Ta for the rent. Someone will come round to look at the damp at some point between 8am and the heat death of the universe. N',
  ],
  studio: [
    'Dear Tenant, your rent has been received. Please note: hanging pictures, cooking fish, and "having guests" are not permitted. Kind regards, PropertyHub Solutions Ltd',
    'Dear Tenant, payment received. A routine inspection will occur Thursday. Please hide any evidence of joy. PropertyHub',
  ],
  onebed: [
    'Good morning! Rent received with thanks. Marcus at the concierge desk has signed for 14 of your parcels. He would like to know what you are doing with that many oat milks.',
    'Rent received. A gentle reminder that the rooftop terrace is closed for "the season", which is all of them. The Vantage Management',
  ],
};
export const LANDLORD_LATE: Record<Exclude<HomeId, 'sofa'>, string> = {
  flatshare: 'Mate. Rent hasn’t come through?? I have a mortgage on my third property to pay you know. Sort it by next Monday or I’m getting the locks changed. Nigel',
  studio: 'Dear Tenant, your payment FAILED. A late fee may or may not apply. A second missed payment will result in termination of your tenancy. PropertyHub Solutions Ltd',
  onebed: 'Marcus here. Management asked me to "have a word". I don’t want to have a word. Please just pay the rent. Second strike and you’re out.',
};

/** Rent day: the real Monday 09:00 in London. Billed at most once per Monday, even after a long absence. */
export function processBills(s: SaveState, out: GameEvent[], t = now(), cities: readonly CityDef[] = CITIES) {
  const key = rentKey(t);
  if (key > s.lastBillKey) {
    s.lastBillKey = key;
    weeklyHooks.forEach((fn) => fn(s, out));
    billWeek(s, out, cities);
  }
}
/** Other systems (benefits, memberships, buy-to-let) register weekly hooks that run just before rent. */
export const weeklyHooks: ((s: SaveState, out: GameEvent[]) => void)[] = [];

/** One city's Monday bill. Owned homes pay council tax only — no rent. */
export interface WeeklyBill {
  city: CityDef;
  life: CityLifeState;
  rentDue: number;
  councilTax: number;
  /** Tier 3 mortgage payment due this week (owned homes only) */
  mortgageDue: number;
  total: number;
}

/**
 * Every city's Monday bill, current city first (so where you are gets paid
 * first if money is short), then registry order. Sofa cities have no bill.
 * `cities` is injectable so tests can bill a synthetic second city before
 * its def is registered.
 */
export function weeklyBills(s: SaveState, cities: readonly CityDef[] = CITIES): WeeklyBill[] {
  syncCityLife(s); // live mirrors are the current city's truth
  const ordered = [...cities].sort((a, b) => Number(b.id === s.city) - Number(a.id === s.city));
  const bills: WeeklyBill[] = [];
  for (const city of ordered) {
    const life = s.cityLife[city.id];
    if (!life || life.home === 'sofa') continue;
    const home = city.homes[life.home];
    if (!home) continue;
    // the mayor's policy in force for this city (rent freeze / council-tax
    // holiday) moves this Monday's bill; other cities bill as normal
    const rentDue = life.ownsHome ? 0 : Math.round(life.rent * policyRentMult(s, city.id) * 100) / 100;
    const councilTax = Math.round(home.councilTax * (s.flags.ctDiscount ? 0.75 : 1) * policyCouncilTaxMult(s, city.id) * 100) / 100;
    const mortgageDue = life.ownsHome && (life.mortgageBalance ?? 0) > 0 ? Math.min(life.mortgageWeekly ?? 0, life.mortgageBalance) : 0;
    bills.push({ city, life, rentDue, councilTax, mortgageDue, total: Math.round((rentDue + councilTax + mortgageDue) * 100) / 100 });
  }
  return bills;
}

/**
 * Rent day bills EVERY city you have a home in, not just the one you're
 * standing in — being away in Boro doesn't skip Peckwell rent. Owned homes
 * pay no rent (council tax still applies; the meter is daily, not Monday).
 * Each city gets its own landlord/council message, arrears and eviction.
 * Buy-to-let flats (owned.btl) are investments, not your home, and don't
 * exempt you from rent where you live.
 */
export function billWeek(s: SaveState, out: GameEvent[], cities: readonly CityDef[] = CITIES) {
  const bills = weeklyBills(s, cities);
  if (!bills.length) {
    out.push({ type: 'phone', from: 'Dave', text: pick(['Morning! No rent obviously, you’re family. But you DID finish my cereal. And the milk. And my oat milk. 🙃', 'Yo, the cat’s started sleeping on your pillow when you’re out. Just so you know. Also any chance you could find your own place this side of Christmas? x', 'Council tax came through. I paid it. Again. No pressure. (Some pressure.)']), tone: 'info' });
    return;
  }
  for (const { city, life, rentDue, councilTax: ct, mortgageDue, total } of bills) {
    const home = city.homes[life.home];
    const owned = life.ownsHome;
    const lines = [
      { label: `Rent · ${city.shortName} · ${home.name}${owned ? ' (owned)' : ''}`, amount: rentDue },
      ...(mortgageDue > 0 ? [{ label: `Mortgage · ${city.shortName} · ${home.name}`, amount: mortgageDue }] : []),
      { label: s.flags.ctDiscount ? `Council tax · ${city.shortName} (25% single person discount)` : `Council tax · ${city.shortName} (Band B, feels like Band Z)`, amount: ct },
    ];
    if (s.money >= total) {
      s.money = Math.round((s.money - total) * 100) / 100;
      s.stats.rentPaid += rentDue;
      life.arrears = 0;
      if (mortgageDue > 0) {
        life.mortgageBalance = Math.max(0, Math.round((life.mortgageBalance - mortgageDue) * 100) / 100);
        if (life.mortgageBalance <= 0) life.mortgageWeekly = 0;
      }
      let text: string;
      if (owned) {
        text = mortgageDue > 0
          ? `Mortgage and council tax received for ${home.name}, ${city.shortName}. No rent — you own the place${life.mortgageBalance > 0 ? `, ${money(life.mortgageBalance)} left on the mortgage` : ' outright now. Mortgage DONE. 🎉'}.`
          : `Council tax received for ${home.name}, ${city.shortName}. No rent due — you own the place. The meter, sadly, still wants feeding.`;
      } else {
        text = pick(LANDLORD_OK[life.home as Exclude<HomeId, 'sofa'>]);
        if (chance(0.35)) {
          const old = life.rent;
          life.rent = Math.round(life.rent * 1.04);
          text += `\n\n(Rent going up from ${money(old)} to ${money(life.rent)}/week. "It’s the market.")`;
        }
      }
      out.push({ type: 'phone', from: owned ? `${city.shortName} Council` : home.landlord, text, tone: 'info', lines });
      gainMoodlet(s, 'rent_paid', out);
      completeGoal(s, 'rentday', out);
    } else {
      life.arrears += 1;
      if (owned && mortgageDue > 0 && life.arrears >= 3) {
        out.push({ type: 'phone', from: 'Fleecems Mortgages-ish', text: `Three missed mortgage payments on ${home.name}, ${city.shortName}. The bank has repossessed it. Brutal, but the letters did get increasingly red. A mate’s sofa there has your name on it.`, tone: 'bad', lines });
        life.home = 'sofa';
        life.ownsHome = false;
        life.rent = 0;
        life.arrears = 0;
        life.heating = false;
        life.mortgageBalance = 0;
        life.mortgageWeekly = 0;
      } else if (owned) {
        // council tax arrears sting, but nobody evicts you from your own home
        // (a mortgage is the one exception: three misses and the bank acts)
        out.push({ type: 'phone', from: mortgageDue > 0 ? 'Fleecems Mortgages-ish' : `${city.shortName} Council`, text: mortgageDue > 0 ? `Your mortgage payment for ${home.name} failed (${life.arrears}/3 strikes). No rent to chase — you own the place — but the bank very much does forget nothing. Sort it by next Monday.` : `Your council tax payment for ${home.name} failed. No rent to chase — you own the place — but the council does not forget. Sort it by next Monday.`, tone: 'bad', lines });
      } else if (life.arrears >= 2) {
        out.push({ type: 'phone', from: home.landlord, text: `That’s two missed payments in ${city.shortName}. You’ve been evicted. Your stuff is in bin bags on the pavement. ${city.id === 'peckwell' ? 'Dave says you can have the sofa back.' : 'A mate’s sofa there has your name on it.'}`, tone: 'bad', lines });
        life.home = 'sofa';
        life.ownsHome = false;
        life.rent = 0;
        life.arrears = 0;
        life.heating = false;
        life.mortgageBalance = 0;
        life.mortgageWeekly = 0;
      } else out.push({ type: 'phone', from: home.landlord, text: LANDLORD_LATE[life.home as Exclude<HomeId, 'sofa'>], tone: 'bad', lines });
    }
    s.homeByCity[city.id] = life.home;
  }
  // mirrors follow the current city's (possibly just-evicted) life
  const cur = s.cityLife[s.city];
  if (cur) {
    s.home = cur.home;
    s.ownsHome = cur.ownsHome && cur.home !== 'sofa';
    s.mortgageBalance = cur.mortgageBalance ?? 0;
    s.mortgageWeekly = cur.mortgageWeekly ?? 0;
    s.rent = cur.rent;
    s.arrears = cur.arrears;
    s.heating = cur.heating;
  }
  syncCityLife(s);
}

// ------------------------------------------------------------------ daily login streak
export const STREAK_REWARDS: { title: string; text: string; apply: (s: SaveState) => void }[] = [
  { title: 'Found a fiver', text: '+£5. It was in your coat pocket. From 2019. Still counts.', apply: (s) => (s.money += 5) },
  { title: 'Free Crumbs voucher', text: 'A free sausage roll, delivered by a pigeon (allegedly). +30 🍔 and “Had a Crumbs”.', apply: (s) => { applyFx(s, { hunger: 30 }); addMoodlet(s, 'had_crumbs'); } },
  { title: 'Nan sent a tenner', text: '+£10 in a birthday card. It isn’t your birthday. “Don’t spend it on drink.”', apply: (s) => (s.money += 10) },
  { title: 'Tea round', text: '+10 teabags and +15 💬. Someone at the bus stop said “lovely day for it” and you agreed.', apply: (s) => { s.inv.teabags += 10; applyFx(s, { social: 15 }); } },
  { title: 'Council tax rebate', text: '+£15. Clerical error in your favour. Do not tell them.', apply: (s) => (s.money += 15) },
  { title: 'The brolly that lasts', text: 'A sturdy golf umbrella. Rain-proof for a whole week (you will still lose it eventually).', apply: (s) => (s.umbrellaUntil = Math.max(s.umbrellaUntil, s.life) + 7 * DAY_MIN) },
  { title: 'Sunday Roast Chest', text: '7-day streak! +£25, a roast with all the trimmings (+40 🍔) and maximum smugness.', apply: (s) => { s.money += 25; applyFx(s, { hunger: 40, mood: 10 }); addMoodlet(s, 'smug'); } },
];

export function checkStreak(s: SaveState, out: GameEvent[], t = now()) {
  const today = london(t).dateKey;
  if (s.streak.day === today) return;
  const continuing = s.streak.day === addDays(today, -1);
  s.streak.count = continuing ? s.streak.count + 1 : 1;
  s.streak.best = Math.max(s.streak.best, s.streak.count);
  s.streak.day = today;
  const r = STREAK_REWARDS[(s.streak.count - 1) % STREAK_REWARDS.length];
  r.apply(s);
  out.push({ type: 'streak', count: s.streak.count, title: r.title, text: r.text });
}

// ------------------------------------------------------------------ the live tick
export interface TickCtx {
  raining: boolean;
  outdoors: boolean;
  inPark: boolean;
  onShift: boolean;
  /** real ms since the last tick */
  dtMs: number;
  /** playing (moving about) vs a menu/phone being open */
  active: boolean;
}

/** Hooks other systems register for once-a-day / every-tick processing. */
/** `missed` is true for days that went by while you weren't playing (replayed gently on your return). */
export const dailyHooks: ((s: SaveState, out: GameEvent[], dayKey: string, missed?: boolean) => void)[] = [];
/** Most missed days we replay after a long absence. */
export const MAX_MISSED_DAYS = 13;

/** Run the daily hooks for every day since the last one we processed (missed days first, then today). */
export function runDailies(s: SaveState, out: GameEvent[], today: string) {
  if (s.lastDailyKey === today) return;
  const missed: string[] = [];
  if (s.lastDailyKey && s.lastDailyKey < today) {
    for (let k = addDays(s.lastDailyKey, 1); k < today && missed.length < 400; k = addDays(k, 1)) missed.push(k);
  }
  s.lastDailyKey = today;
  for (const k of missed.slice(-MAX_MISSED_DAYS)) dailyHooks.forEach((fn) => fn(s, out, k, true));
  dailyHooks.forEach((fn) => fn(s, out, today, false));
}
export const tickHooks: ((s: SaveState, ctx: TickCtx, out: GameEvent[]) => void)[] = [];

export function tick(s: SaveState, ctx: TickCtx, out: GameEvent[]) {
  const t = now();
  const mins = (ctx.dtMs / 60000) * (ctx.active ? LIFE_SPEED_ACTIVE : 1);
  passTime(s, mins, { raining: ctx.raining, outdoors: ctx.outdoors && !ctx.onShift });
  if (ctx.inPark && !ctx.raining) s.mood = clamp(s.mood + 5 * (mins / 60));
  if (ctx.outdoors && ctx.raining && s.umbrellaUntil <= s.life && !s.inv.coat && s.warmth < 45) gainMoodlet(s, 'soaked', out);
  if (s.umbrellaUntil > 0 && s.umbrellaUntil < s.life) {
    s.umbrellaUntil = 0;
    out.push({ type: 'toast', text: 'You left your umbrella on the bus. Classic.', tone: 'bad' });
  }
  if (s.energy <= 0) out.push({ type: 'passout' });
  s.lastSeen = t;
  const today = london(t).dateKey;
  runDailies(s, out, today);
  checkStreak(s, out, t);
  processBills(s, out, t);
  tickHooks.forEach((fn) => fn(s, ctx, out));
}

/** Come back after time away: replay up to 12 hours gently (needs won't be dragged below 20). */
export function catchUp(s: SaveState, out: GameEvent[], t = now()): number {
  const away = t - s.lastSeen;
  if (away < 3 * 60000) return 0;
  const mins = Math.min(CATCHUP_CAP_MIN, away / 60000);
  const before = { hunger: s.hunger, energy: s.energy, social: s.social, hygiene: s.hygiene, warmth: s.warmth };
  const backAt = london(t);
  const leftAt = london(s.lastSeen);
  const slept = mins >= 300 || (mins >= 120 && (backAt.hh >= 5 && backAt.hh <= 11 || leftAt.hh >= 21 || leftAt.hh <= 3));
  passTime(s, mins, { raining: false, outdoors: false, rate: 0.5, floor: 20 });
  const lines: string[] = [`You were away for ${fmtAway(away)}${away > CATCHUP_CAP_MIN * 60000 ? ' (Peckwell only remembers the last 12 hours)' : ''}.`];
  if (slept) {
    const home = HOMES[s.home];
    const cold = s.home !== 'sofa' && s.meter <= 0;
    s.energy = Math.max(s.energy, home.sleepEnergy * (cold ? 0.7 : 0.95));
    if (s.home === 'sofa') {
      addMoodlet(s, 'sofa_back');
      lines.push('You slept on Dave’s sofa. The cat sat on your face at 4am.');
    } else if (cold) {
      addMoodlet(s, 'cold_flat');
      lines.push('You slept in a cold flat (the meter ran dry). Brrr.');
    } else {
      addMoodlet(s, 'well_rested');
      lines.push(`You slept at ${home.name}. Well rested!`);
    }
  }
  const diff = (k: keyof typeof before, icon: string) => {
    const d = Math.round(s[k] - before[k]);
    if (Math.abs(d) >= 3) lines.push(`${icon} ${d > 0 ? '+' : ''}${d}`);
  };
  diff('energy', '⚡ Energy');
  diff('hunger', '🍔 Fullness');
  diff('social', '💬 Social');
  diff('hygiene', '🫧 Hygiene');
  s.lastSeen = t;
  out.push({ type: 'summary', title: 'While you were out…', lines });
  return mins;
}
const fmtAway = (ms: number) => {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)} days`;
};

// ------------------------------------------------------------------ shifts
export function finishShift(s: SaveState, job: Job, pay: number, out: GameEvent[]) {
  const t = now();
  s.money = Math.round((s.money + pay) * 100) / 100;
  s.stats.earned += pay;
  s.uc.weekEarned += pay;
  s.shifts += 1;
  const today = london(t).dateKey;
  s.shiftsToday = s.shiftDay === today ? s.shiftsToday + 1 : 1;
  s.shiftDay = today;
  s.lastShiftAt = t;
  passTime(s, job.hours * 60 * 0.5, { raining: false, outdoors: false });
  applyFx(s, { energy: -job.energy * shiftNeedFactor(s.jobLevel), hunger: -job.hunger * 0.5 * shiftNeedFactor(s.jobLevel) });
  gainSkill(s, 'graft', 0.12);
  gainSkill(s, JOB_SKILL[job.id] ?? 'graft', 0.22 + 0.04 * s.jobLevel);
  completeGoal(s, 'shift', out);
  {
    const unlocked = Object.values(cityById(s.city).jobs).filter((j) => j.unlockShifts === s.shifts);
    if (unlocked.length) out.push({ type: 'toast', text: `New job unlocked at the Jobcentre: ${unlocked.map((j) => j.title).join(', ')}`, tone: 'good' });
  }
}
