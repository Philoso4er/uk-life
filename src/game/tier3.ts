// Tier 3 depth & agency (quality plan #13/#17/#19), client-side edition:
// player businesses you buy and run (prices, staff NPCs, weekly P&L),
// buy-your-own-home (outright or mortgage; owned exemption already in
// economy.ts billing), and the home showcase (furniture, visits, likes).
// The economy is still client-side like everything else — no server table —
// so numbers are tuned as a single-player loop that other players can see
// (presence showcase score, Natter posts), not as a shared market.
import type { ActionDef } from './actions';
import type { CityDef, FurnKind, VenueKind } from './city';
import { cityById } from './cities';
import { completeGoal, dailyHooks, gainMoodlet, money, pick, weeklyHooks, type GameEvent } from './economy';
import { applyFx } from './needs';
import { london, now } from './time';
import type { BusinessState, BusinessType, HomeId, SaveState } from './types';

const r2 = (n: number) => Math.round(n * 100) / 100;
const earn = (s: SaveState, n: number) => {
  s.money = r2(s.money + n);
  if (n > 0) {
    s.stats.earned = r2(s.stats.earned + n);
    s.uc.weekEarned = r2(s.uc.weekEarned + n);
  }
};
export const tier3Of = (s: SaveState) => (s.tier3 ??= { businesses: [], showcase: { open: false, furniture: [], visits: 0, likes: 0 } });

// ------------------------------------------------------------------ businesses
export interface BusinessDef {
  type: BusinessType;
  emoji: string;
  label: string;
  /** venue kinds where this business trades / its actions appear */
  venues: VenueKind[];
  /** buy-in at rentScale 1 */
  buy: number;
  /** weekly pitch/lease at rentScale 1 */
  rent: number;
  /** weekly gross at standard prices, full staffing, reputation 50, rentScale 1 */
  gross: number;
  staffRole: string;
  /** fraction of the full weekly wage (a stall hand is part-time pitch help) */
  wageFactor: number;
  blurb: string;
  names: string[];
}
export const BUSINESSES: BusinessDef[] = [
  { type: 'stall', emoji: '🧺', label: 'Market stall', venues: ['market', 'plaza', 'cornershop'], buy: 900, rent: 70, gross: 430, staffRole: 'stall hand', wageFactor: 0.5, blurb: 'A pitch, a gazebo, and strong opinions about change for a twenty.', names: ['Dee’s Deals', 'The Good Stall', 'Bargain Basement-ish', 'Two For A Fiver'] },
  { type: 'cafe', emoji: '☕', label: 'Café lease', venues: ['cafe', 'bakery'], buy: 5000, rent: 240, gross: 960, staffRole: 'barista', wageFactor: 1, blurb: 'Oat milk, laptop people, and a queue that judges your spelling.', names: ['The Daily Grind-ish', 'Flat White Lies', 'Café Ordinary', 'Steam & Regret'] },
  { type: 'shop', emoji: '🏪', label: 'Corner shop lease', venues: ['cornershop'], buy: 6500, rent: 280, gross: 1120, staffRole: 'shop assistant', wageFactor: 1, blurb: 'Milk, scratchcards, and knowing everyone’s business by Tuesday.', names: ['Kwik-ish Mart', 'The Corner Office', 'Open All Hours-ish', 'Milk & More-ish'] },
  { type: 'gym', emoji: '🏋️', label: 'Gym lease', venues: ['gym'], buy: 8000, rent: 340, gross: 1320, staffRole: 'trainer', wageFactor: 1, blurb: 'January promises, February ghosts, one man who never racks his weights.', names: ['PureGrind-ish', 'Sweat Equity', 'The January Club', 'Reps & Regret'] },
  { type: 'pub', emoji: '🍺', label: 'Pub lease', venues: ['pub'], buy: 10000, rent: 420, gross: 1650, staffRole: 'bar staff', wageFactor: 1, blurb: 'Quiz nights, regulars with designated stools, a cellar with opinions.', names: ['The Leaky Brolly Arms', 'The Dog & Dashboard', 'The Last Orders', 'The Crown & Crumpet'] },
];
export const BUSINESS_BY_TYPE: Record<BusinessType, BusinessDef> = Object.fromEntries(BUSINESSES.map((b) => [b.type, b])) as Record<BusinessType, BusinessDef>;
export const MAX_BUSINESSES = 3;
export const MAX_STAFF = 3;
export const STAFF_WAGE = 110; // full-time wage per staff member per week at rentScale 1
export const PRICE_TIERS = [
  { label: 'Budget', gross: 0.85, rep: 4 },
  { label: 'Standard', gross: 1, rep: 0 },
  { label: 'Premium', gross: 1.28, rep: -5 },
] as const;

