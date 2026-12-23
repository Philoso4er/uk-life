// The phone's dating/friends app ("Spark"): NPC profiles derived from each
// city's cast, swipe / match / chat choices / dates, and friendship + romance
// progression all the way to partner. Friendship points stay in the existing
// relationship system (people.ts, save.rel); romance is a second meter here.
// Pure logic: the UI calls in, mutates the save, then writeSave + touch.
import { npcAvatar } from './bots';
import { personasFor } from './npcs';
import { levelOf, npcKey, peekRel, relOf, shortName } from './people';
import { addMoodlet, clamp } from './needs';
import { london } from './time';
import { ACTIVE_CITY } from './cities';
import type { CityDef } from './city';
import type { Avatar, DatingMatch, DatingState, SaveState } from './types';

export type DatingMode = DatingState['mode'];
export type ChatStyle = 'funny' | 'kind' | 'bold';

export const APP_NAME = 'Spark';
export const CHATS_PER_DAY = 4;
export const PARTNER_ROMANCE = 65;
export const PARTNER_DATES = 2;
/** friendship points needed before they'll make it official (Acquaintance) */
export const PARTNER_FRIENDSHIP = 20;

const r2 = (n: number) => Math.round(n * 100) / 100;
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
/** deterministic 0..1 stream from a seed string */
const stream = (seed: string) => {
  let n = 0;
  return () => hash(`${seed}|${n++}`);
};
const pickSeeded = <T,>(a: readonly T[], rnd: () => number) => a[Math.floor(rnd() * a.length) % a.length];
const pick = <T,>(a: readonly T[], rng: () => number) => a[Math.floor(rng() * a.length) % a.length];

export const matchKey = (cityId: string, name: string) => `${cityId}:${name}`;

// ------------------------------------------------------------------ state
export const freshDating = (): DatingState => ({
  mode: 'dating',
  swiped: {},
  matches: {},
  partner: null,
  partnerSince: '',
  superDay: '',
  lastTickDay: '',
  timeDay: '',
  favourDay: '',
  likes: 0,
});

const STAGES = ['matched', 'chatting', 'dating', 'partner', 'ex', 'mates'];
/** Get (and repair) the dating state. Older/junk saves heal instead of crashing. */
export function datingOf(s: SaveState): DatingState {
  const raw = s.dating as Partial<DatingState> | undefined;
  // repair in place: callers hold the returned object across nested datingOf
  // calls, so identity must be stable or their mutations would be orphaned
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : freshDating()) as DatingState;
  const fresh = freshDating();
  for (const k of Object.keys(fresh) as (keyof DatingState)[]) if (d[k] === undefined) (d as unknown as Record<string, unknown>)[k] = fresh[k];
  if (d.mode !== 'friends') d.mode = 'dating';
  if (!d.swiped || typeof d.swiped !== 'object' || Array.isArray(d.swiped)) d.swiped = {};
  for (const [k, v] of Object.entries(d.swiped)) if (!['like', 'pass', 'super'].includes(v)) delete d.swiped[k];
  if (!d.matches || typeof d.matches !== 'object' || Array.isArray(d.matches)) d.matches = {};
  for (const [k, m] of Object.entries(d.matches)) {
    if (!m || typeof m !== 'object' || typeof m.name !== 'string' || typeof m.city !== 'string') {
      delete d.matches[k];
      continue;
    }
    m.kind = m.kind === 'friends' ? 'friends' : 'dating';
    if (!STAGES.includes(m.stage)) m.stage = 'matched';
    m.romance = clamp(Number(m.romance) || 0);
    m.chats = Math.max(0, Math.round(Number(m.chats) || 0));
    m.dates = Math.max(0, Math.round(Number(m.dates) || 0));
    m.chatsToday = Math.max(0, Math.round(Number(m.chatsToday) || 0));
    for (const f of ['chatDay', 'dateDay', 'askDay', 'lastDay'] as const) if (typeof m[f] !== 'string') m[f] = '';
    m.log = (Array.isArray(m.log) ? m.log : []).filter((x) => x && typeof x.text === 'string' && ['me', 'them', 'sys'].includes(x.from)).slice(-30);
  }
  if (typeof d.partner !== 'string' || !d.matches[d.partner]) d.partner = null;
  if (d.partner && d.matches[d.partner].stage !== 'partner') d.matches[d.partner].stage = 'partner';
  for (const f of ['partnerSince', 'superDay', 'lastTickDay', 'timeDay', 'favourDay'] as const) if (typeof d[f] !== 'string') d[f] = '';
  d.likes = Math.max(0, Math.round(Number(d.likes) || 0));
  s.dating = d;
  return d;
}

