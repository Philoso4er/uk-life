// Ownable cars: an £800 banger up to an Italian-ish supercar. One car at a
// time (trade-ins welcome). A roadworthy car makes getting about town faster
// (engine.ts, outdoors only) and lets you drive yourself between UK cities
// for petrol money instead of the £24.50 advance single — Lagos is still a
// flight, sadly. The catch is the Monday bills: insurance, tax and the slow
// drip of things breaking. Miss three weeks and the clampers come.
//
// Buy/sell/repair live in two places, same core functions: the 📱 Amazin'
// "Motors" section (ui/CarShop.tsx) and the bus garage/depot door menu in
// every city (CAR_ACTIONS below), so the system is discoverable in-world.
//
// Persistence: SaveState.car is optional (like investments), so old saves,
// the localStorage save and the whole-save cloud sync all carry it without
// a migration; carOf() repairs junk shapes on read. The field is declared
// here via module augmentation to keep types.ts untouched while other
// systems are landing in it in parallel.
import type { ActionDef } from './actions';
import { gainMoodlet, intercityFare, isFlight, money, pick, weeklyHooks, type GameEvent } from './economy';
import { applyFx } from './needs';
import { now } from './time';
import type { SaveState } from './types';

export interface OwnedCar {
  /** catalogue id (see CARS) */
  id: string;
  /** 0-100; at 0 it won't start and every perk switches off until repaired */
  condition: number;
  /** Mondays of upkeep missed; perks off while > 0, clamped & towed at 3 */
  unpaid: number;
  /** real ms bought (for "owned since" flavour) */
  boughtAt: number;
  /** parked up: on foot outdoors until you get back in */
  parked?: boolean;
}
declare module './types' {
  interface SaveState {
    /** your car, if any (see cars.ts); absent/null = on foot like everyone else */
    car?: OwnedCar | null;
  }
}

export interface CarDef {
  id: string;
  emoji: string;
  name: string;
  /** short label for status lines / other players */
  short: string;
  price: number;
  /** outdoor movement multiplier vs walking (jogging is 1.55x) */
  speed: number;
  /** Monday insurance + tax + running costs */
  upkeep: number;
  /** petrol for one intercity drive (train advance single is £24.50) */
  petrol: number;
  /** compressed journey minutes driving intercity (train is 170) */
  driveMins: number;
  /** condition points lost per week just existing */
  wear: number;
  /** condition it comes with */
  startCondition: number;
  /** 1 banger … 5 supercar: drives gossip, pose rewards and smugness */
  clout: number;
  blurb: string;
}
export const CARS: CarDef[] = [
  { id: 'banger', emoji: '🚗', name: '2009 Corsa-ish banger', short: 'a banger', price: 800, speed: 1.6, upkeep: 18, petrol: 14, driveMins: 230, wear: 6, startCondition: 55, clout: 1, blurb: 'One careful owner (allegedly), 140k on the clock, a dent with a story. Starts most days. Faster than walking, cheaper than the train — just.' },
  { id: 'hatch', emoji: '🚙', name: 'Nearly-new Focus-ish hatch', short: 'a tidy hatch', price: 2400, speed: 1.85, upkeep: 26, petrol: 12, driveMins: 200, wear: 4, startCondition: 85, clout: 2, blurb: 'Air-con that works, Bluetooth that pairs, a boot that swallows a big shop. The sensible flex.' },
  { id: 'suv', emoji: '🛻', name: 'Qashqai-ish family SUV', short: 'a big SUV', price: 6500, speed: 2.05, upkeep: 42, petrol: 13, driveMins: 190, wear: 3, startCondition: 90, clout: 3, blurb: 'High driving position, heated seats, room for everyone and their opinions. You will park it badly, once, publicly.' },
  { id: 'exec', emoji: '🚘', name: 'German-ish exec saloon', short: 'an exec saloon', price: 15000, speed: 2.3, upkeep: 75, petrol: 15, driveMins: 175, wear: 3, startCondition: 95, clout: 4, blurb: 'Leather, silence, and indicators you will use out of spite. Natter will have views.' },
  { id: 'luxury', emoji: '🏎️', name: 'Italian-ish supercar', short: 'a supercar', price: 35000, speed: 2.6, upkeep: 160, petrol: 20, driveMins: 160, wear: 2, startCondition: 100, clout: 5, blurb: 'It does 0–60 before the bus doors close. Insurance costs more than rent. Worth it. Probably.' },
];
export const CAR_BY_ID: Record<string, CarDef> = Object.fromEntries(CARS.map((c) => [c.id, c]));

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Your car, repaired if the save shape is junk (unknown id = no car). Cheap: called per frame by the engine. */
export function carOf(s: SaveState): { def: CarDef; car: OwnedCar } | null {
  const c = s.car;
  if (!c || typeof c !== 'object') return null;
  const def = CAR_BY_ID[c.id];
  if (!def) {
    s.car = null;
    return null;
  }
  if (!Number.isFinite(c.condition)) c.condition = def.startCondition;
  c.condition = Math.max(0, Math.min(100, c.condition));
  if (!Number.isFinite(c.unpaid) || c.unpaid < 0) c.unpaid = 0;
  c.unpaid = Math.floor(c.unpaid);
  if (!Number.isFinite(c.boughtAt)) c.boughtAt = 0;
  c.parked = c.parked === true;
  return { def, car: c };
}