const scale = (city: CityDef) => 0.55 + 0.45 * city.economy.rentScale;
export const businessBuyPrice = (type: BusinessType, city: CityDef) => Math.round(BUSINESS_BY_TYPE[type].buy * scale(city));
export const businessRent = (type: BusinessType, city: CityDef) => Math.round(BUSINESS_BY_TYPE[type].rent * scale(city));
/**
 * Weekly wage for one staff member: city-scaled like takings/lease (it used
 * to be a flat £110 everywhere, so a Hartlepool stall hand cost London
 * money), and part-time for a stall hand. Before this, every stall hire
 * lost money in every city; now the first hire pays for itself everywhere
 * and later hires diminish (see empire-careers tests).
 */
export const staffWage = (type: BusinessType, city: CityDef) =>
  Math.round(STAFF_WAGE * scale(city) * BUSINESS_BY_TYPE[type].wageFactor);
/** The stall-first ladder, priced for this city against the £120 you start with. */
export function empireLadderCopy(city: CityDef): string {
  const rungs = BUSINESSES.map((d) => `${d.emoji} ${d.label} ${money(businessBuyPrice(d.type, city))}`).join(' → ');
  return `You start with £120, so shifts come first — then the ladder in ${city.shortName}: ${rungs}. Stall first: cheapest in, part-time staff, Monday statements.`;
}
export const businessValue = (b: BusinessState) => {
  const city = cityById(b.city);
  return Math.round(businessBuyPrice(b.type, city) * (0.45 + b.reputation / 200));
};
export const businessesIn = (s: SaveState, cityId: string) => tier3Of(s).businesses.filter((b) => b.city === cityId);
export const businessHere = (s: SaveState, cityId: string, venues: VenueKind[]) =>
  businessesIn(s, cityId).find((b) => BUSINESS_BY_TYPE[b.type].venues.some((v) => venues.includes(v)));