export const partnerMatch = (s: SaveState): DatingMatch | null => {
  const d = datingOf(s);
  return d.partner ? d.matches[d.partner] ?? null : null;
};

// ------------------------------------------------------------------ profiles
const INTERESTS = ['pub quizzes', 'sausage rolls', 'the 436 bus', 'allotments', 'five-a-side', 'vinyl', 'meal deals', 'dog walks', 'karaoke', 'gym selfies', 'charity shops', 'bingo', 'sourdough', 'crypto (down bad)', 'night buses', 'chippy teas', 'quiz machines', 'rainy walks', 'karaoke duets', 'houseplants', 'true crime podcasts', 'car boot sales', 'karaoke solos', 'ducks at the pond'];
const PROMPTS: { q: string; a: (i: string) => string }[] = [
  { q: 'Two truths and a lie', a: (i) => `I love ${i}, I have never missed a bin day, I am fluent in French.` },
  { q: 'My simple pleasures', a: (i) => `${i}, a proper cuppa, and the bus actually turning up.` },
  { q: 'A perfect Sunday', a: (i) => `Lie-in, ${i}, roast, sofa. In that order. Non-negotiable.` },
  { q: 'I geek out on', a: (i) => `${i}. Ask me anything. Please. Nobody ever asks.` },
  { q: 'Dating me is like', a: (i) => `Mostly ${i} and saying “we should head off” for 45 minutes.` },
  { q: 'Green flags I look for', a: (i) => `Knows their ${i}, texts back, owns a working umbrella.` },
];
const ELDER = /\b(nan|auntie|aunt|uncle|grandad|grandma|gran|old)\b/i;

export interface DatingProfile {
  key: string;
  name: string;
  first: string;
  city: string;
  age: number;
  distance: number; // miles, obviously
  bio: string;
  colour: string;
  avatar: Avatar;
  interests: string[];
  promptQ: string;
  promptA: string;
  lookingFor: string;
  /** the chat style that lands best with them (hidden from the card) */
  style: ChatStyle;
  favVenue: string;
  hateVenue: string;
  /** 35-100 seeded spark; charm + existing friendship push it over the line */
  chemistry: number;
  /** existing friendship points with them (save.rel) */
  friendship: number;
  friendshipLevel: string;
}

export function profileFor(s: SaveState, name: string, city: CityDef = ACTIVE_CITY): DatingProfile | null {
  const p = personasFor(city).find((x) => x.name === name);
  if (!p) return null;
  const rnd = stream(`spark|${city.id}|${name}`);
  const interests: string[] = [];
  while (interests.length < 3) {
    const i = pickSeeded(INTERESTS, rnd);
    if (!interests.includes(i)) interests.push(i);
  }
  const prompt = pickSeeded(PROMPTS, rnd);
  const elder = ELDER.test(name);
  const venues = VENUES.map((v) => v.id);
  const favVenue = pickSeeded(venues, rnd);
  let hateVenue = pickSeeded(venues, rnd);
  if (hateVenue === favVenue) hateVenue = venues[(venues.indexOf(favVenue) + 3) % venues.length];
  const pts = peekRel(s, npcKey(name))?.pts ?? 0;
  return {
    key: matchKey(city.id, name),
    name,
    first: shortName(name),
    city: city.id,
    age: elder ? 58 + Math.floor(rnd() * 20) : 21 + Math.floor(rnd() * 24),
    distance: Math.round((0.3 + rnd() * 4.6) * 10) / 10,
    bio: p.bio,
    colour: p.colour,
    avatar: npcAvatar(name, city),
    interests,
    promptQ: prompt.q,
    promptA: prompt.a(interests[0]),
    lookingFor: datingOf(s).mode === 'friends' ? 'New mates, no weirdness' : pickSeeded(['Something real', 'See how it goes', 'A partner in crime (pub quizzes)', 'Long-term, eventually', 'Someone to split a meal deal with'], rnd),
    style: pickSeeded(['funny', 'kind', 'bold'] as ChatStyle[], rnd),
    favVenue,
    hateVenue,
    chemistry: 35 + Math.floor(rnd() * 66),
    friendship: pts,
    friendshipLevel: levelOf(pts).name,
  };
}