/** Perks (speed, driving intercity) need it running and the bills paid. */
export const carRoadworthy = (s: SaveState) => {
  const c = carOf(s);
  return !!c && c.car.condition > 0 && c.car.unpaid === 0;
};

/** Outdoor movement multiplier from your car (1 = on foot). Engine takes max(jog, this). */
export const carSpeedMult = (s: SaveState) => (carRoadworthy(s) && !carOf(s)!.car.parked ? carOf(s)!.def.speed : 1);
/** Park up / get back in. Returns toast line, or null if no car. */
export function toggleCarParked(s: SaveState): string | null {
  const c = carOf(s);
  if (!c) return null;
  c.car.parked = !c.car.parked;
  return c.car.parked ? `🅿️ Parked the ${c.def.name}. You're on foot — tap 🚗 to get back in.` : `${c.def.emoji} Back in the ${c.def.name}. Tap 🚗 to park and get out.`;
}
export const carParked = (s: SaveState) => !!carOf(s)?.car.parked;

/** What the street sees: status suffix for other players / life card. '' = no car. */
export const carStatus = (s: SaveState) => {
  const c = carOf(s);
  if (!c) return '';
  return c.car.condition <= 0 ? ` · ${c.def.emoji} broken-down ${c.def.short.replace(/^an? /, '')}` : ` · ${c.def.emoji} ${c.def.short}`;
};

/** Resale value right now, before any unpaid bills are deducted. */
export function carResale(s: SaveState): number {
  const c = carOf(s);
  if (!c) return 0;
  return Math.round(c.def.price * 0.62 * (0.45 + 0.55 * (c.car.condition / 100)));
}
/** Cash needed to buy `id` after trading in what you've got (negative = cash back on a downgrade). */
export function carBuyCost(s: SaveState, id: string): number {
  const def = CAR_BY_ID[id];
  if (!def) return Infinity;
  const cur = carOf(s);
  if (cur?.def.id === id) return Infinity; // already yours
  return def.price - (cur ? carResale(s) - cur.car.unpaid * cur.def.upkeep : 0);
}
/** Full repair to 100 condition. */
export function carRepairCost(s: SaveState): number {
  const c = carOf(s);
  if (!c || c.car.condition >= 100) return 0;
  return Math.max(40, Math.round(c.def.price * ((100 - c.car.condition) / 100) * 0.35));
}
export const carBillsDue = (s: SaveState) => {
  const c = carOf(s);
  return c ? c.car.unpaid * c.def.upkeep : 0;
};

const gossipKey = (def: CarDef) => (def.clout >= 4 ? 'car_fancy' : 'car');