/** Staff NPC names are derived from the business id, so they never need storing. */
const STAFF_NAMES = ['Blessing', 'Callum', 'Dana', 'Emeka', 'Freya', 'Goran', 'Hana', 'Idris', 'Jodie', 'Kian', 'Lena', 'Marco', 'Nia', 'Owen', 'Paloma', 'Reece'];
export function staffNames(b: BusinessState): string[] {
  let h = 0;
  for (const c of b.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out: string[] = [];
  for (let i = 0; i < b.staff; i++) out.push(STAFF_NAMES[(h + i * 5) % STAFF_NAMES.length]);
  return out;
}

export interface BusinessWeek {
  gross: number;
  stock: number;
  rent: number;
  wages: number;
  net: number;
}
/** Expected weekly P&L (before the random wobble), for the phone app forecast. */
export function businessForecast(b: BusinessState): BusinessWeek {
  const city = cityById(b.city);
  const def = BUSINESS_BY_TYPE[b.type];
  const staffFactor = [0.55, 0.85, 1.1, 1.3][b.staff] ?? 1;
  const repFactor = 0.6 + b.reputation / 125;
  const gross = Math.round(def.gross * scale(city) * PRICE_TIERS[b.priceTier].gross * staffFactor * repFactor);
  const stock = Math.round(gross * 0.35);
  const rent = businessRent(b.type, city);
  const wages = b.staff * staffWage(b.type, city);
  return { gross, stock, rent, wages, net: gross - stock - rent - wages };
}

export function buyBusiness(s: SaveState, type: BusinessType, city: CityDef, out: GameEvent[]): string | null {
  const t3 = tier3Of(s);
  if (t3.businesses.length >= MAX_BUSINESSES) return `You already run ${MAX_BUSINESSES} businesses. Even Josh thinks that’s a lot.`;
  if (t3.businesses.some((b) => b.type === type && b.city === city.id)) return `You already run a ${BUSINESS_BY_TYPE[type].label.toLowerCase()} in ${city.shortName}.`;
  const price = businessBuyPrice(type, city);
  if (s.money < price) return `Card declined. The ${BUSINESS_BY_TYPE[type].label.toLowerCase()} is ${money(price)} in ${city.shortName}.`;
  s.money = r2(s.money - price);
  const def = BUSINESS_BY_TYPE[type];
  const b: BusinessState = {
    id: Math.random().toString(36).slice(2, 10),
    type,
    city: city.id,
    name: pick(def.names),
    priceTier: 1,
    staff: type === 'stall' ? 0 : 1,
    reputation: 50,
    opened: london(now()).dateKey,
    building: [...city.buildings].sort((a,b2)=>def.venues.indexOf((a as {venue?:VenueKind}).venue ?? (a.kind as VenueKind))-def.venues.indexOf((b2 as {venue?:VenueKind}).venue ?? (b2.kind as VenueKind))).find((x) => def.venues.includes((x as {venue?:VenueKind}).venue ?? (x.kind as VenueKind)))?.id,
    lastNet: 0,
    weeks: 0,
  };
  t3.businesses.push(b);
  completeGoal(s, 'empire', out);
  gainMoodlet(s, 'smug', out);
  out.push({ type: 'gossip', key: 'business' });
  out.push({ type: 'phone', from: 'Fleecems Commercial-ish', text: `Congratulations! ${b.name} (${def.label}, ${city.shortName}) is yours for ${money(price)}. Lease ${money(businessRent(type, city))}/week, statement every Monday. Set prices and hire staff in 📱 → Empire.`, tone: 'good' });
  return null;
}

export function sellBusiness(s: SaveState, id: string, out: GameEvent[]): string | null {
  const t3 = tier3Of(s);
  const i = t3.businesses.findIndex((b) => b.id === id);
  if (i < 0) return 'No such business.';
  const [b] = t3.businesses.splice(i, 1);
  const value = businessValue(b);
  earn(s, value);
  out.push({ type: 'phone', from: 'Fleecems Commercial-ish', text: `${b.name} sold for ${money(value)}. The new owner immediately changed the sign and raised prices.`, tone: 'info', quiet: true });
  return null;
}

export function setPriceTier(s: SaveState, id: string, tier: 0 | 1 | 2): string | null {
  const b = tier3Of(s).businesses.find((x) => x.id === id);
  if (!b) return 'No such business.';
  b.priceTier = tier;
  return null;
}

export function hireStaff(s: SaveState, id: string): string | null {
  const b = tier3Of(s).businesses.find((x) => x.id === id);
  if (!b) return 'No such business.';
  if (b.staff >= MAX_STAFF) return 'Full rota. Any more staff and they’d outnumber the customers.';
  b.staff += 1;
  return null;
}
export function fireStaff(s: SaveState, id: string): string | null {
  const b = tier3Of(s).businesses.find((x) => x.id === id);
  if (!b) return 'No such business.';
  if (b.staff <= 0) return 'It’s just you. You can’t fire yourself (you’ve tried).';
  b.staff -= 1;
  return null;
}

/** Monday statement for every business, wherever you are standing. */
export function businessWeek(s: SaveState, out: GameEvent[], rand: () => number = Math.random) {
  for (const b of tier3Of(s).businesses) {
    const f = businessForecast(b);
    const gross = Math.round(f.gross * (0.85 + rand() * 0.3));
    const stock = Math.round(gross * 0.35);
    const net = gross - stock - f.rent - f.wages;
    b.lastNet = net;
    b.weeks += 1;
    b.reputation = Math.max(0, Math.min(100, b.reputation + PRICE_TIERS[b.priceTier].rep + (b.staff === 0 ? -2 : 1)));
    earn(s, net);
    const city = cityById(b.city);
    const staff = staffNames(b);
    out.push({
      type: 'phone',
      from: b.name,
      text: `${BUSINESS_BY_TYPE[b.type].emoji} Weekly statement · ${city.shortName}. ${net >= 0 ? `You made ${money(net)}.` : `You LOST ${money(-net)}.`} Reputation ${Math.round(b.reputation)}/100${staff.length ? ` · ${staff.join(', ')} on the rota` : ' · just you, grafting'}.${b.reputation < 25 ? ' Reviews mention the prices. And the vibes.' : b.reputation > 80 ? ' Five stars. Someone called it “a hidden gem”.' : ''}`,
      tone: net >= 0 ? 'good' : 'bad',
      lines: [
        { label: `Takings · ${b.name}`, amount: -gross },
        { label: 'Stock', amount: stock },
        { label: `Lease/pitch · ${city.shortName}`, amount: f.rent },
        ...(f.wages ? [{ label: `Wages (${b.staff} staff)`, amount: f.wages }] : []),
      ],
      quiet: false,
    });
  }
}
weeklyHooks.push(businessWeek);
/** Daily life: a customer review most days, nudging reputation (no money — Monday settles). */
export function businessDay(s: SaveState, out: GameEvent[], rand: () => number = Math.random) {
  for (const b of tier3Of(s).businesses) {
    if (rand() > 0.55) continue;
    const good = rand() < 0.35 + b.reputation / 200 + (b.priceTier === 0 ? 0.15 : b.priceTier === 2 ? -0.15 : 0);
    b.reputation = Math.max(0, Math.min(100, b.reputation + (good ? 2 : -2)));
    const staff = staffNames(b);
    out.push({ type:'phone', from:b.name, quiet:true, tone:good?'good':'bad',
      text: good ? `⭐⭐⭐⭐⭐ “${staff[0] ?? 'The owner'} was lovely. Will be back.” Reputation ${Math.round(b.reputation)}/100.` : `⭐ “Prices?? In this economy?” Reputation ${Math.round(b.reputation)}/100. Check prices/staff in Empire.` });
  }
}
dailyHooks.push((s,out,_d,missed)=>{ if(!missed) businessDay(s,out); });
export function rebrandBusiness(s: SaveState, id: string): string | null {
  const b = tier3Of(s).businesses.find((x)=>x.id===id); if(!b) return 'No such business.';
  const names = BUSINESS_BY_TYPE[b.type].names; const i = names.indexOf(b.name);
  b.name = names[(i+1)%names.length]; b.reputation = Math.max(0,b.reputation-2); return null;
}

// ------------------------------------------------------------------ own home
/** Purchase price per tier, scaled by city (London brutal, Hartlepool doable). */
const HOME_BASE_PRICE: Record<Exclude<HomeId, 'sofa'>, number> = { flatshare: 9000, studio: 16000, onebed: 28000 };
export const homePrice = (home: HomeId, city: CityDef) => (home === 'sofa' ? 0 : Math.round(HOME_BASE_PRICE[home] * scale(city)));
export const MORTGAGE_DEPOSIT = 0.2;
export const mortgageQuote = (home: HomeId, city: CityDef) => {
  const price = homePrice(home, city);
  const deposit = Math.round(price * MORTGAGE_DEPOSIT);
  const balance = price - deposit;
  // ~52 weekly payments with interest baked in; lands near the rent it replaces
  const weekly = Math.round((balance / 52) * 1.15);
  return { price, deposit, balance, weekly };
};

/**
 * Buy the home tier outright or on a mortgage. Sets ownsHome, so Monday
 * billing drops the rent (council tax + any mortgage payment remain).
 */
export function buyHome(s: SaveState, home: Exclude<HomeId, 'sofa'>, city: CityDef, mortgage: boolean, out: GameEvent[]): string | null {
  if (s.ownsHome) return s.home === home ? 'You already own this place. Sell it first if you want to move.' : 'You already own a place here. Sell it first — no losing your equity by accident.';
  const q = mortgageQuote(home, city);
  const upfront = mortgage ? q.deposit : q.price;
  if (s.money < upfront) return mortgage ? `Deposit is ${money(q.deposit)} (20% of ${money(q.price)}). The bank says “computer says no”.` : `That’s ${money(q.price)} outright in ${city.shortName}. Card declined.`;
  s.money = r2(s.money - upfront);
  s.home = home;
  s.ownsHome = true;
  s.rent = 0;
  s.arrears = 0;
  s.damp = Math.min(s.damp, 20);
  s.mortgageBalance = mortgage ? q.balance : 0;
  s.mortgageWeekly = mortgage ? q.weekly : 0;
  gainMoodlet(s, 'smug', out);
  out.push({ type: 'gossip', key: 'homeowner' });
  out.push({
    type: 'phone',
    from: 'Fleecems Mortgages-ish',
    text: mortgage
      ? `🏠 You own ${city.homes[home].name}, ${city.shortName}! Deposit ${money(q.deposit)} paid, mortgage ${money(q.weekly)}/week (${money(q.balance)} to go). No more rent — council tax and the meter remain, because Britain. Furnish it in 📱 → My Stuff → Home showcase, then host an open house at home.`
      : `🏠 You own ${city.homes[home].name}, ${city.shortName}, OUTRIGHT for ${money(q.price)}. No rent, no mortgage. Just council tax, the meter, and telling everyone at parties. Furnish it in 📱 → My Stuff → Home showcase.`,
    tone: 'good',
  });
  return null;
}

/** Sell your owned home back (60-80% by tier), clearing any mortgage first. */
export function sellHome(s: SaveState, city: CityDef, out: GameEvent[]): string | null {
  if (!s.ownsHome || s.home === 'sofa') return 'You don’t own this place.';
  const price = homePrice(s.home, city);
  const gross = Math.round(price * 0.75);
  const net = gross - s.mortgageBalance;
  if (net < 0 && s.money < -net) return `Negative equity: selling leaves ${money(-net)} of mortgage to cover and you haven't got it. Pay the mortgage down first.`;
  const name = city.homes[s.home].name;
  earn(s, net);
  s.home = 'sofa';
  s.ownsHome = false;
  s.rent = 0;
  s.arrears = 0;
  s.mortgageBalance = 0;
  s.mortgageWeekly = 0;
  out.push({ type: 'phone', from: 'Fleecems Lettings', text: `${name} sold for ${money(gross)}${net < 0 ? `, mortgage cleared, ${money(-net)} shortfall paid from your account` : net < gross ? `, mortgage cleared, ${money(net)} in your account` : ''}. Back to ${city.homes.sofa.landlord}’s sofa. The cat has kept your spot warm.`, tone: 'info', quiet: true });
  return null;
}

// ------------------------------------------------------------------ showcase
export interface Furniture {
  id: string;
  emoji: string;
  name: string;
  price: number;
  points: number;
  blurb: string;
  furn: { k: FurnKind; x: number; y: number; w: number; h: number; c?: string; label?: string };
}
export const FURNITURE: Furniture[] = [
  { id: 'plant', emoji: '🪴', name: 'Monstera-ish plant', price: 25, points: 4, blurb: 'Alive, somehow. Guests will ask how.', furn: { k: 'plant', x: 9, y: 7, w: 1, h: 1 } },
  { id: 'rug2', emoji: '🧶', name: 'Big rug (ties the room together)', price: 70, points: 6, blurb: 'It really ties the room together.', furn: { k: 'rug', x: 3, y: 5, w: 3, h: 2, c: '#2e6f6a' } },
  { id: 'books', emoji: '📚', name: 'Bookshelf (books included)', price: 120, points: 8, blurb: 'Half read, half for show. Correct ratio.', furn: { k: 'books', x: 1, y: 5, w: 1, h: 2 } },
  { id: 'art', emoji: '🖼️', name: 'Framed local art', price: 150, points: 9, blurb: 'The high street, but make it gallery.', furn: { k: 'sign', x: 1, y: 0, w: 2, h: 1, label: 'ART' } },
  { id: 'sofa2', emoji: '🛋️', name: 'Proper sofa (not Dave’s)', price: 320, points: 12, blurb: 'Seats three. Naps like a dream.', furn: { k: 'sofa', x: 3, y: 6, w: 3, h: 1, c: '#31517d' } },
  { id: 'console', emoji: '🎮', name: 'Games console + big telly', price: 450, points: 14, blurb: 'FIFA nights at yours now. Obviously.', furn: { k: 'tv', x: 7, y: 7, w: 2, h: 1 } },
  { id: 'desk2', emoji: '🖥️', name: 'Battlestation desk', price: 380, points: 11, blurb: 'Two monitors. Zero emails answered faster.', furn: { k: 'desk', x: 9, y: 4, w: 2, h: 1, c: '#22262e' } },
  { id: 'piano', emoji: '🎹', name: 'Upright piano-ish', price: 900, points: 18, blurb: 'You play three songs. Guests request a fourth.', furn: { k: 'desk', x: 4, y: 3, w: 2, h: 1, c: '#17130f', label: 'PIANO' } },
];
export const FURNITURE_BY_ID: Record<string, Furniture> = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));

