import { describe, expect, it } from 'vitest';
import {
  CHATS_PER_DAY,
  PARTNER_ROMANCE,
  askPartner,
  breakUp,
  chat,
  chatChoices,
  datingOf,
  datingTick,
  deckFor,
  friendshipPts,
  goOnDate,
  matchKey,
  partnerCheck,
  partnerFavour,
  partnerMatch,
  partnerTime,
  profileFor,
  reshufflePasses,
  setMode,
  shootYourShot,
  superLikeLeft,
  swipe,
  unmatch,
} from '../game/dating';
import { migrate, newSave } from '../game/economy';
import { avatarForName } from '../game/avatar';
import { levelOf, npcKey, relOf } from '../game/people';
import { decayMult, dynamicMoodlets, effectiveMood } from '../game/needs';
import { cityById } from '../game/cities';
import type { SaveState } from '../game/types';

const save = (): SaveState => newSave('Sam', { ...avatarForName('Sam', 'female'), gender: 'female', pronouns: 'she' });
const DAY = '2026-12-23';
const nextDay = (d: string, n = 1) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Force a match with a named local (super-like + max charm/friendship). */
function forceMatch(s: SaveState, name: string, day = DAY) {
  s.skills.charm = 10;
  relOf(s, npcKey(name)).pts = 80;
  const p = profileFor(s, name)!;
  const r = swipe(s, p, 'super', day)!;
  expect(r.matched, name).toBe(true);
  return { p, key: p.key, m: datingOf(s).matches[p.key] };
}

/** Chat in their favourite style + date at their favourite venue until partner-ready. */
function wooToPartner(s: SaveState, name: string) {
  const { p, key, m } = forceMatch(s, name);
  let day = DAY;
  for (let guard = 0; guard < 14 && !partnerCheck(s, key).ok; guard++) {
    for (let i = 0; i < CHATS_PER_DAY; i++) chat(s, key, p.style, undefined, day, () => 0);
    goOnDate(s, key, p.favVenue, undefined, day, () => 0.99);
    day = nextDay(day);
  }
  expect(partnerCheck(s, key).ok, partnerCheck(s, key).reasons.join(' ')).toBe(true);
  return { p, key, m, day };
}

describe('profiles & deck', () => {
  it('builds a full NPC profile from the city cast, deterministically', () => {
    const s = save();
    const a = profileFor(s, 'Siobhan')!;
    const b = profileFor(s, 'Siobhan')!;
    expect(a).toMatchObject({ name: 'Siobhan', city: 'peckwell', key: 'peckwell:Siobhan' });
    expect(a.age).toBeGreaterThanOrEqual(21);
    expect(a.interests).toHaveLength(3);
    expect(a.promptA.length).toBeGreaterThan(5);
    expect(a.bio).toContain('Nurse');
    expect(a.avatar).toBeTruthy();
    expect(a.chemistry).toBe(b.chemistry);
    expect(a.style).toBe(b.style);
    expect(a.favVenue).not.toBe(a.hateVenue);
    expect(profileFor(s, 'Nobody Here')).toBeNull();
  });

  it('dating deck excludes elders and yourself; friends deck includes everyone', () => {
    const s = save();
    const dating = deckFor(s, undefined, DAY).map((p) => p.name);
    expect(dating).not.toContain('Nan');
    expect(dating).not.toContain('Auntie Bev');
    expect(dating).toContain('Siobhan');
    setMode(s, 'friends');
    const friends = deckFor(s, undefined, DAY).map((p) => p.name);
    expect(friends).toContain('Nan');
    expect(friends.length).toBeGreaterThan(dating.length);
    const named = newSave('Priya', avatarForName('Priya', 'female'));
    expect(deckFor(named, undefined, DAY).map((p) => p.name)).not.toContain('Priya');
  });

  it('works in other cities with their own cast', () => {
    const s = save();
    const boro = cityById('middlesbrough');
    const deck = deckFor(s, boro, DAY);
    expect(deck.length).toBeGreaterThan(3);
    expect(deck.every((p) => p.city === 'middlesbrough')).toBe(true);
  });
});

