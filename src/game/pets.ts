// Adoptable pets: one cat or dog from the rescue stall at the charity shop,
// living at your home in the city you adopted them in. They are a mood
// boost with a food bill attached — feed them daily, play with them, walk
// the dog, and the bond (and the dynamic "pet at home" moodlet in needs.ts)
// grows. Neglect them and the bond drains and the guilt moodlet moves in.
// While you travel to another city a neighbour feeds them: no decay, no
// boost, no drama. A pet never runs away and never dies; this is Peckwell,
// not a Tamagotchi funeral.
import type { ActionDef } from './actions';
import { dailyHooks, gainMoodlet, gainSkill, money, pick, type GameEvent } from './economy';
import { applyFx, clamp } from './needs';
import { addDays, london } from './time';
import type { PetKind, PetState, SaveState } from './types';

const A = (d: ActionDef) => d;

export const PET_ADOPT_FEE: Record<PetKind, number> = { cat: 40, dog: 60 };
/** Daily food cost, charged by the feed action (not silently overnight). */
export const PET_FEED_COST: Record<PetKind, number> = { cat: 1.2, dog: 1.8 };
export const PET_VET_COST = 25;
export const PET_EMOJI: Record<PetKind, string> = { cat: '🐱', dog: '🐶' };
const PET_NAMES: Record<PetKind, string[]> = {
  cat: ['Biscuit', 'Chairman Meow', 'Pickle', 'Socks', 'Beans', 'Miso', 'Dave (the cat)', 'Pepper'],
  dog: ['Biscuit', 'Waffle', 'Beans', 'Noodle', 'Pickle', 'Reggie', 'Sprout', 'Dave (the dog)'],
};

/** Your pet, repaired (older/junk saves get null, like casinoOf). */
export function petOf(s: SaveState): PetState | null {
  const p = s.pet;
  if (!p || typeof p !== 'object' || (p.kind !== 'cat' && p.kind !== 'dog') || typeof p.name !== 'string' || !p.name) {
    if (p != null) s.pet = null;
    return null;
  }
  p.bond = clamp(Number.isFinite(p.bond) ? p.bond : 30);
  if (typeof p.city !== 'string' || !p.city) p.city = s.city;
  for (const k of ['fedDay', 'caredDay', 'adoptedDay'] as const) if (typeof p[k] !== 'string') p[k] = '';
  return p;
}
/** The pet is at your home in THIS city (not being neighbour-fed elsewhere). */
export const petHere = (s: SaveState): PetState | null => {
  const p = petOf(s);
  return p && p.city === s.city ? p : null;
};
export const petFedRecently = (p: PetState, day: string = london().dateKey) => p.fedDay >= addDays(day, -1);
const bond = (p: PetState, n: number) => {
  p.bond = clamp(p.bond + n);
};
const adoptBlock = (s: SaveState): string | null => {
  if (petOf(s)) return 'You already have a pet. One is plenty for this flat.';
  if (s.home === 'sofa') return 'The rescue checks your home first. A mate’s sofa doesn’t count — rent somewhere of your own, then come back.';
  if (s.arrears > 0) return 'The rescue checks your home first. Sort the rent arrears, then come back — they’re strict, and fair.';
  return null;
};
const adopt = (kind: PetKind) => (s: SaveState, _c: unknown, out: GameEvent[], r: { tone: string }) => {
  const today = london().dateKey;
  const name = pick(PET_NAMES[kind]);
  s.pet = { kind, name, city: s.city, bond: 35, fedDay: today, caredDay: today, adoptedDay: today };
  r.tone = 'good';
  gainMoodlet(s, 'pet_cuddles', out);
  out.push({ type: 'gossip', key: 'pet' });
  return kind === 'cat'
    ? `Meet ${name}. The rescue said “she’s shy”. ${name} has already claimed your pillow, your chair and your heart, in that order. Feed her at home (${money(PET_FEED_COST.cat)}/day) and she’ll keep the place feeling lived-in.`
    : `Meet ${name}. He sat when asked, then immediately forgot how. He’s yours now: feed him at home (${money(PET_FEED_COST.dog)}/day), walk him, and he will lose his mind with joy every time you come through the door.`;
};

