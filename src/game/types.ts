export type HairStyle = 'short' | 'long' | 'bun' | 'afro' | 'bald' | 'mohawk' | 'braids' | 'ponytail' | 'curly' | 'fade';
export type OutfitStyle = 'hoodie' | 'suit' | 'puffer' | 'tracksuit' | 'dress' | 'hivis' | 'mac' | 'knit' | 'football';
export type Accessory = 'none' | 'cap' | 'glasses' | 'headphones' | 'beanie' | 'scarf' | 'flatcap';
export type Beard = 'none' | 'stubble' | 'beard' | 'tache';
/** How the character presents (and their body build in the art). Every style is open to every gender. */
export type Gender = 'male' | 'female' | 'other';
/** Which pronouns the game uses for you in the third person (gossip, NPC chat). */
export type Pronouns = 'he' | 'she' | 'they';

export interface Avatar {
  skin: string;
  hair: HairStyle;
  hairColor: string;
  outfit: OutfitStyle;
  outfitColor: string;
  accessory: Accessory;
  /** optional so older saves and older clients' avatars stay valid */
  beard?: Beard;
  /** optional for the same reason; missing = 'other' (an androgynous build) */
  gender?: Gender;
  /** missing = they/them */
  pronouns?: Pronouns;
}

export type Facing = 'down' | 'up' | 'left' | 'right';

export type JobId = 'barista' | 'rider' | 'temp' | 'bus' | 'nurse' | 'teacher' | 'dj' | 'mechanic' | 'council' | 'trainer' | 'paramedic' | 'postie' | 'chef' | 'sparky' | 'estate' | 'streamer';
export type HomeId = 'sofa' | 'flatshare' | 'studio' | 'onebed';
export type GoalId = 'job' | 'shift' | 'sausage' | 'tube' | 'rent' | 'rentday' | 'pint' | 'chat' | 'ducks' | 'dm' | 'quiz' | 'promo' | 'parmo' | 'empire';
export type NeedId = 'hunger' | 'energy' | 'social' | 'hygiene' | 'warmth';
export type SkillId = 'fitness' | 'charm' | 'brains' | 'graft';

export interface ActiveMoodlet {
  id: string;
  /** life-minute it wears off */
  until: number;
}

/** How well you know someone (a local, a member of staff or another player). */
export interface Rel {
  pts: number;
  /** real ms of the last interaction */
  last: number;
  /** consecutive London days you've interacted */
  streak: number;
  /** London date of the last streak day */
  day: string;
  /** action -> real ms when available again */
  cds: Record<string, number>;
  /** London date of the last favour */
  fav?: string;
  /** display name (players' keys are ids) */
  name?: string;
}

/**
 * The slice of a life that belongs to one city: where you were standing,
 * where you live (and what it costs you) and where you work. The top-level
 * SaveState fields of the same names are mirrors of the current city's entry,
 * so every existing system keeps reading s.home / s.job / s.pos unchanged.
 */
export interface CityLifeState {
  pos: { x: number; y: number };
  home: HomeId;
  /** you own this city's home outright: no rent bill (council tax/meter still apply) */
  ownsHome: boolean;
  rent: number;
  arrears: number;
  meter: number;
  heating: boolean;
  damp: number;
  job: JobId | null;
  jobLevel: number;
  jobXp: number;
  /** Tier 3 own-home mortgage: balance left (0 = outright / renting) */
  mortgageBalance: number;
  /** Tier 3 weekly mortgage payment while balance > 0 */
  mortgageWeekly: number;
}

/** Tier 3: a player-run business (market stall, café lease, pub lease…). */
export type BusinessType = 'stall' | 'cafe' | 'shop' | 'pub' | 'gym';
export interface BusinessState {
  id: string;
  type: BusinessType;
  /** city id it trades in */
  city: string;
  name: string;
  /** 0 budget, 1 standard, 2 premium */
  priceTier: 0 | 1 | 2;
  /** staff NPCs on the rota (0-3); names are derived, see tier3.ts */
  staff: number;
  /** 0-100, drifts with pricing and graft */
  reputation: number;
  /** London date key it opened */
  opened: string;
  /** building it trades from (depth audit; older saves venue-wide) */
  building?: string;
  /** last weekly net, for the phone app */
  lastNet: number;
  weeks: number;
}