describe('swiping & matching', () => {
  it('pass removes the card; reshuffle brings passes back', () => {
    const s = save();
    const card = deckFor(s, undefined, DAY)[0];
    expect(swipe(s, card, 'pass', DAY)!.matched).toBe(false);
    expect(deckFor(s, undefined, DAY).map((p) => p.key)).not.toContain(card.key);
    expect(swipe(s, card, 'like', DAY)).toBeNull(); // already swiped
    expect(reshufflePasses(s)).toBe(1);
    expect(deckFor(s, undefined, DAY).map((p) => p.key)).toContain(card.key);
  });

  it('a match creates state, romance and friendship points', () => {
    const s = save();
    const before = friendshipPts(s, 'Femi');
    const { m } = forceMatch(s, 'Femi');
    expect(m.stage).toBe('matched');
    expect(m.kind).toBe('dating');
    expect(m.romance).toBeGreaterThan(0);
    expect(friendshipPts(s, 'Femi')).toBeGreaterThan(before);
    expect(deckFor(s, undefined, DAY).map((p) => p.name)).not.toContain('Femi');
  });

  it('super-like is once a day and boosts match odds', () => {
    const s = save();
    expect(superLikeLeft(s, DAY)).toBe(true);
    forceMatch(s, 'Kev');
    expect(superLikeLeft(s, DAY)).toBe(false);
    expect(superLikeLeft(s, nextDay(DAY))).toBe(true);
  });

  it('existing friendship and charm raise the match rate', () => {
    const cold = save();
    const warm = save();
    warm.skills.charm = 10;
    for (const p of deckFor(warm, undefined, DAY)) relOf(warm, npcKey(p.name)).pts = 110;
    const count = (s: SaveState) => deckFor(s, undefined, DAY).filter((p) => swipe(s, p, 'like', DAY)?.matched).length;
    expect(count(warm)).toBeGreaterThan(count(cold));
  });

  it('pity match: six likes with no match guarantees one', () => {
    const s = save();
    datingOf(s).likes = 5;
    // lowest-chemistry profile, no charm, no friendship: only pity can save this
    const worst = deckFor(s, undefined, DAY).sort((a, b) => a.chemistry - b.chemistry)[0];
    expect(swipe(s, worst, 'like', DAY)!.matched).toBe(true);
  });

  it('friends mode matches as mates and feeds friendship, not romance', () => {
    const s = save();
    setMode(s, 'friends');
    const { m, key } = forceMatch(s, 'Nan');
    expect(m.kind).toBe('friends');
    expect(m.romance).toBe(0);
    const before = friendshipPts(s, 'Nan');
    const p = profileFor(s, 'Nan')!;
    const r = chat(s, key, p.style, undefined, DAY, () => 0);
    expect(r.ok).toBe(true);
    expect(r.romanceGain).toBe(0);
    expect(friendshipPts(s, 'Nan')).toBeGreaterThan(before);
    expect(m.stage).toBe('mates');
  });
});

describe('chat choices', () => {
  it('offers funny/kind/bold openers and rewards their favourite style most', () => {
    const s = save();
    const { p, key, m } = forceMatch(s, 'Priya');
    const choices = chatChoices(s, key);
    expect(choices.map((c) => c.style)).toEqual(['funny', 'kind', 'bold']);
    const r = chat(s, key, p.style, undefined, DAY, () => 0);
    expect(r.outcome).toBe('loved');
    expect(r.romanceGain).toBe(7);
    expect(m.stage).toBe('chatting');
    expect(m.log.at(-1)!.from).toBe('them');
    expect(m.log.at(-2)!.from).toBe('me');
  });

  it('caps exchanges per day, resetting tomorrow', () => {
    const s = save();
    const { p, key } = forceMatch(s, 'Hamza');
    for (let i = 0; i < CHATS_PER_DAY; i++) expect(chat(s, key, p.style, undefined, DAY, () => 0).ok).toBe(true);
    expect(chat(s, key, p.style, undefined, DAY, () => 0).ok).toBe(false);
    expect(chat(s, key, p.style, undefined, nextDay(DAY), () => 0).ok).toBe(true);
  });
});

