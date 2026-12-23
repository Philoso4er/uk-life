// Every door has a menu of quick, timed things to do. Actions are venue-kind
// templates (a bakery anywhere gets the bakery set); each city layers its own
// jokes/prices over them via CityDef.actionFlavour. Each action has nominal
// in-game minutes (which age your needs) but completes in 4-40 real seconds.
import type { GoalId, NeedId, SaveState, SkillId } from './types';
import { weeklyHooks, actionSecs, chance, completeGoal, gainMoodlet, gainSkill, money, pick, type GameEvent, type Tone } from './economy';
import { MOODLETS, applyFx, effectiveMood, hasMoodlet, passTime, removeMoodlet } from './needs';
import { london, now, type LondonTime } from './time';
import { OWNING_ACTIONS } from './owning';
import { CAR_ACTIONS } from './cars';
import { TIER3_ACTIONS, homeComfort } from './tier3';
import { EMERGENCY_CREDIT, UC_SEARCHES, hasPower, ucAward, ucFns } from './events';
import { venueOf, type Building, type CityDef, type PriceCategory, type VenueKind } from './city';
import { RESPONSIBLE_COPY, ROULETTE_COLOUR_STAKE, ROULETTE_GREEN_STAKE, SLOTS_STAKE, gamblingBlock, isSelfExcluded, recordBet, selfExclude, spinRoulette, spinSlots } from './casino';
import { policyPriceMult } from './mayor';
import { ACTIVE_CITY } from './cities';
import { PET_ACTIONS } from './pets';
import { makeScratchcard, quizPrize } from './quickGames';

export interface ActionCtx {
  raining: boolean;
  /** NPC regulars about (for rounds) */
  regulars: number;
  t: LondonTime;
  /** city the action happens in (prices like the pint); defaults to the active city */
  city?: CityDef;
  /** result of a quick minigame the player just played (pub quiz / scratchcard; see quickGames.ts) */
  quick?: { quizCorrect?: number; quizTotal?: number; scratchPrize?: number };
}

type Fx = Partial<Record<NeedId | 'mood', number>>;

export interface ActionDef {
  id: string;
  /** venue template(s) this action belongs to — any building of that venue, any city */
  venue: VenueKind | VenueKind[];
  /** optional restriction to specific building ids (one-off jokes, e.g. a particular doorbell) */
  buildings?: string[];
  emoji: string;
  label: string;
  note: string;
  mins: number;
  cost?: number;
  /** label for the price column when it isn't paid in cash (e.g. meter credit) */
  price?: string;
  costFn?: (s: SaveState, c: ActionCtx) => number;
  fx?: Fx;
  skill?: [SkillId, number];
  moodlet?: string;
  /** real minutes before you can do it again */
  cooldown?: number;
  /** London opening hours [from, to); wraps past midnight if from > to */
  hours?: [number, number];
  /** still available when the building itself is shut (online, a board in the window…) */
  anytime?: boolean;
  outdoors?: boolean;
  gig?: [number, number];
  goal?: GoalId;
  gossip?: string;
  lines: string[];
  progress?: string[];
  req?: (s: SaveState, c: ActionCtx) => string | null;
  hidden?: (s: SaveState, c: ActionCtx) => boolean;
  /** custom outcome; return text to replace the stock line */
  run?: (s: SaveState, c: ActionCtx, out: GameEvent[], r: RunInfo) => string | void;
  /** skip the generic need decay for `mins` (the action handles time itself) */
  noPass?: boolean;
}
export interface RunInfo {
  tone: Tone;
  refund: boolean;
  extraPay: number;
  /** gambling returns: money back, but not "earnings" for stats/UC/dailies */
  notEarned?: boolean;
}

const A = (d: ActionDef) => d;
const openNow = (h: [number, number] | undefined, t: LondonTime) => {
  if (!h) return true;
  const [a, b] = h;
  return a < b ? t.hh >= a && t.hh < b : t.hh >= a || t.hh < b;
};
const hh = (n: number) => `${String(n % 24).padStart(2, '0')}:00`;

/** Buildings that shut as a whole (every action inside, unless it's marked `anytime`). */
export const PLACE_HOURS: Partial<Record<VenueKind, { hours: [number, number]; days: number[]; label: string }>> = {
  jobcentre: { hours: [9, 17], days: [0, 1, 2, 3, 4], label: 'Mon–Fri, 9am–5pm' },
  gallery: { hours: [10, 17], days: [0, 1, 2, 3, 4, 5, 6], label: 'Daily, 10am–5pm' },
};
/** Accepts a building id or a venue kind. */
export function placeOpen(placeId: string, t: LondonTime, city: CityDef = ACTIVE_CITY) {
  const b = city.places.find((x) => x.id === placeId);
  const ph = PLACE_HOURS[b ? venueOf(b) : (placeId as VenueKind)];
  return !ph || (ph.days.includes(t.dayIdx) && openNow(ph.hours, t));
}
const member = (s: SaveState) => s.owned.items.includes('gym');
const bumpToday = (s: SaveState, key: string) => {
  const k = `${key}:${london().dateKey}`;
  s.flags[k] = Number(s.flags[k] ?? 0) + 1;
  return s.flags[k] as number;
};

const QUIZ_TEAMS = ['Quiz Akabusi', 'Les Quizerables', 'Universally Challenged', 'Agatha Quiztie', 'Tequila Mockingbird', 'Quiztopher Columbus', 'The Usual Suspects (Big Tel & Co)', 'Smarty Pints', 'Norfolk & Chance', 'E=MC Hammer'];
const HORSES = [
  { name: 'Clive’s Revenge', odds: 8 },
  { name: 'Rain Delayed', odds: 3 },
  { name: 'Signal Failure', odds: 12 },
  { name: 'Mind The Gap', odds: 5 },
  { name: 'Two Wings And Chips', odds: 2 },
  { name: 'Nigel’s Deposit', odds: 20 },
  { name: 'Lovely Weather', odds: 6 },
];
const HEADLINES = ['“LOCAL MAN SEES SUN, CALLS 999”', '“PECKWELL PIGEON NOW RUNNING FOR COUNCIL”', '“HOUSE PRICES UP 4%. YOUR HOUSE: STILL NONE”', '“RAIN EXPECTED. EXPERTS: ‘YEAH, OBVIOUSLY’”', '“436 BUS SPOTTED ON TIME, WITNESSES IN SHOCK”', '“SAUSAGE ROLL SHORTAGE ‘NOT A CRISIS’ SAYS NO ONE”'];
const HEADLINES_BY_CITY: Record<string, string[]> = {
  middlesbrough: ['“TRANSPORTER STILL CLOSED”. Sub: “Everyone shocked, nobody surprised.”', '“PARMO RANKED BRITAIN’S BEST”. Boro nods. Obviously.', '“36 BUS SPOTTED ON TIME, WITNESSES IN SHOCK”', '“SEAGULL STEALS CHIPS, TOWN IN MOURNING”'],
  hartlepool: ['“SEA FRET EXPECTED. EXPERTS: ‘IT’S HARTLEPOOL’”', '“ENGINEERING WORKS AGAIN, TOWN NODS”', '“GULL STEALS CHIPS, MARINA IN MOURNING”', '“NUMBER 1 BUS SEEN ON TIME, WITNESSES IN SHOCK”', '“LEMON TOP NAMED SIXTH FOOD GROUP”'],
  sunderland: ['“SEA FRET EXPECTED. EXPERTS: ‘IT’S SUNDERLAND’”', '“ENGINEERING WORKS AGAIN, TOWN NODS”', '“GULL STEALS CHIPS, ROKER IN MOURNING”', '“E1 BUS SEEN ON TIME, WITNESSES IN SHOCK”', '“SAVELOY DIP NAMED SIXTH FOOD GROUP”'],
  manchester: ['“RAIN EXPECTED. EXPERTS: ‘IT’S MANCHESTER’”', '“TRAM DELAYED BY ‘OPERATIONAL REASONS’, CITY NODS”', '“RED AND BLUE FANS AGREE ON ONE THING: THE WEATHER”', '“142 BUS SEEN EMPTY, SCIENTISTS BAFFLED”', '“RICE AND THREE NAMED FIFTH FOOD GROUP”'],
};

function rouletteRun(s: SaveState, bet: 'red' | 'black' | 'green', out: GameEvent[], r: RunInfo): string {
  const stake = bet === 'green' ? ROULETTE_GREEN_STAKE : ROULETTE_COLOUR_STAKE;
  const res = spinRoulette(bet);
  r.extraPay = res.payout;
  r.notEarned = true;
  const ball = res.colour === 'green' ? '🟢 0' : res.colour === 'red' ? `🔴 ${res.pocket}` : `⚫ ${res.pocket}`;
  const tail = recordBet(s, stake, res.payout);
  if (res.payout > 0) {
    r.tone = 'good';
    gainMoodlet(s, 'winner', out);
    if (bet === 'green') out.push({ type: 'gossip', key: 'casino_win' });
    return `${ball} — ${bet} comes in! ${money(res.payout)} back. The wheel, briefly, is your friend. It is not your friend.` + tail;
  }
  r.tone = 'bad';
  return res.colour === 'green'
    ? `${ball} — green zero. Red and black both lose; the house collects with a straight face.` + tail
    : `${ball} — ${res.colour}. Not your colour. The ball has no memory and no mercy.` + tail;
}