/** 0-100-ish showcase score: home tier + ownership + furniture + nice things. */
export function showcaseScore(s: SaveState): number {
  const tier = { sofa: 0, flatshare: 8, studio: 16, onebed: 26 }[s.home];
  const furn = tier3Of(s).showcase.furniture.reduce((a, id) => a + (FURNITURE_BY_ID[id]?.points ?? 0), 0);
  const items = s.owned.items.length * 2;
  return Math.min(100, tier + (s.ownsHome ? 10 : 0) + furn + items);
}
export const showcaseTitle = (score: number) =>
  score >= 80 ? 'Show home' : score >= 60 ? 'Proper pad' : score >= 40 ? 'Cosy gaff' : score >= 20 ? 'Getting there' : 'Student chic';

export function buyFurniture(s: SaveState, id: string, out: GameEvent[]): string | null {
  const f = FURNITURE_BY_ID[id];
  if (!f) return 'No such furniture.';
  if (s.home === 'sofa') return 'Dave says no. Get your own place first, then furnish it.';
  const sc = tier3Of(s).showcase;
  if (sc.furniture.includes(id)) return 'Already placed. The room is tied together.';
  if (s.money < f.price) return 'Card declined. The flat-pack stays in the shop.';
  s.money = r2(s.money - f.price);
  sc.furniture.push(id);
  gainMoodlet(s, 'new_kettle', out);
  out.push({ type: 'gossip', key: 'showcase' });
  return null;
}

