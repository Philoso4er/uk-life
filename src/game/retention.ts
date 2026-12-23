// Tier 2 retention machinery: the Daily 3, the weekly rhythm (story arc,
// Friday payday, Saturday show, Sunday roast), the Mayor-of-the-city vote and
// the visible ladder/leaderboard. Everything date-derived is deterministic
// from the London date/week key, so every player sees the same tasks,
// candidates and story on the same day — that's what makes it talk-about-able
// on Natter. Progress is read off existing stats against a baseline captured
// when the day/week started; rewards pay out from the tick hook, once.
import { gainMoodlet, money, tickHooks, type GameEvent } from './economy';
import { personasFor } from './npcs';
import type { CityDef } from './city';
import { ACTIVE_CITY, cityById } from './cities';
import { levelOf } from './people';
import { STATUS_ITEMS } from './owning';
import { carResale } from './cars';
import { businessValue, homePrice } from './tier3';
import { addDays, london, now } from './time';
import type { SaveState } from './types';
import { track } from './analytics';
import { portfolioValue } from './investments';
import { campaignBoostFor, enactPolicy, platformOf, policyForCandidate, resetCampaign, type MayorPolicy } from './mayor';

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Deterministic 0..1 from a string (same trick as people.ts). */
export const seed = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
/** Monday date key of the week containing a London date key. */
export function weekKeyOf(dateKey: string): string {
  const dow = new Date(dateKey + 'T12:00:00Z').getUTCDay(); // 0 Sun .. 6 Sat
  return addDays(dateKey, -((dow + 6) % 7));
}

// ------------------------------------------------------------------ Daily 3
export type DailyCat = 'earn' | 'life' | 'social';
export interface DailyTask {
  id: string;
  cat: DailyCat;
  emoji: string;
  label: string;
  hint: string;
  /** stat key in the baseline snapshot */
  metric: string;
  target: number;
  /** base reward in £, before streak/story multipliers */
  reward: number;
  /** format progress for the UI (money metrics get £) */
  money?: boolean;
}

const POOL: DailyTask[] = [
  { id: 'shift', cat: 'earn', emoji: '💼', label: 'Work a shift', hint: 'Any job, any hour. Yes, even 11pm.', metric: 'shifts', target: 1, reward: 10 },
  { id: 'earn40', cat: 'earn', emoji: '💷', label: 'Earn £40', hint: 'Shifts, gigs, busking — it all counts.', metric: 'earned', target: 40, reward: 8, money: true },
  { id: 'earn15', cat: 'earn', emoji: '🪙', label: 'Earn £15', hint: 'A gig or two should do it.', metric: 'earned', target: 15, reward: 5, money: true },
  { id: 'sausage', cat: 'life', emoji: '🥐', label: 'Eat a sausage roll', hint: 'Crumbs & Co. Ask if there’s any warm ones.', metric: 'sausageRolls', target: 1, reward: 4 },
  { id: 'ducks', cat: 'life', emoji: '🦆', label: 'Feed the ducks', hint: 'Peas, not bread. The sign is very clear.', metric: 'ducksFed', target: 1, reward: 4 },
  { id: 'actions5', cat: 'life', emoji: '🚶', label: 'Do 5 things about town', hint: 'Anything counts. Even the quiz machine.', metric: 'actions', target: 5, reward: 5 },
  { id: 'tube', cat: 'life', emoji: '🚇', label: 'Tap in and ride', hint: 'Mind the gap (in your finances).', metric: 'tubeTrips', target: 1, reward: 4 },
  { id: 'pint', cat: 'life', emoji: '🍺', label: 'Have a pint', hint: 'The Leaky Brolly. Clive approves.', metric: 'pints', target: 1, reward: 5 },
  { id: 'post', cat: 'social', emoji: '💬', label: 'Post on Natter', hint: 'Peckwell is listening (and judging, gently).', metric: 'posts', target: 1, reward: 5 },
  { id: 'mates', cat: 'social', emoji: '🤝', label: 'Chat to people', hint: 'Wave, compliment, small talk — +12 mate points.', metric: 'relPts', target: 12, reward: 6 },
  { id: 'follow', cat: 'social', emoji: '👀', label: 'Follow someone on Natter', hint: 'Keep up with the local drama.', metric: 'follows', target: 1, reward: 4 },
];