/** Today's deck: unswiped, unmatched locals. Dating mode leaves Nan & co. in peace. */
export function deckFor(s: SaveState, city: CityDef = ACTIVE_CITY, today = london().dateKey): DatingProfile[] {
  const d = datingOf(s);
  const me = s.name.trim().toLowerCase();
  return personasFor(city)
    .filter((p) => p.name.toLowerCase() !== me)
    .filter((p) => d.mode === 'friends' || !ELDER.test(p.name))
    .filter((p) => !d.swiped[`${d.mode}:${matchKey(city.id, p.name)}`] && !d.matches[matchKey(city.id, p.name)])
    .map((p) => profileFor(s, p.name, city)!)
    .sort((a, b) => hash(`${today}|${a.key}`) - hash(`${today}|${b.key}`));
}

export function setMode(s: SaveState, mode: DatingMode) {
  datingOf(s).mode = mode;
}

/** Clear today's passes so the deck refills (likes and matches stay gone). */
export function reshufflePasses(s: SaveState): number {
  const d = datingOf(s);
  let n = 0;
  for (const [k, v] of Object.entries(d.swiped)) if (v === 'pass' && k.startsWith(d.mode + ':')) (delete d.swiped[k], n++);
  return n;
}

// ------------------------------------------------------------------ friendship bridge
/** Add friendship points through the existing rel system (streaks included). */
function addFriendship(s: SaveState, name: string, pts: number, today: string) {
  if (!pts) return;
  const r = relOf(s, npcKey(name));
  const yesterday = new Date(Date.parse(today + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
  if (r.day !== today) {
    r.streak = r.day === yesterday ? r.streak + 1 : 1;
    r.day = today;
  }
  r.pts = Math.min(999, r.pts + pts);
  r.last = Date.now();
  r.name = name;
}
export const friendshipPts = (s: SaveState, name: string) => peekRel(s, npcKey(name))?.pts ?? 0;

// ------------------------------------------------------------------ swiping
export interface SwipeResult {
  matched: boolean;
  text: string;
  profile: DatingProfile;
}

export function superLikeLeft(s: SaveState, today = london().dateKey) {
  return datingOf(s).superDay !== today;
}

/** Swipe on a profile. Returns null if that card was already swiped/matched. */
export function swipe(s: SaveState, profile: DatingProfile, dir: 'like' | 'pass' | 'super', today = london().dateKey): SwipeResult | null {
  const d = datingOf(s);
  const swipeKey = `${d.mode}:${profile.key}`;
  if (d.swiped[swipeKey] || d.matches[profile.key]) return null;
  if (dir === 'super' && !superLikeLeft(s, today)) dir = 'like';
  d.swiped[swipeKey] = dir;
  if (dir === 'pass') return { matched: false, text: `Passed on ${profile.first}.`, profile };
  if (dir === 'super') d.superDay = today;
  d.likes++;
  const score =
    profile.chemistry * 0.75 +
    Math.min(12, s.skills.charm * 2) +
    Math.min(18, friendshipPts(s, profile.name) * 0.3) +
    (dir === 'super' ? 18 : 0) +
    (d.mode === 'friends' ? 10 : 0);
  const pity = d.likes >= 6 && Object.keys(d.matches).length === 0;
  if (score < 55 && !pity) return { matched: false, text: `Liked ${profile.first}. No match (yet). Their loss, obviously.`, profile };
  const m: DatingMatch = {
    name: profile.name,
    city: profile.city,
    kind: d.mode,
    stage: 'matched',
    romance: d.mode === 'dating' ? clamp(Math.round(8 + profile.chemistry / 5)) : 0,
    chats: 0,
    dates: 0,
    chatDay: '',
    chatsToday: 0,
    dateDay: '',
    askDay: '',
    lastDay: today,
    log: [{ from: 'sys', text: d.mode === 'friends' ? `You and ${profile.first} are mates now. Say hi.` : `It's a match! You and ${profile.first} liked each other.`, ts: Date.now() }],
  };
  d.matches[profile.key] = m;
  addFriendship(s, profile.name, d.mode === 'friends' ? 6 : 3, today);
  s.social = clamp(s.social + 6);
  return { matched: true, text: d.mode === 'friends' ? `🤝 New mate: ${profile.first}!` : `💘 It's a match with ${profile.first}!`, profile };
}

// ------------------------------------------------------------------ chat choices
const OPENERS: Record<ChatStyle, ((p: DatingProfile) => string)[]> = {
  funny: [
    (p) => `Important question: ${p.interests[0]} — elite or overrated? Choose carefully, our whole future depends on it.`,
    (p) => `Your profile said ${p.interests[1]}. I have questions. So many questions.`,
    () => `On a scale of 1 to “the 436 is late again”, how's your day going?`,
    (p) => `Two truths and a lie about me: I love ${p.interests[2]}, I own a working umbrella, I've never queued for a sausage roll.`,
  ],
  kind: [
    (p) => `Hi ${p.first}! Loved your profile — how did you get into ${p.interests[0]}?`,
    () => `Hey! How's your week been treating you?`,
    (p) => `Your answer about ${p.interests[1]} made me smile. Tell me more?`,
    () => `Hi! No pressure to reply fast, just wanted to say your profile seems genuinely lovely.`,
  ],
  bold: [
    (p) => `Right, ${p.first}. You, me, ${p.interests[0]} this week. When are you free?`,
    () => `I'm just going to say it: best profile on this app by a mile.`,
    () => `Coffee or a walk this week? I'm not doing three weeks of small talk first.`,
    () => `Okay, your move: impress me in one message.`,
  ],
};
const REPLIES: Record<'loved' | 'liked' | 'meh', string[]> = {
  loved: ['Okay that actually made me laugh out loud on the bus. People stared. Worth it.', 'Ha! Finally, someone who gets it. Tell me more.', 'You had me at that message, not going to lie.', 'This is going well. Suspiciously well. Continue.'],
  liked: ['Ha, fair enough!', 'Oh nice, tell me more?', 'Good answer. Points awarded.', 'Okay, I like where this is going.'],
  meh: ['Hmm. Bold choice of opener.', '...right. Anyway!', 'Ha. Sure. So. Weather?', 'Points for confidence, I suppose.'],
};
const FRIEND_REPLIES: Record<'loved' | 'liked' | 'meh', string[]> = {
  loved: ['YES. Finally someone normal on this app. Mates?', 'Ha! Right, you’re coming to the quiz. No arguments.', 'This is the start of a beautiful friendship. I can feel it.'],
  liked: ['Ha, nice one. What you up to this week?', 'Sound. Tell me more.', 'Good vibes. Continue.'],
  meh: ['...okay then!', 'Ha. Right. Anyway, what do you do for fun?', 'Bold. Points for trying.'],
};

/** The three reply choices on offer for the next exchange with a match. */
export function chatChoices(s: SaveState, key: string, city: CityDef = ACTIVE_CITY): { style: ChatStyle; label: string; text: string }[] {
  const m = datingOf(s).matches[key];
  const p = m ? profileFor(s, m.name, city) : null;
  if (!m || !p) return [];
  const i = m.chats % 4;
  return (['funny', 'kind', 'bold'] as ChatStyle[]).map((style) => ({
    style,
    label: style === 'funny' ? '😂 Funny' : style === 'kind' ? '💛 Kind' : m.kind === 'friends' ? '🎯 Direct' : '🔥 Bold',
    text: OPENERS[style][i](p),
  }));
}

export interface ChatResult {
  ok: boolean;
  text: string;
  outcome?: 'loved' | 'liked' | 'meh';
  romanceGain: number;
  friendshipGain: number;
}

export function chat(s: SaveState, key: string, style: ChatStyle, city: CityDef = ACTIVE_CITY, today = london().dateKey, rng: () => number = Math.random): ChatResult {
  const d = datingOf(s);
  const m = d.matches[key];
  const fail = (text: string): ChatResult => ({ ok: false, text, romanceGain: 0, friendshipGain: 0 });
  if (!m) return fail('That match has vanished. Classic.');
  if (m.chatDay !== today) (m.chatDay = today), (m.chatsToday = 0);
  if (m.chatsToday >= CHATS_PER_DAY) return fail(`${shortName(m.name)} needs a breather — ${CHATS_PER_DAY} exchanges a day keeps the mystery alive. Tomorrow.`);
  const p = profileFor(s, m.name, city);
  if (!p) return fail('They have left the area. (Moved city?)');
  const choice = chatChoices(s, key, city).find((c) => c.style === style)!;
  const outcome: ChatResult['outcome'] = style === p.style ? 'loved' : style === 'bold' && p.style === 'kind' ? 'meh' : style === 'kind' && p.style === 'bold' ? 'meh' : 'liked';
  const dating = m.kind === 'dating';
  const romanceGain = dating ? { loved: 7, liked: 4, meh: 1 }[outcome] : 0;
  const friendshipGain = dating ? { loved: 3, liked: 2, meh: 1 }[outcome] : { loved: 6, liked: 4, meh: 2 }[outcome];
  const reply = pick(dating ? REPLIES[outcome] : FRIEND_REPLIES[outcome], rng);
  m.log.push({ from: 'me', text: choice.text, ts: Date.now() }, { from: 'them', text: reply, ts: Date.now() });
  m.log = m.log.slice(-30);
  m.chats++;
  m.chatsToday++;
  m.lastDay = today;
  if (m.stage === 'matched') m.stage = dating ? 'chatting' : 'mates';
  m.romance = clamp(m.romance + romanceGain);
  addFriendship(s, m.name, friendshipGain, today);
  s.social = clamp(s.social + 4);
  return {
    ok: true,
    outcome,
    romanceGain,
    friendshipGain,
    text: outcome === 'loved' ? `💘 ${p.first} loved that. +${romanceGain || friendshipGain} ${dating ? 'romance' : 'friendship'}` : outcome === 'liked' ? `🙂 Good chat with ${p.first}.` : `😬 That landed a bit flat with ${p.first}.`,
  };
}

// ------------------------------------------------------------------ dates & hangouts
export interface Venue {
  id: string;
  emoji: string;
  label: string;
  cost: number;
  fx: Partial<Record<'social' | 'hunger' | 'energy' | 'warmth', number>>;
  moodlet?: string;
  line: (first: string) => string;
}
export const VENUES: Venue[] = [
  { id: 'coffee', emoji: '☕', label: 'Coffee', cost: 4.5, fx: { social: 10, energy: 5 }, line: (f) => `Coffee with ${f}. You both ordered oat. A sign?` },
  { id: 'walk', emoji: '🌳', label: 'Park walk', cost: 0, fx: { social: 8, energy: -5 }, line: (f) => `A walk round the pond with ${f}. The ducks judged you both.` },
  { id: 'pub', emoji: '🍺', label: 'Pub', cost: 13, fx: { social: 14, hunger: -5 }, moodlet: 'tipsy', line: (f) => `Pub with ${f}. Big Tel nodded approvingly from his stool.` },
  { id: 'dinner', emoji: '🍝', label: 'Dinner', cost: 32, fx: { social: 12, hunger: 30 }, line: (f) => `Dinner with ${f}. You split the bill and the last garlic bread. Growth.` },
  { id: 'gig', emoji: '🎸', label: 'Gig', cost: 22, fx: { social: 16, energy: -10 }, moodlet: 'gig_high', line: (f) => `A gig with ${f}. Ears ringing, voices gone, brilliant night.` },
  { id: 'cinema', emoji: '🎬', label: 'Cinema', cost: 16, fx: { social: 10 }, line: (f) => `Cinema with ${f}. You both pretended not to cry at the end.` },
];
export const venueById = (id: string) => VENUES.find((v) => v.id === id) ?? VENUES[0];

export interface DateResult {
  ok: boolean;
  text: string;
  romanceGain: number;
  friendshipGain: number;
  jealous?: string;
}

export function goOnDate(s: SaveState, key: string, venueId: string, city: CityDef = ACTIVE_CITY, today = london().dateKey, rng: () => number = Math.random): DateResult {
  const d = datingOf(s);
  const m = d.matches[key];
  const fail = (text: string): DateResult => ({ ok: false, text, romanceGain: 0, friendshipGain: 0 });
  if (!m) return fail('That match has vanished. Classic.');
  const v = venueById(venueId);
  const first = shortName(m.name);
  if (m.kind === 'dating' && m.chats < 2) return fail(`Chat with ${first} a bit first — nobody likes a cold date invite.`);
  if (m.dateDay === today) return fail(`You've already seen ${first} today. Absence makes the heart grow fonder (and the wallet recover).`);
  if (s.money < v.cost) return fail(`You're skint — ${v.label.toLowerCase()} costs £${v.cost}. The park walk is free, just saying.`);
  const p = profileFor(s, m.name, city);
  if (!p) return fail('They have left the area. (Moved city?)');
  s.money = r2(s.money - v.cost);
  for (const [k, n] of Object.entries(v.fx)) (s as unknown as Record<string, number>)[k] = clamp((s as unknown as Record<string, number>)[k] + (n ?? 0));
  if (v.moodlet) addMoodlet(s, v.moodlet);
  const taste = venueId === p.favVenue ? 'loved' : venueId === p.hateVenue ? 'meh' : 'liked';
  const dating = m.kind === 'dating';
  let romanceGain = dating ? { loved: 15, liked: 9, meh: 4 }[taste] : 0;
  const friendshipGain = dating ? { loved: 8, liked: 6, meh: 3 }[taste] : { loved: 10, liked: 7, meh: 4 }[taste];
  let jealous: string | undefined;
  if (dating && d.partner && d.partner !== key) {
    romanceGain = Math.ceil(romanceGain / 2);
    if (rng() < 0.25) {
      const partner = d.matches[d.partner];
      partner.romance = clamp(partner.romance - 12);
      partner.log.push({ from: 'sys', text: `${shortName(partner.name)} heard about your date. It did not go down well.`, ts: Date.now() });
      jealous = `😬 ${shortName(partner.name)} heard about the date. Romance -12. Awkward.`;
    }
  }
  m.dates++;
  m.dateDay = today;
  m.lastDay = today;
  m.romance = clamp(m.romance + romanceGain);
  if (dating && (m.stage === 'matched' || m.stage === 'chatting')) m.stage = 'dating';
  if (!dating) m.stage = 'mates';
  const verdict = taste === 'loved' ? `${first} loved it — ${v.label.toLowerCase()} is very much their thing.` : taste === 'meh' ? `${first} was polite about it. ${v.label} is not really their thing.` : `${first} had a lovely time.`;
  m.log.push({ from: 'sys', text: `${v.emoji} ${v.line(first)} ${verdict}`, ts: Date.now() });
  m.log = m.log.slice(-30);
  addFriendship(s, m.name, friendshipGain, today);
  return { ok: true, romanceGain, friendshipGain, jealous, text: `${v.emoji} ${verdict}${dating ? ` Romance +${romanceGain}.` : ` Friendship +${friendshipGain}.`}` };
}

// ------------------------------------------------------------------ partner
export interface PartnerCheck {
  ok: boolean;
  reasons: string[];
}
export function partnerCheck(s: SaveState, key: string): PartnerCheck {
  const d = datingOf(s);
  const m = d.matches[key];
  if (!m) return { ok: false, reasons: ['No such match.'] };
  const reasons: string[] = [];
  if (m.kind !== 'dating') reasons.push('You matched as mates — shoot your shot first.');
  if (d.partner && d.partner !== key) reasons.push(`You're already with ${shortName(d.matches[d.partner].name)}.`);
  if (m.stage !== 'dating' && m.stage !== 'ex') reasons.push('Go on a date first.');
  if (m.romance < PARTNER_ROMANCE) reasons.push(`Romance ${Math.round(m.romance)}/${PARTNER_ROMANCE}.`);
  if (m.dates < PARTNER_DATES) reasons.push(`Dates ${m.dates}/${PARTNER_DATES}.`);
  if (friendshipPts(s, m.name) < PARTNER_FRIENDSHIP) reasons.push(`Friendship: ${levelOf(friendshipPts(s, m.name)).name} — get to Acquaintance.`);
  return { ok: reasons.length === 0, reasons };
}

export function askPartner(s: SaveState, key: string, today = london().dateKey): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = d.matches[key];
  if (!m) return { ok: false, text: 'That match has vanished. Classic.' };
  const first = shortName(m.name);
  if (d.partner === key) return { ok: false, text: `${first} is already your partner. 💞` };
  if (m.askDay === today) return { ok: false, text: `You already asked ${first} today. Give them a minute.` };
  const check = partnerCheck(s, key);
  m.askDay = today;
  m.lastDay = today;
  if (!check.ok) {
    if (m.kind === 'dating' && !d.partner) m.romance = clamp(m.romance - 4);
    const line = d.partner ? `“Aren't you with ${shortName(d.matches[d.partner].name)}??” Fair point.` : `“I like you, but… not yet.” (${check.reasons.join(' ')})`;
    m.log.push({ from: 'them', text: line, ts: Date.now() });
    return { ok: false, text: `💔 ${first}: ${line}` };
  }
  d.partner = key;
  d.partnerSince = today;
  m.stage = 'partner';
  m.romance = clamp(m.romance + 5);
  m.log.push({ from: 'them', text: 'Yes. Obviously yes. 💞', ts: Date.now() });
  s.social = clamp(s.social + 15);
  addMoodlet(s, 'new_partner');
  addFriendship(s, m.name, 5, today);
  return { ok: true, text: `💞 ${first} said yes! You're officially together.` };
}

export function breakUp(s: SaveState, today = london().dateKey): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = partnerMatch(s);
  if (!m || !d.partner) return { ok: false, text: "You're not with anyone." };
  const first = shortName(m.name);
  m.stage = 'ex';
  m.romance = Math.min(m.romance, 30);
  m.lastDay = today;
  m.log.push({ from: 'sys', text: 'You broke up. It was mutual-ish. (It was not mutual.)', ts: Date.now() });
  d.partner = null;
  d.partnerSince = '';
  s.social = clamp(s.social - 10);
  addMoodlet(s, 'heartbroken');
  return { ok: true, text: `💔 You and ${first} broke up. Ice cream. Sofa. Sad playlist.` };
}