/** Put the car in the save (payment already handled by the caller). Returns the celebration line. */
function grantCar(s: SaveState, def: CarDef, out: GameEvent[], tradedIn: boolean): string {
  s.car = { id: def.id, condition: def.startCondition, unpaid: 0, boughtAt: now() };
  gainMoodlet(s, def.clout >= 3 ? 'smug' : 'new_kettle', out);
  out.push({ type: 'gossip', key: gossipKey(def) });
  out.push({ type: 'phone', from: 'AutoFlogger Motors', text: `Sold! The ${def.name} is yours. Insurance, tax and running costs (${money(def.upkeep)}/wk) leave your account every Monday, same as rent. Keep on top of them: three missed weeks and the clampers take it.`, tone: 'good', quiet: true });
  return tradedIn
    ? `${def.emoji} Trade-in done. You drive away in the ${def.name} and don't look back. (You look back once.) Getting about town is faster now, and UK city trips cost petrol (${money(def.petrol)}) instead of the train.`
    : `${def.emoji} The ${def.name} is yours. Keys, V5-ish paperwork, and a little tree air freshener. Getting about town is faster now, and UK city trips cost petrol (${money(def.petrol)}) instead of the £24.50 train.`;
}

/** Buy (or trade in) from the phone. Returns an error string, or null. */
export function buyCar(s: SaveState, id: string, out: GameEvent[]): string | null {
  const def = CAR_BY_ID[id];
  if (!def) return 'That listing has vanished. Classic AutoFlogger.';
  const cur = carOf(s);
  if (cur?.def.id === id) return 'That’s already your car. It’s parked outside.';
  const cost = carBuyCost(s, id);
  if (cost > s.money) return `Card declined. You need ${money(cost)}${cur ? ' after trade-in' : ''}.`;
  s.money = r2(s.money - cost);
  const line = grantCar(s, def, out, !!cur);
  out.push({ type: 'toast', text: line, tone: 'good' });
  return null;
}

/** Sell up. Returns net proceeds (resale minus unpaid bills), or null if no car. Caller credits the money. */
export function sellCarCore(s: SaveState, out: GameEvent[]): number | null {
  const c = carOf(s);
  if (!c) return null;
  const proceeds = Math.max(0, carResale(s) - carBillsDue(s));
  s.car = null;
  out.push({ type: 'gossip', key: 'car_gone' });
  return proceeds;
}
/** Sell from the phone (credits money + counts as earnings, like the buy-to-let sale). */
export function sellCar(s: SaveState, out: GameEvent[]): string | null {
  const name = carOf(s)?.def.name;
  const proceeds = sellCarCore(s, out);
  if (proceeds === null) return 'You don’t have a car to sell.';
  s.money = r2(s.money + proceeds);
  s.stats.earned = r2(s.stats.earned + proceeds);
  s.uc.weekEarned = r2(s.uc.weekEarned + proceeds);
  out.push({ type: 'toast', text: `Sold the ${name} for ${money(proceeds)}. Back to the bus stop, where the timetable is a work of fiction.`, tone: 'info' });
  return null;
}

export function repairCar(s: SaveState, out: GameEvent[]): string | null {
  const c = carOf(s);
  if (!c) return 'No car, no repair bill. Small mercies.';
  if (c.car.condition >= 100) return 'It’s running sweet. The garage can’t sell you anything today.';
  const cost = carRepairCost(s);
  if (cost > s.money) return `The garage wants ${money(cost)}. Your card said no.`;
  s.money = r2(s.money - cost);
  c.car.condition = 100;
  out.push({ type: 'toast', text: `🔧 ${c.def.name} fixed up and running sweet (${money(cost)}). The mechanic nodded at it. High praise.`, tone: 'good' });
  return null;
}

export function payCarBills(s: SaveState, out: GameEvent[]): string | null {
  const c = carOf(s);
  if (!c || c.car.unpaid === 0) return 'No car bills outstanding.';
  const due = carBillsDue(s);
  if (due > s.money) return `You owe ${money(due)} in car bills. Not enough in the account.`;
  s.money = r2(s.money - due);
  c.car.unpaid = 0;
  out.push({ type: 'toast', text: `Car bills settled (${money(due)}). The clampers stand down. For now.`, tone: 'good' });
  return null;
}

