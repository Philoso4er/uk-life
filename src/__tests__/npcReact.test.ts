import { describe, expect, it } from 'vitest';
import { decideReaction, facingAway, facingTowards, idleBehaviour, personalityOf, proximityGreet } from '../game/npcReact';
import { ACTS, doAct, npcKey, relOf, type PersonRef } from '../game/people';
import { makeBots, npcAvatar, updateBot } from '../game/bots';
import { newSave } from '../game/economy';
import { avatarForName } from '../game/avatar';

const npc = (name: string): PersonRef => ({ key: npcKey(name), kind: 'npc', name, avatar: npcAvatar(name), place: null });
const save = () => newSave('Sam', avatarForName('Sam', 'female'));
const always = () => 0; // rng pinned low: blanking/follow rolls succeed
const never = () => 0.99;

describe('personalities', () => {
  it('Peckwell cast is characterised; other names hash stably', () => {
    expect(personalityOf('Big Tel')).toBe('gruff');
    expect(personalityOf('Nan')).toBe('warm');
    expect(personalityOf('Hamza')).toBe('shy');
    expect(personalityOf('Kev')).toBe('playful');
    expect(personalityOf('Somebody Else')).toBe(personalityOf('Somebody Else'));
  });
  it('facing helpers point at (and away from) the player', () => {
    expect(facingTowards(0, 0, 3, 0)).toBe('right');
    expect(facingTowards(0, 0, 0, -3)).toBe('up');
    expect(facingAway('right')).toBe('left');
    expect(facingAway('down')).toBe('up');
  });
});

describe('reactions: stop, face, gesture, reply', () => {
  it('a wave at a warm local: full stop, wave back, signature line', () => {
    const r = decideReaction({ name: 'Nan', kind: 'wave', mood: 80, level: 0, rng: never });
    expect(r.stance).toBe('engage');
    expect(r.gesture).toBe('wave');
    expect(r.hold).toBeGreaterThan(1.5);
    expect(r.line).toMatch(/love|dear|👋/i);
    expect(r.ptsScale).toBe(1);
  });
  it('gruff stranger in a foul mood blanks your wave', () => {
    const r = decideReaction({ name: 'Big Tel', kind: 'wave', mood: 20, level: 0, rng: always });
    expect(r.stance).toBe('ignore');
    expect(r.hold).toBe(0);
    expect(r.ptsScale).toBe(0);
    expect(r.line).toBeUndefined();
  });
  it('but mates never blank you, whatever the mood', () => {
    const r = decideReaction({ name: 'Big Tel', kind: 'wave', mood: 5, level: 3, rng: always });
    expect(r.stance).toBe('engage');
    expect(r.line).toBeTruthy();
  });
  it('staff never blank you either', () => {
    const r = decideReaction({ name: 'Big Tel', kind: 'wave', mood: 5, level: 0, staff: true, rng: always });
    expect(r.stance).not.toBe('ignore');
  });
  it('gruff stranger, middling mood: polite nod, half points, brief hold', () => {
    const r = decideReaction({ name: 'Posh Rupert', kind: 'wave', mood: 50, level: 0, rng: always });
    expect(r.stance).toBe('nod');
    expect(r.gesture).toBe('nod');
    expect(r.ptsScale).toBe(0.5);
    expect(r.hold).toBeLessThan(1.5);
  });
  it('compliments land differently by personality', () => {
    expect(decideReaction({ name: 'Hamza', kind: 'compliment', mood: 70, level: 1, rng: never }).gesture).toBe('heart');
    expect(decideReaction({ name: 'Big Tel', kind: 'compliment', mood: 70, level: 1, rng: never }).gesture).toBe('nod');
    expect(decideReaction({ name: 'Kev', kind: 'compliment', mood: 70, level: 1, rng: never }).line).toMatch(/bro|massive/i);
  });
  it('jokes get a laugh; a fed-up stranger just shrugs', () => {
    expect(decideReaction({ name: 'Femi', kind: 'joke', mood: 80, level: 1, rng: never }).gesture).toBe('laugh');
    expect(decideReaction({ name: 'Big Tel', kind: 'joke', mood: 20, level: 0, rng: never }).gesture).toBe('shrug');
  });
  it('chatty locals hold you longer than busy ones', () => {
    const chatty = decideReaction({ name: 'Auntie Bev', kind: 'talk', mood: 80, level: 2, rng: never });
    const busy = decideReaction({ name: 'Priya', kind: 'talk', mood: 80, level: 2, rng: never });
    expect(chatty.hold).toBeGreaterThan(busy.hold);
  });
  it('good mates in a decent mood may tag along after a chat', () => {
    expect(decideReaction({ name: 'Kev', kind: 'talk', mood: 80, level: 3, rng: always }).follow).toBe(true);
    expect(decideReaction({ name: 'Kev', kind: 'talk', mood: 80, level: 2, rng: always }).follow).toBe(false);
    expect(decideReaction({ name: 'Kev', kind: 'talk', mood: 30, level: 4, rng: always }).follow).toBe(false);
    expect(decideReaction({ name: 'Kev', kind: 'compliment', mood: 80, level: 4, rng: always }).follow).toBe(false);
  });
});

