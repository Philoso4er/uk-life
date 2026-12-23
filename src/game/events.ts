// Phase 2: British life happens to you. Random choice cards, the prepayment meter, damp,
// careers (performance reviews + mid-shift dilemmas) and a Universal Credit-ish claim.
import { aboutPerson } from './pronouns';
import type { JobId, SaveState } from './types';
import { HOMES, JOBS, LEVEL_XP, chance, completeGoal, dailyHooks, gainMoodlet, gainSkill, careerPerk, jobTitle, levelPay, money, tickHooks, weeklyHooks, type GameEvent, type Tone } from './economy';
import { addMoodlet, applyFx, effectiveMood, removeMoodlet } from './needs';
import { worldFeed } from './shared';
import { DOW_LONG, addDays, isWinter, london, now, type LondonTime } from './time';
import { cityById } from './cities';
import { policyEventMult } from './mayor';
import { CURVEBALL_EVENTS } from './curveballs';

export interface ShiftMods {
  bonus: number;
  mult: number;
}
export interface Outcome {
  text: string;
  tone?: Tone;
}
export interface EventChoice {
  label: string;
  note?: string;
  cost?: number;
  req?: (s: SaveState) => string | null;
  apply: (s: SaveState, out: GameEvent[], mods: ShiftMods) => string | Outcome;
}
export interface EventDef {
  id: string;
  emoji: string;
  kicker: string;
  title: string | ((s: SaveState) => string);
  text: (s: SaveState) => string;
  /** random deck: relative weight (0 / undefined = only triggered directly) */
  weight?: number;
  when?: (s: SaveState, t: LondonTime) => boolean;
  /** real days before it can come round again */
  cooldownDays?: number;
  /** signature events: only in these cities (per-city divergence) */
  cities?: string[];
  choices: EventChoice[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;
/** "3am", "half 11", "quarter past midnight": how people actually say the time. */
export function clockWords(t: { hh: number; mm: number }) {
  const h12 = (h: number) => (h % 12 === 0 ? (h === 0 || h === 24 ? 'midnight' : 'midday') : String(h % 12));
  const ampm = (h: number) => (h % 12 === 0 ? '' : h < 12 || h === 24 ? 'am' : 'pm');
  if (t.mm < 8) return h12(t.hh) + ampm(t.hh);
  if (t.mm < 23) return 'quarter past ' + h12(t.hh) + (h12(t.hh).length > 2 ? '' : ampm(t.hh));
  if (t.mm < 38) return 'half ' + (t.hh % 12 || 12);
  if (t.mm < 53) return 'quarter to ' + h12(t.hh + 1) + (h12(t.hh + 1).length > 2 ? '' : ampm(t.hh + 1));
  return h12(t.hh + 1) + ampm(t.hh + 1);
}
const pay = (s: SaveState, n: number) => {
  s.money = r2(s.money - n);
};
const earn = (s: SaveState, n: number) => {
  s.money = r2(s.money + n);
  s.stats.earned = r2(s.stats.earned + n);
  s.uc.weekEarned = r2(s.uc.weekEarned + n);
};
const today = () => london().dateKey;
const renting = (s: SaveState) => s.home !== 'sofa';
const afford = (n: number) => (s: SaveState) => (s.money < n ? 'Card declined.' : null);

// ------------------------------------------------------------------ the deck
export const EVENTS: EventDef[] = [
  {
    id: 'strike',
    emoji: '🚇',
    kicker: 'Travel news',
    title: 'Tube strike today',
    text: () => 'The Underground-ish is on strike. All lines. The Overground is “running a reduced service”, which means one train, somewhere, possibly. A rail replacement bus will run from outside each station.',
    // strike days are shared: everyone in Peckwell gets the same one (see shared.ts)
    weight: 25,
    cooldownDays: 1,
    when: (_s, t) => worldFeed().day(t.dateKey).strike,
    choices: [
      { label: 'Fair play to them', note: 'Solidarity. No Tube today.', apply: (s) => { s.flags.strike = today(); applyFx(s, { mood: 2 }); return 'You nod respectfully at a man with a placard. He nods back. A very British exchange.'; } },
      { label: 'Moan about it on Natter', note: 'No Tube today. Social +', apply: (s, out) => { s.flags.strike = today(); applyFx(s, { social: 8 }); out.push({ type: 'gossip', key: 'strike' }); return 'You posted “absolute joke” with a train emoji. Eleven people agreed. Nothing changed. Bliss.'; } },
    ],
  },
  {
    id: 'tvlicence',
    emoji: '📺',
    kicker: 'Post',
    title: 'A letter from TV Licensing-ish',
    text: () => '“OUR RECORDS SHOW THIS ADDRESS IS NOT LICENSED. AN ENFORCEMENT OFFICER MAY VISIT.” It’s addressed to “The Legal Occupier”. You feel personally targeted.',
    weight: 2,
    cooldownDays: 14,
    when: (s) => renting(s) && !s.flags.tvLicence,
    choices: [
      { label: 'Buy a licence (£13.25)', note: 'One month. Peace of mind.', req: afford(13.25), apply: (s, out) => { pay(s, 13.25); s.flags.tvLicence = true; gainMoodlet(s, 'smug', out); return 'Licensed! You can now legally watch Bake Off-ish live. You still watch it on catch-up.'; } },
      { label: 'Declare you don’t watch live telly', note: 'Free. No iPlayer-ish, ever.', apply: (s) => { s.flags.tvLicence = true; return 'You filled in a form. You will now hide behind the sofa every time Bake Off-ish is mentioned.'; } },
      { label: 'Ignore it', note: 'They’ll write again. They always write again.', apply: (s, out) => { gainMoodlet(s, 'telly_tax', out); return { text: 'You put it in the drawer with the other ones. The drawer is getting full.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'boiler',
    emoji: '🔥',
    kicker: 'At home',
    title: 'The boiler’s packed in',
    text: () => 'The little blue flame has gone out. There’s a red light blinking “E119” at you. The internet says “bleed the radiators”. The internet always says that.',
    weight: 2,
    cooldownDays: 7,
    when: (s) => renting(s),
    choices: [
      { label: 'Text the landlord', note: 'Free. Results… vary.', apply: (s, out) => { if (chance(0.45)) { out.push({ type: 'phone', from: HOMES[s.home].landlord, text: 'Sorted, sending my mate Steve round. He’s “basically a plumber”. 👍', tone: 'good', quiet: true }); return 'Steve came, hit it with a spanner, and it works. Steve is a genius. Steve also ate your biscuits.'; } gainMoodlet(s, 'cold_flat', out); out.push({ type: 'phone', from: HOMES[s.home].landlord, text: 'Have you tried turning it off and on again? Will look at it “next week”.', tone: 'bad', quiet: true }); return { text: '“Next week.” You are now wearing a coat indoors. Classic.', tone: 'bad' }; } },
      { label: 'Get a plumber yourself (£60)', note: 'Expensive. Fixed today.', req: afford(60), apply: (s) => { pay(s, 60); return 'He sucked his teeth for ten minutes, said “who installed THIS?”, and fixed it in four. Worth it.'; } },
      { label: 'Kettle baths for a week', note: 'Free. Character-building.', apply: (s, out) => { gainMoodlet(s, 'cold_shower', out); applyFx(s, { hygiene: -10 }); return { text: 'You boiled the kettle six times to have a bath with the depth of a puddle. Victorian.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'parcel',
    emoji: '📦',
    kicker: 'Sorry we missed you',
    title: 'Missed parcel',
    text: () => 'You were in. You were RIGHT THERE. The card says “We tried to deliver but no one was home.” The knock was quieter than a moth.',
    weight: 3,
    cooldownDays: 3,
    choices: [
      { label: 'Trek to the depot', note: '⚡ -10. It’s in an industrial estate.', apply: (s, out) => { applyFx(s, { energy: -10 }); const r = Math.random(); if (r < 0.4) { earn(s, 10); return 'It was a birthday card from Nan with a tenner in it. It isn’t your birthday. Nan doesn’t care. +£10'; } if (r < 0.7) { gainMoodlet(s, 'new_kettle', out); return 'It was a new kettle you forgot you ordered at 2am. Sleek. Matte black. Life-changing.'; } return 'It was for your neighbour. You carried it home anyway. You are a good person (with sore arms).'; } },
      { label: 'Rebook delivery', note: 'They’ll miss you again.', apply: () => 'Rebooked for Thursday between 7am and 9pm. You will be watching the door like a guard dog.' },
    ],
  },
  {
    id: 'scamtext',
    emoji: '📱',
    kicker: 'Text message',
    title: '“Royal Mall: your parcel is held”',
    text: () => '“Royal Mall: Your parcel could not be delivered due to an unpaid £1.45 fee. Pay now: royal-mall-redeliverry.co/uk-pay”. Two Ls in “Mall”. Two Rs in “redeliverry”.',
    weight: 2,
    cooldownDays: 10,
    choices: [
      { label: 'Report it (forward to 7726)', note: 'Free. The right thing.', apply: (s, out) => { gainMoodlet(s, 'smug', out); return 'Forwarded to 7726 and blocked. You feel like a one-person cyber security department.'; } },
      { label: 'Pay the £1.45', note: 'It’s only £1.45…', apply: (s, out) => { pay(s, Math.min(s.money, 45)); gainMoodlet(s, 'scammed', out); out.push({ type: 'phone', from: 'Bank of Peckwell', text: 'We’ve frozen your card after a suspicious £43.55 payment to “TOTALLY LEGIT LTD”. Call us. (Never pay fees from a text, love.)', tone: 'bad', quiet: true }); return { text: 'It wasn’t £1.45. Your bank has frozen your card and you’ve learned a £45 lesson. Real parcel companies don’t text you for fees.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'stag',
    emoji: '🎉',
    kicker: 'WhatsApp group: “GAZZA’S STAG 🍻🍻”',
    title: 'Stag do in Bournemouth',
    text: () => 'Dave’s mate Gazza is getting married. The stag do is a weekend in Bournemouth. There are matching T-shirts. There is a spreadsheet. The spreadsheet has a tab called “FINES”.',
    weight: 2,
    cooldownDays: 14,
    choices: [
      { label: 'I’m in (£60)', note: 'Social ++, ⚡ --, legend status', req: afford(60), apply: (s, out) => { pay(s, 60); applyFx(s, { social: 40, energy: -30, hygiene: -20 }); gainMoodlet(s, 'stag_legend', out); gainMoodlet(s, 'hungover', out); out.push({ type: 'gossip', key: 'stag' }); return 'You dressed as a banana. Gazza cried. Someone lost a shoe in the sea. Best weekend of your life.'; } },
      { label: 'Just come for the meal (£25)', note: 'Compromise. Social +', req: afford(25), apply: (s) => { pay(s, 25); applyFx(s, { social: 20 }); return 'You did the meal and left before the inflatable came out. Wise. Slightly boring.'; } },
      { label: 'Can’t, skint', note: 'Free. Social -', apply: (s) => { applyFx(s, { social: -12 }); return { text: 'You left the group. Then got re-added. Then muted it. The FINES tab now has your name in it.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'heatwave',
    emoji: '🥵',
    kicker: 'Met Office-ish: amber warning',
    title: 'Heatwave! (24°C)',
    text: () => 'It is 24 degrees. The nation is in crisis. The Tube is a sauna, the shops have sold out of fans, and a man on the news is frying an egg on a bin.',
    weight: 20,
    cooldownDays: 1,
    when: (_s, t) => worldFeed().day(t.dateKey).heatwave,
    choices: [
      { label: 'Beer garden (£7.20)', note: 'Mood +, 🫧 -', req: afford(7.2), apply: (s, out) => { s.flags.heatwave = today(); pay(s, 7.2); applyFx(s, { mood: 12, social: 12, hygiene: -10 }); gainMoodlet(s, 'heatwave', out); return 'You sat in the Brolly’s beer garden (four benches and a bin) until you turned the colour of a postbox.'; } },
      { label: 'Hide in the Kwik Mart freezer aisle', note: 'Free. Cool. Weird.', apply: (s, out) => { s.flags.heatwave = today(); applyFx(s, { warmth: -5, mood: 3 }); gainMoodlet(s, 'heatwave', out); return 'You “browsed the frozen peas” for 40 minutes. The shopkeeper understood. He was in there too.'; } },
    ],
  },
  {
    id: 'counciltax',
    emoji: '🏛️',
    kicker: 'Peckwell Council',
    title: 'Council tax reminder',
    text: (s) => `“Dear Resident, you are in Band B. Your council tax is ${money(HOMES[s.home].councilTax)}/week.” Small print: if you live alone you might get a 25% single person discount. You live with a damp patch. Does that count?`,
    weight: 2,
    cooldownDays: 21,
    when: (s) => renting(s) && !s.flags.ctDiscount,
    choices: [
      { label: 'Fill in the 14-page form', note: '⚡ -8. 25% off council tax.', apply: (s) => { applyFx(s, { energy: -8 }); s.flags.ctDiscount = true; return 'Page 9 asked for your “previous previous address”. You persevered. 25% off council tax from now on.'; } },
      { label: 'Bin it', note: 'Easier.', apply: () => 'You binned it. In the wrong bin. Auntie Bev saw.' },
    ],
  },
  {
    id: 'mumcall',
    emoji: '☎️',
    kicker: 'Incoming call: MUM',
    title: 'Mum’s ringing',
    text: () => 'Not a text. A CALL. Either someone’s died or she wants to tell you about a programme she watched about Cornwall.',
    weight: 3,
    cooldownDays: 2,
    when: (_s, t) => t.hh >= 9 && t.hh < 22,
    choices: [
      { label: 'Pick up', note: 'Social ++. About 40 minutes.', apply: (s, out) => { applyFx(s, { social: 25, energy: -4 }); if (chance(0.5)) { gainMoodlet(s, 'mums_dinner', out); applyFx(s, { hunger: 30 }); return aboutPerson('It was the Cornwall programme. Then she sent a Tupperware of shepherd’s pie round with your cousin and told the family group chat {theyre} “doing ever so well in London”. You are loved.', s.avatar, s.name); } return 'Nobody died. Your cousin got engaged. The neighbour’s cat got a new hip. You said “aw” fourteen times.'; } },
      { label: 'Text “can’t talk, all OK x”', note: 'Free. Guilt.', apply: (s, out) => { applyFx(s, { mood: -4 }); out.push({ type: 'phone', from: 'Mum', text: 'OK love. Just wanted to hear your voice. Mum x', tone: 'info', quiet: true }); return { text: 'She replied “OK love. Just wanted to hear your voice. Mum x”. Devastating.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'fox',
    emoji: '🦊',
    kicker: 'In the dead of night',
    title: 'A fox is in the bins',
    text: () => 'There is a noise outside like someone being murdered. It is a fox. It has a chicken bone. It is looking at you like YOU’RE the problem.',
    weight: 2,
    cooldownDays: 4,
    when: (_s, t) => t.hh >= 22 || t.hh < 5,
    choices: [
      { label: 'Film it for Natter', note: 'Content!', apply: (s, out) => { out.push({ type: 'post', text: `Fox in the bins at ${clockWords(london())}. He looked me dead in the eye and took a chicken bone. Respect 🦊` }); applyFx(s, { social: 6 }); return 'You posted it. The locals went wild. The fox did not care.'; } },
      { label: 'Shout “OI!” from the window', note: 'Classic.', apply: (s) => { applyFx(s, { energy: -4, mood: 2 }); return 'The fox stared at you, finished the bone, and left at a leisurely pace. He won. He always wins.'; } },
    ],
  },
  {
    id: 'pigeon',
    emoji: '🐦',
    kicker: 'High street',
    title: 'A pigeon nicked your lunch',
    text: () => 'You looked away for one second. A pigeon with one foot has your sausage roll. It’s making eye contact while it eats it.',
    weight: 2,
    cooldownDays: 3,
    when: (s, t) => s.stats.sausageRolls > 0 && t.hh >= 7 && t.hh < 20,
    choices: [
      { label: 'Let it go', note: 'Make a friend.', apply: (s, out) => { gainMoodlet(s, 'pigeon_pal', out); applyFx(s, { hunger: -10 }); return 'You let it have it. The pigeon now follows you everywhere. You’ve named him Colin.'; } },
      { label: 'Chase it', note: '⚡ -6. You won’t win.', apply: (s) => { applyFx(s, { energy: -6, hunger: -10, mood: -3 }); return { text: 'You chased a pigeon down the high street. It flew off. Three people filmed you.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'party',
    emoji: '🔊',
    kicker: 'Late night',
    title: 'Upstairs are having a party',
    text: () => {
      const t = london();
      // after midnight it's still "last night" as far as anyone's concerned
      const day = DOW_LONG[t.hh < 5 ? (t.dayIdx + 6) % 7 : t.dayIdx];
      const vibe = day === 'Friday' || day === 'Saturday' ? 'Fair enough, it’s a ' + day : 'It’s a ' + day;
      return `The bass is coming through the ceiling. ${vibe}. Someone is singing Mr Brightside. Everyone is singing Mr Brightside.`;
    },
    weight: 2,
    cooldownDays: 5,
    when: (s, t) => renting(s) && (t.hh >= 21 || t.hh < 2),
    choices: [
      { label: 'Go up and join in', note: 'Social ++, ⚡ --', apply: (s, out) => { applyFx(s, { social: 30, energy: -20, mood: 8 }); gainMoodlet(s, 'tipsy', out); return 'You went up to complain and left at 4am with three new best friends and someone’s jacket.'; } },
      { label: 'Bang on the ceiling with a broom', note: 'British protest.', apply: (s) => { applyFx(s, { energy: -8, mood: -3 }); return 'They turned it down by 2%. You both pretended this was a victory.'; } },
      { label: 'Earplugs and suffer', note: '⚡ -', apply: (s) => { applyFx(s, { energy: -12 }); return 'You lay awake mouthing along to Mr Brightside. Coming out of your cage. You were not doing just fine.'; } },
    ],
  },
  {
    id: 'bins',
    emoji: '🗑️',
    kicker: 'Thursday morning',
    title: 'It’s bin day. Which bin?',
    text: () => 'Blue, black, brown or green? The council calendar is a colour-coded nightmare. Auntie Bev is watching from her window.',
    weight: 2,
    cooldownDays: 6,
    when: (_s, t) => t.dayIdx === 3 && t.hh >= 6 && t.hh < 12,
    choices: ['Blue (recycling)', 'Black (general)', 'Brown (food waste)'].map((label, i) => ({
      label,
      apply: (s: SaveState, out: GameEvent[]) => {
        if (i === Math.floor(Math.random() * 3)) {
          gainMoodlet(s, 'smug', out);
          return 'Correct bin! The binmen nodded at you. Auntie Bev gave you a thumbs up. Peak citizenship.';
        }
        out.push({ type: 'gossip', key: 'bins' });
        return { text: 'Wrong bin. It’s been left with a sticker on it saying “INCORRECT WASTE”. Auntie Bev has posted about it.', tone: 'bad' as Tone };
      },
    })),
  },
  {
    id: 'inspection',
    emoji: '🧐',
    kicker: 'Text from your landlord',
    title: '“Popping round in 30 mins”',
    text: (s) => `${HOMES[s.home].landlord}: “Just popping round in 30 mins for a quick inspection, hope that’s OK 😊”. It is not a question.`,
    weight: 2,
    cooldownDays: 10,
    when: (s) => renting(s),
    choices: [
      { label: 'Frantic tidy', note: '⚡ -10. 🫧 +', apply: (s) => { applyFx(s, { energy: -10, hygiene: 10 }); s.damp = Math.max(0, s.damp - 10); return 'You shoved everything in the wardrobe. He opened the wardrobe. He said “lovely” in a way that wasn’t lovely.'; } },
      { label: 'Show him the damp', note: 'Might get fixed…', apply: (s) => { if (s.damp > 20 && chance(0.5)) { s.damp = 0; return 'He looked at the damp patch, said “that’s condensation”, then sent Steve with a bucket of paint. Fixed (ish).'; } return { text: 'He said “that’s just condensation, open a window” and left. You opened a window. It was raining.', tone: 'bad' }; } },
    ],
  },
  {
    id: 'birthday',
    emoji: '🎂',
    kicker: 'Office / group chat',
    title: 'Someone’s leaving do',
    text: () => 'There’s a card going round for Brenda from Accounts’ leaving do. You don’t know Brenda. Everyone has put a fiver in the envelope. Everyone is looking at you.',
    weight: 2,
    cooldownDays: 7,
    when: (s) => !!s.job,
    choices: [
      { label: 'Put a fiver in', note: '£5. Social +', req: afford(5), apply: (s) => { pay(s, 5); applyFx(s, { social: 10 }); return aboutPerson('You wrote “All the best! x” like you’ve known her for years. Brenda hugged you and told the whole office “I like {them}, {theyre} lovely.” You still don’t know who Brenda is.', s.avatar, s.name); } },
      { label: 'Sign it and pass it on', note: 'Free. Slightly shifty.', apply: (s) => { applyFx(s, { social: -4 }); return 'You signed it and passed it on quickly. Someone counted the money. Someone always counts the money.'; } },
    ],
  },
  // -------------------------------------------------- city signature events
  // One card that can only happen in one city, so travelling changes what
  // life throws at you, not just the shop signs. Shared-deck bias lives in
  // each city's divergence.eventWeights; mayor policies bias it further.
  {
    id: 'sig-peckwell-436', emoji: '🚌', kicker: 'Peckwell only', title: 'Three 436s at once',
    text: () => 'Nothing for 25 minutes, then three 436s arrive in convoy, all saying PECKWELL, all full. The driver of the third one mouths “sorry” through the glass.',
    weight: 3, cooldownDays: 4, cities: ['peckwell'],
    choices: [
      { label: 'Squeeze on the third one', note: '💬 +, 🫧 -', apply: (s) => { applyFx(s, { social: 10, hygiene: -6 }); return 'You are now part of a human Tetris. Someone’s shopping bag is your hat. You made it.'; } },
      { label: 'Walk it, smugly', note: '⚡ -, mood +', apply: (s) => { applyFx(s, { energy: -8, mood: 6 }); return 'You walked past all three at the next stop. They were still loading. Victory, of a sort.'; } },
    ],
  },
  {
    id: 'sig-boro-transporter', emoji: '🌉', kicker: 'Middlesbrough only', title: 'The Transporter moved?!',
    text: () => 'Word spreads at the speed of gossip: the Transporter Bridge gondola has MOVED. Half of Boro is heading to the river with phones out. The other half says it’s a crane.',
    weight: 3, cooldownDays: 4, cities: ['middlesbrough'],
    choices: [
      { label: 'Go and see', note: '💬 +, mood +', apply: (s, out) => { applyFx(s, { social: 12, mood: 8 }); out.push({ type: 'gossip', key: 'photo' }); return 'It was a crane. Nobody cares. You got a cracking photo, a parmo on the way back, and a story.'; } },
      { label: 'Stay put', note: 'Free. FOMO.', apply: (s) => { applyFx(s, { mood: -3 }); return 'It was a crane. You knew it was a crane. You still feel left out, somehow.'; } },
    ],
  },
  {
    id: 'sig-manc-tram', emoji: '🚊', kicker: 'Manchester only', title: '“Operational reasons”',
    text: () => 'Every tram board in the city says the same thing: DELAYED — OPERATIONAL REASONS. It is raining sideways. A man in a bucket hat is laughing like this is a holiday.',
    weight: 3, cooldownDays: 4, cities: ['manchester'],
    choices: [
      { label: 'Walk it in the rain', note: '🧣 -, mood +', apply: (s) => { applyFx(s, { warmth: -12, mood: 5 }); return 'Soaked, obviously. But you beat the tram by nine minutes and told everyone.'; } },
      { label: 'Shelter in a rice-and-three place', note: '£7.50. 🍔 ++', req: afford(7.5), apply: (s) => { pay(s, 7.5); applyFx(s, { hunger: 40, warmth: 10, mood: 8 }); return 'Lamb, chicken, dhal, dry socks by the radiator. The operational reasons can wait.'; } },
    ],
  },
  {
    id: 'sig-pool-fret', emoji: '🌫️', kicker: 'Hartlepool only', title: 'Sea fret, full send',
    text: () => 'The fret has rolled in off the North Sea and eaten the marina. You can hear gulls. You cannot see gulls. Somewhere in the grey, a lemon top van is doing brisk business.',
    weight: 3, cooldownDays: 4, cities: ['hartlepool'],
    choices: [
      { label: 'Lemon top in the fret (£3)', note: 'Mood +. Seaside law.', req: afford(3), apply: (s) => { pay(s, 3); applyFx(s, { mood: 10, hunger: 12 }); return 'Ice cream in fog, eaten like a holiday person. Kevin the gull materialised, judged, vanished.'; } },
      { label: 'Hide in the arcade', note: '🧣 +, mood +', apply: (s) => { applyFx(s, { warmth: 14, mood: 6 }); return 'Penny falls, warm air, candyfloss smell. The fret can have the prom.'; } },
    ],
  },
  {
    id: 'sig-sun-dip', emoji: '🌭', kicker: 'Sunderland only', title: 'Saveloy dip shortage (rumour)',
    text: () => 'A rumour — unconfirmed, devastating — that the chippy is out of saveloys. A queue has formed anyway, just in case. Someone brought a flask. This is now an event.',
    weight: 3, cooldownDays: 4, cities: ['sunderland'],
    choices: [
      { label: 'Join the queue', note: '💬 +, 🍔 +', apply: (s) => { applyFx(s, { social: 12, hunger: 20 }); return 'False alarm. Dips for everyone, dipped properly. The queue applauded the chippy, then itself.'; } },
      { label: 'Pink slice instead (£2.80)', note: 'Mood +', req: afford(2.8), apply: (s) => { pay(s, 2.8); applyFx(s, { mood: 9, hunger: 14 }); return 'Pink slice on the prom while the queue debates stuffing. A fine consolation.'; } },
    ],
  },
  {
    id: 'sig-ldn-market', emoji: '🍌', kicker: 'London only', title: 'Rye Lane at full crush',
    text: () => 'Saturday on Rye Lane-ish: plantain, fabric, gold, phone cases, and a man selling incense from a suitcase. The crowd moves like a river. You are a leaf.',
    weight: 3, cooldownDays: 4, cities: ['london'],
    choices: [
      { label: 'Ride the river', note: '💬 +, ⚡ -', apply: (s) => { applyFx(s, { social: 14, energy: -8 }); return 'You emerge with plantain, a phone case you didn’t need, and three new acquaintances. London.'; } },
      { label: 'Duck into a chicken shop', note: '£5.50. 🍔 ++', req: afford(5.5), apply: (s) => { pay(s, 5.5); applyFx(s, { hunger: 45, mood: 8 }); return 'Box meal, window seat, market theatre. Best seat in south London.'; } },
    ],
  },
  {
    id: 'sig-lagos-goslow', emoji: '🚌', kicker: 'Lagos only', title: 'Go-slow, danfo edition',
    text: () => 'Third Mainland-ish is a car park with a view. Your danfo has moved four car lengths in twenty minutes. The conductor is selling pure water and optimism through the window.',
    weight: 3, cooldownDays: 4, cities: ['lagos'],
    choices: [
      { label: 'Buy suya at the window (£6.50)', note: '🍔 ++, mood +', req: afford(6.5), apply: (s) => { pay(s, 6.5); applyFx(s, { hunger: 45, mood: 10 }); return 'Pepper, onions, newspaper wrap, eaten in traffic like a local. The go-slow lost.'; } },
      { label: 'Get out and walk', note: '⚡ -, 💬 +', apply: (s) => { applyFx(s, { energy: -10, social: 10 }); return 'You walked past your own danfo. The conductor waved. You waved back. Lagos.'; } },
    ],
  },
  // -------------------------------------------------- UK curveballs (HMRC / rail strike / inspection)
  ...CURVEBALL_EVENTS,
  {
    id: 'meterlow',
    emoji: '🔌',
    kicker: 'Power company-ish',
    title: 'Your meter is running low',
    text: (s) => `Your prepayment meter has ${money(Math.max(0, s.meter))} left. When it hits zero you get £5 of emergency credit, then the lights go out. Top up the key at Kwik Mart.`,
    choices: [{ label: 'Right. Kwik Mart.', apply: () => 'You make a mental note. You will forget the mental note.' }],
  },
];

// ------------------------------------------------------------------ careers
export const REVIEW: EventDef = {
  id: 'review',
  emoji: '📈',
  kicker: 'Performance review',
  title: (s) => `A quick chat with ${s.job === 'barista' ? 'the area manager' : s.job === 'temp' ? 'Linda' : s.job === 'bus' ? 'the garage supervisor' : 'Dispatch'}`,
  text: (s) => {
    const j = JOBS[s.job ?? 'barista'];
    return `“So… we’ve been really impressed.” They’re offering you a step up to ${j.titles[Math.min(4, s.jobLevel)]}. Pay ×${levelPayAt(s.jobLevel + 1).toFixed(2)} (from ×${levelPay(s).toFixed(2)}).`;
  },
  choices: [
    { label: 'Smile, nod, accept', note: 'Promotion.', apply: (s, out) => promote(s, out, 0) },
    { label: 'Negotiate (😏 Charm)', note: 'Promotion + a chance of a signing bonus.', apply: (s, out) => { const ok = chance(0.3 + s.skills.charm * 0.08); return promote(s, out, ok ? 25 * s.jobLevel : 0, ok ? 'You said “I’ve had other offers” (you haven’t). It WORKED.' : '“The budget’s frozen, but we can do a new lanyard.” Fair enough.'); } },
    { label: 'Not ready yet', note: 'Stay put. They’ll ask again.', apply: (s) => { s.flags.reviewPending = false; s.jobXp = Math.max(0, s.jobXp - 5); return 'You said you’d like to “grow into the role first”. They looked relieved. So did you.'; } },
  ],
};
const levelPayAt = (lvl: number) => [1, 1.25, 1.55, 1.9, 2.35][Math.max(0, Math.min(4, lvl - 1))];
function promote(s: SaveState, out: GameEvent[], bonus: number, extra = ''): Outcome {
  s.jobLevel = Math.min(5, s.jobLevel + 1);
  s.flags.reviewPending = false;
  if (bonus) earn(s, bonus);
  gainMoodlet(s, 'promoted', out);
  completeGoal(s, 'promo', out);
  out.push({ type: 'gossip', key: 'promo' });
  return { text: `${extra ? extra + ' ' : ''}You’re now ${jobTitle(s)}.${bonus ? ` Signing bonus: ${money(bonus)}.` : ''} Pay ×${levelPay(s).toFixed(2)}. Perk: ${careerPerk(s.jobLevel)}. You immediately update LinkedIn.`, tone: 'good' };
}
/** Called after every shift: XP, and a performance review when you've earned one. */
export function shiftXp(s: SaveState, score: number, out: GameEvent[]) {
  if (!s.job) return;
  s.jobXp += 6 + Math.round(Math.max(0, Math.min(1, score)) * 8);
  if (s.jobLevel < 5 && s.jobXp >= LEVEL_XP[s.jobLevel] && !s.flags.reviewPending) {
    s.flags.reviewPending = true;
    out.push({ type: 'card', id: 'review' });
  }
}

/** Dilemmas that interrupt a shift (the mini-game pauses while you decide). */
export const SHIFT_CARDS: Record<JobId, EventDef[]> = {
  barista: [
    { id: 'sb_oat', emoji: '🥛', kicker: 'Mid-shift', title: 'We’re out of oat milk', text: () => 'A queue of eleven people, nine of whom want oat. The delivery is “on its way”. A woman in Lululemon is already making a face.', choices: [
      { label: 'Run to Kwik Mart (£2)', note: 'Lose time, save the day', apply: (s, _o, m) => { pay(s, 2); m.mult += 0.1; return 'You sprinted to Kwik Mart in your apron. Hero of the oat people. +10% pay.'; } },
      { label: '“Have you tried it with whole milk?”', note: 'Risky', apply: (_s, _o, m) => { if (chance(0.5)) { m.mult += 0.05; return 'She tried it. She loved it. She’s questioning everything.'; } m.mult -= 0.1; return { text: 'She left a one-star review titled “ASSAULTED BY DAIRY”. -10% pay.', tone: 'bad' }; } },
    ] },
    { id: 'sb_name', emoji: '✍️', kicker: 'Mid-shift', title: 'The customer’s name is “Siobhan”', text: () => 'You have the pen. You have the cup. You have no idea how to spell it.', choices: [
      { label: 'Write “Shivorn”', note: 'Tradition', apply: (_s, out, m) => { m.bonus += 1; out.push({ type: 'gossip', key: 'cupname' }); return 'She photographed it for Natter. Free advertising. +£1 tip, out of pity.'; } },
      { label: 'Ask her to spell it', note: 'Professional', apply: (s, _o, m) => { gainSkill(s, 'charm', 0.1); m.bonus += 2; return '“S-I-O-B-H-A-N.” You learned something today. +£2 tip.'; } },
    ] },
    { id: 'sb_laptop', emoji: '💻', kicker: 'Mid-shift', title: 'Laptop man, hour four', text: () => 'A man has been on one flat white for four hours, using three plug sockets. There’s a queue for tables.', choices: [
      { label: 'Ask him nicely to move', note: 'Confrontation (British)', apply: (_s, _o, m) => { m.mult += 0.05; return 'You said “sorry, sorry, are you nearly…?” He left. You apologised four times. Efficiency +5%.'; } },
      { label: 'Leave him be', note: 'He might be writing a novel', apply: () => 'He’s writing a screenplay about a barista. You may be in it. You hope you’re played by someone fit.' },
    ] },
  ],
  temp: [
    { id: 'st_cake', emoji: '🍰', kicker: 'Mid-shift', title: 'Cake in the kitchen', text: () => 'An email: “Cake in the kitchen!! 🎂”. Thirty people are speed-walking. Linda has asked for the quarterly report “by end of play”.', choices: [
      { label: 'Get cake', note: '🍔 +, focus -', apply: (s, _o, m) => { applyFx(s, { hunger: 12, mood: 5 }); m.mult -= 0.05; return 'Lemon drizzle. Worth it. The report is now “nearly there”.'; } },
      { label: 'Stay and work', note: 'Linda notices', apply: (s, _o, m) => { m.mult += 0.1; gainSkill(s, 'graft', 0.1); return 'Linda said “great stuff”. The highest honour. +10% pay. There was no cake left.'; } },
    ] },
    { id: 'st_replyall', emoji: '📧', kicker: 'Mid-shift', title: 'The reply-all apocalypse', text: () => 'Someone replied-all to the whole company asking “who took my yoghurt”. 400 people are now replying-all “please remove me from this list”.', choices: [
      { label: 'Reply-all “please stop replying-all”', note: 'Join the chaos', apply: (_s, out, m) => { m.mult -= 0.05; out.push({ type: 'gossip', key: 'replyall' }); return { text: 'You became part of the problem. IT have been called. HR have been called.', tone: 'bad' }; } },
      { label: 'Quietly set up a filter', note: 'Galaxy brain', apply: (s, _o, m) => { gainSkill(s, 'brains', 0.15); m.mult += 0.05; return 'Your inbox is calm. You are the eye of the storm. +5% pay.'; } },
    ] },
    { id: 'st_call', emoji: '📞', kicker: 'Mid-shift', title: '“Quick call? 5 mins?”', text: () => 'Linda wants a “quick call”. It is never 5 minutes. It is never quick.', choices: [
      { label: 'Camera on', note: 'Professional', apply: (_s, _o, m) => { m.mult += 0.05; return '47 minutes. You nodded 312 times. Linda says you’re “very engaged”. +5%.'; } },
      { label: 'Camera off, “my wifi’s bad”', note: 'Classic', apply: (s) => { applyFx(s, { mood: 4 }); return 'You ate a whole sandwich during the call. Nobody knew. Living the dream.'; } },
    ] },
  ],
  bus: [
    { id: 'sbus_run', emoji: '🏃', kicker: 'Mid-shift', title: 'Someone running for the bus', text: () => 'A man is sprinting for the 436, waving, shouting “WAIT!”. You’re already pulling away. Rules say you can’t reopen the doors.', choices: [
      { label: 'Open the doors', note: 'Kindness', apply: (s) => { applyFx(s, { mood: 6 }); gainSkill(s, 'charm', 0.1); return 'He got on, out of breath, and said “cheers drive” with his whole soul. The whole top deck clapped.'; } },
      { label: 'Stick to the rules', note: 'Timetable', apply: (_s, _o, m) => { m.mult += 0.05; return 'He made the face. You know the face. But you’re on time, for once. +5%.'; } },
    ] },
    { id: 'sbus_note', emoji: '💷', kicker: 'Mid-shift', title: '“Does this go to Peckwell?”', text: () => 'A tourist asks if this bus goes to Peckwell. The bus says PECKWELL on the front, the side and the back, in letters a metre high.', choices: [
      { label: '“Yes, love.”', note: 'Saintly patience', apply: (_s, _o, m) => { m.bonus += 3; return 'They gave you a Toblerone as thanks. Customer service legend. (+£3 worth of chocolate.)'; } },
      { label: 'Point at the sign. Slowly.', note: 'Petty', apply: (s) => { applyFx(s, { mood: 3 }); return 'They looked at the sign. They looked at you. “So… is that a yes?”'; } },
    ] },
  ],
  rider: [
    { id: 'sr_bins', emoji: '🗑️', kicker: 'At the door', title: '“Could you take the bins out while you’re here?”', text: () => 'The customer opens the door in a dressing gown, takes the chicken, and asks if you could “just pop the bins out” on your way.', choices: [
      { label: 'Go on then', note: '+tip, time -', apply: (_s, _o, m) => { m.bonus += 4; return 'You took the bins out. They tipped £4. You are now a delivery rider AND a waste management consultant.'; } },
      { label: '“That’s not really my job, sorry”', note: 'Boundaries', apply: () => 'They said “fair enough” and shut the door. Boundaries: respected. Tip: none.' },
    ] },
    { id: 'sr_dog', emoji: '🐕', kicker: 'At the door', title: 'There is a very good dog', text: () => 'A golden retriever answers the door before the human does. It is holding a slipper. It wants you to have the slipper.', choices: [
      { label: 'Pat the dog', note: 'Mood +', apply: (s) => { applyFx(s, { mood: 10, social: 6 }); return 'Best 30 seconds of your week. The human tipped you for “making Barry’s day”.'; } },
      { label: 'Professional nod and leave', note: 'On schedule', apply: (_s, _o, m) => { m.bonus += 1; return 'You were professional. Barry was devastated. You were 30 seconds quicker.'; } },
    ] },
  ],
  nurse: [
    { id: 'sn_tea', emoji: '🫖', kicker: 'Mid-shift', title: 'The ward tea round', text: () => 'Twelve patients, twelve tea orders, one of them is “weak but strong, no milk but a bit”.', choices: [
      { label: 'Write them all down', note: 'Professional', apply: (_s, _o, m) => { m.mult += 0.05; return 'Every tea correct. Bed 4 called you an angel. +5% pay.'; } },
      { label: 'Wing it from memory', note: 'Chaos', apply: (s) => { applyFx(s, { mood: 3 }); return 'Three teas were wrong. Nobody minded. It’s tea. It fixes things anyway.'; } },
    ] },
    { id: 'sn_biscuit', emoji: '🍪', kicker: 'Mid-shift', title: 'A relative brought biscuits', text: () => 'A tin of the good biscuits has appeared in the staff room. The ward manager has not seen them yet.', choices: [
      { label: 'Share them round', note: 'Team player', apply: (s, _o, m) => { applyFx(s, { social: 8 }); m.bonus += 2; return 'Morale up across the ward. Someone put a fiver in the tea fund. (+£2 of it is yours.)'; } },
      { label: 'Pocket the chocolate ones', note: 'Survival', apply: (s) => { applyFx(s, { hunger: 10, mood: 4 }); return 'You ate four in the sluice room. No regrets. Nursing runs on biscuits.'; } },
    ] },
  ],
  teacher: [
    { id: 'steach_pens', emoji: '🖊️', kicker: 'Mid-shift', title: 'The whiteboard pens are gone', text: () => 'Year 9 has hidden every whiteboard pen. One student is doing a very bad job of looking innocent.', choices: [
      { label: 'Negotiate a pen amnesty', note: 'Diplomacy', apply: (_s, _o, m) => { m.mult += 0.05; return 'Pens returned, no questions asked. Lesson saved. +5% pay.'; } },
      { label: 'Teach with a crayon', note: 'Commit to the bit', apply: (s) => { applyFx(s, { mood: 5 }); return 'You taught fractions in purple crayon. The class respected the commitment.'; } },
    ] },
    { id: 'steach_ofsted', emoji: '👀', kicker: 'Mid-shift', title: '“Just popping in to observe”', text: () => 'The head appears at the back of your lesson with a clipboard and an encouraging nod.', choices: [
      { label: 'Your best lesson voice', note: 'Perform', apply: (s, _o, m) => { gainSkill(s, 'charm', 0.1); m.mult += 0.05; return '“Lovely pace.” The clipboard closes. You can breathe again. +5%.'; } },
      { label: 'Carry on as normal', note: 'Authentic', apply: () => 'A student asked if the head was your mum. The head laughed. You survived.' },
    ] },
  ],
  dj: [
    { id: 'sdj_request', emoji: '🎧', kicker: 'Mid-shift', title: '“Play something we know”', text: () => 'A man leans over the booth, drink in hand, and requests a song from 2009. The floor is full.', choices: [
      { label: 'Drop it ironically', note: 'The floor erupts', apply: (_s, _o, m) => { m.bonus += 5; return 'It went OFF. He tipped you a fiver and pointed at you for the whole song.'; } },
      { label: '“It’s coming up next” (lie)', note: 'DJ diplomacy', apply: (s) => { applyFx(s, { mood: 3 }); return 'It is not coming up next. It will never come up. He dances anyway.'; } },
    ] },
    { id: 'sdj_phones', emoji: '📱', kicker: 'Mid-shift', title: 'Phones out, hands down', text: () => 'Half the dancefloor is filming. Nobody is dancing. The other half is filming them filming.', choices: [
      { label: 'Drop the big one early', note: 'Force the moment', apply: (_s, _o, m) => { m.mult += 0.1; return 'Hands up, phones down, absolute scenes. +10% pay.'; } },
      { label: 'Let it build', note: 'Patience', apply: () => 'It built. Slowly. Eventually someone’s nan started dancing and saved the night.' },
    ] },
  ],
  mechanic: [
    { id: 'smech_noise', emoji: '🔧', kicker: 'Mid-shift', title: '“It makes a noise”', text: () => 'The customer imitates the noise. It sounds like a spoon in a tumble dryer. The car, of course, is silent now.', choices: [
      { label: 'Road test it together', note: 'Thorough', apply: (_s, _o, m) => { m.mult += 0.05; return 'There it is — a loose heat shield. Fixed in ten minutes. Hero. +5%.'; } },
      { label: '“They all do that”', note: 'Risky', apply: (s) => { applyFx(s, { mood: 2 }); return 'They nodded like this was profound. It was not profound. It was a heat shield.'; } },
    ] },
    { id: 'smech_tea', emoji: '🫖', kicker: 'Mid-shift', title: 'Tea round economics', text: () => 'It is your turn for the tea round. The workshop has nine people and one mug that everyone claims.', choices: [
      { label: 'Do the round properly', note: 'Respect', apply: (s, _o, m) => { applyFx(s, { social: 8 }); m.bonus += 2; return 'Nine teas, all correct. The foreman nodded. Highest honour. (+£2 in the kitty.)'; } },
      { label: '“Kettle’s broken”', note: 'Mutiny', apply: () => 'The kettle was not broken. Everyone knew. You made tea anyway, eventually.' },
    ] },
  ],
  council: [
    { id: 'scoun_bin', emoji: '🗑️', kicker: 'Mid-shift', title: 'The bin emails', text: () => 'A resident has emailed 400 times about one missed bin. Email 401 has just arrived, in all caps.', choices: [
      { label: 'Send the crew round today', note: 'Solve it', apply: (_s, _o, m) => { m.mult += 0.05; return 'Bin collected. Email 402 says “thank you”. Frame it. +5% pay.'; } },
      { label: 'Reply with the policy PDF', note: 'Bureaucracy', apply: (s) => { applyFx(s, { mood: -2 }); return 'They replied to the PDF with a longer PDF. This is your life now.'; } },
    ] },
    { id: 'scoun_pothole', emoji: '🕳️', kicker: 'Mid-shift', title: 'Pothole or portal?', text: () => 'A photo arrives of a pothole so deep it has its own weather. Someone has put a traffic cone in it. And a rubber duck.', choices: [
      { label: 'Fast-track the repair', note: 'Public service', apply: (s, _o, m) => { gainSkill(s, 'graft', 0.1); m.mult += 0.05; return 'Filled by Friday. The duck got a tiny ceremony. +5%.'; } },
      { label: 'Log it for Q3', note: 'The system', apply: () => 'Logged, categorised, prioritised as “medium”. The duck remains. The duck is thriving.' },
    ] },
  ],
  trainer: [
    { id: 'strain_jan', emoji: '🏋️', kicker: 'Mid-shift', title: 'January energy', text: () => 'A new member wants a six-pack by Friday. It is Wednesday. They have brought a notebook.', choices: [
      { label: 'Honest plan, kind delivery', note: 'Professional', apply: (_s, _o, m) => { m.bonus += 5; return 'They booked ten sessions. Realistic goals sell. +£5 commission.'; } },
      { label: '“Anything is possible!”', note: 'Sales', apply: (s) => { applyFx(s, { mood: 3 }); return 'They did eleven burpees and went home. See you next January.'; } },
    ] },
    { id: 'strain_weights', emoji: '🧹', kicker: 'Mid-shift', title: 'Weights everywhere', text: () => 'Someone has left every dumbbell in the building on the floor, arranged like a crime scene.', choices: [
      { label: 'Re-rack them all', note: 'Gym karma', apply: (s, _o, m) => { gainSkill(s, 'fitness', 0.15); m.mult += 0.05; return 'A full workout before your workout. The regulars noticed. +5%.'; } },
      { label: 'Make an announcement', note: 'Passive-aggressive', apply: () => '“Whoever left the weights…” Nobody moved. The weights remain. You re-racked them anyway.' },
    ] },
  ],
  paramedic: [
    { id: 'spara_fine', emoji: '🚑', kicker: 'Mid-shift', title: '“I’m fine, honestly”', text: () => 'A man who has just fallen off a ladder insists he is fine. He is holding his wrist at an angle wrists do not do.', choices: [
      { label: '“Humour me. Hospital.”', note: 'Kind, firm', apply: (s, _o, m) => { applyFx(s, { social: 6 }); m.mult += 0.05; return 'X-ray: broken. He sent a card. “You were right.” Framed in the crew room. +5% pay.'; } },
      { label: 'Take his word for it', note: 'Risky', apply: (_s, _o, m) => { if (chance(0.5)) return 'He was, against all odds, fine. The wrist was a party trick.'; m.mult -= 0.1; return { text: 'He rang back an hour later. From A&E. Paperwork ensued. -10% pay.', tone: 'bad' }; } },
    ] },
    { id: 'spara_tea', emoji: '🫖', kicker: 'Mid-shift', title: 'The crew room kettle', text: () => 'Twelve hours, nine jobs, and the kettle has finally given up. The station is in mourning.', choices: [
      { label: 'Emergency kettle run (£15)', note: 'Morale is clinical', apply: (s, _o, m) => { pay(s, 15); applyFx(s, { social: 10, mood: 5 }); m.bonus += 5; return 'You returned with a kettle and biscuits. The crew would follow you anywhere. (+£5 in the whip-round.)'; } },
      { label: 'Cold squash. Like animals.', note: 'Save the money', apply: (s) => { applyFx(s, { mood: -3 }); return 'You drank cold squash at 3am and questioned every life choice that led here.'; } },
    ] },
  ],
  postie: [
    { id: 'spost_dog', emoji: '🐕', kicker: 'Mid-shift', title: 'Number 42’s dog', text: () => 'The dog at number 42 has learned the sound of your trolley. It is waiting. It has brought a friend.', choices: [
      { label: 'Biscuit diplomacy', note: 'You carry treats now', apply: (s, _o, m) => { applyFx(s, { mood: 8, social: 6 }); m.bonus += 2; return 'Two biscuits, two best friends. The owner left a fiver at Christmas. (+£2 of it, early.)'; } },
      { label: 'Post and leg it', note: 'Cardio', apply: (s) => { gainSkill(s, 'fitness', 0.15); return 'You posted through the flap at a dead sprint. Personal best. The dogs respect the effort.'; } },
    ] },
    { id: 'spost_rain', emoji: '🌧️', kicker: 'Mid-shift', title: 'Shorts weather?', text: () => 'It is February. It is raining sideways. The old hands are all in shorts, watching you decide.', choices: [
      { label: 'Shorts. Obviously.', note: 'Postie law', apply: (s, _o, m) => { applyFx(s, { warmth: -6, mood: 4 }); m.mult += 0.05; return 'Legs numb, honour intact. You finished the round early. +5% pay.'; } },
      { label: 'Waterproof trousers', note: 'Cowardice (warm)', apply: (s) => { applyFx(s, { warmth: 6 }); return 'Warm, dry, and gently mocked at every gate. “Soft southern postie.” You live here.'; } },
    ] },
  ],
  chef: [
    { id: 'schef_ticket', emoji: '🧾', kicker: 'Mid-shift', title: 'Table nine, again', text: () => 'Table nine has sent back the risotto. “Too risotto-y.” The head chef is looking at you. The ticket machine is looking at you.', choices: [
      { label: 'Remake it, extra parmesan', note: 'Professional', apply: (_s, _o, m) => { m.mult += 0.05; return 'They loved it. It was the same risotto with more cheese. It is always more cheese. +5% pay.'; } },
      { label: 'Send it back out as-is', note: 'Chef’s kiss, chef’s risk', apply: (_s, _o, m) => { if (chance(0.5)) { m.bonus += 4; return '“Perfect now.” Nothing had changed. You say nothing. +£4 tip.'; } m.mult -= 0.1; return { text: 'They knew. They always know. One star: “risotto-y”. -10% pay.', tone: 'bad' }; } },
    ] },
    { id: 'schef_staff', emoji: '🍝', kicker: 'Mid-shift', title: 'Staff food o’clock', text: () => 'Service is done. There is leftover pasta, a heel of bread, and a kitchen full of people who have not sat down in six hours.', choices: [
      { label: 'Cook for the team', note: 'Kitchen family', apply: (s, _o, m) => { applyFx(s, { social: 10, hunger: 20 }); m.bonus += 3; return 'You fed everyone from leftovers like a magician. Someone washed up without being asked. (+£3 whip.)'; } },
      { label: 'Eat standing up, alone', note: 'Classic chef', apply: (s) => { applyFx(s, { hunger: 25, energy: -4 }); return 'Pasta over the bin, in silence, in ninety seconds. Fine dining.'; } },
    ] },
  ],
  sparky: [
    { id: 'sspark_quick', emoji: '⚡', kicker: 'Mid-shift', title: '“It’s just a quick job”', text: () => 'The customer said “quick job” four times. Behind the consumer unit is wiring from three different decades, one of them Victorian.', choices: [
      { label: 'Quote it properly, in writing', note: 'Professional', apply: (s, _o, m) => { gainSkill(s, 'brains', 0.15); m.mult += 0.05; return 'They winced, then signed. “At least you’re honest.” Two days’ work, booked. +5% pay.'; } },
      { label: '“Yeah, quick job” (lie)', note: 'Regret, scheduled', apply: (s) => { applyFx(s, { energy: -8, mood: -3 }); return 'Six hours later you emerged from the loft covered in dust and history. It was not a quick job.'; } },
    ] },
    { id: 'sspark_tea', emoji: '🫖', kicker: 'Mid-shift', title: 'Tea, but make it a test', text: () => 'The customer makes you tea in a mug that says WORLD’S OKAYEST ELECTRICIAN. It has been kept for you. Specially.', choices: [
      { label: 'Drink it. Honour the mug.', note: 'Diplomacy', apply: (s, _o, m) => { applyFx(s, { social: 8, warmth: 6 }); m.bonus += 5; return 'Best tea on the street, and a fiver “for your trouble” when you left. The mug stays ready for next time.'; } },
      { label: '“I’m fine, thanks”', note: 'Suspicious', apply: () => 'They looked hurt. The mug went back in the cupboard. Somewhere, a fuse blew in sympathy.' },
    ] },
  ],
  estate: [
    { id: 'sestate_spacious', emoji: '🏠', kicker: 'Mid-shift', title: '“Deceptively spacious”', text: () => 'The second bedroom fits a bed OR a door opening, not both. The viewer is measuring it with their arms. The vendor is watching you.', choices: [
      { label: '“Cosy. Very London.”', note: 'Straight face', apply: (_s, _o, m) => { m.bonus += 6; return 'They offered over asking. “Cosy” did a lot of heavy lifting. +£6 commission.'; } },
      { label: 'Tell the truth about the room', note: 'Radical honesty', apply: (s) => { applyFx(s, { mood: 5, social: 4 }); gainSkill(s, 'charm', 0.1); return '“It’s a box room, love.” They laughed, bought the bigger place down the road — through you.'; } },
    ] },
    { id: 'sestate_chain', emoji: '⛓️', kicker: 'Mid-shift', title: 'The chain has collapsed', text: () => 'Four houses, one buyer at the bottom has pulled out, and everyone is ringing you at once. It is 9:04am.', choices: [
      { label: 'Ring round, rebuild it', note: 'Chain whisperer', apply: (s, _o, m) => { applyFx(s, { energy: -6 }); m.mult += 0.1; return 'By lunch the chain lived again. Four families think you are a wizard. +10% pay.'; } },
      { label: 'Let it go, relist Monday', note: 'Accept fate', apply: (s) => { applyFx(s, { mood: -4 }); return 'Monday came. The vendor had gone with the agent across the road. The one with the shiny suits.'; } },
    ] },
  ],
  streamer: [
    { id: 'sstream_raid', emoji: '🎙️', kicker: 'Mid-shift', title: 'A raid is landing', text: () => 'Chat is screaming. A bigger streamer has raided you with 400 people and you are mid-sentence about bins.', choices: [
      { label: 'Welcome them like family', note: 'Hype it', apply: (s, _o, m) => { applyFx(s, { social: 12, mood: 8 }); m.bonus += 8; return 'Half of them stayed. Someone donated “for the bins content”. +£8. You are, briefly, famous.'; } },
      { label: 'Panic and end stream', note: 'Protect the peace', apply: (s) => { applyFx(s, { mood: -4 }); return 'You ended the stream to 400 confused raiders. Chat will never let this go. Ever.'; } },
    ] },
    { id: 'sstream_dono', emoji: '💸', kicker: 'Mid-shift', title: '“Say my name”', text: () => 'A £20 donation lands with a username you cannot pronounce and a message that is just “say it”. Chat is chanting.', choices: [
      { label: 'Attempt it, bravely', note: 'Commit', apply: (_s, _o, m) => { m.bonus += 5; return 'You butchered it beautifully. It is now a channel emote. +£5 more in copycat donos.'; } },
      { label: '“Thanks, legend”', note: 'Safe', apply: (s) => { applyFx(s, { mood: 2 }); return '“Legend” accepted. Chat moved on to arguing about tea. Normal service resumed.'; } },
    ] },
  ],
};

// ------------------------------------------------------------------ resolving
export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries([...EVENTS, REVIEW, ...Object.values(SHIFT_CARDS).flat()].map((e) => [e.id, e]));
export const titleOf = (e: EventDef, s: SaveState) => (typeof e.title === 'function' ? e.title(s) : e.title);
export function choiceBlocked(s: SaveState, c: EventChoice) {
  return c.req?.(s) ?? null;
}
export function resolveChoice(s: SaveState, e: EventDef, idx: number, out: GameEvent[], mods: ShiftMods = { bonus: 0, mult: 1 }): Outcome {
  const c = e.choices[idx];
  const why = choiceBlocked(s, c);
  if (why) return { text: why, tone: 'bad' };
  const r = c.apply(s, out, mods);
  return typeof r === 'string' ? { text: r, tone: 'info' } : r;
}

/** Pick a random eligible event from the deck (or null). */
/** Effective deck weight here, now: base × city divergence × mayor policy. */
export function eventWeight(s: SaveState, e: EventDef): number {
  if (!e.weight) return 0;
  if (e.cities && !e.cities.includes(s.city)) return 0;
  const city = cityById(s.city);
  return e.weight * (city.divergence?.eventWeights[e.id] ?? 1) * policyEventMult(s, e.id, city.id);
}
export function rollEvent(s: SaveState, t = now()): EventDef | null {
  const lt = london(t);
  const pool = EVENTS.filter((e) => eventWeight(s, e) > 0 && (!e.when || e.when(s, lt)) && t - (s.eventLog[e.id] ?? 0) > (e.cooldownDays ?? 3) * 86400000);
  const total = pool.reduce((a, e) => a + eventWeight(s, e), 0);
  let r = Math.random() * total;
  for (const e of pool) {
    r -= eventWeight(s, e);
    if (r <= 0) return e;
  }
  return null;
}

/** Live play: a card every 5-9 minutes of actively playing; one shortly after you start a new day. */
/** debug harness switch: stop random cards popping up mid-screenshot */
export const eventDebug = { off: false };
tickHooks.push((s, ctx, out) => {
  if (!ctx.active || ctx.onShift || eventDebug.off) return;
  const t = now();
  if (t < s.nextEventAt) return;
  s.nextEventAt = t + (5 + Math.random() * 4) * 60000;
  const e = rollEvent(s, t);
  if (!e) return;
  s.eventLog[e.id] = t;
  out.push({ type: 'card', id: e.id });
});
dailyHooks.push((s) => {
  s.nextEventAt = Math.min(s.nextEventAt, now() + 45000);
});

// ------------------------------------------------------------------ prepayment meter + damp
export const EMERGENCY_CREDIT = 5;
export const meterDaily = (t: LondonTime) => 1.8 + (isWinter(t) ? 0.9 : 0);
dailyHooks.push((s, out, key, missed) => {
  if (!renting(s)) return;
  const t = london(new Date(key + 'T12:00:00Z').getTime());
  const before = s.meter;
  // days you weren't around still use power (the fridge doesn't stop), but they never eat into emergency credit
  const floor = missed ? Math.min(before, 0) : -EMERGENCY_CREDIT;
  s.meter = r2(Math.max(floor, s.meter - meterDaily(t)));
  if (missed) {
    if (before > 0 && s.meter <= 0) out.push({ type: 'phone', from: 'Power company-ish', text: 'Your meter ran dry while you were away. Top up at any PayPoint-ish (Kwik Mart) or you’ll be on emergency credit.', tone: 'bad', quiet: true });
  } else if (before > 3 && s.meter <= 3 && s.meter > 0) out.push({ type: 'card', id: 'meterlow' });
  else if ((before > 0 || (before === 0 && s.meter < 0)) && s.meter <= 0) out.push({ type: 'phone', from: 'Power company-ish', text: `Your meter’s run dry, so you’re on emergency credit (£${EMERGENCY_CREDIT}). Top up at any PayPoint-ish (Kwik Mart). The emergency credit gets paid back first.`, tone: 'bad' });
  else if (!missed && before > -EMERGENCY_CREDIT && s.meter <= -EMERGENCY_CREDIT) out.push({ type: 'phone', from: 'Power company-ish', text: 'Emergency credit used up. Your electric is OFF: no heating, no kettle, cold showers. Top up the key at Kwik Mart.', tone: 'bad' });
  // damp creeps in, faster in winter and if you never put the heating on
  const heated = s.flags.heatedDay === addDays(key, -1) || s.flags.heatedDay === key;
  // an empty flat gets damp too, but slower than one you're breathing and showering in
  s.damp = Math.min(100, s.damp + HOMES[s.home].dampRate * (isWinter(t) ? 1.5 : 1) * (heated ? 0.5 : 1.2) * (missed ? 0.6 : 1));
  if (s.damp >= 60 && !s.flags.dampWarned) {
    s.flags.dampWarned = true;
    out.push({ type: 'phone', from: 'Auntie Bev', text: 'Love, is that black mould on your window? Bleach, open the window every morning, and nag your landlord. In that order. x', tone: 'info', quiet: true });
  }
});
export const hasPower = (s: SaveState) => !renting(s) || s.meter > -EMERGENCY_CREDIT;

// ------------------------------------------------------------------ Universal Credit-ish
export const UC_BASE = 92;
export const UC_WORK_ALLOWANCE = 100;
export const UC_TAPER = 0.55;
export const UC_SEARCHES = 2;
export function nextWeekday(key: string, add: number) {
  let k = addDays(key, add);
  for (let i = 0; i < 3; i++) {
    const d = new Date(k + 'T12:00:00Z').getUTCDay(); // 0 Sun, 6 Sat
    if (d !== 0 && d !== 6) break;
    k = addDays(k, 1);
  }
  return k;
}
/** This week's award, before it's paid. */
export function ucAward(s: SaveState) {
  const housing = renting(s) && !s.ownsHome ? Math.round(s.rent * 0.5) : 0; // no housing element for a home you own
  const taper = Math.max(0, s.uc.weekEarned - UC_WORK_ALLOWANCE) * UC_TAPER;
  const sanction = s.uc.sanctioned ? UC_BASE * 0.5 : 0;
  return { base: UC_BASE, housing, taper: r2(taper), sanction, total: r2(Math.max(0, UC_BASE + housing - taper - sanction)) };
}
weeklyHooks.push((s, out) => {
  const met = s.uc.searches >= UC_SEARCHES;
  if (s.uc.claiming) {
    if (!met) {
      if (s.flags.ucWarned) {
        s.uc.sanctioned = true;
        addMoodlet(s, 'sanctioned');
      } else s.flags.ucWarned = true;
    }
    const a = ucAward(s);
    s.money = r2(s.money + a.total);
    const lines = [{ label: 'Standard allowance', amount: -a.base }];
    if (a.housing) lines.push({ label: 'Housing element', amount: -a.housing });
    if (a.taper) lines.push({ label: `Earnings taper (55% over ${money(UC_WORK_ALLOWANCE)})`, amount: a.taper });
    if (a.sanction) lines.push({ label: 'Sanction (missed commitments)', amount: a.sanction });
    out.push({ type: 'phone', from: 'Universal Credit-ish journal', text: `Your payment of ${money(a.total)} is in your account.${s.uc.searches < UC_SEARCHES ? `\n\nYou logged ${s.uc.searches}/${UC_SEARCHES} job searches this week. ${s.uc.sanctioned ? 'A sanction has been applied.' : 'This is a warning.'} (Use the library Wi-Fi or the Jobcentre job board.)` : ''}`, tone: a.sanction ? 'bad' : 'good', lines, quiet: false });
  }
  s.uc.weekEarned = 0;
  s.uc.searches = 0;
  if (met) s.flags.ucWarned = false;
  s.uc.sanctioned = false;
});
dailyHooks.push((s, out, key, missed) => {
  // missed days are judged once, on the day you're back (one sanction, not one per day)
  if (missed || !s.uc.claiming || !s.uc.appt) return;
  if (s.uc.appt < key && !s.uc.attended) {
    s.uc.sanctioned = true;
    addMoodlet(s, 'sanctioned');
    s.uc.appt = nextWeekday(key, 1);
    out.push({ type: 'phone', from: 'Universal Credit-ish journal', text: `You missed your work coach appointment. A sanction will be applied to your next payment. Your new appointment is ${s.uc.appt} at Jobcentre Minus, between 9am and 5pm.`, tone: 'bad' });
  } else if (s.uc.appt === key && !s.uc.attended) {
    out.push({ type: 'phone', from: 'Universal Credit-ish journal', text: 'Reminder: you have a work coach appointment at Jobcentre Minus TODAY. Any time between 9am and 5pm (or whenever Sandra goes for lunch).', tone: 'info', quiet: true });
  }
});
export const ucFns = {
  claim(s: SaveState) {
    s.uc = { claiming: true, appt: nextWeekday(today(), 1), attended: false, searches: 0, weekEarned: s.uc.weekEarned, sanctioned: false };
  },
  attend(s: SaveState) {
    s.uc.searches += 1;
    removeMoodlet(s, 'sanctioned');
    // next one in a week (attended resets for the new appointment)
    s.uc.appt = nextWeekday(today(), 7);
    s.uc.attended = false;
    s.flags.ucLastAttended = today();
  },
  close(s: SaveState) {
    s.uc.claiming = false;
    s.uc.appt = '';
  },
};

// pay mood into the economy (used by the UI for shift pay)
export const moodNow = (s: SaveState, raining: boolean) => effectiveMood(s, raining);