describe('dates', () => {
  it('needs a little chat first, costs money, once a day, favourite venue pays best', () => {
    const s = save();
    s.money = 200;
    const { p, key, m } = forceMatch(s, 'Siobhan');
    expect(goOnDate(s, key, p.favVenue, undefined, DAY).ok).toBe(false); // cold invite
    chat(s, key, p.style, undefined, DAY, () => 0);
    chat(s, key, p.style, undefined, DAY, () => 0);
    const moneyBefore = s.money;
    const romanceBefore = m.romance;
    const r = goOnDate(s, key, p.favVenue, undefined, DAY, () => 0.99);
    expect(r.ok).toBe(true);
    expect(r.romanceGain).toBe(15);
    expect(m.romance).toBe(romanceBefore + 15);
    expect(m.stage).toBe('dating');
    expect(s.money).toBeLessThanOrEqual(moneyBefore);
    expect(goOnDate(s, key, p.favVenue, undefined, DAY).ok).toBe(false); // already today
    const hated = goOnDate(s, key, p.hateVenue, undefined, nextDay(DAY), () => 0.99);
    expect(hated.romanceGain).toBe(4);
  });

  it('blocks dates you cannot afford (the walk is free)', () => {
    const s = save();
    s.money = 0;
    const { p, key } = forceMatch(s, 'Femi');
    chat(s, key, p.style, undefined, DAY, () => 0);
    chat(s, key, p.style, undefined, DAY, () => 0);
    expect(goOnDate(s, key, 'dinner', undefined, DAY).ok).toBe(false);
    expect(goOnDate(s, key, 'walk', undefined, DAY, () => 0.99).ok).toBe(true);
  });
});

