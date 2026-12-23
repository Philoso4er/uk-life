// NPC reaction brain: how a local physically responds when you wave, talk,
// compliment or joke with them — and what they get up to when idle. Pure
// logic (rng injectable) so the engine just plays the result: stop, face
// you, gesture, bubble, maybe tag along, maybe blank you.
import type { Facing } from './types';

export type Personality = 'warm' | 'gruff' | 'shy' | 'chatty' | 'busy' | 'playful';
export type Gesture = 'wave' | 'nod' | 'laugh' | 'shrug' | 'heart' | 'thumbsup' | 'stretch' | 'none';
export type ReactKind = 'wave' | 'talk' | 'compliment' | 'joke' | 'drink' | 'greet';
export type Stance = 'engage' | 'nod' | 'ignore';

export interface Reaction {
  stance: Stance;
  gesture: Gesture;
  /** what they say back (bubble over their head); undefined = blanked you */
  line?: string;
  /** seconds they stop and face you */
  hold: number;
  /** they tag along behind you for a bit afterwards */
  follow: boolean;
  /** friendship points multiplier (0 = blanked, 0.5 = polite nod) */
  ptsScale: number;
}

/** Peckwell's cast, characterised. Other cities hash to an archetype. */
const KNOWN: Record<string, Personality> = {
  'Big Tel': 'gruff',
  'Auntie Bev': 'chatty',
  Tomasz: 'warm',
  Priya: 'busy',
  'Gary & dog': 'warm',
  'Josh (Fleecems)': 'busy',
  Nan: 'warm',
  Kev: 'playful',
  Siobhan: 'warm',
  Femi: 'playful',
  Hamza: 'shy',
  'Posh Rupert': 'gruff',
};
const ARCHETYPES: Personality[] = ['warm', 'gruff', 'shy', 'chatty', 'busy', 'playful'];

export function personalityOf(name: string): Personality {
  if (KNOWN[name]) return KNOWN[name];
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return ARCHETYPES[(h >>> 0) % ARCHETYPES.length];
}

/** Which way to turn to look at someone. */
export function facingTowards(fromX: number, fromY: number, toX: number, toY: number): Facing {
  const dx = toX - fromX;
  const dy = toY - fromY;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}
export const facingAway = (f: Facing): Facing => (f === 'left' ? 'right' : f === 'right' ? 'left' : f === 'up' ? 'down' : 'up');

export const JOKES = [
  'Why did the scarecrow win an award? He was outstanding in his field.',
  'I told my suitcase there’d be no holiday this year. Now I’m dealing with emotional baggage.',
  'What do you call a fish with no eyes? A fsh.',
  'Why don’t skeletons fight each other? They haven’t got the guts.',
  'I used to hate facial hair. Then it grew on me.',
  'What did the ocean say to the beach? Nothing, it just waved.',
  'Why did the bicycle fall over? It was two-tyred.',
  'I’m reading a book about anti-gravity. It’s impossible to put down.',
];