/** Today's three: one earn, one life, one social — same for everyone today. */
export function dailyTasksFor(day: string, city: CityDef = ACTIVE_CITY): DailyTask[] {
  return (['earn', 'life', 'social'] as DailyCat[]).map((cat) => {
    const pool = POOL.filter((t) => t.cat === cat);
    const t = pool[Math.floor(seed(`${day}|daily|${cat}`) * pool.length)];
    if (city.id === 'peckwell') return t;
    const hint = t.id === 'pint' ? `${city.guide?.pubName ?? 'The pub'}. £${city.economy.pint.toFixed(2)}. The North.`
      : t.id === 'post' ? `${city.shortName} is listening (and judging, gently).`
      : t.id === 'tube' ? `Tap in with your ${city.economy.currencyLabel}. Mind the gap (in your finances).`
      : t.hint;
    return { ...t, hint };
  });
}

export function statSnapshot(s: SaveState): Record<string, number> {
  return {
    earned: s.stats.earned,
    shifts: s.shifts,
    sausageRolls: s.stats.sausageRolls,
    ducksFed: s.stats.ducksFed,
    pints: s.stats.pints,
    tubeTrips: s.stats.tubeTrips,
    actions: s.stats.actions,
    posts: s.stats.posts,
    relPts: Object.values(s.rel ?? {}).reduce((a, r) => a + r.pts, 0),
    follows: s.follows.length,
  };
}
export const taskProgress = (s: SaveState, t: DailyTask) =>
  Math.max(0, (statSnapshot(s)[t.metric] ?? 0) - (s.retention.daily.base[t.metric] ?? 0));

/** Login-streak multiplier on daily rewards: +10% per streak day, capped at 1.5x. */
export const streakMult = (s: SaveState) => 1 + 0.1 * Math.min(Math.max(s.streak.count - 1, 0), 5);
export const ALL_THREE_BONUS = 12;

function payDaily(s: SaveState, out: GameEvent[], amount: number, text: string) {
  s.money = r2(s.money + amount);
  out.push({ type: 'toast', text: `${text} +${money(amount)}`, tone: 'good' });
}

/** Pay out any of the current day's tasks that are done but unpaid (+ the all-three bonus). */
export function settleDaily(s: SaveState, out: GameEvent[]) {
  const d = s.retention.daily;
  if (!d.day) return;
  const tasks = dailyTasksFor(d.day);
  const story = storyForWeek(weekKeyOf(d.day), cityById(s.city));
  for (const t of tasks) {
    if (d.done.includes(t.id) || taskProgress(s, t) < t.target) continue;
    d.done.push(t.id);
    const bonus = story.bonusCat === t.cat ? story.bonus : 0;
    payDaily(s, out, r2((t.reward + bonus) * streakMult(s)), `${t.emoji} Daily done: ${t.label}`);
  }
  if (!d.bonus && tasks.every((t) => d.done.includes(t.id))) {
    d.bonus = true;
    payDaily(s, out, r2(ALL_THREE_BONUS * streakMult(s)), '🎯 All three dailies done!');
    track('daily3_complete', { streak: s.streak.count });
  }
}

/** Roll the Daily 3 over to today (settling yesterday first, so nothing is lost at midnight). */
export function ensureDaily(s: SaveState, out: GameEvent[], today: string) {
  const d = s.retention.daily;
  if (d.day === today) return;
  if (d.day) settleDaily(s, out); // yesterday's finished-but-unpaid tasks still pay
  s.retention.daily = { day: today, base: statSnapshot(s), done: [], bonus: false };
}

