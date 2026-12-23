// UK curveballs: the brown envelope, the rail strike and the landlord
// inspection. Random-deck cards (spread into EVENTS in events.ts) with
// choices that cost time/money/mood — and, occasionally, pay you back.
// HMRC and rail strikes are UK-only; Lagos has its own go-slow.
import { cityById } from './cities';
import { chance, gainMoodlet, gainSkill, money } from './economy';
import type { EventDef } from './events';
import { applyFx } from './needs';
import { london } from './time';
import type { SaveState } from './types';

const r2 = (n: number) => Math.round(n * 100) / 100;
const pay = (s: SaveState, n: number) => {
  s.money = r2(s.money - Math.min(s.money, n));
};
/** Money back that isn't earnings (a tax rebate doesn't taper your UC). */
const refund = (s: SaveState, n: number) => {
  s.money = r2(s.money + n);
};
const renting = (s: SaveState) => s.home !== 'sofa';
const landlordOf = (s: SaveState) => cityById(s.city).homes[s.home].landlord;
const UK_CITIES = ['peckwell', 'middlesbrough', 'manchester', 'hartlepool', 'sunderland', 'london'];

export const CURVEBALL_EVENTS: EventDef[] = [
  {
    id: 'hmrc-letter',
    emoji: '✉️',
    kicker: 'Post · brown envelope',
    title: 'A letter from HMRC-ish',
    text: (s) =>
      `Brown envelope. Window. Your name spelled almost right. “Dear ${s.name}, we have reviewed your tax code…” The envelope is doing that thing where it gets heavier the longer you look at it. It might be a rebate. It might be a bill. It is definitely not a birthday card.`,
    weight: 2,
    cooldownDays: 21,
    cities: UK_CITIES,
    when: (s) => !!s.job || s.stats.earned > 200,
    choices: [
      {
        label: 'Open it and sort it online',
        note: '⚡ -8. Rebate or bill — find out now.',
        apply: (s, out) => {
          applyFx(s, { energy: -8 });
          gainSkill(s, 'brains', 0.1);
          s.flags.hmrcSorted = london().dateKey;
          if (chance(0.45)) {
            const back = 40 + Math.round(Math.random() * 80);
            refund(s, back);
            gainMoodlet(s, 'smug', out);
            return { text: `REBATE. You overpaid tax and HMRC-ish is giving ${money(back)} back. You read the letter three times. You framed the envelope.`, tone: 'good' as const };
          }
          const owe = 35 + Math.round(Math.random() * 65);
          pay(s, owe);
          return { text: `Underpaid by ${money(owe)}. They’ve taken it from your account in instalments of pure spite (one instalment, just now). Sorted, at least. No more brown-envelope dread.`, tone: 'bad' as const };
        },
      },
      {
        label: 'Ring them and sit on hold',
        note: '⚡ -16. Hold music. A human, eventually.',
        apply: (s, out) => {
          applyFx(s, { energy: -16, social: 4 });
          s.flags.hmrcSorted = london().dateKey;
          if (chance(0.6)) {
            const back = 25 + Math.round(Math.random() * 50);
            refund(s, back);
            gainMoodlet(s, 'smug', out);
            return { text: `47 minutes of pan-pipe hold music, then a lovely woman called Deb sorted your tax code and found you a ${money(back)} rebate. Deb is a national treasure.`, tone: 'good' as const };
          }
          return '47 minutes of pan-pipe hold music, then: “Your tax code is correct, actually.” The letter was just… a letter. You aged a year.';
        },
      },
      {
        label: 'Check it’s real first',
        note: 'Free. HMRC never texts for payment.',
        apply: (s, out) => {
          gainSkill(s, 'brains', 0.15);
          gainMoodlet(s, 'smug', out);
          s.flags.hmrcSorted = london().dateKey;
          return 'You checked via the official site you typed yourself (not any link in any text — HMRC-ish never asks for payment by text or gift card). It was real, and it was just a tax-code notice. Nothing owed. You feel invincible.';
        },
      },
      {
        label: 'Drawer. Later. Maybe never.',
        note: 'Free now. The dread is rent-free too.',
        apply: (s, out) => {
          gainMoodlet(s, 'brown_envelope', out);
          return { text: 'Into the drawer with the TV Licensing letters. Every time you walk past the drawer, the drawer knows. You know the drawer knows.', tone: 'bad' as const };
        },
      },
    ],
  },
  {
    id: 'rail-strike',
    emoji: '🪧',
    kicker: 'Travel news · rail strike',
    title: 'Trains? On strike.',
    text: () =>
      'The rail workers are out, the departure board is a sea of CANCELLED, and a man in a hi-vis is explaining the rail replacement bus to a crowd like it’s a magic trick. “It goes via everywhere. It stops everywhere. It is, technically, transport.”',
    weight: 2,
    cooldownDays: 10,
    cities: UK_CITIES,
    when: (_s, t) => t.dayIdx <= 4 && t.hh >= 6 && t.hh < 20,
    choices: [
      {
        label: 'Fair play — rail replacement bus',
        note: '⚡ -10. Via everywhere. Stops everywhere.',
        apply: (s, out) => {
          s.flags.railStrike = london().dateKey;
          applyFx(s, { energy: -10, mood: 2 });
          gainMoodlet(s, 'rail_replacement', out);
          return 'Fifty minutes to go two stops. You saw a man age, a baby grow up, and a service station you’ll never forget. But you got there, and solidarity is solidarity.';
        },
      },
      {
        label: 'Work from the sofa today',
        note: '⚡ +, 💬 -. Laptop, blanket, no commute.',
        apply: (s) => {
          s.flags.railStrike = london().dateKey;
          applyFx(s, { energy: 10, social: -8, warmth: 8 });
          return 'You declared a sofa day. Camera off, blanket on, “my connection’s a bit dodgy” typed from a position of total comfort. The strike has given you a gift.';
        },
      },
      {
        label: 'Walk / cycle it like it’s 1974',
        note: '⚡ -14, 💪 Fitness +. Calves of steel.',
        apply: (s) => {
          s.flags.railStrike = london().dateKey;
          applyFx(s, { energy: -14, mood: 6, hygiene: -8 });
          gainSkill(s, 'fitness', 0.25);
          return 'You walked it. Past the replacement bus, twice, at different stops. Your calves have filed a formal complaint and a thank-you note.';
        },
      },
      {
        label: 'Claim Delay Repay',
        note: '🧠 Brains. The form is 9 pages. Worth it?',
        apply: (s, out) => {
          s.flags.railStrike = london().dateKey;
          applyFx(s, { energy: -6 });
          gainSkill(s, 'brains', 0.1);
          if (chance(0.55)) {
            const back = 8 + Math.round(Math.random() * 14);
            refund(s, back);
            gainMoodlet(s, 'smug', out);
            return { text: `Claim approved: ${money(back)} back for a journey you mostly spent on a bus. Bureaucracy, defeated by bureaucracy.`, tone: 'good' as const };
          }
          return { text: '“Your claim has been rejected as the delay was caused by industrial action.” You knew. You claimed anyway. The form has your evening now.', tone: 'bad' as const };
        },
      },
    ],
  },
  {
    id: 'landlord-inspection',
    emoji: '🔍',
    kicker: 'Letter from the letting agent',
    title: 'Inspection: 24 hours’ notice',
    text: (s) => {
      const pet = s.pet && s.pet.city === s.city ? ` ${s.pet.name} the ${s.pet.kind} is asleep on the clean laundry, contributing.` : '';
      return `${landlordOf(s)} (via an agent, via a letter, via 2019): “We will be conducting a routine inspection tomorrow between 9am and 5pm. Please ensure access.” Eight-hour window. The flat has never been looked at this hard.${pet}`;
    },
    weight: 2,
    cooldownDays: 14,
    when: (s) => renting(s) && !s.ownsHome,
    choices: [
      {
        label: 'Deep clean like your deposit depends on it',
        note: '⚡ -14, 🫧 +. It does depend on it.',
        apply: (s, out) => {
          applyFx(s, { energy: -14, hygiene: 12 });
          s.damp = Math.max(0, s.damp - 15);
          gainMoodlet(s, 'smug', out);
          return 'Skirting boards. Behind the oven. The mystery drawer, emptied and judged. The agent said “lovely, very tidy” and left in four minutes. Four. Minutes.';
        },
      },
      {
        label: 'Everything in the wardrobe. Everything.',
        note: '⚡ -6. Fast. Risky. Classic.',
        apply: (s, out) => {
          applyFx(s, { energy: -6 });
          if (chance(0.5)) {
            gainMoodlet(s, 'smug', out);
            return 'The agent admired your “minimalist” flat. The wardrobe is bulging like it’s hiding a body, but nobody opens wardrobes. Nobody opened the wardrobe.';
          }
          gainMoodlet(s, 'brown_envelope', out);
          return { text: 'The agent opened the wardrobe “to check for damp” and a landslide of your entire life came out. She took a photo. For the file. There’s a file.', tone: 'bad' as const };
        },
      },
      {
        label: 'Show them the damp, properly, with photos',
        note: 'Might finally get it fixed…',
        apply: (s) => {
          applyFx(s, { energy: -4, social: 4 });
          if (s.damp > 15 && chance(0.55)) {
            s.damp = 0;
            return { text: 'You presented the damp patch with dated photos like a barrister. The agent went quiet, then booked Steve with a dehumidifier and anti-mould paint. FIXED. Evidence wins.', tone: 'good' as const };
          }
          return { text: '“That’s condensation. Open a window. Stop drying clothes indoors. Stop breathing so much.” The damp patch, Kevin, remains. Kevin pays no rent.', tone: 'bad' as const };
        },
      },
      {
        label: 'Ask to reschedule',
        note: 'Free. Buys you a week of not thinking about it.',
        apply: (s) => {
          applyFx(s, { mood: 3 });
          s.flags.inspectionRescheduled = london().dateKey;
          return 'Rescheduled to “sometime next week”. You have bought yourself seven days of peace and one day of panic. A fair trade.';
        },
      },
    ],
  },
];