/** Signature lines for Peckwell regulars, per interaction. {name} = your first name. */
const SIGNATURE: Record<string, Partial<Record<ReactKind, string[]>>> = {
  'Big Tel': {
    wave: ['Alright. Can’t complain.', '*raises pint*', 'Ey up. Knee’s gone, but ey up.'],
    compliment: ['Cheers. It’s the radiator seat. Does wonders.', 'Ha! Tell Clive that.'],
    joke: ['Ha! …That’s terrible. Tell it again.', '*snorts into pint*'],
  },
  Nan: {
    wave: ['Hello love! Have you eaten?', 'Hiya love. Coat. Where is it.', '👋 There you are, dear.'],
    compliment: ['Oh, you are awful. Lovely, but awful.', 'Bless you. I’ll knit you something.'],
    joke: ['Ooh! *cackles* Doris will hate that one.', 'Ha! I’m telling bingo.'],
  },
  Kev: {
    wave: ['BRO. 👋', 'Yes yes! Leg day?', '👋 Gains recognise gains.'],
    compliment: ['Bro. STOP. …No, carry on.', 'Massive. You’re massive.'],
    joke: ['LMAO. Bro that’s elite.', '*wheezing* Say less.'],
  },
  'Auntie Bev': {
    wave: ['Hiya love! Did you see the WhatsApp? Course you didn’t, you’re not in it. Yet.', '👋 Hello love! Bins Thursday, remember.'],
    compliment: ['Oh stop it you. I’ll screenshot that.', 'Well! Someone was raised right.'],
    joke: ['HA! I’m putting that in the group chat.', 'Oh you are terrible. Tell it again, slower.'],
  },
  Hamza: {
    wave: ['Oh— hi. 👋', 'Hey. Sorry, was miles away. Flashcards.'],
    compliment: ['Oh. Thanks. Really? Thanks.', '*smiles at shoes* Ta.'],
    joke: ['Lmao. Okay that got me.', 'Real. I mean— funny.'],
  },
  'Posh Rupert': {
    wave: ['Ah, hello. How delightfully local.', '*nods, Barbour rustling*'],
    compliment: ['Quite right. It’s a 72-hour ferment, you know.', 'Marvellous taste. Frightfully good.'],
    joke: ['Ha! How gritty. I love it.', '*polite chuckle* Splendid.'],
  },
  Femi: {
    wave: ['Yo! 👋', 'Say less. Friday, yeah?'],
    compliment: ['Vibes. You get it.', 'Big up yourself.'],
    joke: ['Nahhh that’s hard 😂', 'Sampling that. The laugh, not the joke.'],
  },
  Priya: {
    wave: ['Hey! Quick one— no. Hi. 👋', '👋 Love this energy.'],
    compliment: ['Love that. Can I quote you?', '🚀 This is going in the deck.'],
    joke: ['Ha! Synergy. Wait, that was a joke. Ha!', 'Okay that’s a great use case.'],
  },
  Tomasz: {
    wave: ['Hello my friend! 👋', 'Ey! Van’s round the corner if you need anything.'],
    compliment: ['Ha! You are good person. I fix your shelf free. Next Tuesday.', 'Ta very much, my friend.'],
    joke: ['HAHA. In Poland we have same joke. With cabbage.', 'Very good. Very bad. I love.'],
  },
  Siobhan: {
    wave: ['Hiya love 👋', 'Alright! Drink some water, yeah?'],
    compliment: ['Aw, ta. You’ve made a night-shift nurse’s day.', 'Stop it. I’m blushing under the exhaustion.'],
    joke: ['Ha! Needed that. Genuinely.', '*snort* The ward will love that.'],
  },
  'Gary & dog': {
    wave: ['👋 Biscuit says hello. (He’s sniffing your shoes. That’s hello.)', 'Alright! Biscuit, say hello. …He’s seen a pigeon.'],
    compliment: ['Biscuit agrees. I also agree.', 'Ta! Biscuit’s tail is going. That’s a yes.'],
    joke: ['Ha! Biscuit’s laughing. Look. …He’s asleep. But he laughed.', 'Classic. Tell Biscuit again.'],
  },
  'Josh (Fleecems)': {
    wave: ['Hiya! Going fast though 👋', '👋 Love that for you!'],
    compliment: ['Great question! I mean— thank you!', 'Love that. Everything’s going fast.'],
    joke: ['Ha! Anyway, viewings Saturday—', 'Love that. Can I take your number?'],
  },
};