export function unmatch(s: SaveState, key: string): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = d.matches[key];
  if (!m) return { ok: false, text: 'Already gone.' };
  if (d.partner === key) return { ok: false, text: 'Break up first — ghosting your partner is a new low.' };
  delete d.matches[key];
  return { ok: true, text: `Unmatched ${shortName(m.name)}. They will not reappear in your deck.` };
}

/** A mates match becomes a dating match (needs real friendship first). */
export function shootYourShot(s: SaveState, key: string, today = london().dateKey): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = d.matches[key];
  if (!m) return { ok: false, text: 'That match has vanished. Classic.' };
  const first = shortName(m.name);
  if (m.kind === 'dating') return { ok: false, text: `You and ${first} are already dating-mode.` };
  if (ELDER.test(m.name)) return { ok: false, text: `${first} is a mate, not a date. Behave.` };
  if (friendshipPts(s, m.name) < 40) return { ok: false, text: `Get to Mate level with ${first} first (friendship ${friendshipPts(s, m.name)}/40), then shoot your shot.` };
  m.kind = 'dating';
  m.stage = m.dates > 0 ? 'dating' : 'chatting';
  m.romance = clamp(20 + friendshipPts(s, m.name) / 4);
  m.lastDay = today;
  m.log.push({ from: 'them', text: 'Wait. Really? …Okay. Yes. Let’s see where this goes. 💘', ts: Date.now() });
  return { ok: true, text: `💘 ${first} is into it. Mates → dating.` };
}

