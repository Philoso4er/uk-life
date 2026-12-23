// Adoptable pets, quick minigames (pub quiz + scratchcards under the casino
// caps) and UK curveball events (HMRC letter / rail strike / inspection).
import { describe, expect, it } from 'vitest';
import { ACTION_BY_ID, actionsFor, blockReason, completeAction, isHidden, type ActionCtx } from '../game/actions';
import { randomAvatar } from '../game/avatar';
import { casinoOf, gamblingBlock, recordBet, selfExclude } from '../game/casino';
import { CURVEBALL_EVENTS } from '../game/curveballs';
import { HOMES, newSave, runDailies, type GameEvent } from '../game/economy';
import { EVENTS, EVENT_BY_ID, eventWeight, resolveChoice } from '../game/events';
import { dynamicMoodlets, effectiveMood } from '../game/needs';
import { PET_FEED_COST, petHere, petOf } from '../game/pets';
import { QUIZ_QUESTIONS, makeScratchcard, quizPrize, quizRound, scratchRtp, seededRng } from '../game/quickGames';
import { addDays, london } from '../game/time';
import type { SaveState } from '../game/types';

const fresh = () => newSave('Test', randomAvatar());
const TUE_1930 = Date.UTC(2026, 6, 14, 18, 30); // BST Tuesday evening
const WED_1100 = Date.UTC(2026, 6, 15, 10, 0);
const at = (utc: number, quick?: ActionCtx['quick']): ActionCtx => ({ raining: false, regulars: 3, t: london(utc), quick });
const renter = () => {
  const s = fresh();
  s.home = 'flatshare';
  s.rent = HOMES.flatshare.rent;
  s.money = 500;
  return s;
};
const adopt = (s: SaveState, kind: 'cat' | 'dog') => completeAction(s, ACTION_BY_ID[`adopt-${kind}`], at(WED_1100), []);

describe('adoptable pets', () => {
  it('the rescue will not rehome to a sofa or to rent arrears', () => {
    const sofa = fresh();
    sofa.money = 500;
    expect(blockReason(sofa, ACTION_BY_ID['adopt-cat'], at(WED_1100))).toMatch(/sofa/);
    const arrears = renter();
    arrears.arrears = 100;
    expect(blockReason(arrears, ACTION_BY_ID['adopt-dog'], at(WED_1100))).toMatch(/arrears/);
    expect(blockReason(renter(), ACTION_BY_ID['adopt-cat'], at(WED_1100))).toBeNull();
  });

  it('adoption charges the fee, names the pet and hides further adoptions', () => {
    const s = renter();
    const out: GameEvent[] = [];
    const o = completeAction(s, ACTION_BY_ID['adopt-cat'], at(WED_1100), out);
    expect(o.tone).toBe('good');
    expect(s.money).toBeLessThan(500);
    const pet = petOf(s)!;
    expect(pet.kind).toBe('cat');
    expect(pet.name.length).toBeGreaterThan(0);
    expect(pet.city).toBe(s.city);
    expect(isHidden(s, ACTION_BY_ID['adopt-dog'], at(WED_1100))).toBe(true);
    // care lives at home, adoption at the charity shop
    expect(actionsFor('charity', 'decor').map((a) => a.id)).toContain('adopt-cat');
    expect(actionsFor('kestrel', 'home').map((a) => a.id)).toEqual(
      expect.arrayContaining(['pet-feed', 'pet-play', 'pet-walk', 'pet-vet', 'pet-check']),
    );
  });

  it('feeding costs money once a day and builds bond; play gives the cuddles moodlet', () => {
    const s = renter();
    adopt(s, 'dog');
    const pet = petHere(s)!;
    pet.fedDay = addDays(london().dateKey, -1);
    const bondBefore = pet.bond;
    const moneyBefore = s.money;
    completeAction(s, ACTION_BY_ID['pet-feed'], at(WED_1100), []);
    expect(s.money).toBeCloseTo(moneyBefore - PET_FEED_COST.dog, 1);
    expect(pet.fedDay).toBe(london().dateKey);
    expect(pet.bond).toBeGreaterThan(bondBefore);
    expect(blockReason(s, ACTION_BY_ID['pet-feed'], at(WED_1100))).toMatch(/fed today/);
    const out: GameEvent[] = [];
    completeAction(s, ACTION_BY_ID['pet-play'], at(WED_1100), out);
    expect(s.moodlets.some((m) => m.id === 'pet_cuddles')).toBe(true);
    // dogs get walked, cats do not
    expect(isHidden(s, ACTION_BY_ID['pet-walk'], at(WED_1100))).toBe(false);
    const catHome = renter();
    adopt(catHome, 'cat');
    expect(isHidden(catHome, ACTION_BY_ID['pet-walk'], at(WED_1100))).toBe(true);
  });

  it('a fed pet at home boosts mood; a hungry one guilts you and loses bond daily', () => {
    const s = renter();
    adopt(s, 'cat');
    const pet = petHere(s)!;
    pet.fedDay = london().dateKey;
    expect(dynamicMoodlets(s).some((m) => m.id === 'pet_home' && m.mood > 0)).toBe(true);
    const fedMood = effectiveMood(s);
    pet.fedDay = addDays(london().dateKey, -3);
    pet.adoptedDay = addDays(london().dateKey, -4);
    expect(dynamicMoodlets(s).some((m) => m.id === 'pet_hungry' && m.mood < 0)).toBe(true);
    expect(effectiveMood(s)).toBeLessThan(fedMood);
    const bondBefore = pet.bond;
    s.lastDailyKey = addDays(london().dateKey, -1);
    const out: GameEvent[] = [];
    runDailies(s, out, london().dateKey);
    expect(pet.bond).toBe(bondBefore - 5);
    expect(out.some((e) => e.type === 'phone' && /empty bowl/.test(e.text))).toBe(true);
    // travelling away: neighbour feeds them, no decay and no boost
    pet.city = 'london';
    expect(petHere(s)).toBeNull();
    expect(dynamicMoodlets(s).some((m) => m.id.startsWith('pet_'))).toBe(false);
  });

  it('junk pet state from an old save is repaired to no pet', () => {
    const s = fresh();
    s.pet = { kind: 'fish', name: 42 } as never;
    expect(petOf(s)).toBeNull();
    expect(s.pet).toBeNull();
  });
});