const LINES: Record<Personality, Record<ReactKind, string[]>> = {
  warm: {
    wave: ['👋 Hiya!', '👋 Alright love?', 'Hello! You good?'],
    talk: ['Go on, tell me everything.', 'Ooh, sit down a sec.'],
    compliment: ['Aw, ta very much!', 'Oh! You’ve made my day.', 'Stop it. (Don’t stop it.)'],
    joke: ['Ha! That’s awful. I love it.', '*cackles*'],
    drink: ['Oh go on then! Cheers!', 'Lovely! Sit down, sit down.'],
    greet: ['Alright {name}!', 'Hiya {name}! 👋', 'There you are!'],
  },
  gruff: {
    wave: ['*nods*', 'Alright.', '👋'],
    talk: ['Go on then. Quick.', 'Mm. And?'],
    compliment: ['…Cheers.', 'Ha. Right. Ta.'],
    joke: ['*snorts* …Not bad.', 'Terrible. …Again.'],
    drink: ['Oh go on then. Next one’s on me. (It won’t be.)'],
    greet: ['{name}.', '*nods at {name}*', 'Alright.'],
  },
  shy: {
    wave: ['Oh— hi 👋', '*small wave*', 'Hiya…'],
    talk: ['Oh, um. Hi. Yeah?', 'Sorry, I was miles away.'],
    compliment: ['Oh. Thanks. Really?', '*smiles at shoes* Ta.'],
    joke: ['*quiet laugh* Okay, that got me.', 'Ha. Sorry. That was funny.'],
    drink: ['Oh, ta. You didn’t have to.'],
    greet: ['Oh— hi {name}.', '*waves, a bit late*'],
  },
  chatty: {
    wave: ['Hiya! Did you hear about the bins? Course you didn’t. Well—', '👋 Hello love! You’ll never guess what.'],
    talk: ['Right. Sit. I’ve got NEWS.', 'Ooh, I was just thinking about you. Well, not you. Anyway—'],
    compliment: ['Oh stop it you! I’ll tell everyone.', 'Well! Someone’s got taste.'],
    joke: ['HA! I’m telling everyone that. Everyone.', 'Oh you are terrible. Again, slower.'],
    drink: ['Ooh, ta! Didn’t have to do that. Anyway, as I was saying—'],
    greet: ['{name}! You’ll never guess what.', 'Hiya {name}! Quick, before I forget—'],
  },
  busy: {
    wave: ['👋 Sorry— hi! In a rush!', '*waves, already turning* Hi!'],
    talk: ['Quick one? I’m between things.', 'Go on, but walk with me.'],
    compliment: ['Ha, ta! Love that. Gotta dash—', '🚀 Noted. Thank you!'],
    joke: ['Ha! Okay. Genuinely. Gotta go—', '*laughs, checking phone*'],
    drink: ['For me? Go on then, after my shift.'],
    greet: ['{name}! Hi! Can’t stop—', '👋 {name}!'],
  },
  playful: {
    wave: ['👋👋 Yesss!', 'Ey up! 👋', '*finger guns*'],
    talk: ['Say less. Spill.', 'Go on then, entertain me.'],
    compliment: ['STOP. …Carry on.', 'You’re not so bad yourself 😏'],
    joke: ['NAHHH 😂', '*wheezing* Elite.'],
    drink: ['You’re a diamond. Sit, sit.'],
    greet: ['{name}!! 👋', 'Ey up {name}!'],
  },
};

const IGNORE_LINES: Record<Personality, string> = {
  warm: 'doesn’t see you — head down, on a mission',
  gruff: 'looks straight through you. Classic',
  shy: 'pretends to check their phone. We’ve all been there',
  chatty: 'is mid-flow with someone else and doesn’t notice',
  busy: 'has headphones in and a train to catch',
  playful: 'is filming something. For the content',
};

export interface ReactInput {
  name: string;
  kind: ReactKind;
  /** npc mood 0-100 */
  mood: number;
  /** relationship level index 0 Stranger … 5 Best mate */
  level: number;
  /** staff never blank you outright (they're on shift) */
  staff?: boolean;
  raining?: boolean;
  rng?: () => number;
}

/**
 * Decide how they respond. Mood + relationship + personality:
 * fed-up strangers of the gruff/busy/shy sort may blank a wave; mates
 * always stop; good mates in a decent mood may tag along after a chat.
 */