/** Tier 3 depth: businesses + home showcase. */
export interface Tier3State {
  businesses: BusinessState[];
  showcase: {
    /** listed for visits (NPC drop-ins + presence score) */
    open: boolean;
    /** furniture ids placed at home */
    furniture: string[];
    visits: number;
    likes: number;
    /** room-view wall colour id (see room.ts WALLS); absent = magnolia */
    wall?: string;
    /** flooring id (see room.ts FLOORS); absent = wall's matching floor */
    floor?: string;
    /** theme preset id last applied (see room.ts THEMES); absent = none */
    theme?: string;
    /** lighting mood id (see room.ts LIGHTING); absent = daylight */
    lighting?: string;
    /** room-view arrangement: furniture id -> grid spot; absent = defaults,
     *  present-but-missing a piece = that piece is in storage */
    layout?: Record<string, { x: number; y: number; rot?: boolean }>;
    /** one-step decor undo: snapshot before last buy/refund/room change,
     *  so testing decor can never lose money or items */
    undo?: { money: number; furniture: string[]; layout?: Record<string, { x: number; y: number; rot?: boolean }>; label: string; at: number };
  };
}

/**
 * Tier 2 retention state: Daily 3, the weekly rhythm, the mayoral vote and
 * the visible ladder. All dates are London date keys; the week key is the
 * Monday of the current week. Task sets / candidates / story arcs are derived
 * deterministically from those keys, so only progress needs storing.
 */
export interface RetentionState {
  daily: {
    /** London date the current Daily 3 belongs to ('' = not started) */
    day: string;
    /** stat baseline captured when the day started; progress = now - base */
    base: Record<string, number>;
    /** task ids already paid out today */
    done: string[];
    /** all-three bonus paid today */
    bonus: boolean;
  };
  week: {
    /** Monday date key of the current week ('' = not started) */
    key: string;
    /** stats.earned when the week started (for the Friday payday bonus) */
    baseEarned: number;
    /** Friday payday bonus paid this week */
    payday: boolean;
  };
  mayor: {
    /** week key of the term you're voting/standing in */
    term: string;
    /** candidate id you voted for ('you' or an NPC name), '' = not voted */
    vote: string;
    /** you are standing for mayor this term */
    standing: boolean;
    /** winner of the last resolved term ('' = none yet) */
    lastWinner: string;
    /** week key that winner won */
    lastTerm: string;
    /** policy id you're standing on ('' = not chosen yet; see mayor.ts) */
    platform: string;
    /** campaign votes banked this term, by candidate id ('you' or NPC name) */
    campaignBoosts: Record<string, number>;
    /** campaign action id -> "dateKey:count" for its daily cap */
    campaignDone: Record<string, string>;
    /** the winning policy now in force, and the week/city it applies to */
    activePolicy: { id: string; city: string; term: string; mayor: string } | null;
  };
  /** appear on other players' leaderboards (broadcasts net worth + tier) */
  ladderOptIn: boolean;
  /** highest ladder tier index already celebrated with a toast */
  ladderSeen: number;
}

/** One match on the phone's dating/friends app (see dating.ts). */
export interface DatingMatch {
  name: string;
  /** city id whose cast they belong to */
  city: string;
  /** how you matched; a friends match can later shoot its shot */
  kind: 'dating' | 'friends';
  stage: 'matched' | 'chatting' | 'dating' | 'partner' | 'ex' | 'mates';
  /** 0-100 romance meter (friendship lives in SaveState.rel, as ever) */
  romance: number;
  chats: number;
  dates: number;
  /** London date of the chat counter below */
  chatDay: string;
  chatsToday: number;
  /** London date of the last date/hangout with them */
  dateDay: string;
  /** London date you last asked them to be your partner */
  askDay: string;
  /** London date you last interacted with them at all */
  lastDay: string;
  log: { from: 'me' | 'them' | 'sys'; text: string; ts: number }[];
}

/** Dating/friends app state (see dating.ts). Dates are London date keys. */
export interface DatingState {
  mode: 'dating' | 'friends';
  /** `${mode}:${city}:${name}` -> what you swiped */
  swiped: Record<string, 'like' | 'pass' | 'super'>;
  /** `${city}:${name}` -> match */
  matches: Record<string, DatingMatch>;
  /** match key of your partner, or null */
  partner: string | null;
  partnerSince: string;
  /** London date the daily super-like was spent */
  superDay: string;
  /** London date neglect/decay was last applied */
  lastTickDay: string;
  /** London date you last spent quality time with your partner */
  timeDay: string;
  /** London date your partner last did you a favour */
  favourDay: string;
  /** lifetime likes sent (drives the pity match) */
  likes: number;
}