export const ACTIONS: ActionDef[] = [
  // ------------------------------------------------------------ Crumbs & Co. (bakery)
  A({ id: 'sroll', venue: 'bakery', emoji: '🥐', label: 'Sausage roll', note: 'Flaky. Iconic. Gets everywhere.', mins: 10, cost: 1.35, fx: { hunger: 28, mood: 3 }, moodlet: 'had_crumbs', goal: 'sausage', gossip: 'sausage', progress: ['Joining the queue…', '“Next please!”', 'Pastry incoming…'], lines: ['You ate it on the walk out. Pastry on your coat until Thursday.', '“Warm one, love?” It is perfect. You are perfect.', 'Gone in four bites. You considered a second. You are only human.'], run: (s) => { s.stats.sausageRolls++; } }),
  A({ id: 'vroll', venue: 'bakery', emoji: '🌱', label: 'Vegan sausage roll', note: 'Smugness included free. If they have any.', mins: 10, cost: 1.45, fx: { hunger: 26, mood: 4 }, goal: 'sausage', lines: ['Honestly? Better than the real one. You will be telling people this.'], run: (s, _c, out, r) => { if (chance(0.3)) { r.refund = true; r.tone = 'bad'; return '“We’re out of the vegan ones. We’re always out of the vegan ones.” No charge, no roll.'; } s.stats.sausageRolls++; gainMoodlet(s, 'smug', out); } }),
  A({ id: 'steak', venue: 'bakery', emoji: '🥩', label: 'Steak bake', note: 'Lava-hot for 45 minutes.', mins: 12, cost: 2.15, fx: { hunger: 38, mood: 2, warmth: 6 }, goal: 'sausage', lines: ['You waited for it to cool. Wisdom.', 'Proper filling. You won’t need lunch. (You will have lunch.)'], run: (s, _c, out, r) => { if (chance(0.35)) { gainMoodlet(s, 'burnt_gob', out); r.tone = 'bad'; return 'You bit straight in. The filling was the temperature of the sun. As warned.'; } } }),
  A({ id: 'coffee', venue: 'bakery', emoji: '☕', label: 'Filter coffee', note: 'Tastes like a warm Tuesday.', mins: 8, cost: 1.6, fx: { energy: 14, warmth: 8 }, lines: ['Hot, brown, adequate. Like Britain.', 'You burnt your tongue. You’ll do it again tomorrow.'] }),
  A({ id: 'donut', venue: 'bakery', emoji: '🍩', label: 'Iced ring doughnut', note: 'Pink icing, sprinkles, regret.', mins: 6, cost: 1.1, fx: { hunger: 10, mood: 7, energy: 4 }, goal: 'sausage', lines: ['Sprinkles on your chin for the rest of the day. Nobody tells you.'] }),
  A({ id: 'warmones', venue: 'bakery', emoji: '🙏', label: 'Ask if there’s any warm ones', note: 'Free. Bold. Very British.', mins: 4, cooldown: 60, lines: ['“They’re ALL warm, love. It’s a bakery.” Fair.', '“Give it five minutes.” You do not have five minutes.'], run: (s, _c, out, r) => { if (chance(0.25)) { applyFx(s, { hunger: 20 }); gainMoodlet(s, 'had_crumbs', out); r.tone = 'good'; return 'She slides a free warm one across the counter. “Don’t tell anyone.” You will tell everyone.'; } } }),
  A({ id: 'rush', venue: 'bakery', emoji: '🧹', label: 'Help with the 8am rush', note: 'Cash in hand. Mornings only.', mins: 90, gig: [9, 14], hours: [6, 11], cooldown: 120, fx: { energy: -12, social: 10 }, skill: ['graft', 0.2], lines: ['You handed out 214 sausage rolls. You can hear them when you close your eyes.', 'A man tried to pay with a Scottish tenner. You coped.'] }),

  // ------------------------------------------------------------ Kwik Mart (corner shop)
  A({ id: 'mealdeal', venue: 'cornershop', emoji: '🥪', label: 'Meal deal', note: 'Sandwich, crisps, drink. Peak British engineering.', mins: 15, cost: 3.5, fx: { hunger: 36, mood: 5 }, lines: ['Chicken & bacon, prawn cocktail crisps, a Ribena-ish. Correct.', 'You agonised over the drink for four minutes. Classic.'] }),
  A({ id: 'energydrink', venue: 'cornershop', emoji: '⚡', label: 'Energy drink (500ml)', note: 'Your heart will remember this.', mins: 4, cost: 1.49, fx: { energy: 30, mood: -2 }, moodlet: 'wired', lines: ['You can hear colours now.', 'Tastes like a melted Haribo. Works though.'] }),
  A({ id: 'teabags', venue: 'cornershop', emoji: '🫖', label: 'Teabags (80)', note: '+20 cuppas at home. Basic human right.', mins: 4, cost: 2.2, lines: ['Stocked up. Crisis averted.'], run: (s) => { s.inv.teabags += 20; } }),
  A({ id: 'crisps', venue: 'cornershop', emoji: '🥔', label: 'Prawn cocktail crisps', note: 'Correct flavour. Fight me.', mins: 4, cost: 0.9, fx: { hunger: 8, mood: 3 }, lines: ['Pink dust on your fingers. Worth it.'] }),
  A({ id: 'brolly', venue: 'cornershop', emoji: '☂️', label: 'Umbrella', note: 'Keeps you dry. Lost within 3 days. It’s the law.', mins: 4, cost: 8, hidden: (s) => s.umbrellaUntil > s.life, lines: ['Brolly acquired. Rain-proof for about 3 days, until you leave it on a bus.'], run: (s) => { s.umbrellaUntil = s.life + 3 * 1440; removeMoodlet(s, 'soaked'); } }),
  A({ id: 'scratch', venue: 'cornershop', emoji: '🎟️', label: 'Scratchcard (£2)', note: 'Match 3 prize panels. Pays back ~72p in the £1 over time — top prize £100, usually a fish. Counts towards the £20/day betting cap.', mins: 4, cost: 2, cooldown: 5, req: (s) => gamblingBlock(s, 2), lines: [''], run: (s, c, _o, r) => { const win = c.quick?.scratchPrize ?? makeScratchcard().prize; r.extraPay = win; r.notEarned = true; r.tone = win > 2 ? 'good' : win ? 'info' : 'bad'; const tail = recordBet(s, 2, win); return (win > 2 ? `Three matching panels — you won ${money(win)}! Don’t spend it all at once.` : win ? `You won ${money(win)} back. The card calls this a win. The card is cheeky.` : 'Nothing. Two matching symbols and then a picture of a fish. Shocking.') + tail; } }),
  A({ id: 'oystertop', venue: ['cornershop', 'tube', 'tramstop'], emoji: '💳', label: 'Travel card top-up £10', note: 'For buses and trains.', mins: 4, cost: 10, lines: ['Topped up. The machine took your card, thought about it, and gave it back.'], run: (s) => { s.oyster = Math.round((s.oyster + 10) * 100) / 100; } }),
  A({ id: 'meter10', venue: 'cornershop', emoji: '🔌', label: 'Top up the electric key (£10)', note: 'Pays back emergency credit first.', mins: 4, cost: 10, hidden: (s) => s.home === 'sofa', lines: ['The PayPoint-ish machine beeped, thought about it, and printed a receipt the length of your arm. Topped up.'], run: (s) => { s.meter = Math.round((s.meter + 10) * 100) / 100; } }),
  A({ id: 'meter20', venue: 'cornershop', emoji: '🔋', label: 'Top up the electric key (£20)', note: 'For the heating-on lifestyle.', mins: 4, cost: 20, hidden: (s) => s.home === 'sofa', lines: ['£20 on the key. You feel like an oligarch.'], run: (s) => { s.meter = Math.round((s.meter + 20) * 100) / 100; } }),
  A({ id: 'shopnatter', venue: 'cornershop', emoji: '🗞️', label: 'Chat to the shopkeeper about the weather', note: 'Free. Twenty minutes. Nothing resolved.', mins: 20, cooldown: 30, fx: { social: 16, mood: 3 }, moodlet: 'natter', lines: ['“Nippy out.” “It is nippy.” “Proper nippy.” A profound exchange.', 'You learned about his cousin’s van, his knee, and a shortcut to Croydon you will never use.'] }),

  // ------------------------------------------------------------ Prêt-à-Pricey (café)
  A({ id: 'flatwhite', venue: 'cafe', emoji: '☕', label: 'Oat flat white', note: 'Microfoam. Macro-price.', mins: 10, cost: 3.95, fx: { energy: 26, mood: 4, warmth: 6 }, lines: ['They wrote “Jhon” on it. You are not John.', 'It has a leaf on it. You photographed the leaf.'] }),
  A({ id: 'avo', venue: 'cafe', emoji: '🥑', label: 'Smashed avo on sourdough', note: 'Why you can’t afford a house, apparently.', mins: 20, cost: 6.95, fx: { hunger: 30, mood: 10 }, lines: ['Delicious. A newspaper columnist somewhere felt a disturbance.'] }),
  A({ id: 'crayfish', venue: 'cafe', emoji: '🌯', label: 'Crayfish & rocket wrap', note: 'Nobody has ever wanted this.', mins: 15, cost: 5.25, fx: { hunger: 26, mood: 2 }, lines: ['You bought it anyway. Mostly rocket.'] }),
  A({ id: 'cookie', venue: 'cafe', emoji: '🍪', label: 'Dark choc cookie', note: 'Size of a dinner plate.', mins: 6, cost: 2.4, fx: { hunger: 10, mood: 9 }, lines: ['Still warm. Briefly, life is good.'] }),
  A({ id: 'laptop', venue: 'cafe', emoji: '💻', label: 'Nurse one coffee for three hours', note: 'Wi-Fi, warmth, the judgement of staff.', mins: 180, cost: 3.95, cooldown: 90, fx: { energy: 10, warmth: 20 }, skill: ['brains', 0.3], moodlet: 'digital_nomad', lines: ['You typed “the” in a document, then checked your phone 140 times.', 'You updated your LinkedIn headline to “Visionary”. Bold.'] }),

  // ------------------------------------------------------------ PFC
  A({ id: 'wings', venue: 'chicken', emoji: '🍗', label: '2 wings & chips', note: 'Greatest value in the UK.', mins: 12, cost: 2.99, fx: { hunger: 40, mood: 4, energy: -2 }, lines: ['A national treasure. Should be on the £5 note.', 'Extra hot sauce. You were not consulted.'], run: (s, c, out) => { if (c.t.hh >= 22 || c.t.hh < 4) { gainMoodlet(s, 'hit_different', out); return 'Late-night PFC. It hits different. Spiritual, almost.'; } } }),
  A({ id: 'boxmeal', venue: 'chicken', emoji: '🍔', label: 'Box meal (+ can)', note: 'Burger, wings, chips, a Tango-ish.', mins: 15, cost: 5.5, fx: { hunger: 60, mood: 7, energy: -4 }, lines: ['You are now 60% chips. Happy though.'] }),
  A({ id: 'gravy', venue: 'chicken', emoji: '🍟', label: 'Chips & gravy', note: 'Northern visitors approve.', mins: 10, cost: 2.2, fx: { hunger: 22, mood: 5, warmth: 6 }, lines: ['Warm hands, warm heart, gravy on your sleeve.'] }),

  // ------------------------------------------------------------ The Leaky Brolly (pub)
  A({ id: 'pint', venue: 'pub', emoji: '🍺', label: 'Pint of lager', note: 'Local prices. Nobody knows why.', mins: 30, cost: 4.5, fx: { mood: 16, social: 10, energy: -6 }, goal: 'pint', progress: ['Catching the barmaid’s eye…', 'Pouring…', 'Finding somewhere to stand…'], lines: ['Cold, fizzy, slightly overpriced. Perfect.', 'A regular nodded at you from across the bar. You’re in.'], run: (s, _c, out) => { s.stats.pints++; const n = bumpToday(s, 'pints'); if (chance(0.3)) gainMoodlet(s, 'tipsy', out); if (n >= 3) { gainMoodlet(s, 'hungover', out); return 'Pint number three. Your future self has lodged a formal complaint.'; } } }),
  A({ id: 'round', venue: 'pub', emoji: '🍻', label: 'Get a round in', note: 'For you and the regulars. Legend behaviour.', mins: 45, costFn: (_s, c) => Math.round((c.city ?? ACTIVE_CITY).economy.pint * (Math.max(2, Math.min(5, c.regulars)) + 1) * 100) / 100, cooldown: 30, fx: { social: 35, mood: 12, energy: -6 }, moodlet: 'generous', gossip: 'round', goal: 'pint', lines: ['“Cheers!” x5. Your name is now spoken with respect at the Brolly.', 'You carried six pints in a triangle formation. Not one drop spilled. Mostly.'], run: (s, _c, out) => { s.stats.pints++; if (chance(0.35)) { applyFx(s, { mood: 8 }); gainMoodlet(s, 'tipsy', out); return 'You got a round in. Then Big Tel got the next one in. Then it was 11pm somehow.'; } } }),
  A({ id: 'quiz', venue: 'pub', emoji: '🧠', label: 'Pub quiz (£2 entry)', note: 'Answer 5 questions (one “ask the team” lifeline). 4+ wins: Tuesdays £50, other nights £20. Exactly 3 pays £5.', mins: 120, cost: 2, hours: [18, 24], cooldown: 120, fx: { social: 20 }, skill: ['brains', 0.2], progress: ['Picking a team name…', 'Round 1: General Knowledge…', 'Picture round (who IS that?)…', 'Arguing about the capital of Australia…', 'Marking…'], lines: [''], run: (s, c, out, r) => { const tue = c.t.dayIdx === 1; const team = pick(QUIZ_TEAMS); s.flags.quizPlays = Number(s.flags.quizPlays ?? 0) + 1; const settle = (correct: number, total: number) => { const { prize, won } = quizPrize(correct, total, tue); if (won) { r.extraPay = prize; r.tone = 'good'; s.stats.quizWins++; gainMoodlet(s, 'quiz_champs', out); completeGoal(s, 'quiz', out); out.push({ type: 'gossip', key: 'quiz_win' }); return `${correct}/${total} — your team, "${team}", WON the night (the capital of Australia is Canberra, Kev). Prize: ${money(prize)}, paid in cash because the card machine’s down.`; } if (prize) { r.extraPay = prize; return `${correct}/${total} for "${team}". Not the win, but ${money(prize)} back covers the entry and a packet of Scampi Fries. The music round. You KNEW the music round.`; } r.tone = 'bad'; gainMoodlet(s, 'quiz_shame', out); out.push({ type: 'gossip', key: 'quiz_lose' }); return `${correct}/${total}. Fourth out of five for "${team}", beaten by "${pick(QUIZ_TEAMS.filter((x) => x !== team))}". You knew one answer. You said nothing. Why did you say nothing.`; }; if (c.quick?.quizCorrect != null) return settle(c.quick.quizCorrect, c.quick.quizTotal ?? 5); const p = Math.min(0.75, 0.22 + s.skills.brains * 0.05 + (s.social > 60 ? 0.05 : 0)); return settle(chance(p) ? 4 : chance(0.4) ? 3 : 2, 5); } }),
  A({ id: 'quizmachine', venue: 'pub', emoji: '🎰', label: 'Quiz machine (£1)', note: 'The quiz is 6pm-midnight. The machine never sleeps.', mins: 10, cost: 1, cooldown: 5, hidden: (_s, c) => c.t.hh >= 18, lines: [''], run: (s, _c, _o, r) => { if (chance(0.2 + s.skills.brains * 0.03)) { r.extraPay = 5; r.tone = 'good'; return 'You knew the year of the Battle of Hastings (1066, the only date anyone knows). Won £5.'; } r.tone = 'bad'; return 'Question: “Who won the 1987 Eurovision?” Nobody knows. The machine knows. The machine always knows.'; } }),
  A({ id: 'pool', venue: 'pub', emoji: '🎱', label: 'Game of pool', note: '£1 on the table.', mins: 20, cost: 1, fx: { social: 8, mood: 4 }, lines: [''], run: (s, _c, _o, r) => { if (chance(0.4 + s.skills.fitness * 0.02 + s.skills.charm * 0.02)) { r.tone = 'good'; return 'You potted the black off three cushions. Nobody saw. You will describe it for years.'; } r.tone = 'bad'; return 'You lost to a 70-year-old called Pat who didn’t take her coat off.'; } }),
  A({ id: 'fire', venue: 'pub', emoji: '🔥', label: 'Dry off by the fire', note: 'With a lime & soda (50p). Nobody minds.', mins: 25, cost: 0.5, fx: { warmth: 40, mood: 4 }, moodlet: 'toasty', lines: ['Your coat steamed gently. Clive the dog joined you.', 'Toasty. You may never leave.'], run: (s) => { removeMoodlet(s, 'soaked'); } }),
  A({ id: 'roast', venue: 'pub', emoji: '🍖', label: 'Sunday roast', note: 'Yorkshire pudding the size of your head.', mins: 60, cost: 18.5, fx: { hunger: 70, mood: 20, warmth: 10 }, lines: [''], run: (s, c, out) => { if (c.t.dayIdx === 6) { s.flags.roastDay = c.t.dateKey; gainMoodlet(s, 'smug', out); return 'A proper Sunday roast, on a Sunday. Correct, and very British. Gravy everywhere.'; } return `A roast on a ${c.t.day === 'Mon' ? 'Monday' : 'weekday'}. Rebellious. The Yorkshires are slightly suspicious.`; } }),
  A({ id: 'clive', venue: 'pub', emoji: '🐕', label: 'Pat the pub dog', note: 'Free. A good boy.', mins: 5, cooldown: 20, fx: { mood: 6, social: 5 }, lines: ['He leant his whole weight on your leg. An honour.', 'He rolled over. Best part of your week.'] }),
  A({ id: 'justone', venue: 'pub', emoji: '🥴', label: '“Just the one”', note: 'It is never just the one.', mins: 150, cost: 13.5, cooldown: 120, fx: { mood: 26, social: 30, energy: -20, hunger: -6 }, moodlet: 'tipsy', gossip: 'justone', lines: ['It was not just the one. It was three and a packet of Scampi Fries.'], run: (s, _c, out) => { s.stats.pints += 3; gainMoodlet(s, 'hungover', out); } }),
  A({ id: 'glasses', venue: 'pub', emoji: '🧽', label: 'Collect glasses (cash in hand)', note: 'Noon till close.', mins: 90, gig: [10, 16], hours: [12, 24], cooldown: 60, fx: { energy: -10, social: 6 }, skill: ['graft', 0.15], lines: ['You found a fiver, a set of keys and someone’s dignity under table 6.', 'Twelve “cheers love”s and a tip in coins. Lovely.'] }),

  // ------------------------------------------------------------ Peckwell Library
  A({ id: 'wifi', venue: 'library', emoji: '📶', label: 'Free Wi-Fi job search', note: 'Counts as a job search for the Jobcentre.', mins: 30, hours: [9, 20], cooldown: 10, skill: ['brains', 0.1], lines: ['You applied for 3 jobs. One wants 5 years’ experience for an entry-level role. Classic.', 'You found a job ad for “Chief Happiness Officer”. You closed the tab.'], run: (s) => { s.uc.searches++; } }),
  A({ id: 'wifisteps', venue: 'library', emoji: '🪜', label: 'Leech the Wi-Fi from the steps', note: 'Library’s shut. The Wi-Fi isn’t.', mins: 30, outdoors: true, cooldown: 10, hidden: (_s, c) => openNow([9, 20], c.t), lines: ['One bar of signal if you hold your phone above your head. You did 2 job searches like the Statue of Liberty.'], run: (s) => { s.uc.searches++; } }),
  A({ id: 'read', venue: 'library', emoji: '📚', label: 'Read a book', note: 'Free. Quiet. Warm.', mins: 45, hours: [9, 20], fx: { mood: 5, warmth: 10 }, skill: ['brains', 0.3], lines: ['You read half a history of the Tudors. Henry VIII: what a guy.', 'You read a whole cookbook. You will make none of it.'] }),
  A({ id: 'warmspace', venue: 'library', emoji: '♨️', label: 'Warm Space: sit by the radiator', note: 'Free, warm, nobody asks questions.', mins: 40, hours: [9, 20], fx: { warmth: 35, social: 5 }, moodlet: 'toasty', lines: ['The radiator is on full. You are one with the radiator.', 'You and three pensioners shared a silent, warm understanding.'], run: (s) => { removeMoodlet(s, 'soaked'); } }),
  A({ id: 'course', venue: 'library', emoji: '🎓', label: 'Free course: “Excel for Absolute Beginners”', note: 'Once a day. Brains +1.', mins: 240, hours: [9, 20], cooldown: 24 * 60, fx: { energy: -10 }, skill: ['brains', 1], lines: ['You learned VLOOKUP. You are now dangerous.', 'You made a pie chart. Then another pie chart. Power.'] }),
  A({ id: 'cv', venue: 'library', emoji: '🖨️', label: 'Print your CV', note: '20p a page. Impresses work coaches.', mins: 10, cost: 0.2, hours: [9, 20], lines: ['The printer jammed. You fixed it. You are now the library’s IT department.'], run: (s) => { s.flags.cv = true; } }),
  A({ id: 'rhymetime', venue: 'library', emoji: '🎵', label: 'Volunteer at Rhyme Time', note: 'Unpaid. Paid in toddler hugs and a biscuit.', mins: 60, hours: [9, 17], cooldown: 120, fx: { social: 20, mood: 8 }, skill: ['charm', 0.3], lines: ['You sang “Wind the Bobbin Up” eleven times. You will hear it in your sleep.'] }),

  // ------------------------------------------------------------ Spin City Launderette
  A({ id: 'wash', venue: 'launderette', emoji: '🧺', label: 'Service wash', note: 'Clean everything. Lose one sock.', mins: 60, cost: 4.5, fx: { hygiene: 40, mood: 4 }, moodlet: 'fresh_laundry', gossip: 'laundry', lines: ['Clean clothes! One sock is missing. It always will be.', 'Machine 4 works. Nobody knew machine 4 worked. You are a pioneer.'] }),
  A({ id: 'dryers', venue: 'launderette', emoji: '🌀', label: 'Stand next to the tumble dryers', note: 'Free central heating.', mins: 15, fx: { warmth: 28 }, lines: ['Warm, slightly linty, totally free.'], run: (s) => { removeMoodlet(s, 'soaked'); } }),
  A({ id: 'watchmachines', venue: 'launderette', emoji: '👀', label: 'Watch the machines go round', note: 'Better than telly.', mins: 20, fx: { mood: 6, energy: 4 }, lines: ['Hypnotic. You saw a red sock go into a white wash. You said nothing.'] }),
  A({ id: 'towels', venue: 'launderette', emoji: '🧻', label: 'Help the towel man fold', note: 'He has been folding since 2011.', mins: 60, gig: [6, 9], cooldown: 60, fx: { social: 10 }, lines: ['He told you his name is Ray. Ray has never said his name before. Huge moment.'] }),

  // ------------------------------------------------------------ The park: pond, bandstand, allotments
  A({ id: 'ducks', venue: 'pond', emoji: '🦆', label: 'Feed the ducks (peas, not bread)', note: 'The sign is very clear about bread.', mins: 15, cost: 0.4, outdoors: true, fx: { mood: 8, social: 3 }, goal: 'ducks', gossip: 'ducks', lines: [''], run: (s, _c, out, r) => { s.stats.ducksFed++; if (chance(0.13)) { gainMoodlet(s, 'swanned', out); r.tone = 'bad'; out.push({ type: 'gossip', key: 'swanned' }); return 'A swan has entered the chat. It chased you round the pond twice. The ducks ate your peas while you were busy.'; } gainMoodlet(s, 'duck_whisperer', out); return pick(['The ducks went absolutely feral for the peas. A moorhen gave you a nod.', 'A duck called Gerald (you named him) ate from your hand. Spiritual.', 'You fed the ducks. A toddler watched you with deep respect.']); } }),
  A({ id: 'bench', venue: 'pond', emoji: '🪑', label: 'Sit on a bench and watch the world', note: 'Free. Sometimes a pigeon joins.', mins: 30, outdoors: true, fx: { mood: 6, energy: 5 }, lines: ['A dog stole a whole baguette. Best thing you’ve seen all week.', 'You watched a man try to fold a map for 20 minutes.'], run: (s, _c, out) => { if (chance(0.25)) { gainMoodlet(s, 'pigeon_pal', out); return 'A one-footed pigeon sat next to you. You are friends now. You call him Steve.'; } } }),
  A({ id: 'trolley', venue: 'pond', emoji: '🛒', label: 'Fish the trolley out of the pond', note: 'Council bounty: £5. It’ll be back by Friday.', mins: 40, gig: [5, 5], outdoors: true, cooldown: 180, fx: { hygiene: -15, mood: 4 }, skill: ['fitness', 0.2], gossip: 'trolley', lines: ['You got the trolley out. A duck was living in it. You put the duck back.'] }),
  A({ id: 'busk', venue: 'bandstand', emoji: '🎸', label: 'Busk with Tez', note: 'Pay depends on your Charm.', mins: 60, outdoors: true, cooldown: 45, fx: { social: 10, energy: -6 }, skill: ['charm', 0.2], gossip: 'busk', lines: [''], run: (s, _c, _o, r) => { const pay = Math.round((2 + Math.random() * 6 + s.skills.charm * 1.2) * 100) / 100; r.extraPay = pay; return `You and Tez did “Wonderwall” three times. ${money(pay)} in the hat, plus a button and a Polo mint.`; } }),
  A({ id: 'fiveaside', venue: 'bandstand', emoji: '⚽', label: 'Five-a-side on the grass', note: 'Jumpers for goalposts.', mins: 60, outdoors: true, fx: { social: 20, energy: -18, hygiene: -15, mood: 8 }, skill: ['fitness', 0.4], gossip: 'five', lines: ['You scored a worldie. Then pulled a hamstring celebrating.', 'Lost 7-3. Blamed the pitch. The pitch is a park.'] }),
  A({ id: 'jog', venue: 'bandstand', emoji: '🏃', label: 'Couch-to-5K (couch-to-500m)', note: 'Free. Sweaty.', mins: 30, outdoors: true, fx: { energy: -12, hygiene: -10 }, skill: ['fitness', 0.3], moodlet: 'endorphins', lines: ['You ran one lap of the pond, then walked “to cool down” for 25 minutes.'] }),
  A({ id: 'nan', venue: 'allotments', emoji: '👵', label: 'Help Nan with her marrows', note: 'Paid in vegetables and gossip.', mins: 60, outdoors: true, cooldown: 120, fx: { hunger: 15, social: 18, energy: -8 }, skill: ['charm', 0.1], gossip: 'nan', lines: ['Nan gave you a marrow the size of a baby and the full history of the 1987 allotment feud.', 'Nan says you’re “a good one”. Highest honour in Peckwell.'], run: (s) => { s.flags.nanHelps = Number(s.flags.nanHelps ?? 0) + 1; if (s.flags.nanHelps === 2 && !s.owned.allotment) return 'Nan leans in: “Maureen’s giving up her plot. Her knees. I could have a word with the committee…” (Ask about a plot.)'; } }),
  A({ id: 'admireveg', venue: 'allotments', emoji: '🥕', label: 'Admire the vegetables', note: 'Free.', mins: 10, outdoors: true, fx: { mood: 4 }, lines: ['A man with a flask explained his compost system for nine minutes. You nodded throughout.'] }),
  A({ id: 'show', venue: 'allotments', emoji: '🏵️', label: 'Enter the Saturday allotment show', note: 'Saturdays only. Nan judges. Marrows fear her.', mins: 60, outdoors: true, cooldown: 24 * 60, hidden: (_s, c) => c.t.dayIdx !== 5, fx: { social: 18, mood: 8 }, skill: ['charm', 0.2], gossip: 'nan', lines: [''], run: (s, c, out, r) => { s.flags.showDay = c.t.dateKey; if (chance(0.35)) { r.extraPay = 15; r.tone = 'good'; gainMoodlet(s, 'smug', out); return '🏵️ FIRST PRIZE for your marrow (borrowed from Nan, but she’s keeping quiet). £15 and a rosette you will wear to the pub.'; } return 'Doris won again. Her marrow has its own agent now. You got a “highly commended” and a slice of cake, which is honestly the better prize.'; } }),

  // ------------------------------------------------------------ PureGrind 24/7 (gym)
  A({ id: 'workout', venue: 'gym', emoji: '🏋️', label: 'Workout', note: 'Day pass £6 (free for members).', mins: 45, costFn: (s) => (member(s) ? 0 : 6), fx: { energy: -16, hygiene: -18, mood: 6 }, skill: ['fitness', 0.5], moodlet: 'endorphins', lines: ['Leg day. You will walk like a cowboy until Thursday.', 'You did one pull-up. Technically half. You’re counting it.'] }),
  A({ id: 'gymshower', venue: 'gym', emoji: '🚿', label: 'Use the showers', note: '£2 (free for members). Hot water guaranteed-ish.', mins: 15, costFn: (s) => (member(s) ? 0 : 2), fx: { hygiene: 45, warmth: 12 }, lines: ['Hot, powerful, and nobody’s hair in the drain. A good day.'] }),
  A({ id: 'selfie', venue: 'gym', emoji: '📸', label: 'Mirror selfie', note: 'Free. Essential.', mins: 5, cooldown: 30, fx: { social: 6 }, moodlet: 'smug', gossip: 'gym', lines: ['Posted. 3 likes. One from your mum.'] }),
  A({ id: 'sauna', venue: 'gym', emoji: '🧖', label: 'Sauna', note: '£3. The warmest you’ll be all winter.', mins: 20, cost: 3, fx: { warmth: 45, hygiene: 5 }, moodlet: 'toasty', lines: ['A man in the sauna told you about his divorce. Very warm, emotionally and literally.'], run: (s) => { removeMoodlet(s, 'soaked'); } }),
  A({ id: 'joingym', venue: 'gym', emoji: '💳', label: 'Join (£20 a week, cancel any time*)', note: '*Cancel by fax, in person, during a full moon.', mins: 10, cost: 20, hidden: member, lines: ['You’re a member! Free workouts and showers. Billed every Monday. You’ll definitely use it.'], run: (s) => { s.owned.items.push('gym'); } }),
  A({ id: 'cancelgym', venue: 'gym', emoji: '✂️', label: 'Try to cancel your membership', note: 'Good luck.', mins: 30, hidden: (s) => !member(s), lines: [''], run: (s, _c, _o, r) => { if (chance(0.5)) { s.owned.items = s.owned.items.filter((x) => x !== 'gym'); return 'After 30 minutes and two forms, it is done. You feel lighter. Not from exercise.'; } r.tone = 'bad'; return '“You need to cancel in writing, with 30 days’ notice, on a Tuesday.” Still a member.'; } }),

  // ------------------------------------------------------------ LadBroke Bookmakers
  A({ id: 'horse', venue: 'bookies', emoji: '🐎', label: '£2 on a horse', note: 'The 3:40 at Kempton-ish.', mins: 10, cost: 2, cooldown: 5, req: (s) => gamblingBlock(s, 2), progress: ['They’re under starter’s orders…', 'And they’re off!', 'Coming round the final bend…'], lines: [''], run: (s, _c, out, r) => { const h = pick(HORSES); r.notEarned = true; if (chance((1 / (h.odds + 1)) * 0.85)) { const win = 2 * (h.odds + 1); r.extraPay = win; r.tone = 'good'; gainMoodlet(s, 'winner', out); out.push({ type: 'gossip', key: 'bookies_win' }); return `${h.name} (${h.odds}/1) WON! You collect ${money(win)}. You are now unbearable.` + recordBet(s, 2, win); } r.tone = 'bad'; return `${h.name} (${h.odds}/1) came ${pick(['fourth', 'last', 'second, by a nostril', 'in eventually, after the others went home'])}. The house always wins.` + recordBet(s, 2, 0); } }),
  A({ id: 'acca', venue: 'bookies', emoji: '⚽', label: '£5 five-fold accumulator', note: 'Pays £80. Will not pay £80. Counts towards the £20/day betting cap.', mins: 20, cost: 5, cooldown: 30, req: (s) => gamblingBlock(s, 5), lines: [''], run: (s, _c, out, r) => { r.notEarned = true; if (chance(0.04)) { r.extraPay = 80; r.tone = 'good'; gainMoodlet(s, 'winner', out); out.push({ type: 'gossip', key: 'bookies_win' }); return 'ALL FIVE CAME IN. £80! You screamed. The man next to you did not look up.' + recordBet(s, 5, 80); } r.tone = 'bad'; const tail = recordBet(s, 5, 0); if (chance(0.6)) { gainMoodlet(s, 'last_leg', out); out.push({ type: 'gossip', key: 'bookies_lose' }); return 'Four came in. The fifth was the “banker”. Lost to a penalty in the 94th minute.' + tail; } return 'First leg lost in the 3rd minute. Quickest £5 you’ve ever spent.' + tail; } }),
  A({ id: 'dogs', venue: 'bookies', emoji: '🐕', label: 'Watch the virtual greyhounds', note: 'Free. Weirdly gripping.', mins: 15, fx: { mood: 2, social: 4 }, lines: ['None of the dogs are real. The emotion is.'] }),
  A({ id: 'tactics', venue: 'bookies', emoji: '🗣️', label: 'Talk tactics with the regulars', note: 'Free. Opinions guaranteed.', mins: 20, fx: { social: 14 }, skill: ['charm', 0.1], lines: ['A man in a flat cap explained the offside rule using salt and vinegar packets.'] }),

  // ------------------------------------------------------------ casino floor (arcade + bookies)
  // In-game money only, hard daily caps across ALL betting, cooldowns and a
  // self-exclusion lock — see casino.ts. Stakes are never price-modded.
  A({ id: 'slots', venue: ['arcade', 'bookies'], emoji: '🎰', label: 'Slots (£1 a spin)', note: 'Three 7️⃣ pays £25, any pair returns your £1. Pays back ~76p in the £1 over time — the house edge is the point. £20/day betting cap.', mins: 6, cost: SLOTS_STAKE, cooldown: 2, req: (s) => gamblingBlock(s, SLOTS_STAKE), progress: ['Reels spinning…', 'Cherry… lemon…', 'Nearly…'], lines: [''], run: (s, c, out, r) => { const res = spinSlots(); r.extraPay = res.payout; r.notEarned = true; const reels = res.reels.map((x) => x.emoji).join(' '); const tail = recordBet(s, SLOTS_STAKE, res.payout); if (res.kind === 'jackpot') { r.tone = 'good'; gainMoodlet(s, 'winner', out); out.push({ type: 'gossip', key: 'casino_win' }); return `${reels} — THREE SEVENS at ${(c.city ?? ACTIVE_CITY).divergence?.casinoName ?? 'the slots corner'}! ${money(res.payout)}. The machine plays a little fanfare. Pam applauds, once.` + tail; } if (res.kind === 'three') { r.tone = 'good'; gainMoodlet(s, 'winner', out); return `${reels} — three of a kind, ${money(res.payout)} back. Lovely. The machine remains richer than you overall.` + tail; } if (res.kind === 'pair') return `${reels} — a pair. Your £1 back. The machine calls this a win. It is not a win.` + tail; r.tone = 'bad'; return `${reels} — nothing. The reels settle like they never cared. (They didn’t.)` + tail; } }),
  A({ id: 'roulette-red', venue: ['arcade', 'bookies'], emoji: '🔴', label: 'Roulette-lite: £2 on red', note: 'Pays £4. 18 reds, 18 blacks, one green zero that ruins everyone’s day equally.', mins: 8, cost: ROULETTE_COLOUR_STAKE, cooldown: 2, req: (s) => gamblingBlock(s, ROULETTE_COLOUR_STAKE), progress: ['No more bets…', 'Ball rattling round…', 'Slowing… slowing…'], lines: [''], run: (s, _c, out, r) => rouletteRun(s, 'red', out, r) }),
  A({ id: 'roulette-black', venue: ['arcade', 'bookies'], emoji: '⚫', label: 'Roulette-lite: £2 on black', note: 'Pays £4. Same wheel, same zero, different superstition.', mins: 8, cost: ROULETTE_COLOUR_STAKE, cooldown: 2, req: (s) => gamblingBlock(s, ROULETTE_COLOUR_STAKE), progress: ['No more bets…', 'Ball rattling round…', 'Slowing… slowing…'], lines: [''], run: (s, _c, out, r) => rouletteRun(s, 'black', out, r) }),
  A({ id: 'roulette-green', venue: ['arcade', 'bookies'], emoji: '🟢', label: 'Roulette-lite: £1 on green zero', note: 'Pays £14. 1 pocket in 37. The mug’s bet, and the sign says so.', mins: 8, cost: ROULETTE_GREEN_STAKE, cooldown: 2, req: (s) => gamblingBlock(s, ROULETTE_GREEN_STAKE), progress: ['No more bets…', 'Ball rattling round…', 'Slowing… slowing…'], lines: [''], run: (s, _c, out, r) => rouletteRun(s, 'green', out, r) }),
  A({ id: 'casino-info', venue: ['arcade', 'bookies'], emoji: '🛑', label: 'Read the responsible-play sign', note: 'Free. Worth the minute.', mins: 4, cooldown: 60, lines: [RESPONSIBLE_COPY] }),
  A({ id: 'casino-lock', venue: ['arcade', 'bookies'], emoji: '🔒', label: 'Lock me out for 7 days', note: 'Free. Every bet in the game, locked. No undo — that’s the point.', mins: 4, hidden: (s) => isSelfExcluded(s), lines: [''], run: (s) => selfExclude(s) }),

  // ------------------------------------------------------------ Jobcentre Minus
  A({ id: 'ucclaim', venue: 'jobcentre', emoji: '📝', label: 'Start a Universal Credit-ish claim', anytime: true, note: `Online, any time. About £92/wk + help with rent. 55% taper on earnings over £100/wk. Weekly work coach appointments, ${UC_SEARCHES} job searches a week.`, mins: 60, hidden: (s) => s.uc.claiming, progress: ['Creating an account…', 'Verifying your identity (a photo of your passport, your face, and your soul)…', 'Answering “have you ever been a goat farmer?”…', 'Submitted!'], lines: [''], run: (s, _c, out) => { ucFns.claim(s); out.push({ type: 'phone', from: 'Universal Credit-ish journal', text: `Welcome to your journal. Your first work coach appointment is ${s.uc.appt} at Jobcentre Minus (any time between 9am and 5pm). Commitments: ${UC_SEARCHES} job searches a week (library Wi-Fi or the job board). Payments land on Mondays.`, tone: 'info', quiet: true }); return `Claim made. Your work coach is Sandra. First appointment: ${s.uc.appt}. Don’t miss it, or it’s a sanction.`; } }),
  A({ id: 'ucappt', venue: 'jobcentre', emoji: '🤝', label: 'Work coach appointment with Sandra', note: 'Today! Counts as a job search too.', mins: 30, hidden: (s, c) => !s.uc.claiming || s.uc.appt !== c.t.dateKey, fx: { social: 8 }, progress: ['“Take a seat.”', '“So… how’s the job search going?”', 'Sandra types for a very long time…'], lines: [''], run: (s) => { ucFns.attend(s); return pick(['Sandra asked if you’d “considered a career in logistics”. You have now. Next appointment: one week.', 'Sandra was lovely. She showed you a photo of her cat. You agreed to apply for three jobs. Next appointment: one week.', 'Sandra said your CV “has a lot of white space”. Fair. Next appointment: one week.']) + (s.flags.cv ? ' She liked that you printed your CV.' : ''); } }),
  A({ id: 'ucstatus', venue: 'jobcentre', emoji: '💷', label: 'Check your claim', anytime: true, note: 'Online. This week’s estimate.', mins: 4, hidden: (s) => !s.uc.claiming, lines: [''], run: (s) => { const a = ucAward(s); return `This week: £${a.base} standard${a.housing ? ` + £${a.housing} housing` : ''}${a.taper ? ` − £${a.taper.toFixed(2)} taper (you earned £${s.uc.weekEarned.toFixed(2)})` : ''}${a.sanction ? ` − £${a.sanction} sanction` : ''} = £${a.total.toFixed(2)}, paid Monday. Job searches: ${s.uc.searches}/${UC_SEARCHES}. Next appointment: ${s.uc.appt}.`; } }),
  A({ id: 'ucclose', venue: 'jobcentre', emoji: '🚪', label: 'Close your claim', anytime: true, note: 'Off you go.', mins: 10, hidden: (s) => !s.uc.claiming, lines: ['Sandra said “good luck, love”. She meant it.'], run: (s) => { ucFns.close(s); } }),
  A({ id: 'jobboard', venue: 'jobcentre', emoji: '📋', label: 'Browse the job board', anytime: true, note: 'It’s in the window, so any time. Counts as a job search.', mins: 20, cooldown: 10, skill: ['brains', 0.05], lines: ['“Wanted: Self-starter. Must start themself.” Riveting.', 'One job listing is from 2014. You applied anyway.'], run: (s) => { s.uc.searches++; } }),
  A({ id: 'ticket', venue: 'jobcentre', emoji: '🎟️', label: 'Take a ticket and wait', note: 'You are #412. Now serving: #9.', mins: 60, fx: { social: 6, mood: -2 }, lines: ['Number 9… 10… 412! That’s you! They’ve gone to lunch.', 'You made friends with a man called Den. Den has been here since Tuesday.'] }),
  A({ id: 'jcoffee', venue: 'jobcentre', emoji: '☕', label: 'Free coffee machine', note: 'Free!', mins: 5, cooldown: 15, lines: ['It’s broken. It’s been broken since 2012. You pressed the button anyway. Hope is free.'] }),

  // ------------------------------------------------------------ Tube stations
  A({ id: 'paper', venue: 'tube', emoji: '📰', label: 'Read the free paper', note: 'Brains, sort of.', mins: 15, fx: { mood: 2 }, skill: ['brains', 0.1], lines: [''], run: (_s, c) => `Headline: ${pick(HEADLINES_BY_CITY[c.city?.id ?? ''] ?? HEADLINES)}. Riveting stuff.` }),
  A({ id: 'tubebusk', venue: 'tube', emoji: '🎻', label: 'Busk in the ticket hall', note: 'Pay depends on Charm.', mins: 45, cooldown: 60, fx: { social: 8, energy: -6 }, skill: ['charm', 0.2], gossip: 'busk', lines: [''], run: (s, _c, _o, r) => { const pay = Math.round((3 + Math.random() * 5 + s.skills.charm) * 100) / 100; r.extraPay = pay; return `You played the only song you know for 45 minutes. ${money(pay)} and a lot of avoided eye contact.`; } }),
  A({ id: 'escalator', venue: 'tube', emoji: '🧍', label: 'Stand on the left of the escalator', note: 'A crime against commuters.', mins: 5, fx: { social: -5, mood: -3 }, lines: ['You were tutted at by 47 people. A record. Someone wrote to the local paper.'] }),

  // ------------------------------------------------------------ 436 bus stop
  A({ id: 'waitbus', venue: 'busstop', emoji: '⏳', label: 'Wait for the bus', note: 'Every 8 minutes, allegedly.', mins: 20, outdoors: true, fx: { social: 3 }, lines: ['Nothing for 20 minutes. Then three came at once. All said “Not in service”.', 'The display said “2 min” for 11 minutes. Then “Due”. Then it vanished.', 'It came! You didn’t have anywhere to go. You just wanted to see one.'] }),
  A({ id: 'pensioner', venue: 'busstop', emoji: '👵', label: 'Chat with a pensioner about the buses', note: '“It was better when it was the 36.”', mins: 20, outdoors: true, cooldown: 30, fx: { social: 16, mood: 4 }, moodlet: 'natter', lines: ['She told you about the 1987 storm, her late husband Ron, and that you need a coat. She’s right about the coat.'] }),

  // ------------------------------------------------------------ Second Chances (charity shop)
  A({ id: 'paperback', venue: 'charity', emoji: '📕', label: 'Mystery paperback', note: '£1. It’s The Da Vinci Code.', mins: 10, cost: 1, fx: { mood: 4 }, skill: ['brains', 0.2], lines: ['It was The Da Vinci Code. Copy number 18. Inside: a bus ticket from 2006.'] }),
  A({ id: 'coat', venue: 'charity', emoji: '🧥', label: '“Vintage” wax jacket', note: '£12. Halves the rain’s bite, forever.', mins: 15, cost: 12, hidden: (s) => s.inv.coat, lines: ['It smells faintly of a Labrador and 1994. It is extremely warm. You look like you own a farm.'], run: (s) => { s.inv.coat = true; } }),
  A({ id: 'donate', venue: 'charity', emoji: '🛍️', label: 'Donate a bag of clothes', note: 'Once a day. Feels nice.', mins: 10, cooldown: 24 * 60, moodlet: 'smug', fx: { social: 4 }, lines: ['The volunteer said “ooh, lovely” about a jumper you hated. Validation.'] }),
  A({ id: 'pricing', venue: 'charity', emoji: '🏷️', label: 'Volunteer: price the donations', note: 'Unpaid. Wholesome.', mins: 60, cooldown: 120, fx: { social: 15, mood: 6 }, skill: ['charm', 0.2], lines: ['You priced a wedding dress at £8 and a broken Furby at £3.50. Power.'] }),

  // ------------------------------------------------------------ Pawnderful
  A({ id: 'pawnknock', venue: 'pawn', emoji: '🚪', label: 'Knock on the door', note: '“Back in 5 mins.”', mins: 5, lines: ['The sign still says “Back in 5 mins”. It has said that since 2019.', 'A man appears, sells you nothing, and disappears again.'] }),
  A({ id: 'sellgames', venue: 'pawn', emoji: '🎮', label: 'Sell your old video games', note: 'Once only. Emergency cash.', mins: 15, gig: [18, 18], hidden: (s) => !!s.flags.soldGames, lines: ['£18 for 14 games. One was FIFA 09. He looked at it like it owed him money.'], run: (s) => { s.flags.soldGames = true; } }),
  A({ id: 'speaker', venue: 'pawn', emoji: '📻', label: 'Buy a dodgy Bluetooth speaker', note: '£15. A status item. Plays only Magic FM.', mins: 10, cost: 15, hidden: (s) => s.owned.items.includes('speaker'), moodlet: 'new_kettle', lines: ['It connects to every phone in the building except yours. Still, it’s YOURS.'], run: (s) => { s.owned.items.push('speaker'); } }),

  // ------------------------------------------------------------ Fade to Grey Barbers (the new look is handled by the UI)
  A({ id: 'trim', venue: 'barber', emoji: '✂️', label: 'Just a trim', note: '£8. Feel like a new person.', mins: 20, cost: 8, fx: { hygiene: 10 }, moodlet: 'fresh_trim', lines: ['“Just a trim” became a skin fade. You love it. You are scared of it.'] }),
  A({ id: 'football', venue: 'barber', emoji: '⚽', label: 'Talk about the football', note: 'Free. Strong opinions.', mins: 15, cooldown: 30, fx: { social: 14 }, lines: ['“Don’t talk to me about the match.” He talked to you about the match for 15 minutes.'] }),

  // ------------------------------------------------------------ Fleecems Lettings
  A({ id: 'deposit', venue: 'lettings', emoji: '💸', label: 'Ask about deposits', note: 'Free. Educational.', mins: 10, fx: { mood: -3 }, lines: ['Josh laughed for a full minute, then said “sorry, sorry, go on”.'] }),
  A({ id: 'viewing', venue: 'lettings', emoji: '🏚️', label: 'View a “cosy” studio', note: 'Free. 9 other people are also viewing it.', mins: 30, fx: { social: 4, mood: -2 }, lines: ['The “bedroom” was a cupboard with a hob. Josh called it “very bijou”. Nine people offered over asking.'] }),

  // ------------------------------------------------------------ Synergy House, Bus Garage
  A({ id: 'biscuits', venue: 'office', emoji: '🍪', label: 'Raid the meeting room biscuits', note: 'Leftovers from “Q3 Alignment”.', mins: 5, cooldown: 60, fx: { hunger: 8, mood: 3 }, lines: ['Only the bourbons are left. Always the bourbons.'] }),
  A({ id: 'poshloo', venue: 'office', emoji: '🚽', label: 'Use the posh loos', note: 'Hand cream. Heated seats. Wow.', mins: 10, fx: { hygiene: 12, warmth: 6 }, lines: ['There’s a scented candle in here. In a toilet. Business is booming.'] }),
  A({ id: 'buswash', venue: 'busgarage', emoji: '🧽', label: 'Watch the buses get washed', note: 'Oddly soothing.', mins: 15, fx: { mood: 5 }, lines: ['The big brushes. The suds. You are 6 years old again.'] }),

  // ------------------------------------------------------------ Inkerman Terrace
  A({ id: 'bell1', venue: 'terrace', buildings: ['terrace1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The neighbourhood WhatsApp has been informed.'] }),
  A({ id: 'bell2', venue: 'terrace', buildings: ['terrace2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['A dog barks. A baby wakes. You run away.'] }),
  A({ id: 'bell3', venue: 'terrace', buildings: ['terrace3'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, lines: ['A builder answers. “Not till next Tuesday, mate.” You didn’t ask anything.'] }),
  A({ id: 'bell-manc1', venue: 'terrace', buildings: ['terrace-manc1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A student answers in a dressing gown at 2pm. “Is it about the bins?” It is always about the bins.'] }),
  A({ id: 'bell-manc2', venue: 'terrace', buildings: ['terrace-manc2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The garden sofa judges you silently. It has seen things.'] }),
  A({ id: 'bell-dids1', venue: 'terrace', buildings: ['terrace-dids1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Didsbury-ish neighbourhood chat has been informed.'] }),
  A({ id: 'bell-dids2', venue: 'terrace', buildings: ['terrace-dids2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Someone answers holding a sourdough starter like a baby. “It’s called Clint.” You back away slowly.'] }),
  A({ id: 'bell-head1', venue: 'terrace', buildings: ['terrace-head1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Headland WhatsApp has opinions.'] }),
  A({ id: 'bell-head2', venue: 'terrace', buildings: ['terrace-head2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The boat-shaped planter judges you silently.'] }),
  A({ id: 'bell-pool1', venue: 'terrace', buildings: ['terrace-pool1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A dog barks. A baby wakes. You run like the sea fret is chasing you.'] }),
  A({ id: 'bell-pool2', venue: 'terrace', buildings: ['terrace-pool2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, lines: ['Someone answers holding a chip fork. “Not till next Tuesday, mate.”'] }),
  A({ id: 'bell-seaton1', venue: 'terrace', buildings: ['terrace-seaton1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. Sand falls out of your shoe. Evidence.'] }),
  A({ id: 'bell-seaton2', venue: 'terrace', buildings: ['terrace-seaton2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The windbreak by the door has seen things.'] }),
  A({ id: 'bell-sun1', venue: 'terrace', buildings: ['terrace-sun1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Sunniside WhatsApp has opinions.'] }),
  A({ id: 'bell-sun2', venue: 'terrace', buildings: ['terrace-sun2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The scarf in the window judges you silently.'] }),
  A({ id: 'bell-chester1', venue: 'terrace', buildings: ['terrace-chester1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A dog barks. A baby wakes. You run like the sea fret is chasing you.'] }),
  A({ id: 'bell-chester2', venue: 'terrace', buildings: ['terrace-chester2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, lines: ['Someone answers holding a chip fork. “Not till next Tuesday, mate.”'] }),
  A({ id: 'bell-roker1', venue: 'terrace', buildings: ['terrace-roker1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. Sand falls out of your shoe. Evidence.'] }),
  A({ id: 'bell-roker2', venue: 'terrace', buildings: ['terrace-roker2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The windbreak by the door has seen things.'] }),
  A({ id: 'bell-ldn1', venue: 'terrace', buildings: ['terrace-ldn1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Bellenden-ish WhatsApp has opinions.'] }),
  A({ id: 'bell-ldn2', venue: 'terrace', buildings: ['terrace-ldn2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The triple-locked bike judges you silently.'] }),
  A({ id: 'bell-nun1', venue: 'terrace', buildings: ['terrace-nun1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. A pigeon falls off the roof. Evidence.'] }),
  A({ id: 'bell-nun2', venue: 'terrace', buildings: ['terrace-nun2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Someone answers holding a chicken wing. “Not till next Tuesday, mate.”'] }),
  A({ id: 'bell-rye1', venue: 'terrace', buildings: ['terrace-rye1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The fox on its regular route pauses. Evidence.'] }),
  A({ id: 'bell-rye2', venue: 'terrace', buildings: ['terrace-rye2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The windbreak by the door has seen things.'] }),
  A({ id: 'bell-sur1', venue: 'terrace', buildings: ['terrace-sur1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Surulere-ish neighbourhood chat has been informed.'] }),
  A({ id: 'bell-sur2', venue: 'terrace', buildings: ['terrace-sur2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The triple-locked bike judges you silently.'] }),
  A({ id: 'bell-sur3', venue: 'terrace', buildings: ['terrace-sur3'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A goat looks up from the yard. You back away slowly.'] }),
  A({ id: 'bell-sur4', venue: 'terrace', buildings: ['terrace-sur4'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Someone answers holding a chicken wing. “Not till Saturday owambe, mate.”'] }),
  A({ id: 'bell-ikeja1', venue: 'terrace', buildings: ['terrace-ikeja1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Ikeja-ish WhatsApp has opinions.'] }),
  A({ id: 'bell-ikeja2', venue: 'terrace', buildings: ['terrace-ikeja2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The canopy by the door has seen things.'] }),

  A({ id: 'bell-boro1', venue: 'terrace', buildings: ['terrace-boro1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A student answers in a dressing gown at 2pm. “Is it about the bins?” It is always about the bins.'] }),
  A({ id: 'bell-boro2', venue: 'terrace', buildings: ['terrace-boro2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Nobody answers. The garden sofa judges you silently. It has seen things.'] }),
  A({ id: 'bell-linth1', venue: 'terrace', buildings: ['terrace-linth1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Linthorpe Village WhatsApp has been informed.'] }),
  A({ id: 'bell-linth2', venue: 'terrace', buildings: ['terrace-linth2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['Someone answers holding a sourdough starter like a baby. “It’s called Albert.” You back away slowly.'] }),
  A({ id: 'bell-peckrye1', venue: 'terrace', buildings: ['terrace-peckrye1'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: -1 }, lines: ['A Ring doorbell records you. The Rye-ish neighbourhood chat has been informed.'] }),
  A({ id: 'bell-peckrye2', venue: 'terrace', buildings: ['terrace-peckrye2'], emoji: '🔔', label: 'Ring the doorbell', note: 'Why though.', mins: 4, fx: { mood: 1 }, lines: ['A dog barks. A baby wakes. You run like the 436 is coming. It is not.'] }),

  // ------------------------------------------------------------ takeaway (parmo country)
  A({ id: 'parmo-half', venue: 'takeaway', emoji: '🧀', label: 'Half parmo', note: 'Chicken, béchamel, cheese. Garlic sauce included, obviously.', mins: 15, cost: 6.5, fx: { hunger: 55, mood: 8, energy: -4 }, moodlet: 'parmo_coma', goal: 'parmo', gossip: 'parmo', lines: ['Half a parmo. Still bigger than your head. You regret nothing.', 'The cheese pull could be seen from the Transporter Bridge.'], run: (s, c, out) => { gainMoodlet(s, 'garlic_breath', out); if (c.t.hh >= 22 || c.t.hh < 3) return 'Late-night parmo. This is the correct way to live.'; } }),
  A({ id: 'parmo-full', venue: 'takeaway', emoji: '🍗', label: 'Full parmo', note: 'For champions and people with no plans tomorrow.', mins: 20, cost: 9.5, fx: { hunger: 85, mood: 10, energy: -12 }, moodlet: 'parmo_coma', goal: 'parmo', gossip: 'parmo', lines: ['You finished it. The shop applauded. Someone took a photo.'], run: (s, _c, out, r) => { gainMoodlet(s, 'garlic_breath', out); if (chance(0.3)) { r.tone = 'good'; return 'Full parmo, finished, no assistance. Parmo Pete is putting your photo on the wall.'; } } }),
  A({ id: 'parmo-hotshot', venue: 'takeaway', emoji: '🌶️', label: 'Hotshot parmo', note: 'Pepperoni, jalapeños, consequences.', mins: 18, cost: 8.5, fx: { hunger: 70, mood: 9, warmth: 10, energy: -6 }, moodlet: 'parmo_coma', goal: 'parmo', gossip: 'parmo', lines: ['Spicy, cheesy, glorious. You sweated through your coat.'], run: (s, _c, out) => { gainMoodlet(s, 'garlic_breath', out); } }),
  A({ id: 'munchbox', venue: 'takeaway', emoji: '📦', label: 'Munch box', note: 'A bit of everything. Feeds a house share.', mins: 20, cost: 12, fx: { hunger: 80, mood: 9, social: 8, energy: -8 }, moodlet: 'parmo_coma', lines: ['Pizza, kebab, chips, salad (untouched). A munch box is a group project.'] }),
  A({ id: 'chips-garlic', venue: 'takeaway', emoji: '🍟', label: 'Chips & garlic sauce', note: 'The garlic sauce is the point. The chips are the vehicle.', mins: 10, cost: 3.2, fx: { hunger: 32, mood: 6, warmth: 6 }, lines: ['Garlic sauce on everything. Including, somehow, your sleeve.'], run: (s, _c, out) => { gainMoodlet(s, 'garlic_breath', out); } }),
  A({ id: 'parmo-debate', venue: 'takeaway', emoji: '🗣️', label: 'Join the garlic sauce debate', note: 'Free. Heated. No conclusion since 1958.', mins: 20, cooldown: 120, fx: { social: 14, mood: 5 }, skill: ['charm', 0.2], lines: ['Someone said “mayo is fine”. The shop went silent. You defended the honour of garlic sauce.', 'A man from Stockton claimed the parmo. He was escorted out by consensus.'] }),

  // ------------------------------------------------------------ uni (campus)
  A({ id: 'lecture', venue: 'uni', emoji: '🎓', label: 'Sit in on a lecture', note: 'Free education. Nobody checks the register.', mins: 60, hours: [9, 18], cooldown: 180, fx: { energy: -8, mood: 3 }, skill: ['brains', 0.4], lines: ['You learned about supply chains. Or was it supply and demand? Either way: brains.', 'The lecturer said “this will be on the exam”. You felt fear for a course you are not on.'] }),
  A({ id: 'unistudy', venue: 'uni', emoji: '📖', label: 'Study in the library', note: 'Warm, quiet, plug sockets. Student energy is contagious.', mins: 60, fx: { warmth: 12, mood: 4, energy: -6 }, skill: ['brains', 0.3], lines: ['Three hours of other people’s deadlines made your own life feel manageable.', 'You read a whole chapter. Highlighted everything. Highlighting everything is highlighting nothing.'] }),
  A({ id: 'society', venue: 'uni', emoji: '🎭', label: 'Join a society taster', note: 'Baking? Anime? Cheese? There is a society for it.', mins: 60, hours: [12, 21], cooldown: 240, fx: { social: 18, mood: 7, energy: -6 }, skill: ['charm', 0.2], lines: ['You joined the Cheese Society taster. You are now a person who says “notes of” about cheddar.', 'The Anime Society welcomed you like family. Someone lent you a manga.'] }),
  A({ id: 'jobsboard', venue: 'uni', emoji: '📌', label: 'Check the student jobs board', note: 'Flyering, bar work, “brand ambassador” (flyering).', mins: 15, cooldown: 120, lines: [''], run: (s, _c, _o, r) => { if (chance(0.5)) { const pay = Math.round((8 + Math.random() * 14) * 100) / 100; r.extraPay = pay; r.tone = 'good'; s.stats.earned += 0; return `You handed out flyers outside the SU for an hour. ${money(pay)}, cash, plus a free energy drink.`; } return 'All the good jobs went yesterday. What’s left wants “2 years’ flyering experience”.'; } }),
  A({ id: 'campusheart', venue: 'uni', emoji: '💚', label: 'Sit on the Campus Heart steps', note: 'People-watching, student edition.', mins: 25, outdoors: true, fx: { mood: 6, social: 6, energy: 4 }, lines: ['A society stall is giving away free pens. You now own four free pens.', 'Someone is busking. Someone else is asleep on the steps. Balance.'] }),

  // ------------------------------------------------------------ gallery
  A({ id: 'browse', venue: 'gallery', emoji: '🖼️', label: 'Browse the exhibition', note: 'Free. Quiet. Warm. Culture!', mins: 40, fx: { mood: 7, warmth: 10 }, skill: ['brains', 0.2], lines: ['A room of televisions showing static. You nodded like you understood. You nearly did.', 'One painting made you feel something. You are not telling anyone.'] }),
  A({ id: 'gallerywarm', venue: 'gallery', emoji: '♨️', label: 'Warm up in the atrium', note: 'Free heating, courtesy of the arts.', mins: 30, fx: { warmth: 32, mood: 3 }, moodlet: 'toasty', lines: ['You and two pensioners appreciated the radiators and, briefly, the art.'], run: (s) => { removeMoodlet(s, 'soaked'); } }),
  A({ id: 'artcourse', venue: 'gallery', emoji: '🎨', label: 'Free art workshop', note: 'Once a day. Charcoal provided. Dignity optional.', mins: 120, cooldown: 24 * 60, fx: { social: 10, mood: 8, energy: -6 }, skill: ['charm', 0.3], lines: ['You drew a bowl of fruit. The fruit has seen things. The tutor said “expressive”.'] }),
  A({ id: 'gallerycafe', venue: 'gallery', emoji: '☕', label: 'Gallery café coffee', note: 'Flat white, artisanal foam, student discount envy.', mins: 20, cost: 3.4, fx: { energy: 16, warmth: 8, mood: 5 }, lines: ['You drank it slowly, looking thoughtful. A student sketched you. You are art now.'] }),

  // ------------------------------------------------------------ plaza / landmark spots
  A({ id: 'fountain', venue: 'plaza', emoji: '⛲', label: 'Sit by the fountains', note: 'Centre Square. Best seat in Boro.', mins: 25, outdoors: true, fx: { mood: 7, energy: 5, social: 5 }, lines: ['Kids are running through the fountains. A seagull is supervising.', 'You watched the water and did absolutely nothing. Elite behaviour.'] }),
  A({ id: 'plaza-photo', venue: 'plaza', emoji: '📸', label: 'Photo for Natter', note: 'Fountains, Bottle of Notes, you.', mins: 10, outdoors: true, cooldown: 60, fx: { mood: 5, social: 4 }, lines: [''], run: (_s, _c, out) => { out.push({ type: 'gossip', key: 'photo' }); return 'Posted. Three likes already. One is Auntie Bev. One is a bot. One might be real.'; } }),
  A({ id: 'busk-plaza', venue: 'plaza', emoji: '🎸', label: 'Busk by the square', note: 'Pay depends on your Charm.', mins: 60, outdoors: true, cooldown: 45, fx: { social: 10, energy: -6 }, skill: ['charm', 0.2], gossip: 'busk', lines: [''], run: (s, _c, _o, r) => { const pay = Math.round((2 + Math.random() * 6 + s.skills.charm * 1.2) * 100) / 100; r.extraPay = pay; return `You did three songs and a request you pretended to know. ${money(pay)} in the hat.`; } }),
  A({ id: 'landmark-photo', venue: 'landmark', emoji: '📸', label: 'Take the photo', note: 'For Natter. For the grid. For posterity.', mins: 10, outdoors: true, cooldown: 60, fx: { mood: 6, social: 4 }, lines: [''], run: (_s, _c, out) => { out.push({ type: 'gossip', key: 'photo' }); return 'Posted. The comments are already arguing about whether it’s Yorkshire or Durham.'; } }),
  A({ id: 'landmark-sit', venue: 'landmark', emoji: '🧘', label: 'Sit and take it in', note: 'Free. Sometimes that’s enough.', mins: 25, outdoors: true, fx: { mood: 7, energy: 6 }, lines: ['You sat. You watched. The Tees wind did its thing. You feel 4% more human.'] }),

  // ------------------------------------------------------------ kebab / curry house (Curry Mile-ish)
  A({ id: 'rice-three', venue: 'kebab', emoji: '🍛', label: 'Rice and three', note: 'Three curries, one rice. A Manchester institution.', mins: 20, cost: 7.5, fx: { hunger: 75, mood: 10, warmth: 8, energy: -8 }, moodlet: 'curry_coma', goal: 'parmo', gossip: 'kebab', lines: ['Lamb, chicken, dhal. The holy trinity. You need a lie-down and a bigger belt.', 'The counter man nodded at your choices. You have been accepted.'], run: (_s, c) => { if (c.t.hh >= 22 || c.t.hh < 3) return 'Late-night rice and three. This is the correct way to live.'; } }),
  A({ id: 'kebab-wrap', venue: 'kebab', emoji: '🌯', label: 'Chicken kebab wrap', note: 'Garlic sauce, chilli sauce, both. Obviously both.', mins: 15, cost: 6.5, fx: { hunger: 60, mood: 8, energy: -4 }, moodlet: 'curry_coma', goal: 'parmo', gossip: 'kebab', lines: ['Wrapped tight, sauce everywhere except, somehow, in the wrap. Perfect.', 'You ate it walking down Oxford Road like a person in a film. A rainy film.'], run: (s, _c, out) => { gainMoodlet(s, 'garlic_breath', out); } }),
  A({ id: 'pie-barm', venue: 'kebab', emoji: '🥧', label: 'Meat pie (in a barm, if you insist)', note: 'Pie. Barm. Butter. No further questions.', mins: 12, cost: 3.8, fx: { hunger: 45, mood: 7, warmth: 6 }, lines: ['A pie in a barm. Somewhere, a southerner just felt a disturbance.', 'Flaky, meaty, structurally ambitious. You regret nothing.'] }),
  A({ id: 'chips-curry', venue: 'kebab', emoji: '🍟', label: 'Chips & curry sauce', note: 'The sauce is the point. The chips are the vehicle.', mins: 10, cost: 3.4, fx: { hunger: 34, mood: 6, warmth: 8 }, lines: ['Curry sauce on everything. Including, somehow, your sleeve.', 'Warm hands, warm heart, rain on your hood. Manchester, that.'] }),
  A({ id: 'vimishto', venue: ['kebab', 'cornershop'], buildings: ['curry-mile', 'kwik-manc', 'kwik-fallow'], emoji: '🟣', label: 'Vim-ishto (purple, obviously)', note: 'Tastes purple. Born in Manchester, allegedly.', mins: 5, cost: 1.2, fx: { hunger: 8, mood: 6, energy: 6 }, lines: ['Purple. Fizzy. Tastes like childhood and a school disco.', 'You can taste the colour. The colour is elite.'] }),
  A({ id: 'kebab-debate', venue: 'kebab', emoji: '🗣️', label: 'Join the red-vs-blue debate', note: 'Free. Heated. Friendships survive it. Mostly.', mins: 20, cooldown: 120, fx: { social: 14, mood: 5 }, skill: ['charm', 0.2], gossip: 'derby', lines: ['Red said one thing, blue said another, everyone agreed the ref was a disgrace. Peace restored.', 'Derby opinions were exchanged at volume. Then someone ordered more chips. Diplomacy.'] }),

  // ------------------------------------------------------------ gig venue
  A({ id: 'gig-set', venue: 'gig', emoji: '🎸', label: 'Catch the headline set', note: 'Doors 7pm. Support act nobody asked for included.', mins: 120, cost: 12, hours: [17, 24], cooldown: 240, fx: { mood: 18, social: 16, energy: -14, hygiene: -8 }, moodlet: 'gig_high', gossip: 'gig', progress: ['Queuing in the rain (Manchester)…', 'Support act…', 'Headliner. The room goes up…', 'Encore. Obviously an encore…'], lines: ['Ears ringing, voice gone, best night in ages. The encore was the one you wanted.', 'You sang every word. So did the stranger next to you. You are bonded for life now.'] }),
  A({ id: 'gig-pint', venue: 'gig', emoji: '🍺', label: 'Pint at the gig bar', note: 'Plastic cup. Gig prices. Worth it.', mins: 20, costFn: (_s, c) => Math.round(((c.city ?? ACTIVE_CITY).economy.pint + 1.5) * 100) / 100, fx: { mood: 12, social: 8, energy: -4 }, goal: 'pint', lines: ['Warm-ish, in plastic, held above your head through the chorus. Correct.', 'You queued for 15 minutes and missed half a song. The gig economy, that.'], run: (s) => { s.stats.pints++; } }),
  A({ id: 'gig-merch', venue: 'gig', emoji: '👕', label: 'Buy the band tee', note: '£20. You will wear it to every gig forever.', mins: 10, cost: 20, cooldown: 24 * 60, fx: { mood: 8, social: 4 }, moodlet: 'new_kettle', lines: ['Black tee, white logo, slightly too big. Perfect. It is now your personality.'] }),
  A({ id: 'gig-support', venue: 'gig', emoji: '🎤', label: 'Open-mic support slot', note: 'Pay depends on your Charm. Nerves included free.', mins: 60, hours: [16, 23], cooldown: 180, fx: { social: 12, energy: -8, mood: 6 }, skill: ['charm', 0.3], gossip: 'gig', lines: [''], run: (s, _c, _o, r) => { const pay = Math.round((4 + Math.random() * 10 + s.skills.charm * 1.5) * 100) / 100; r.extraPay = pay; return `Three songs, one heckler, a room that warmed up by song two. ${money(pay)} and a free pint from the promoter.`; } }),

  // ------------------------------------------------------------ record shop (Northern Quarter)
  A({ id: 'dig-crates', venue: 'records', emoji: '💿', label: 'Dig through the crates', note: 'Free. Two hours will vanish. So be it.', mins: 60, cooldown: 120, fx: { mood: 8, energy: -4 }, skill: ['brains', 0.1], lines: ['You found a first pressing of something you pretended to recognise. The shopkeeper nodded. You are in.', 'A-Z by genre, then by vibes. You respect the system. You fear the system.'] }),
  A({ id: 'buy-vinyl', venue: 'records', emoji: '🎵', label: 'Buy a record', note: '£18. You do not own a record player. Yet.', mins: 15, cost: 18, cooldown: 24 * 60, fx: { mood: 10, social: 4 }, moodlet: 'new_kettle', gossip: 'gig', lines: ['Bought it for the cover, stayed for the B-sides. A record player is now a financial goal.'] }),
  A({ id: 'listening-post', venue: 'records', emoji: '🎧', label: 'Listening post session', note: 'Headphones on, world off.', mins: 30, fx: { mood: 7, energy: 4, warmth: 6 }, lines: ['Three tracks in, you forgot it was raining. That never happens here.', 'The headphones have seen a thousand first listens. Yours counted.'] }),
  A({ id: 'gig-flyers', venue: 'records', emoji: '📌', label: 'Check the gig flyer wall', note: 'Every gig in Manchester, pinned to one wall.', mins: 15, cooldown: 120, fx: { social: 6, mood: 4 }, lines: [''], run: (_s, _c, _o, r) => { if (chance(0.5)) { const pay = Math.round((8 + Math.random() * 12) * 100) / 100; r.extraPay = pay; r.tone = 'good'; return `You flyered for a gig night for an hour. ${money(pay)}, cash, plus guestlist. Guestlist!`; } return 'Every good gig is sold out. The wall mocks you in A5.'; } }),

  // ------------------------------------------------------------ chippy (Fish Quay / Seaton)
  A({ id: 'fish-chips', venue: 'chippy', emoji: '🐟', label: 'Cod & chips', note: 'Salt and vinegar mandatory. Scraps if you ask nicely.', mins: 20, cost: 8.5, fx: { hunger: 80, mood: 10, warmth: 8, energy: -8 }, moodlet: 'chippy_coma', goal: 'parmo', gossip: 'chippy', lines: ['Crisp batter, fluffy chips, vinegar sting. You guarded it from gulls with your whole body.', 'Carl nodded at your order. You have been accepted.'], run: (_s, c) => { if (c.t.dayIdx === 4) return 'Fish Friday cod and chips. The queue applauded. Probably.'; } }),
  A({ id: 'haddock-chips', venue: 'chippy', emoji: '🍟', label: 'Haddock & chips', note: 'For people with opinions about cod.', mins: 20, cost: 8, fx: { hunger: 75, mood: 9, warmth: 8, energy: -6 }, moodlet: 'chippy_coma', goal: 'parmo', gossip: 'chippy', lines: ['Haddock. Someone in the queue nodded slowly. A fellow traveller.', 'Flaky, hot, gone too soon. The gulls got nothing. Victory.'] }),
  A({ id: 'chips-scraps', venue: 'chippy', emoji: '🥔', label: 'Chips & scraps', note: 'The scraps are the point. The chips are the vehicle.', mins: 10, cost: 3.2, fx: { hunger: 34, mood: 7, warmth: 8 }, lines: ['Scraps on everything. Including, somehow, your sleeve.', 'Warm hands, warm heart, sea fret on your hood. Hartlepool, that.'] }),
  A({ id: 'mushy-peas', venue: 'chippy', emoji: '🫛', label: 'Mushy peas (large)', note: 'Green, glorious, non-negotiable.', mins: 8, cost: 1.8, fx: { hunger: 18, mood: 6, warmth: 6 }, lines: ['Mushy peas. Somewhere, a southerner just felt a disturbance.', 'You ate them with a wooden fork like a person of culture.'] }),
  A({ id: 'lemon-top', venue: ['chippy', 'cafe'], buildings: ['fish-quay-chippy', 'seaton-chippy', 'lemon-top-cafe'], emoji: '🍋', label: 'Lemon top ice cream', note: 'Ice cream, lemon top. Obviously.', mins: 10, cost: 3, fx: { hunger: 14, mood: 9 }, moodlet: 'seaside_glow', gossip: 'chippy', lines: ['Lemon top. Tangy, cold, perfect. Kevin the gull watched. Kevin got nothing.', 'You ate it on the prom like a holiday person. Seaside glow: achieved.'] }),
  A({ id: 'chippy-debate', venue: 'chippy', emoji: '🗣️', label: 'Join the cod-vs-haddock debate', note: 'Free. Heated. No conclusion since forever.', mins: 20, cooldown: 120, fx: { social: 14, mood: 5 }, skill: ['charm', 0.2], gossip: 'chippy', lines: ['Cod said one thing, haddock said another, everyone agreed on scraps. Peace restored.', 'Opinions were exchanged at volume. Then someone ordered more chips. Diplomacy.'] }),

  A({ id: 'saveloy-dip', venue: 'chippy', buildings: ['wear-chippy', 'roker-chippy'], emoji: '🌭', label: 'Saveloy dip', note: 'Saveloy, chips, stuffing, peas — dipped. Wearside royalty.', mins: 15, cost: 5.5, fx: { hunger: 65, mood: 11, warmth: 8, energy: -6 }, moodlet: 'chippy_coma', goal: 'parmo', gossip: 'chippy', lines: ['Dipped properly, gravy to the elbows. Steve nodded. You have been accepted.', 'Stuffing, peas, saveloy, chips, dip. A food group unto itself.'] }),
  A({ id: 'pink-slice', venue: ['cafe', 'chippy'], buildings: ['seaburn-cafe', 'roker-chippy'], emoji: '🍰', label: 'Pink slice', note: 'Pink icing, jam, coconut. Obviously.', mins: 10, cost: 2.8, fx: { hunger: 16, mood: 9 }, moodlet: 'seaside_glow', gossip: 'chippy', lines: ['Pink slice on the prom. Kevin the gull watched. Kevin got nothing.', 'You ate it like a holiday person. Seaside glow: achieved.'] }),

  // ------------------------------------------------------------ market (Sunderland Market-ish)
  A({ id: 'market-bargain', venue: 'market', emoji: '🧦', label: 'Hunt a market bargain', note: 'Socks three for a fiver. Mo is watching.', mins: 30, cost: 5, fx: { mood: 8, social: 8 }, gossip: 'market', lines: ['Three pairs of socks, a stottie, and gossip you did not ask for. Market rules.', 'Mo knocked a pound off “for you, love”. Everyone is “you, love”. Still counts.'] }),
  A({ id: 'market-stottie', venue: 'market', buildings: ['market-sun'], emoji: '🥪', label: 'Ham & pease pudding stottie', note: 'Warm stottie, ham, pease pudding. Northern law.', mins: 12, cost: 3.5, fx: { hunger: 48, mood: 8, warmth: 6 }, gossip: 'market', lines: ['Pease pudding in a stottie the size of a hubcap. You need a lie-down and a bigger belt.', 'Mo nodded at your order. You have been accepted.'] }),
  A({ id: 'market-plantain', venue: 'market', buildings: ['brixton-market', 'balogun-market'], emoji: '🍌', label: 'Ripe plantain (market)', note: 'Yellow with black spots. Marcia approved.', mins: 10, cost: 2.5, fx: { hunger: 30, mood: 8, warmth: 6 }, gossip: 'market', lines: ['Sweet, soft, perfect. Marcia nodded at your choices. You have been accepted.', 'Plantain so ripe it should be illegal. Worth every penny.'] }),
  A({ id: 'jollof', venue: 'cafe', buildings: ['jerk-cafe', 'mama-put'], emoji: '🍛', label: 'Jollof, jerk & plantain', note: 'Smoky party jollof. No further questions.', mins: 20, cost: 9.5, fx: { hunger: 75, mood: 12, warmth: 8 }, gossip: 'chicken', lines: ['Smoky jollof, jerk with actual fire, plantain caramelised at the edges. Elite.', 'You ate it slowly to make it last. It did not last.'] }),
  A({ id: 'suya', venue: 'cafe', buildings: ['mama-put'], emoji: '🍢', label: 'Suya (extra pepper)', note: 'Grilled, spiced, onions, newspaper wrap. Ibrahim approved.', mins: 15, cost: 6.5, fx: { hunger: 55, mood: 12, warmth: 8 }, gossip: 'chicken', lines: ['Pepper, smoke, onions, cold drink. Elite. Ibrahim nodded. You have been accepted.', 'You ate it standing up like a local. The goats got nothing. Victory.'] }),
  A({ id: 'market-help', venue: 'market', emoji: '📦', label: 'Help Mo pack up the stall', note: 'Cash in hand. Market close only.', mins: 60, gig: [8, 13], cooldown: 120, fx: { energy: -10, social: 10 }, skill: ['graft', 0.2], lines: ['You folded 200 pairs of socks and heard every market story since 1998. Worth it.'] }),
  A({ id: 'market-chat', venue: 'market', emoji: '🗣️', label: 'Market gossip with the traders', note: 'Free. Heated. No conclusion since forever.', mins: 20, cooldown: 120, fx: { social: 14, mood: 5 }, skill: ['charm', 0.2], gossip: 'market', lines: ['Opinions were exchanged at volume. Then someone ordered stotties. Diplomacy.'] }),

  // ------------------------------------------------------------ arcade (Seaton amusements)
  A({ id: 'penny-falls', venue: 'arcade', emoji: '🪙', label: 'Penny falls', note: '2p at a time. The lean is everything.', mins: 30, cost: 2, fx: { mood: 8, social: 6 }, moodlet: 'seaside_glow', gossip: 'arcade', lines: ['A cascade of 2ps. You are rich in copper and joy.', 'The shelf teetered, held, teetered… Alfie nodded. Nearly.'] }),
  A({ id: 'grabber', venue: 'arcade', emoji: '🧸', label: 'Grabber machine', note: 'Plush monkey on mascot duty. Allegedly winnable.', mins: 15, cost: 1.5, cooldown: 120, fx: { mood: 6, social: 4 }, gossip: 'arcade', lines: ['The claw grabbed, lifted, dropped. The plush monkey remains on duty. Respect.', 'So close. The whole arcade gasped. Alfie applauded anyway.'], run: (_s, _c, out, r) => { if (chance(0.2)) { gainMoodlet(_s, 'new_kettle', out); r.tone = 'good'; return 'IT HELD. Plush monkey acquired. He lives with you now. Mascot duties transferred.'; } } }),
  A({ id: 'air-hockey', venue: 'arcade', emoji: '🏒', label: 'Air hockey', note: 'First to seven. Bruised knuckles included.', mins: 20, cost: 2, fx: { mood: 9, social: 12, energy: -6 }, skill: ['fitness', 0.1], gossip: 'arcade', lines: ['Seven-six. A classic. Your knuckles will remember this.', 'The puck flew off the table twice. Seaside law says that counts.'] }),
  A({ id: 'arcade-racing', venue: 'arcade', emoji: '🏎️', label: 'Racing game', note: 'Coast road, but faster and with fewer gulls.', mins: 15, cost: 2, fx: { mood: 8, energy: -4 }, gossip: 'arcade', lines: ['You set a lap time. Alfie beat it immediately. He has form.', 'Plastic steering wheel, real glory. Briefly.'] }),

  // ------------------------------------------------------------ tram stop
  A({ id: 'wait-tram', venue: 'tramstop', emoji: '🚊', label: 'Wait for the tram', note: 'Every 12 minutes, allegedly. Rain permitting.', mins: 20, outdoors: true, fx: { social: 3 }, lines: ['The board said 2 minutes for 9 minutes. Then two trams came at once. Classic.', '“Due to operational reasons…” The whole platform sighed in harmony.', 'It came! Yellow, warm, and only slightly damp. You boarded like royalty.'] }),
  A({ id: 'tram-chat', venue: 'tramstop', emoji: '🗣️', label: 'Moan about the trams with a local', note: 'Free. A Manchester bonding ritual.', mins: 20, outdoors: true, cooldown: 30, fx: { social: 16, mood: 4 }, moodlet: 'natter', lines: ['“It was better before.” “Before what?” “Just… before.” Profound. You both nodded.', 'She told you which stop to avoid on matchday and where the best rice and three is. Gold.'] }),

  // ------------------------------------------------------------ Home (your own place)
  A({ id: 'sleep', venue: 'home', emoji: '😴', label: 'Sleep', note: 'Full night’s kip. Best between 9pm and 9am.', mins: 480, noPass: true, lines: [''], progress: ['Brushing teeth…', 'Scrolling “for five minutes”…', 'Zzz…', 'Zzzzzz…', 'Alarm. Snooze. Alarm.'], run: (s, c, out) => sleepAction(s, c, out) }),
  A({ id: 'nap', venue: 'home', emoji: '💤', label: 'Power nap', note: '40 minutes. Wake up confused.', mins: 40, cooldown: 60, fx: { energy: 20 }, lines: ['You woke up not knowing what year it is. Energised though.'] }),
  A({ id: 'cuppa', venue: 'home', emoji: '🫖', label: 'Put the kettle on', note: 'Uses a teabag. Fixes most things.', mins: 15, fx: { mood: 6, warmth: 12, energy: 4 }, req: (s) => (s.inv.teabags < 1 ? 'No teabags. A national emergency. Kwik Mart sells them.' : !hasPower(s) ? 'The kettle needs electric. The meter’s empty: top up at Kwik Mart.' : null), lines: ['You have a cup of tea. Everything is, briefly, fine.', 'Milk in after. Correct. Biscuit dunked. Perfect.'], run: (s) => { s.inv.teabags--; } }),
  A({ id: 'shower', venue: 'home', emoji: '🚿', label: 'Shower', note: 'The water pressure of a sad sigh.', mins: 15, fx: { hygiene: 50, warmth: 4 }, lines: ['Clean! The shower went hot-cold-hot like a game show.'], run: (s, _c, out, r) => { if (s.home !== 'sofa' && s.meter <= 0) { gainMoodlet(s, 'cold_shower', out); applyFx(s, { warmth: -20 }); r.tone = 'bad'; return 'The meter’s on emergency credit so the immersion’s off. Freezing. You screamed a bit. Clean though.'; } } }),
  A({ id: 'heating', venue: 'home', emoji: '♨️', label: 'Stick the heating on', note: 'Uses £1.20 of meter credit. Keeps the damp down.', price: '⚡£1.20', mins: 60, fx: { warmth: 40, mood: 4 }, moodlet: 'toasty', hidden: (s) => s.home === 'sofa', req: (s) => (s.meter < 1.2 ? 'Not enough on the meter. Top up at Kwik Mart.' : null), lines: ['The radiators clank like a ghost in chains, then: warmth. Glorious, expensive warmth.', 'You stood with your back against the radiator like a lizard on a rock.'], run: (s) => { s.meter = Math.round((s.meter - 1.2) * 100) / 100; s.flags.heatedDay = london().dateKey; s.damp = Math.max(0, s.damp - 4); } }),
  A({ id: 'window', venue: 'home', emoji: '🪟', label: 'Open the windows', note: 'Airs out the damp. Lets the cold in.', mins: 10, cooldown: 30, fx: { warmth: -12 }, hidden: (s) => s.home === 'sofa', lines: ['A gust of fresh(ish) air. Diesel, takeaway, rain. The damp retreats slightly.'], run: (s) => { s.damp = Math.max(0, s.damp - 10); } }),
  A({ id: 'bleach', venue: 'home', emoji: '🧴', label: 'Bleach the mould', note: '£3 of bleach. Smells like a swimming pool.', mins: 30, cost: 3, hidden: (s) => s.home === 'sofa' || s.damp < 20, lines: ['You scrubbed Kevin the mould patch off the window frame. He’ll be back. They always come back.'], run: (s) => { s.damp = Math.max(0, s.damp - 35); removeMoodlet(s, 'mouldy'); } }),
  A({ id: 'damptext', venue: 'home', emoji: '💬', label: 'Text the landlord about the damp', note: 'Free. Hope springs eternal.', mins: 5, cooldown: 24 * 60, hidden: (s) => s.home === 'sofa' || s.damp < 30, lines: [''], run: (s, _c, out, r) => { const ll = (_c.city ?? ACTIVE_CITY).homes[s.home].landlord; if (chance(0.25)) { s.damp = 0; out.push({ type: 'phone', from: ll, text: 'Sending Steve round with a dehumidifier and some anti-mould paint. Don’t say I never do anything for you.', tone: 'good', quiet: true }); r.tone = 'good'; return 'Miracle: he sent Steve. Steve painted over it. Fixed! (For now.)'; } out.push({ type: 'phone', from: ll, text: pick(['That’s condensation mate. Open a window. And stop breathing so much.', 'Have you tried drying your clothes outside? (It’s raining, I know.)', 'Will get someone to look at it. (He will not.)']), tone: 'bad', quiet: true }); r.tone = 'bad'; return 'He replied. It was not helpful.'; } }),
  A({ id: 'checkmeter', venue: 'home', emoji: '🔌', label: 'Check the meter', note: 'Squint at a tiny screen in a cupboard.', mins: 4, hidden: (s) => s.home === 'sofa', lines: [''], run: (s) => (s.meter > 0 ? `£${s.meter.toFixed(2)} credit. That’s about ${Math.max(1, Math.floor(s.meter / 2.2))} day(s) of lights and fridge, or ${Math.floor(s.meter / 1.2)} goes of the heating. Damp: ${Math.round(s.damp)}%.` : s.meter > -EMERGENCY_CREDIT ? `EMERGENCY CREDIT: £${(s.meter + EMERGENCY_CREDIT).toFixed(2)} left. It’s flashing at you. Top up at Kwik Mart.` : 'The screen says “OFF”. So is your electric. Kwik Mart, now.') }),
  A({ id: 'beans', venue: 'home', emoji: '🥫', label: 'Beans on toast', note: '80p from the cupboard.', mins: 15, cost: 0.8, fx: { hunger: 30, mood: 3, warmth: 4 }, lines: ['Cheese on top. You are a gourmet.', 'Beans on toast. The national dish of “I can’t be bothered”.'] }),
  ...OWNING_ACTIONS,
  ...CAR_ACTIONS,
  ...TIER3_ACTIONS,
  ...PET_ACTIONS,
  A({ id: 'doomscroll', venue: 'home', emoji: '📱', label: 'Doomscroll in bed', note: 'Social-ish. Mood-ish.', mins: 60, fx: { social: 8, mood: -4, energy: -2 }, lines: ['You watched 40 videos of people pressure-washing patios. No regrets. Some regrets.'] }),
];

// PureGrind bills members every Monday, used or not. Mostly not.
weeklyHooks.push((s, out) => {
  if (!s.owned.items.includes('gym')) return;
  if (s.money >= 20) {
    s.money = Math.round((s.money - 20) * 100) / 100;
    out.push({ type: 'phone', from: 'PureGrind 24/7', text: pick(['Your weekly membership (£20) has been taken. We noticed you haven’t been in. We’re not angry, just disappointed. 💪', '£20 membership collected! Remember: the only bad workout is the one you didn’t do (which is all of them, this week).', 'Membership renewed (£20). Fun fact: you’ve paid £2.86 per day to own a lanyard.']), tone: 'info', quiet: true });
  } else {
    s.owned.items = s.owned.items.filter((x) => x !== 'gym');
    out.push({ type: 'phone', from: 'PureGrind 24/7', text: 'Your payment failed so your membership’s been frozen. Honestly? Probably for the best.', tone: 'bad', quiet: true });
  }
});

export const ACTION_BY_ID: Record<string, ActionDef> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

/** Which venue template a building uses (homes share one list). */
export function placeKey(placeId: string, kind: string, city: CityDef = ACTIVE_CITY): VenueKind {
  const b = city.places.find((x) => x.id === placeId);
  return b ? venueOf(b) : ((kind || placeId) as VenueKind);
}

/**
 * The action menu for a building: its venue template, minus building-restricted
 * one-offs that aren't for this door, with the city's flavour overrides applied.
 */
export function actionsFor(place: Building | string, kind?: string, city: CityDef = ACTIVE_CITY): ActionDef[] {
  const b = typeof place === 'string' ? city.places.find((x) => x.id === place) : place;
  const venue: VenueKind = b ? venueOf(b) : ((kind || (place as string)) as VenueKind);
  const id = b?.id ?? (place as string);
  return ACTIONS.filter(
    (a) => (Array.isArray(a.venue) ? a.venue.includes(venue) : a.venue === venue) && (!a.buildings || a.buildings.includes(id)),
  ).map((a) => {
    const f = city.actionFlavour?.[`${a.id}@${id}`] ?? city.actionFlavour?.[a.id];
    return f ? { ...a, ...f } : a;
  });
}
/** Which price category an action belongs to (for city divergence + mayor policies). */
const VENUE_CATEGORY: Partial<Record<VenueKind, PriceCategory>> = {
  bakery: 'food', cafe: 'food', chicken: 'food', takeaway: 'food', kebab: 'food', chippy: 'food', market: 'food',
  pub: 'drink', gig: 'drink',
  cornershop: 'essentials', launderette: 'essentials', barber: 'essentials', charity: 'essentials', pawn: 'essentials', home: 'essentials', library: 'essentials',
  gym: 'leisure', arcade: 'leisure', gallery: 'leisure', records: 'leisure', bookies: 'leisure',
};
const ACTION_CATEGORY: Record<string, PriceCategory> = { roast: 'food', quiz: 'leisure', quizmachine: 'leisure', pool: 'leisure' };
/** Already city-priced via actionFlavour (the pint!): divergence must not double-count. Mayor policy still applies. */
const CITY_PRICED = new Set(['pint', 'round', 'justone', 'gig-pint']);
/** Stakes and cash conversions are never price-modded: a £1 stake is a £1 stake in every city. */
const NEVER_MODDED = new Set(['slots', 'roulette-red', 'roulette-black', 'roulette-green', 'scratch', 'horse', 'acca', 'oystertop', 'meter10', 'meter20', 'joingym']);
export function priceCategoryOf(a: ActionDef): PriceCategory | null {
  if (NEVER_MODDED.has(a.id)) return null;
  if (ACTION_CATEGORY[a.id]) return ACTION_CATEGORY[a.id];
  for (const v of [a.venue].flat()) if (VENUE_CATEGORY[v]) return VENUE_CATEGORY[v];
  return null;
}
/**
 * What an action costs here, now: base (or city flavour) price × this city's
 * divergence for its category × the mayor's policy in force. This is where
 * "Hartlepool food is cheaper" and "cheap-pints week" become real numbers.
 */
export function actionCost(s: SaveState, a: ActionDef, c: ActionCtx): number {
  const base = a.costFn ? a.costFn(s, c) : a.cost ?? 0;
  if (base <= 0) return base;
  const cat = priceCategoryOf(a);
  if (!cat) return base;
  const city = c.city ?? ACTIVE_CITY;
  let mult = policyPriceMult(s, cat, city.id);
  if (!CITY_PRICED.has(a.id)) mult *= city.divergence?.priceMods[cat] ?? 1;
  return Math.round(base * mult * 100) / 100;
}

/** Why you can't do it right now (or null if you can). */
export function blockReason(s: SaveState, a: ActionDef, c: ActionCtx, t = now()): string | null {
  if (!a.anytime && typeof a.venue === 'string' && !placeOpen(a.venue, c.t, c.city)) return `Shut. Open ${PLACE_HOURS[a.venue]!.label}. It’s ${c.t.label}.`;
  if (!openNow(a.hours, c.t)) return `Open ${hh(a.hours![0])}–${hh(a.hours![1])}. It’s ${c.t.label.slice(4)}.`;
  const cd = s.cooldowns[a.id] ?? 0;
  if (cd > t) return `Done that recently. Again in ${Math.ceil((cd - t) / 60000)} min.`;
  const cost = actionCost(s, a, c);
  if (cost > s.money) return 'Card declined. The cashier gives you The Look.';
  return a.req?.(s, c) ?? null;
}
export const isHidden = (s: SaveState, a: ActionDef, c: ActionCtx) => !!a.hidden?.(s, c);
export const secsFor = (a: ActionDef) => actionSecs(a.mins);

export interface ActionOutcome {
  text: string;
  tone: Tone;
  deltas: { k: string; v: number; money?: boolean }[];
  moodlets: string[];
}

/** Do it. Mutates s, pushes events, returns what happened (for the result card). */
export function completeAction(s: SaveState, a: ActionDef, c: ActionCtx, out: GameEvent[]): ActionOutcome {
  const before = { money: s.money, hunger: s.hunger, energy: s.energy, social: s.social, hygiene: s.hygiene, warmth: s.warmth, mood: effectiveMood(s, c.raining) };
  const mBefore = new Set(s.moodlets.filter((m) => m.until > s.life).map((m) => m.id));
  const cost = actionCost(s, a, c);
  const r: RunInfo = { tone: a.gig ? 'good' : 'info', refund: false, extraPay: 0 };
  if (!a.noPass) passTime(s, a.mins, { raining: c.raining, outdoors: !!a.outdoors });
  s.money = Math.round((s.money - cost) * 100) / 100;
  if (a.fx) applyFx(s, a.fx);
  if (a.skill) gainSkill(s, a.skill[0], a.skill[1]);
  if (a.moodlet) gainMoodlet(s, a.moodlet, out);
  const custom = a.run?.(s, c, out, r);
  if (r.refund) s.money = Math.round((s.money + cost) * 100) / 100;
  let pay = r.extraPay;
  if (a.gig) pay += Math.round((a.gig[0] + Math.random() * (a.gig[1] - a.gig[0])) * 100) / 100;
  if (pay) {
    s.money = Math.round((s.money + pay) * 100) / 100;
    if (!r.notEarned) {
      s.stats.earned += pay;
      s.uc.weekEarned += pay;
    }
  }
  if (a.cooldown && !r.refund) s.cooldowns[a.id] = now() + a.cooldown * 60000;
  if (a.goal && !r.refund) completeGoal(s, a.goal, out);
  if (a.gossip && !r.refund) out.push({ type: 'gossip', key: a.gossip });
  s.stats.actions++;
  const text = (typeof custom === 'string' && custom) || pick(a.lines) || 'Done.';
  const deltas: ActionOutcome['deltas'] = [];
  const dm = Math.round((s.money - before.money) * 100) / 100;
  if (dm) deltas.push({ k: '£', v: dm, money: true });
  const icon: Record<string, string> = { hunger: '🍔', energy: '⚡', social: '💬', hygiene: '🫧', warmth: '🧣' };
  for (const k of ['hunger', 'energy', 'social', 'hygiene', 'warmth'] as const) {
    const d = Math.round(s[k] - before[k]);
    // skip the background drift of needs the action didn't touch
    if (Math.abs(d) >= (a.fx?.[k] ? 1 : 4)) deltas.push({ k: icon[k], v: d });
  }
  const md = Math.round(effectiveMood(s, c.raining) - before.mood);
  if (Math.abs(md) >= 1) deltas.push({ k: '🙂', v: md });
  const moodlets = s.moodlets.filter((m) => m.until > s.life && !mBefore.has(m.id) && MOODLETS[m.id]).map((m) => m.id);
  return { text, tone: r.tone, deltas, moodlets };
}

// ------------------------------------------------------------------ sleep
function sleepAction(s: SaveState, c: ActionCtx, out: GameEvent[]): string {
  const home = (c.city ?? ACTIVE_CITY).homes[s.home];
  const night = c.t.hh >= 21 || c.t.hh < 9;
  const cold = s.home !== 'sofa' && s.meter <= 0;
  passTime(s, 480, { raining: false, outdoors: false, sleeping: true, rate: 0.35 });
  const comfort = s.home === 'sofa' ? null : homeComfort(s);
  const target = (home.sleepEnergy + (comfort?.sleepEnergy ?? 0)) * (night ? 1 : 0.75) * (cold ? 0.8 : 1);
  s.energy = Math.max(s.energy, Math.min(100, target));
  applyFx(s, { mood: home.sleepMood + 4 + (comfort?.mood ?? 0), warmth: comfort?.warmth ?? 0, social: comfort?.social ?? 0 });
  removeMoodlet(s, 'hungover');
  if (s.home === 'sofa') {
    gainMoodlet(s, 'sofa_back', out);
    return `You slept on ${home.landlord}’s sofa. Something sat on your face at 4am.`;
  }
  if (cold) {
    gainMoodlet(s, 'cold_flat', out);
    return 'You slept in a coat because the meter’s run dry. Top up at Kwik Mart.';
  }
  if (hasMoodlet(s, 'mouldy') || s.damp >= 60) {
    gainMoodlet(s, 'mouldy', out);
    return 'You slept, but the damp patch watched you all night.';
  }
  if (night) {
    gainMoodlet(s, 'well_rested', out);
    return 'Eight hours. Actual, proper sleep. You feel like a new person (a tired new person).';
  }
  return 'A daytime sleep. You woke up at dusk feeling like a Victorian ghost. Less restful than a proper night.';
}