// ------------------------------------------------------------------ partner perks & neglect
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

/** Daily upkeep: a neglected partner cools off, then walks. Returns news lines. */
export function datingTick(s: SaveState, today = london().dateKey): string[] {
  const d = datingOf(s);
  if (d.lastTickDay === today) return [];
  const out: string[] = [];
  const m = partnerMatch(s);
  if (m && d.lastTickDay) {
    const silent = daysBetween(m.lastDay || today, today);
    if (silent >= 3) {
      const drop = Math.min(90, 3 * (silent - 2));
      m.romance = clamp(m.romance - drop);
      if (m.romance < 20) {
        const first = shortName(m.name);
        m.stage = 'ex';
        m.log.push({ from: 'them', text: 'I never hear from you. I think we both know this is over. 💔', ts: Date.now() });
        d.partner = null;
        d.partnerSince = '';
        addMoodlet(s, 'heartbroken');
        out.push(`💔 ${first} ended it — you went quiet for ${silent} days.`);
      } else {
        out.push(`🥀 ${shortName(m.name)} feels neglected (romance -${drop}). Text them.`);
      }
    }
  }
  d.lastTickDay = today;
  return out;
}

export function partnerTime(s: SaveState, today = london().dateKey): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = partnerMatch(s);
  if (!m) return { ok: false, text: "You're not with anyone." };
  if (d.timeDay === today) return { ok: false, text: `You've already had proper time with ${shortName(m.name)} today.` };
  d.timeDay = today;
  m.lastDay = today;
  m.romance = clamp(m.romance + 3);
  s.social = clamp(s.social + 12);
  addFriendship(s, m.name, 2, today);
  return { ok: true, text: `💞 Quality time with ${shortName(m.name)}. Social +12, romance +3.` };
}