describe('proximity greetings', () => {
  it('mates greet you first, by name, with a wave', () => {
    const g = proximityGreet({ name: 'Nan', mood: 70, level: 3, playerName: 'Dee Example', rng: always });
    expect(g).toBeTruthy();
    expect(g!.gesture).toBe('wave');
    expect(g!.hold).toBeGreaterThan(0);
  });
  it('gruff strangers do not greet first', () => {
    expect(proximityGreet({ name: 'Big Tel', mood: 90, level: 0, playerName: 'Dee', rng: always })).toBeNull();
  });
  it('warm strangers in a great mood sometimes do', () => {
    const g = proximityGreet({ name: 'Nan', mood: 90, level: 0, playerName: 'Dee', rng: always });
    expect(g?.line).toBeTruthy();
  });
});

describe('idle behaviours', () => {
  it('waiting locals do something: phone, stretch, hum, chat…', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 40; i++) kinds.add(idleBehaviour({ name: 'Kev', rng: () => i / 40 }).kind);
    expect(kinds.size).toBeGreaterThan(3);
    expect(idleBehaviour({ name: 'Auntie Bev', nearbyMate: true, rng: always }).kind).toBe('chatMate');
    expect(idleBehaviour({ name: 'Kev', rng: () => 0.55 }).gesture).toBe('stretch');
  });
});

describe('doAct carries the reaction', () => {
  it('wave: reaction + your bubble line; blanked wave earns nothing', () => {
    const s = save();
    const ok = doAct(s, npc('Nan'), 'wave', null, { mood: 90, rng: never });
    expect(ok.reaction?.stance).toBe('engage');
    expect(ok.playerLine).toBe('👋');
    expect(relOf(s, npcKey('Nan')).pts).toBe(ACTS.wave.pts);

    const s2 = save();
    const blanked = doAct(s2, npc('Big Tel'), 'wave', null, { mood: 10, rng: always });
    expect(blanked.reaction?.stance).toBe('ignore');
    expect(blanked.tone).toBe('info');
    expect(blanked.text).toMatch(/looks straight through you/);
    expect(relOf(s2, npcKey('Big Tel')).pts).toBe(0);
  });
  it('joke: tells one, they laugh, points land', () => {
    const s = save();
    const r = doAct(s, npc('Femi'), 'joke', null, { mood: 85, rng: never });
    expect(r.reaction?.gesture).toBe('laugh');
    expect(r.playerLine).toBeTruthy();
    expect(r.text).toMatch(/joke/);
    expect(relOf(s, npcKey('Femi')).pts).toBe(ACTS.joke.pts);
  });
  it('compliment: they stop and turn, heart gesture', () => {
    const s = save();
    const r = doAct(s, npc('Siobhan'), 'compliment', null, { compliment: 0, mood: 80, rng: never });
    expect(r.reaction?.gesture).toBe('heart');
    expect(r.text).toMatch(/stops, turns to you/);
  });
});

describe('bots stop mid-street while reacting', () => {
  it('pause freezes movement until it runs out', () => {
    const [b] = makeBots(1);
    b.path = [{ x: b.x + 5, y: b.y }];
    b.wait = 0;
    b.pause = 1;
    const x0 = b.x;
    updateBot(b, 0.5, { vehicles: [] });
    expect(b.x).toBe(x0);
    expect(b.moving).toBe(false);
    updateBot(b, 0.6, { vehicles: [] }); // pause expires
    updateBot(b, 0.5, { vehicles: [] }); // walking again
    expect(b.x).toBeGreaterThan(x0);
  });
});