/** Daily drop-ins while your showcase is open: visits, likes, the odd gift. */
export function showcaseDay(s: SaveState, out: GameEvent[], rand: () => number = Math.random) {
  const sc = tier3Of(s).showcase;
  if (!sc.open || s.home === 'sofa') return;
  const score = showcaseScore(s);
  if (rand() > 0.25 + score / 200) return;
  const visitors = 1 + Math.floor(rand() * (1 + score / 25));
  const likes = visitors + Math.floor(rand() * 3);
  sc.visits += visitors;
  sc.likes += likes;
  applyFx(s, { social: 6, mood: 3 });
  const gift = rand() < 0.3 ? 5 + Math.floor(rand() * 15) : 0;
  if (gift) earn(s, gift);
  out.push({
    type: 'phone',
    from: 'Home showcase',
    text: `🏡 ${visitors} neighbour${visitors > 1 ? 's' : ''} popped round your ${showcaseTitle(score).toLowerCase()} (${score}/100). ${likes} likes${gift ? ` and someone left ${money(gift)} “for the housewarming that never ends”` : ''}. Total visits: ${sc.visits}.`,
    tone: 'good',
    quiet: true,
  });
}
dailyHooks.push((s, out, _day, missed) => {
  if (!missed) showcaseDay(s, out);
});