export function partnerFavour(s: SaveState, today = london().dateKey, rng: () => number = Math.random): { ok: boolean; text: string } {
  const d = datingOf(s);
  const m = partnerMatch(s);
  if (!m) return { ok: false, text: "You're not with anyone." };
  if (d.favourDay === today) return { ok: false, text: `${shortName(m.name)} has done enough for you today.` };
  d.favourDay = today;
  m.lastDay = today;
  const first = shortName(m.name);
  const options = [
    () => ((s.hunger = clamp(s.hunger + 25)), `🍝 ${first} cooked for you. Fullness +25. Keeper.`),
    () => ((s.energy = clamp(s.energy + 15)), `☕ ${first} brought you tea in bed and a pep talk. Energy +15.`),
    () => ((s.money = r2(s.money + 15)), `💷 ${first} spotted you £15 till payday. No interest, just love.`),
    () => ((s.hygiene = clamp(s.hygiene + 10)), (s.skills.charm = Math.round((s.skills.charm + 0.1) * 10) / 10), `✨ ${first} told you that outfit works. Hygiene +10, Charm up.`),
  ];
  return { ok: true, text: pick(options, rng)() };
}

// ------------------------------------------------------------------ display helpers
export const STAGE_LABEL: Record<DatingMatch['stage'], string> = {
  matched: '💘 Matched',
  chatting: '💬 Chatting',
  dating: '🌹 Dating',
  partner: '💞 Partner',
  ex: '💔 Ex',
  mates: '🤝 Mates',
};

export function romanceLabel(romance: number): string {
  return romance >= 85 ? 'Head over heels' : romance >= PARTNER_ROMANCE ? 'Properly into each other' : romance >= 45 ? 'Sparks flying' : romance >= 25 ? 'Warming up' : 'Early days';
}

/** Matches sorted partner-first, then by romance/friendship. */
export function sortedMatches(s: SaveState): [string, DatingMatch][] {
  const d = datingOf(s);
  return Object.entries(d.matches).sort(([ka, a], [kb, b]) => {
    if (ka === d.partner) return -1;
    if (kb === d.partner) return 1;
    return b.romance + friendshipPts(s, b.name) - (a.romance + friendshipPts(s, a.name));
  });
}