// ------------------------------------------------------------------ travel
/** Petrol price for one intercity drive in your car, or null if it can't go. */
export const drivePetrol = (s: SaveState) => (carRoadworthy(s) ? carOf(s)!.def.petrol : null);
/** Petrol price to drive this trip yourself, or null (no roadworthy car / it's a flight). */
export function driveFare(s: SaveState, fromId: string, toId: string): number | null {
  return isFlight(fromId, toId) ? null : drivePetrol(s);
}
/** What intercity travel actually costs this player: petrol if driving, else the fare. */
export const travelFare = (s: SaveState, fromId: string, toId: string) => driveFare(s, fromId, toId) ?? intercityFare(fromId, toId);
/** Wear from one intercity drive. Returns a line worth toasting, or null. */
export function driveTrip(s: SaveState): string | null {
  const c = carOf(s);
  if (!c) return null;
  c.car.condition = Math.max(0, c.car.condition - (c.def.clout === 1 ? 6 : 3));
  if (c.car.condition <= 0) return `The ${c.def.name} gave up the ghost on arrival. It needs a repair before it goes anywhere (📱 Amazin' → Motors, or the bus garage).`;
  if (c.car.condition < 25) return `The ${c.def.name} is making a noise. Condition ${Math.round(c.car.condition)}% — a repair soon, or it stops entirely.`;
  return null;
}

// ------------------------------------------------------------------ Monday bills
/** Weekly hook: upkeep out, condition down. Miss three weeks and it's clamped & towed. */
export function carWeek(s: SaveState, out: GameEvent[]) {
  const c = carOf(s);
  if (!c) return;
  c.car.condition = Math.max(0, c.car.condition - c.def.wear);
  if (s.money >= c.def.upkeep) {
    s.money = r2(s.money - c.def.upkeep);
    if (c.car.condition > 0 && c.car.condition < 25) {
      out.push({ type: 'phone', from: 'AutoFlogger Motors', text: `Your ${c.def.name} is down to ${Math.round(c.car.condition)}% condition. Book a repair (📱 Amazin' → Motors) before it becomes garden furniture.`, tone: 'info', quiet: true });
    }
    return;
  }
  c.car.unpaid += 1;
  if (c.car.unpaid >= 3) {
    s.car = null;
    out.push({ type: 'phone', from: 'Clampers-R-Us', text: `Three weeks of unpaid bills on the ${c.def.name}, so we've clamped it, towed it, and sold it at auction for scrap value. The bus stop misses you.`, tone: 'bad', quiet: false });
    out.push({ type: 'gossip', key: 'car_gone' });
    return;
  }
  out.push({ type: 'phone', from: 'AutoFlogger Motors', text: `Your car bills (${money(c.def.upkeep)}/wk) bounced. That's ${c.car.unpaid} missed week${c.car.unpaid > 1 ? 's' : ''} — the ${c.def.name} is off the road until you settle up (📱 Amazin' → Motors). Three misses and the clampers take it.`, tone: 'bad', quiet: false });
}
weeklyHooks.push(carWeek);

// ------------------------------------------------------------------ door-menu actions (bus garage / depot, every city)
const A = (d: ActionDef) => d;
const hasCar = (s: SaveState) => !!carOf(s);