// ------------------------------------------------------------------ actions
const A = (d: ActionDef) => d;
const bizHere = (s: SaveState, c: { city?: CityDef }, venues: VenueKind[]) => businessHere(s, (c.city ?? cityById(s.city)).id, venues);

export const TIER3_ACTIONS: ActionDef[] = [
  A({
    id: 'bizshift', venue: ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub'], emoji: '🧑‍💼', label: 'Work a shift at your business',
    note: 'Graft alongside your staff. Reputation up, till fuller.', mins: 90, cooldown: 12 * 60, fx: { energy: -14, hunger: -8, mood: 4 }, skill: ['graft', 0.15],
    hidden: (s, c) => !bizHere(s, c, ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub']),
    lines: [''],
    run: (s, c, out, r) => {
      const b = bizHere(s, c, ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub'])!;
      b.reputation = Math.min(100, b.reputation + 5);
      r.extraPay = Math.round(25 + b.reputation * 0.4);
      r.tone = 'good';
      out.push({ type: 'gossip', key: 'business' });
      return `You worked the floor at ${b.name}${b.staff ? ` with ${staffNames(b).join(', ')}` : ' (just you)'}. Regulars approved. Reputation ${Math.round(b.reputation)}/100.`;
    },
  }),
  A({
    id: 'bizcheck', venue: ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub'], emoji: '📊', label: 'Check the books',
    note: 'Forecast for Monday’s statement.', mins: 10,
    hidden: (s, c) => !bizHere(s, c, ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub']),
    lines: [''],
    run: (s, c) => {
      const b = bizHere(s, c, ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub'])!;
      const f = businessForecast(b);
      return `${b.name}: forecast takings ${money(f.gross)}, stock ${money(f.stock)}, lease ${money(f.rent)}, wages ${money(f.wages)} → net about ${money(f.net)}/week. Prices: ${PRICE_TIERS[b.priceTier].label}. Reputation ${Math.round(b.reputation)}/100. Manage it in 📱 → Empire.`;
    },
  }),
  A({
    id: 'forsale', venue: ['market', 'plaza', 'cafe', 'bakery', 'cornershop', 'gym', 'pub'], emoji: '🏷️', label: 'Spot the “for sale” sign',
    note: 'This place could be yours. Empire app has the ladder.', mins: 5, cooldown: 12 * 60, fx: { mood: 2 },
    hidden: (s, c) => {
      const city = c.city ?? cityById(s.city);
      return tier3Of(s).businesses.length >= MAX_BUSINESSES || !BUSINESSES.some((d) => !businessesIn(s, city.id).some((b) => b.type === d.type));
    },
    lines: [''],
    run: (s, c) => {
      const city = c.city ?? cityById(s.city);
      const next = BUSINESSES.find((d) => !businessesIn(s, city.id).some((b) => b.type === d.type))!;
      const price = businessBuyPrice(next.type, city);
      const have = s.money >= price
        ? `You have ${money(s.money)} — you could buy it today in 📱 → Empire.`
        : `You have ${money(s.money)}; ${money(price - s.money)} to go. A few good shifts, or a promotion.`;
      return `🏷️ “Business for sale.” Next rung here: ${next.emoji} ${next.label} for ${money(price)} in ${city.shortName} (lease ${money(businessRent(next.type, city))}/wk, staff ${money(staffWage(next.type, city))}/wk each). ${have} ${empireLadderCopy(city)}`;
    },
  }),
  A({
    id: 'openhse', venue: 'home', emoji: '🏡', label: 'Host an open house',
    note: 'Show off the gaff. Likes scale with your showcase score.', mins: 60, cooldown: 24 * 60, fx: { social: 14, mood: 6, energy: -8 },
    hidden: (s) => s.home === 'sofa',
    lines: [''],
    run: (s, _c, out, r) => {
      const sc = tier3Of(s).showcase;
      const score = showcaseScore(s);
      const visitors = 2 + Math.floor(score / 12);
      const likes = visitors + Math.floor(score / 8);
      sc.visits += visitors;
      sc.likes += likes;
      sc.open = true;
      r.tone = 'good';
      out.push({ type: 'post', text: `Open house at mine 🏡 ${showcaseTitle(score)} (${score}/100). ${visitors} neighbours came, nobody mentioned the damp. #showhome` });
      out.push({ type: 'gossip', key: 'showcase' });
      return `${visitors} people came round. ${likes} likes. Someone asked where the rug was from. Your showcase is now open for drop-ins (📱 → My Stuff).`;
    },
  }),
  A({
    id: 'tidyhome', venue: 'home', emoji: '🧹', label: 'Tidy for guests',
    note: 'Hide the laundry chair. Everyone has a laundry chair.', mins: 30, cooldown: 12 * 60, fx: { mood: 4, hygiene: 4, energy: -6 },
    hidden: (s) => s.home === 'sofa',
    lines: ['You tidied. The laundry chair is now just a chair. Guests will never know.', 'Cushions plumped, surfaces wiped, one mysterious smell Febrezed into submission.'],
  }),
];