// ------------------------------------------------------------------ weekly rhythm + story arc
export interface StoryArc {
  id: string;
  emoji: string;
  title: string;
  blurb: string;
  /** daily category that pays a little extra this week */
  bonusCat: DailyCat;
  bonus: number;
}
export const STORIES: StoryArc[] = [
  { id: 'strike', emoji: '🚇', title: 'Strike Week', blurb: 'The Tube is on strike, the 436 is doing its best, and everyone is walking everywhere like it’s 1974. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
  { id: 'heatwave', emoji: '🥵', title: 'Heatwave Week', blurb: '24°C. A national emergency. Ice lollies at Kwik Mart, paddling in the pond (don’t), and socialising in the shade pays extra.', bonusCat: 'social', bonus: 3 },
  { id: 'bins', emoji: '🗑️', title: 'Bin Chaos Week', blurb: 'The council changed bin day and told nobody. Auntie Bev has a spreadsheet. Getting out and about pays extra.', bonusCat: 'life', bonus: 3 },
  { id: 'carnival', emoji: '🎪', title: 'Carnival-ish Week', blurb: 'Peckwell Carnival-ish is on: bunting, a sound system, Big Tel dancing. Being sociable pays extra.', bonusCat: 'social', bonus: 3 },
  { id: 'roadworks', emoji: '🚧', title: 'Roadworks Week', blurb: 'Albion Road is dug up for the fourth time this year. Nobody knows why. Honest graft pays extra.', bonusCat: 'earn', bonus: 3 },
  { id: 'fox', emoji: '🦊', title: 'Fox Week', blurb: 'A fox has been seen in the chicken shop, the library and possibly the Jobcentre. It has a fan club now. Exploring pays extra.', bonusCat: 'life', bonus: 3 },
];
export const storyForWeek = (weekKey: string, city: CityDef = ACTIVE_CITY) => {
  const stories = city.stories ?? STORIES;
  return stories[Math.floor(seed(`${weekKey}|story|${city.id}`) * stories.length)];
};

export interface RhythmDay {
  dayIdx: number; // 0 Mon
  emoji: string;
  label: string;
  hint: string;
}
export function rhythmFor(city: CityDef = ACTIVE_CITY): RhythmDay[] {
  if (city.rhythm) return city.rhythm;
  if (city.id !== 'peckwell') return [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. The landlord is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: `Tuesday at ${city.guide?.pubName ?? 'the pub'}. £50 prize.` },
    { dayIdx: 4, emoji: '💷', label: 'Payday bonus', hint: 'Worked this week? 5% bonus lands Friday.' },
    { dayIdx: 5, emoji: '🧀', label: 'Parmo Saturday', hint: 'Saturday. Garlic sauce. No further questions.' },
    { dayIdx: 6, emoji: '🍖', label: 'Sunday roast', hint: 'Yorkshire pudding the size of your head. In Yorkshire. Allegedly.' },
  ];
  return RHYTHM_PECKWELL;
}
const RHYTHM_PECKWELL: RhythmDay[] = [
  { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Nigel is watching.' },
  { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: 'Tuesday at the Brolly. £50 prize.' },
  { dayIdx: 4, emoji: '💷', label: 'Payday bonus', hint: 'Worked this week? 5% bonus lands Friday.' },
  { dayIdx: 5, emoji: '🥕', label: 'Allotment show', hint: 'Saturday at the allotments. Nan judges.' },
  { dayIdx: 6, emoji: '🍖', label: 'Sunday roast', hint: 'Yorkshire pudding the size of your head.' },
];
export const RHYTHM: RhythmDay[] = RHYTHM_PECKWELL;

/** Friday payday: 5% of the week's earnings, capped, claimable Fri–Sun. */
export const PAYDAY_RATE = 0.05;
export const PAYDAY_CAP = 20;
export function checkPayday(s: SaveState, out: GameEvent[], dayIdx: number) {
  const w = s.retention.week;
  if (!w.key || w.payday || dayIdx < 4) return;
  const earned = Math.max(0, s.stats.earned - w.baseEarned);
  if (earned <= 0) return;
  w.payday = true;
  const bonus = r2(Math.min(PAYDAY_CAP, earned * PAYDAY_RATE));
  s.money = r2(s.money + bonus);
  out.push({ type: 'phone', from: 'Payroll-ish', text: `Payday! You earned ${money(earned)} this week, so here’s a ${money(bonus)} bonus. Don’t spend it all on takeaway. (Spend some of it on takeaway.)`, tone: 'good', lines: [{ label: 'Payday bonus', amount: -bonus }] });
  track('payday_bonus', { earned: Math.round(earned) });
}

/** Roll the week over: resolve the mayor, reset claims, announce the story arc. */
export function ensureWeek(s: SaveState, out: GameEvent[], today: string) {
  const key = weekKeyOf(today);
  const w = s.retention.week;
  if (w.key === key) return;
  const first = !w.key;
  if (!first && s.retention.mayor.term && s.retention.mayor.term < key) resolveMayor(s, out);
  s.retention.week = { key, baseEarned: s.stats.earned, payday: false };
  s.retention.mayor.term = key;
  s.retention.mayor.vote = '';
  s.retention.mayor.standing = false;
  resetCampaign(s); // fresh ballot: last term's boosts/platform don't carry over
  if (first) {
    // don't celebrate a ladder tier an existing save already had before Tier 2
    s.retention.ladderSeen = ladderTier(s).i;
    return;
  }
  const city = cityById(s.city);
  const story = storyForWeek(key, city);
  out.push({ type: 'phone', from: city.npcs?.welcome.from ?? 'Auntie Bev', text: `${story.emoji} ${story.title} in ${city.shortName}, love. ${story.blurb} Daily ${story.bonusCat} tasks pay +£${story.bonus} extra this week. x`, tone: 'info', quiet: true });
}

// ------------------------------------------------------------------ Mayor of the city
export interface MayorCandidate {
  id: string; // 'you' or NPC name
  name: string;
  colour: string;
  bio: string;
  votes: number;
  you?: boolean;
  /** the policy they'll enact for the following week if they win */
  policy: MayorPolicy;
}

/** Three locals stand each week (deterministic rotation). */
export function mayorCandidates(term: string, city: CityDef = ACTIVE_CITY) {
  return [...personasFor(city)].sort((a, b) => seed(`${term}|mayor|${city.id}|${a.name}`) - seed(`${term}|mayor|${city.id}|${b.name}`)).slice(0, 3);
}
const matesCount = (s: SaveState) => Object.values(s.rel ?? {}).filter((r) => levelOf(r.pts).i >= 3).length;

/** Live polling for a term: seeded NPC votes, your support scales with mates + streak. */
export function mayorPoll(s: SaveState, term: string, city: CityDef = cityById(s.city)): MayorCandidate[] {
  const m = s.retention.mayor;
  const list: MayorCandidate[] = mayorCandidates(term, city).map((p, i) => ({
    id: p.name,
    name: p.name,
    colour: p.colour,
    bio: p.bio,
    votes: 40 + Math.floor(seed(`${term}|votes|${p.name}`) * 140) + (m.term === term && m.vote === p.name ? 1 : 0) + (m.term === term ? campaignBoostFor(s, p.name) : 0),
    policy: policyForCandidate(term, city.id, p.name, i),
  }));
  if (m.term === term && m.standing) {
    list.push({
      id: 'you',
      name: s.name,
      colour: '#ffd23f',
      bio: 'That’s you. Sash pending.',
      votes: 15 + matesCount(s) * 12 + s.streak.count * 2 + Math.floor(seed(`${term}|votes|you|${s.id}`) * 30) + (m.vote === 'you' ? 1 : 0) + campaignBoostFor(s, 'you'),
      you: true,
      policy: platformOf(s),
    });
  }
  return list.sort((a, b) => b.votes - a.votes);
}

export function castVote(s: SaveState, candidateId: string) {
  s.retention.mayor.vote = candidateId;
  track('mayor_vote', { self: candidateId === 'you' });
}
export function standForMayor(s: SaveState, on: boolean) {
  s.retention.mayor.standing = on;
  if (on && !s.retention.mayor.platform) s.retention.mayor.platform = platformOf(s).id;
  if (on) s.retention.mayor.vote = 'you';
  else if (s.retention.mayor.vote === 'you') s.retention.mayor.vote = '';
  track('mayor_stand', { on });
}

export const MAYOR_ALLOWANCE = 50;
/** Resolve a finished term (called on week rollover). Winner gets the sash; if it's you, £50 + glory. */
export function resolveMayor(s: SaveState, out: GameEvent[]) {
  const m = s.retention.mayor;
  const term = m.term;
  if (!term || m.lastTerm === term) return;
  const city = cityById(s.city);
  const council = city.npcs?.council ?? 'Peckwell Council';
  const poll = mayorPoll(s, term, city);
  const winner = poll[0];
  m.lastWinner = winner.you ? s.name : winner.name;
  m.lastTerm = term;
  // the winner's policy is real for the following week in this city:
  // prices, the Monday bill, fares and event cards all read it (mayor.ts)
  enactPolicy(s, winner.policy.id, city.id, term, m.lastWinner);
  if (winner.you) {
    s.money = r2(s.money + MAYOR_ALLOWANCE);
    gainMoodlet(s, 'mayor', out, 7 * 1440);
    out.push({ type: 'phone', from: council, text: `🎉 You are the new Mayor of ${city.shortName}! ${winner.votes} votes, one sash, and a ${money(MAYOR_ALLOWANCE)} mayoral allowance. Your policy — ${winner.policy.emoji} ${winner.policy.label} — is in force in ${city.shortName} all this week: ${winner.policy.effect} Your first duty: opening something. Your second: bins.`, tone: 'good', lines: [{ label: 'Mayoral allowance', amount: -MAYOR_ALLOWANCE }] });
    track('mayor_win', { votes: winner.votes });
  } else {
    out.push({ type: 'phone', from: council, text: `🗳️ ${winner.name} is the new Mayor of ${city.shortName} (${winner.votes} votes). Their policy — ${winner.policy.emoji} ${winner.policy.label} — is in force in ${city.shortName} all this week: ${winner.policy.effect}`, tone: 'info', quiet: true });
  }
}

// ------------------------------------------------------------------ ladder + leaderboard
export interface LadderTier {
  i: number;
  emoji: string;
  name: string;
  at: number; // net worth needed
}
export const LADDER_TIERS: Omit<LadderTier, 'i'>[] = [
  { emoji: '🛋️', name: 'Sofa Surfer', at: 0 },
  { emoji: '🌱', name: 'Peckwell Newcomer', at: 250 },
  { emoji: '🚶', name: 'Getting Somewhere', at: 750 },
  { emoji: '📦', name: 'Box Room Boss', at: 1500 },
  { emoji: '✨', name: 'Studio Stylish', at: 3000 },
  { emoji: '🍺', name: 'Peckwell Regular', at: 6000 },
  { emoji: '🧐', name: 'Landlord Energy', at: 12000 },
  { emoji: '👑', name: 'Peckwell Royalty', at: 25000 },
];
const HOME_VALUE: Record<SaveState['home'], number> = { sofa: 0, flatshare: 500, studio: 1500, onebed: 4000 };

export function netWorth(s: SaveState): number {
  const items = STATUS_ITEMS.filter((i) => s.owned.items.includes(i.id)).reduce((a, i) => a + i.price * 0.7, 0);
  // every city's home counts: renters get the tier value, owners get equity
  // (purchase price minus mortgage left), businesses at resale value
  let homes = 0;
  for (const [cityId, life] of Object.entries(s.cityLife ?? {})) {
    if (!life || life.home === 'sofa') continue;
    homes += life.ownsHome ? Math.max(0, homePrice(life.home, cityById(cityId)) - (life.mortgageBalance ?? 0)) : HOME_VALUE[life.home];
  }
  if (!homes && s.home !== 'sofa') homes = HOME_VALUE[s.home] * (s.ownsHome ? 3 : 1);
  const businesses = (s.tier3?.businesses ?? []).reduce((a, b) => a + businessValue(b), 0);
  return Math.round(s.money + s.oyster + homes + businesses + portfolioValue(s, london().dateKey) + s.owned.btl * 6000 + items + (s.owned.allotment ? 200 : 0) + carResale(s));
}
const tierFor = (i: number, city: CityDef): LadderTier => ({
  i,
  ...LADDER_TIERS[i],
  name: city.id === 'peckwell' ? LADDER_TIERS[i].name : LADDER_TIERS[i].name.replace('Peckwell', city.shortName),
});
export function ladderTier(s: SaveState, city: CityDef = cityById(s.city)): LadderTier & { worth: number; next: LadderTier | null } {
  const worth = netWorth(s);
  let i = 0;
  while (i + 1 < LADDER_TIERS.length && worth >= LADDER_TIERS[i + 1].at) i++;
  return { ...tierFor(i, city), worth, next: i + 1 < LADDER_TIERS.length ? tierFor(i + 1, city) : null };
}

/** Locals have plausible, slowly-drifting fortunes. Rupert is, regrettably, rich. */
const NPC_WORTH: Record<string, number> = {
  'Posh Rupert': 18500, Priya: 4200, 'Josh (Fleecems)': 6800, Tomasz: 3400, 'Auntie Bev': 2600,
  'Big Tel': 1900, Siobhan: 2300, Femi: 1600, Nan: 2100, Kev: 900, 'Gary & dog': 1200, Hamza: 180,
};
export const npcWorth = (name: string, weekKey: string, city: CityDef = ACTIVE_CITY) =>
  Math.round(((city.npcs?.ladderWorth?.[name] ?? NPC_WORTH[name]) ?? 1000) * (0.92 + seed(`${weekKey}|worth|${name}`) * 0.16));

export interface BoardEntry {
  name: string;
  worth: number;
  tier: string;
  kind: 'you' | 'npc' | 'player';
}
const tierNameFor = (worth: number, city: CityDef = ACTIVE_CITY) => {
  let name = tierFor(0, city).name;
  LADDER_TIERS.forEach((t, i) => { if (worth >= t.at) name = tierFor(i, city).name; });
  return name;
};
/** The board: locals + you + any online players who opted in (via presence). */
export function leaderboard(s: SaveState, online: { name: string; worth?: number }[] = [], weekKey = weekKeyOf(london().dateKey), city: CityDef = cityById(s.city)): BoardEntry[] {
  const entries: BoardEntry[] = personasFor(city).map((p) => {
    const worth = npcWorth(p.name, weekKey, city);
    return { name: p.name, worth, tier: tierNameFor(worth, city), kind: 'npc' as const };
  });
  for (const p of online) {
    if (p.worth == null || p.name === s.name) continue;
    entries.push({ name: p.name, worth: p.worth, tier: tierNameFor(p.worth, city), kind: 'player' });
  }
  const mine = ladderTier(s, city);
  entries.push({ name: s.name, worth: mine.worth, tier: mine.name, kind: 'you' });
  return entries.sort((a, b) => b.worth - a.worth);
}

// ------------------------------------------------------------------ the tick
tickHooks.push((s, _ctx, out) => {
  const t = london(now());
  ensureWeek(s, out, t.dateKey);
  ensureDaily(s, out, t.dateKey);
  settleDaily(s, out);
  checkPayday(s, out, t.dayIdx);
  const tier = ladderTier(s);
  if (tier.i > s.retention.ladderSeen) {
    s.retention.ladderSeen = tier.i;
    out.push({ type: 'toast', text: `${tier.emoji} Ladder up: you’re now ${tier.name} (net worth ${money(tier.worth)})`, tone: 'good' });
    track('ladder_up', { tier: tier.i });
  }
});