export const CAR_ACTIONS: ActionDef[] = [
  A({
    id: 'carbrowse', venue: 'busgarage', emoji: '🪧', label: 'Read the AutoFlogger board', note: 'Cars for sale, from an £800 banger up. Also on your phone: 📱 Amazin’ → Motors.',
    mins: 8, outdoors: true, lines: [''],
    run: (s) => {
      const c = carOf(s);
      return c
        ? `The board lists everything from an £800 banger to a £35,000 supercar. Your ${c.def.name} is at ${Math.round(c.car.condition)}% condition${c.car.unpaid ? ` with ${money(carBillsDue(s))} of bills outstanding` : ''}. Trade-ins welcome, apparently.`
        : '“£800 RUNNER. MOT TIL TUESDAY. NO TIME WASTERS.” Below it: tidier hatches, an SUV, an exec saloon, and a supercar with more zeroes than sense. Buy here or on 📱 Amazin’ → Motors. A car gets you about town faster and UK trips cost petrol, not train fare — but Monday bills apply.';
    },
  }),
  ...CARS.map((def) => A({
    id: 'carbuy_' + def.id, venue: 'busgarage', emoji: def.emoji,
    label: `Buy the ${def.name}`,
    note: `${def.blurb} ${money(def.upkeep)}/wk bills. Trade-in deducted automatically.`,
    mins: 30, outdoors: true,
    costFn: (s) => Math.max(0, carBuyCost(s, def.id)),
    hidden: (s) => carOf(s)?.def.id === def.id,
    lines: [''],
    run: (s, _c, out, r) => {
      // completeAction already charged costFn; a downgrade trade-in pays cash back
      const back = -carBuyCost(s, def.id);
      if (back > 0) r.extraPay = back;
      r.tone = 'good';
      return grantCar(s, def, out, hasCar(s));
    },
  })),
  A({
    id: 'carrepair', venue: 'busgarage', emoji: '🔧', label: 'Get the car repaired', note: 'Back to 100% condition. Cheaper than a new one. Usually.',
    mins: 45, outdoors: true,
    costFn: (s) => carRepairCost(s),
    hidden: (s) => !hasCar(s) || carOf(s)!.car.condition >= 100,
    lines: [''],
    run: (s, _c, _out, r) => {
      const c = carOf(s)!;
      c.car.condition = 100;
      r.tone = 'good';
      return pick([`Fixed. The mechanic wiped his hands and said “that’ll do you”, which is basically a knighthood.`, `New parts, old soul. The ${c.def.name} purrs again.`, `“Whoever serviced this last owes you an apology.” Anyway: sorted.`]);
    },
  }),
  A({
    id: 'carbills', venue: 'busgarage', emoji: '🧾', label: 'Settle the car bills', note: 'Unpaid insurance/tax. The car is off the road until you do.',
    mins: 10, outdoors: true,
    costFn: (s) => carBillsDue(s),
    hidden: (s) => !hasCar(s) || carOf(s)!.car.unpaid === 0,
    lines: [''],
    run: (s, _c, _out, r) => {
      carOf(s)!.car.unpaid = 0;
      r.tone = 'good';
      return 'Paid up. The clampers, who were definitely not watching from that van, drive away.';
    },
  }),
  A({
    id: 'carsell', venue: 'busgarage', emoji: '💷', label: 'Sell the car', note: 'Resale value, minus any unpaid bills. Back to the bus stop.',
    mins: 25, outdoors: true,
    hidden: (s) => !hasCar(s),
    lines: [''],
    run: (s, _c, out, r) => {
      const name = carOf(s)!.def.name;
      const proceeds = sellCarCore(s, out) ?? 0;
      r.extraPay = proceeds;
      return `Sold the ${name} for ${money(proceeds)}. A man called Gaz kicked the tyres, nodded, and paid. You watched it go. A bit of you went with it.`;
    },
  }),
  A({
    id: 'carpose', venue: ['home', 'plaza'], emoji: '📸', label: 'Wash the car & pose with it', note: 'For Natter. Obviously for Natter.',
    mins: 25, outdoors: true, cooldown: 12 * 60,
    hidden: (s) => !hasCar(s),
    lines: [''],
    run: (s, _c, out, r) => {
      const c = carOf(s)!;
      applyFx(s, { mood: 3 + c.def.clout, social: 2 + c.def.clout * 2 });
      out.push({ type: 'gossip', key: gossipKey(c.def) });
      r.tone = 'good';
      return c.def.clout >= 4
        ? `Washed, waxed, photographed from the low angle. The ${c.def.name} looks like a poster. Natter is about to have opinions.`
        : c.def.clout === 1
          ? 'You washed the banger. The dirt was structural, but it shines now. One (1) like on Natter. From Mum.'
          : `Bucket, sponge, pride. The ${c.def.name} gleams. You posted the photo with no caption. Confident.`;
    },
  }),
];