describe('partner progression', () => {
  it('full arc: match → chat → dates → partner, with effects', () => {
    const s = save();
    s.money = 500;
    const { key, day } = wooToPartner(s, 'Siobhan');
    const moodBefore = effectiveMood(s);
    const r = askPartner(s, key, day);
    expect(r.ok).toBe(true);
    expect(partnerMatch(s)!.name).toBe('Siobhan');
    expect(datingOf(s).partner).toBe(key);
    expect(datingOf(s).matches[key].stage).toBe('partner');
    expect(datingOf(s).partnerSince).toBe(day);
    // effects: dynamic moodlet + slower social decay
    expect(dynamicMoodlets(s).some((m) => m.id === 'partnered')).toBe(true);
    expect(effectiveMood(s)).toBeGreaterThan(moodBefore);
    const withPartner = decayMult(s, 'social');
    datingOf(s).partner = null;
    expect(decayMult(s, 'social')).toBeGreaterThan(withPartner);
    datingOf(s).partner = key;
  });

  it('asking too early is a gentle no with reasons, once a day', () => {
    const s = save();
    const { key, m } = forceMatch(s, 'Kev');
    const check = partnerCheck(s, key);
    expect(check.ok).toBe(false);
    expect(check.reasons.join(' ')).toContain('date');
    const romance = m.romance;
    expect(askPartner(s, key, DAY).ok).toBe(false);
    expect(m.romance).toBe(romance - 4);
    expect(askPartner(s, key, DAY).text).toContain('already asked');
    expect(partnerMatch(s)).toBeNull();
  });

  it('cannot take a second partner; dating someone else risks jealousy', () => {
    const s = save();
    s.money = 500;
    const { key, day } = wooToPartner(s, 'Siobhan');
    askPartner(s, key, day);
    const other = forceMatch(s, 'Femi', nextDay(day, 1));
    const p2 = profileFor(s, 'Femi')!;
    chat(s, other.key, p2.style, undefined, nextDay(day, 1), () => 0);
    chat(s, other.key, p2.style, undefined, nextDay(day, 1), () => 0);
    const partnerRomance = datingOf(s).matches[key].romance;
    const r = goOnDate(s, other.key, p2.favVenue, undefined, nextDay(day, 1), () => 0); // rng 0 = caught
    expect(r.jealous).toBeTruthy();
    expect(datingOf(s).matches[key].romance).toBe(partnerRomance - 12);
    expect(askPartner(s, other.key, nextDay(day, 2)).ok).toBe(false);
    expect(partnerMatch(s)!.name).toBe('Siobhan');
  });

  it('partner perks are daily; break-up and unmatch rules hold', () => {
    const s = save();
    s.money = 500;
    const { key, day } = wooToPartner(s, 'Priya');
    askPartner(s, key, day);
    expect(partnerTime(s, day).ok).toBe(true);
    expect(partnerTime(s, day).ok).toBe(false);
    expect(partnerFavour(s, day, () => 0).ok).toBe(true);
    expect(partnerFavour(s, day, () => 0).ok).toBe(false);
    expect(unmatch(s, key).ok).toBe(false); // no ghosting your partner
    const social = s.social;
    expect(breakUp(s, nextDay(day)).ok).toBe(true);
    expect(partnerMatch(s)).toBeNull();
    expect(datingOf(s).matches[key].stage).toBe('ex');
    expect(s.social).toBeLessThan(social);
    expect(s.moodlets.some((m) => m.id === 'heartbroken')).toBe(true);
    expect(unmatch(s, key).ok).toBe(true);
    expect(datingOf(s).matches[key]).toBeUndefined();
  });

  it('neglect cools romance and eventually ends it', () => {
    const s = save();
    s.money = 500;
    const { key, day } = wooToPartner(s, 'Hamza');
    askPartner(s, key, day);
    datingOf(s).lastTickDay = day;
    const romance = datingOf(s).matches[key].romance;
    expect(romance).toBeGreaterThanOrEqual(PARTNER_ROMANCE);
    const news = datingTick(s, nextDay(day, 4));
    expect(news.join(' ')).toContain('neglected');
    expect(datingOf(s).matches[key].romance).toBeLessThan(romance);
    expect(datingTick(s, nextDay(day, 4))).toEqual([]); // once a day
    const end = datingTick(s, nextDay(day, 30));
    expect(end.join(' ')).toContain('ended it');
    expect(partnerMatch(s)).toBeNull();
    expect(datingOf(s).matches[key].stage).toBe('ex');
  });

  it('mates can shoot their shot once friendship is real', () => {
    const s = save();
    setMode(s, 'friends');
    const { key, m } = forceMatch(s, 'Femi');
    relOf(s, npcKey('Femi')).pts = 10;
    expect(shootYourShot(s, key, DAY).ok).toBe(false);
    relOf(s, npcKey('Femi')).pts = 45; // Mate
    expect(levelOf(45).name).toBe('Mate');
    expect(shootYourShot(s, key, DAY).ok).toBe(true);
    expect(m.kind).toBe('dating');
    expect(m.romance).toBeGreaterThan(0);
    // Nan stays a mate, forever
    const nan = forceMatch(s, 'Nan', nextDay(DAY));
    relOf(s, npcKey('Nan')).pts = 90;
    expect(shootYourShot(s, nan.key, DAY).ok).toBe(false);
  });
});

describe('save persistence', () => {
  it('survives a JSON round-trip through migrate', () => {
    const s = save();
    s.money = 500;
    const { key, day } = wooToPartner(s, 'Siobhan');
    askPartner(s, key, day);
    const revived = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(revived.dating?.partner).toBe(key);
    expect(revived.dating?.matches[key].stage).toBe('partner');
    expect(revived.dating?.matches[key].romance).toBe(datingOf(s).matches[key].romance);
    expect(partnerMatch(revived)!.name).toBe('Siobhan');
    expect(matchKey('peckwell', 'Siobhan')).toBe(key);
  });

  it('older saves without dating, and junk dating, heal cleanly', () => {
    const old = JSON.parse(JSON.stringify(save()));
    delete old.dating;
    const revived = migrate(old)!;
    expect(datingOf(revived).mode).toBe('dating');
    expect(deckFor(revived, undefined, DAY).length).toBeGreaterThan(0);

    const junk = save();
    (junk as { dating: unknown }).dating = { mode: 'chaos', swiped: { x: 'maybe' }, matches: { 'peckwell:Kev': { name: 7 }, bad: null }, partner: 'peckwell:Ghost', likes: 'lots' };
    const d = datingOf(junk);
    expect(d.mode).toBe('dating');
    expect(d.swiped).toEqual({});
    expect(d.matches).toEqual({});
    expect(d.partner).toBeNull();
    expect(d.likes).toBe(0);
  });
});