describe('pub quiz minigame', () => {
  it('the question bank is valid and rounds are seeded, distinct and shuffled', () => {
    for (const q of QUIZ_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
    }
    expect(new Set(QUIZ_QUESTIONS.map((q) => q.q)).size).toBe(QUIZ_QUESTIONS.length);
    const a = quizRound(seededRng('quiz:2026-07-14:0'));
    const b = quizRound(seededRng('quiz:2026-07-14:0'));
    expect(a).toEqual(b); // walking away deals the same questions
    expect(a).toHaveLength(5);
    expect(new Set(a.map((q) => q.q)).size).toBe(5);
    for (const q of a) expect(q.options[q.answer]).toBe(QUIZ_QUESTIONS.find((x) => x.q === q.q)!.options[QUIZ_QUESTIONS.find((x) => x.q === q.q)!.answer]);
  });

  it('prize tiers: 4+ wins the night, 3 pays a fiver, less pays shame', () => {
    expect(quizPrize(5, 5, true)).toEqual({ prize: 50, won: true });
    expect(quizPrize(4, 5, false)).toEqual({ prize: 20, won: true });
    expect(quizPrize(3, 5, true)).toEqual({ prize: 5, won: false });
    expect(quizPrize(2, 5, true)).toEqual({ prize: 0, won: false });
  });

  it('settling a played round charges entry, pays the prize and rotates the seed', () => {
    const s = fresh();
    const o = completeAction(s, ACTION_BY_ID.quiz, at(TUE_1930, { quizCorrect: 5, quizTotal: 5 }), []);
    expect(o.tone).toBe('good');
    expect(s.money).toBeCloseTo(120 - 2 + 50, 1);
    expect(s.stats.quizWins).toBe(1);
    expect(s.flags.quizPlays).toBe(1);
    const s2 = fresh();
    const o2 = completeAction(s2, ACTION_BY_ID.quiz, at(TUE_1930, { quizCorrect: 1, quizTotal: 5 }), []);
    expect(o2.tone).toBe('bad');
    expect(s2.money).toBeCloseTo(118, 1);
    expect(s2.stats.quizWins).toBe(0);
  });
});