export const PET_ACTIONS: ActionDef[] = [
  // ------------------------------------------------------------ adoption (charity shop rescue stall)
  A({
    id: 'adopt-cat', venue: 'charity', emoji: '🐱', label: 'Adopt a rescue cat', mins: 30, cost: PET_ADOPT_FEE.cat,
    note: 'Rescue stall by the till. Fee covers chip, jabs and neutering. Needs a home of your own; food is £1.20/day.',
    hidden: (s) => !!petOf(s), req: adoptBlock, lines: [''], run: adopt('cat'),
  }),
  A({
    id: 'adopt-dog', venue: 'charity', emoji: '🐶', label: 'Adopt a rescue dog', mins: 30, cost: PET_ADOPT_FEE.dog,
    note: 'Rescue stall by the till. Fee covers chip, jabs and neutering. Needs a home of your own; food is £1.80/day, walks mandatory.',
    hidden: (s) => !!petOf(s), req: adoptBlock, lines: [''], run: adopt('dog'),
  }),
  // ------------------------------------------------------------ at home
  A({
    id: 'pet-feed', venue: 'home', emoji: '🥣', label: 'Feed your pet', mins: 10,
    note: 'Once a day. A fed pet is a happy flatmate.',
    costFn: (s) => PET_FEED_COST[petHere(s)?.kind ?? 'cat'],
    hidden: (s) => !petHere(s),
    req: (s) => {
      const p = petHere(s);
      return p && p.fedDay === london().dateKey ? `${p.name} has been fed today. The bowl-licking is purely theatrical.` : null;
    },
    fx: { mood: 3 }, lines: [''],
    run: (s, _c, out) => {
      const p = petHere(s)!;
      p.fedDay = london().dateKey;
      p.caredDay = p.fedDay;
      bond(p, 4);
      gainMoodlet(s, 'pet_cuddles', out);
      return p.kind === 'cat'
        ? `${p.name} inspected the bowl, waited until you left the room, then ate like she’d never been fed. Bond ${Math.round(p.bond)}/100.`
        : `${p.name} ate in nine seconds, then checked the bowl again in case it had refilled itself. Bond ${Math.round(p.bond)}/100.`;
    },
  }),
  A({
    id: 'pet-play', venue: 'home', emoji: '🧶', label: 'Play with your pet', mins: 20, cooldown: 60,
    note: 'Free. The best part of the day, honestly.',
    hidden: (s) => !petHere(s), fx: { mood: 8, social: 6 }, lines: [''],
    run: (s, _c, out) => {
      const p = petHere(s)!;
      p.caredDay = london().dateKey;
      bond(p, 3);
      gainMoodlet(s, 'pet_cuddles', out);
      return p.kind === 'cat'
        ? `Twenty minutes of feather-on-a-string. ${p.name} caught it twice and has retired undefeated to the radiator. Bond ${Math.round(p.bond)}/100.`
        : `Tug-of-war with a sock that is now legally ${p.name}’s sock. You lost. He is delighted. Bond ${Math.round(p.bond)}/100.`;
    },
  }),
  A({
    id: 'pet-walk', venue: 'home', emoji: '🦮', label: 'Walk the dog', mins: 40, cooldown: 120, outdoors: true,
    note: 'Round the block. He will sniff every lamppost like it owes him money.',
    hidden: (s) => petHere(s)?.kind !== 'dog', fx: { mood: 7, energy: -8, social: 5 }, lines: [''],
    run: (s, _c, out) => {
      const p = petHere(s)!;
      p.caredDay = london().dateKey;
      bond(p, 4);
      gainSkill(s, 'fitness', 0.1);
      gainMoodlet(s, 'pet_cuddles', out);
      return `Round the block, one (1) squirrel incident, and ${p.name} carried a stick bigger than himself home like a trophy. Bond ${Math.round(p.bond)}/100.`;
    },
  }),
  A({
    id: 'pet-vet', venue: 'home', emoji: '🩺', label: 'Vet check-up & boosters', mins: 60, cost: PET_VET_COST, cooldown: 7 * 24 * 60,
    note: 'Once a week at most. Peace of mind, and a sticker.',
    hidden: (s) => !petHere(s), fx: { mood: 2 }, lines: [''],
    run: (s, _c, out) => {
      const p = petHere(s)!;
      p.caredDay = london().dateKey;
      bond(p, 6);
      gainMoodlet(s, 'smug', out);
      return `The vet pronounced ${p.name} “a very good ${p.kind}” and charged you ${money(PET_VET_COST)} for the privilege of hearing it. Worth every penny. Bond ${Math.round(p.bond)}/100.`;
    },
  }),
  A({
    id: 'pet-check', venue: 'home', emoji: '🐾', label: 'Check on your pet', mins: 4,
    note: 'Bond, belly, general vibe.',
    hidden: (s) => !petOf(s), lines: [''],
    run: (s) => {
      const p = petOf(s)!;
      if (p.city !== s.city) return `${p.name} is back home in ${p.city === 'peckwell' ? 'Peckwell' : 'your other place'}, being fed by a neighbour who now sends you photo updates. Bond ${Math.round(p.bond)}/100.`;
      const fed = p.fedDay === london().dateKey ? 'fed today ✓' : petFedRecently(p) ? 'fed yesterday — due a top-up' : 'NOT fed in over a day. Bowl. Now.';
      return `${PET_EMOJI[p.kind]} ${p.name} (${p.kind}) · bond ${Math.round(p.bond)}/100 · ${fed}. ${p.bond >= 70 ? 'This animal would follow you into battle.' : p.bond >= 40 ? 'Settled in nicely. The flat feels like a home.' : 'Still getting used to you. Food and play will fix that.'}`;
    },
  }),
];

// Neglect, gently: a full day unfed (while you're in the same city) costs
// bond and earns a nudge. Missed days replay capped, bond floors at 0, and
// the pet is always fine — just pointedly sitting by the bowl.
dailyHooks.push((s, out, day, missed) => {
  const p = petHere(s);
  if (!p || p.adoptedDay >= day) return;
  if (p.fedDay < addDays(day, -1)) {
    bond(p, -5);
    applyFx(s, { mood: -2 });
    if (!missed) {
      out.push({
        type: 'phone', from: 'Home', tone: 'bad', quiet: true,
        text: `${p.name} is sitting by an empty bowl, staring at you. Feed your ${p.kind} at home (${money(PET_FEED_COST[p.kind])}) — bond’s down to ${Math.round(p.bond)}/100.`,
      });
    }
  }
});