export function decideReaction(input: ReactInput): Reaction {
  const rng = input.rng ?? Math.random;
  const p = personalityOf(input.name);
  const { kind, mood, level } = input;
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rng() * a.length)];

  // --- blanking: only low-stakes approaches, only when they don't know you
  const blankable = kind === 'wave' || kind === 'greet';
  if (blankable && !input.staff && level === 0 && mood < 42) {
    const chance = p === 'gruff' ? 0.55 : p === 'busy' ? 0.5 : p === 'shy' ? 0.4 : p === 'chatty' ? 0.15 : 0.05;
    if (rng() < chance) return { stance: 'ignore', gesture: 'none', hold: 0, follow: false, ptsScale: 0 };
  }
  // a polite nod instead of a full stop: gruff/busy strangers, low mood
  if (kind === 'wave' && level === 0 && mood < 58 && (p === 'gruff' || p === 'busy') && rng() < 0.6) {
    return { stance: 'nod', gesture: 'nod', line: pick(['*nods*', 'Alright.', '👋']), hold: 1.1, follow: false, ptsScale: 0.5 };
  }

  const line = pick(SIGNATURE[input.name]?.[kind] ?? LINES[p][kind]);
  const gesture: Gesture =
    kind === 'wave' || kind === 'greet'
      ? p === 'gruff' && level < 2
        ? 'nod'
        : 'wave'
      : kind === 'compliment'
        ? p === 'shy'
          ? 'heart'
          : p === 'gruff'
            ? 'nod'
            : 'heart'
        : kind === 'joke'
          ? mood < 35 && level === 0
            ? 'shrug'
            : 'laugh'
          : kind === 'drink'
            ? 'thumbsup'
            : p === 'chatty' || p === 'playful'
              ? 'nod'
              : 'none';
  const baseHold = kind === 'talk' ? 6 : kind === 'joke' ? 3.4 : kind === 'compliment' ? 3 : kind === 'drink' ? 3.4 : 2.4;
  const hold = baseHold * (p === 'busy' ? 0.6 : p === 'chatty' ? 1.35 : 1) * (level >= 3 ? 1.25 : 1);
  // good mates in a decent mood tag along after a proper chat/wave
  const follow =
    !input.staff && level >= 3 && mood >= 50 && (kind === 'talk' || kind === 'wave' || kind === 'joke') && rng() < 0.45;
  return { stance: 'engage', gesture, line, hold, follow, ptsScale: 1 };
}

/** Why they blanked you, for the result text. */
export const ignoreText = (name: string) => IGNORE_LINES[personalityOf(name)];

/** Proximity greeting: mates call out first; strangers mostly don't. */
export function proximityGreet(input: { name: string; mood: number; level: number; playerName: string; rng?: () => number }): Reaction | null {
  const rng = input.rng ?? Math.random;
  const p = personalityOf(input.name);
  if (input.level >= 2) {
    if (rng() > 0.75) return null;
  } else if (input.level === 1) {
    if (input.mood < 55 || rng() > 0.4) return null;
  } else {
    // strangers: only the warm/chatty/playful in a good mood say hello first
    if (input.mood < 72 || (p !== 'warm' && p !== 'chatty' && p !== 'playful') || rng() > 0.3) return null;
  }
  const r = decideReaction({ name: input.name, kind: 'greet', mood: input.mood, level: input.level, rng });
  if (r.stance === 'ignore') return null;
  const first = input.playerName.split(' ')[0];
  return { ...r, line: r.line?.replaceAll('{name}', first), follow: false, ptsScale: 0 };
}

// ------------------------------------------------------------------ idle life
export type IdleKind = 'phone' | 'lookAround' | 'stretch' | 'hum' | 'windowShop' | 'chatMate' | 'peopleWatch';
export interface IdleBehaviour {
  kind: IdleKind;
  secs: number;
  bubble?: string;
  gesture: Gesture;
}
const HUMS = ['♪ …', '🎵 hm hm hmm', '♪ la la…'];
const MUTTERS = ['Right. Where was I.', 'Keys, phone, wallet…', 'Must remember milk.', 'What was I doing again?', 'Lovely day for it. (It is not.)'];

/** What a waiting local does with themselves. nearbyMate = another local in earshot. */
export function idleBehaviour(input: { name: string; ambient?: boolean; nearbyMate?: boolean; raining?: boolean; rng?: () => number }): IdleBehaviour {
  const rng = input.rng ?? Math.random;
  const p = personalityOf(input.name);
  const roll = rng();
  if (input.nearbyMate && roll < (p === 'chatty' ? 0.45 : 0.25)) return { kind: 'chatMate', secs: 3.5, gesture: 'nod' };
  if (roll < 0.34) return { kind: 'phone', secs: 3 + rng() * 3, gesture: 'none' };
  if (roll < 0.5) return { kind: 'lookAround', secs: 2.6, gesture: 'none' };
  if (roll < 0.62) return { kind: 'stretch', secs: 1.8, gesture: 'stretch' };
  if (roll < 0.74 && !input.raining) return { kind: 'hum', secs: 3, bubble: HUMS[Math.floor(rng() * HUMS.length)], gesture: 'none' };
  if (roll < 0.86) return { kind: 'windowShop', secs: 3.2, gesture: 'none' };
  return { kind: 'peopleWatch', secs: 3, bubble: rng() < 0.4 ? MUTTERS[Math.floor(rng() * MUTTERS.length)] : undefined, gesture: 'none' };
}