export type PetKind = 'cat' | 'dog';
/** An adopted pet (see pets.ts). Lives at your home in `city`; dates are London date keys. */
export interface PetState {
  kind: PetKind;
  name: string;
  /** city id whose home the pet lives in */
  city: string;
  /** 0-100 */
  bond: number;
  fedDay: string;
  caredDay: string;
  adoptedDay: string;
}

export interface SaveState {
  version: 3;
  /** city id you're currently in ('peckwell' | 'middlesbrough' | …) */
  city: string;
  /** last position per city, so travelling back puts you where you left */
  posByCity: Record<string, { x: number; y: number }>;
  /** home tier per city */
  homeByCity: Record<string, HomeId>;
  /** job per city (null = unemployed there) */
  jobByCity: Record<string, JobId | null>;
  /** full per-city life (pos/home/job + rent/meter/damp/job progress) */
  cityLife: Record<string, CityLifeState>;
  id: string;
  name: string;
  avatar: Avatar;
  money: number;
  oyster: number;
  // needs, 0-100 (100 = great)
  energy: number;
  hunger: number; // "fullness"
  social: number;
  hygiene: number;
  warmth: number; // warm & dry
  mood: number; // base mood; moodlets sit on top of it
  moodlets: ActiveMoodlet[];
  skills: Record<SkillId, number>;
  /** "life minutes": your personal clock. Ticks with real time (faster while you play) and with every action you do. */
  life: number;
  /** real ms the save was last ticked (for offline catch-up) */
  lastSeen: number;
  // work
  job: JobId | null;
  jobLevel: number; // 1-5
  jobXp: number;
  shifts: number;
  shiftDay: string; // London date key of shiftsToday
  shiftsToday: number;
  lastShiftAt: number; // real ms
  // home
  home: HomeId;
  /** mirror of cityLife[city].ownsHome */
  ownsHome: boolean;
  /** mirrors of cityLife[city] mortgage (Tier 3 own-home purchase) */
  mortgageBalance: number;
  mortgageWeekly: number;
  rent: number;
  arrears: number;
  lastBillKey: string; // Monday date key last billed
  umbrellaUntil: number; // life-minute the brolly is inevitably lost
  // things
  inv: { teabags: number; coat: boolean; veg: number };
  cooldowns: Record<string, number>; // action id -> real ms when available again
  goals: Partial<Record<GoalId, boolean>>;
  pos: { x: number; y: number };
  stats: { earned: number; rentPaid: number; sausageRolls: number; pints: number; tubeTrips: number; actions: number; quizWins: number; ducksFed: number; posts: number };
  streak: { day: string; count: number; best: number };
  // phase 2: home comfort
  meter: number; // prepayment electric credit (£)
  heating: boolean;
  damp: number; // 0-100
  lastDailyKey: string; // London date of the last daily roll
  // phase 2: events + benefits
  flags: Record<string, string | number | boolean>;
  eventLog: Record<string, number>; // event id -> real ms last fired
  nextEventAt: number; // real ms
  uc: { claiming: boolean; appt: string; attended: boolean; searches: number; weekEarned: number; sanctioned: boolean };
  // phase 3: things to own
  // round 6: people
  /** relationships, keyed npc:Name / staff:Name / player:pid */
  rel: Record<string, Rel>;
  /** Natter author ids you follow */
  follows: string[];
  /** lifetime wish id -> real ms completed */
  wishes: Record<string, number>;
  owned: { items: string[]; btl: number; allotment: null | { planted: number; crop: string }; hustle: null | { stock: string[]; listings: { item: string; price: number; sellAt: number; haggled?: boolean }[] } };
  // tier 2: retention (daily 3 / weekly rhythm / mayor / ladder)
  retention: RetentionState;
  // tier 3: player businesses + home showcase
  tier3: Tier3State;
  /** fund holdings (depth audit); optional for older saves */
  investments?: Record<string, { units: number; cost: number }>;
  /** dating/friends app + partner (see dating.ts); optional for older saves */
  dating?: DatingState;
  /** casino floor responsible-play state (see casino.ts); optional for older saves */
  casino?: {
    /** London date the counters belong to */
    day: string;
    /** total staked today across ALL gambling (slots/roulette/scratch/horses/acca) */
    staked: number;
    /** total returned today */
    returned: number;
    /** gambling plays today */
    plays: number;
    /** consecutive losses (a breather kicks in at 3) */
    lossStreak: number;
    /** real ms when the between-plays / breather cooldown ends */
    cooldownUntil: number;
    /** real ms until which the player has locked themselves out */
    selfExcludedUntil: number;
  };
  /** adopted cat/dog (see pets.ts); optional/null for older saves */
  pet?: PetState | null;
}