describe('scratchcard minigame', () => {
  it('the paytable is an honest house edge, not the old money printer', () => {
    expect(scratchRtp()).toBeGreaterThan(0.65);
    expect(scratchRtp()).toBeLessThan(0.8);
  });

  it('cards are seeded and panels match the prize', () => {
    expect(makeScratchcard(seededRng('scratch:x:0'))).toEqual(makeScratchcard(seededRng('scratch:x:0')));
    let wins = 0;
    for (let i = 0; i < 500; i++) {
      const card = makeScratchcard(seededRng(`scratch:seed:${i}`));
      expect(card.panels).toHaveLength(6);
      const prizePanels = card.panels.filter((p) => p.prize > 0);
      if (card.prize > 0) {
        wins++;
        expect(prizePanels).toHaveLength(3);
        expect(prizePanels.every((p) => p.prize === card.prize)).toBe(true);
      } else {
        expect(prizePanels).toHaveLength(0);
        const counts = new Map<string, number>();
        for (const p of card.panels) counts.set(p.emoji, (counts.get(p.emoji) ?? 0) + 1);
        expect(Math.max(...counts.values())).toBeLessThan(3);
      }
    }
    expect(wins).toBeGreaterThan(100); // ~38% win something, mostly small
    expect(wins).toBeLessThan(280);
  });

  it('settling counts towards the casino caps and winnings are not earnings', () => {
    const s = fresh();
    const earnedBefore = s.stats.earned;
    const o = completeAction(s, ACTION_BY_ID.scratch, at(WED_1100, { scratchPrize: 10 }), []);
    expect(o.tone).toBe('good');
    expect(s.money).toBeCloseTo(120 - 2 + 10, 1);
    expect(s.stats.earned).toBe(earnedBefore);
    const c = casinoOf(s);
    expect(c.staked).toBe(2);
    expect(c.returned).toBe(10);
    expect(c.plays).toBe(1);
    // the caps gate the next card exactly like any other bet
    recordBet(s, 18, 18, Date.now() + 3 * 60000);
    expect(gamblingBlock(s, 2, Date.now() + 6 * 60000)).toMatch(/stake cap/);
    casinoOf(s).cooldownUntil = 0; // action req reads the real clock
    s.cooldowns = {};
    expect(blockReason(s, ACTION_BY_ID.scratch, at(WED_1100))).toMatch(/stake cap/);
    const locked = fresh();
    selfExclude(locked);
    expect(blockReason(locked, ACTION_BY_ID.scratch, at(WED_1100))).toMatch(/locked/);
  });
});

describe('UK curveball events', () => {
  it('all three are in the random deck with choices', () => {
    for (const id of ['hmrc-letter', 'rail-strike', 'landlord-inspection']) {
      expect(EVENTS.some((e) => e.id === id), id).toBe(true);
      expect(EVENT_BY_ID[id].choices.length).toBeGreaterThanOrEqual(3);
    }
    expect(CURVEBALL_EVENTS).toHaveLength(3);
  });

  it('HMRC and rail strikes do not happen in Lagos; inspection is renters only', () => {
    const s = renter();
    s.city = 'lagos';
    expect(eventWeight(s, EVENT_BY_ID['hmrc-letter'])).toBe(0);
    expect(eventWeight(s, EVENT_BY_ID['rail-strike'])).toBe(0);
    const sofa = fresh();
    expect(EVENT_BY_ID['landlord-inspection'].when!(sofa, london())).toBe(false);
    const owner = renter();
    owner.ownsHome = true;
    expect(EVENT_BY_ID['landlord-inspection'].when!(owner, london())).toBe(false);
    expect(EVENT_BY_ID['landlord-inspection'].when!(renter(), london())).toBe(true);
    // HMRC needs some income history to write about
    expect(EVENT_BY_ID['hmrc-letter'].when!(fresh(), london())).toBe(false);
  });

  it('choices resolve with real consequences and never negative money', () => {
    for (const e of CURVEBALL_EVENTS) {
      e.choices.forEach((_c, i) => {
        const s = renter();
        s.job = 'barista';
        s.damp = 50;
        const out: GameEvent[] = [];
        const r = resolveChoice(s, e, i, out);
        expect(r.text.length, `${e.id}#${i}`).toBeGreaterThan(10);
        expect(s.money).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(s.money)).toBe(true);
      });
    }
    // ignoring HMRC earns the dread moodlet
    const s = renter();
    s.job = 'barista';
    resolveChoice(s, EVENT_BY_ID['hmrc-letter'], 3, []);
    expect(s.moodlets.some((m) => m.id === 'brown_envelope')).toBe(true);
    // the replacement bus earns its moodlet and sets the day flag
    const s2 = renter();
    resolveChoice(s2, EVENT_BY_ID['rail-strike'], 0, []);
    expect(s2.moodlets.some((m) => m.id === 'rail_replacement')).toBe(true);
    expect(s2.flags.railStrike).toBe(london().dateKey);
    // deep clean actually reduces damp
    const s3 = renter();
    s3.damp = 50;
    resolveChoice(s3, EVENT_BY_ID['landlord-inspection'], 0, []);
    expect(s3.damp).toBe(35);
  });
});
