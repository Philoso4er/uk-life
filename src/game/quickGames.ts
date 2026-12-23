// Quick minigames: the pub quiz (answer 5, your team argues about the rest)
// and scratchcards (tap to reveal). Pure logic + seeded RNG, so the UI can
// deal a round/card that is IDENTICAL if you walk away and come back —
// no cancelling your way to easier questions or a better card. The seed
// only moves on when a game is actually completed (see actions.ts), and
// scratchcards still settle through casino.ts: the £20/day stake cap,
// £15 loss cap, plays cap, cooldowns and self-exclusion all apply.
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Deterministic RNG from a string seed (mulberry32 over an FNV hash). */
export function seededRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = <T,>(arr: readonly T[], rng: () => number): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ------------------------------------------------------------------ pub quiz
export interface QuizQuestion {
  q: string;
  options: string[];
  /** index into options */
  answer: number;
  round: string;
}
const Q = (round: string, q: string, options: string[], answer: number): QuizQuestion => ({ round, q, options, answer });

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  Q('General Knowledge', 'What is the capital of Australia?', ['Sydney', 'Canberra', 'Melbourne', 'Perth'], 1),
  Q('General Knowledge', 'How many sides does a hexagon have?', ['Five', 'Six', 'Seven', 'Eight'], 1),
  Q('General Knowledge', 'Which planet is known as the Red Planet?', ['Venus', 'Jupiter', 'Mars', 'Saturn'], 2),
  Q('General Knowledge', 'What is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3),
  Q('General Knowledge', 'How many minutes are there in two and a half hours?', ['120', '140', '150', '160'], 2),
  Q('Britain', 'Which city is home to the Angel of the North?', ['Newcastle', 'Gateshead', 'Sunderland', 'Durham'], 1),
  Q('Britain', 'What is the longest river in the UK?', ['Thames', 'Trent', 'Severn', 'Wye'], 2),
  Q('Britain', 'In which year did the London Underground first open?', ['1836', '1863', '1890', '1906'], 1),
  Q('Britain', 'Which of these is NOT a London Underground line?', ['Bakerloo', 'Piccadilly', 'Elizabeth', 'Metropolitan'], 2),
  Q('Britain', 'A “parmo” is a delicacy most associated with which town?', ['Hartlepool', 'Middlesbrough', 'Darlington', 'Stockton'], 1),
  Q('Britain', 'How many players are on a football team on the pitch at once?', ['9', '10', '11', '12'], 2),
  Q('Food & Drink', 'What is the main ingredient in guacamole?', ['Tomato', 'Avocado', 'Onion', 'Pepper'], 1),
  Q('Food & Drink', 'Which country drinks the most tea per person?', ['Britain', 'China', 'Turkey', 'India'], 2),
  Q('Food & Drink', 'What does “UHT” stand for on a milk carton?', ['Ultra Heat Treated', 'Unusually Heavy Tub', 'Under Half Temperature', 'Ultimate Hot Tea'], 0),
  Q('Food & Drink', 'Sushi traditionally consists of rice seasoned with what?', ['Soy sauce', 'Vinegar', 'Lemon juice', 'Sesame oil'], 1),
  Q('Music', 'Which band released the album “Abbey Road”?', ['The Rolling Stones', 'The Beatles', 'Led Zeppelin', 'Pink Floyd'], 1),
  Q('Music', 'How many strings does a standard guitar have?', ['Four', 'Five', 'Six', 'Seven'], 2),
  Q('Music', 'Who sang “Common People”?', ['Blur', 'Oasis', 'Pulp', 'Suede'], 2),
  Q('Music', 'Which instrument has 88 keys?', ['Organ', 'Piano', 'Harpsichord', 'Accordion'], 1),
  Q('History', 'In which year did humans first land on the Moon?', ['1965', '1969', '1972', '1975'], 1),
  Q('History', 'The Great Fire of London started in which year?', ['1566', '1666', '1766', '1866'], 1),
  Q('History', 'Which ancient civilisation built the pyramids of Giza?', ['Romans', 'Greeks', 'Egyptians', 'Aztecs'], 2),
  Q('Sport', 'In tennis, what is a score of zero called?', ['Nil', 'Love', 'Duck', 'Blank'], 1),
  Q('Sport', 'How often are the Summer Olympic Games held?', ['Every 2 years', 'Every 3 years', 'Every 4 years', 'Every 5 years'], 2),
  Q('Sport', 'Which country invented table tennis?', ['China', 'Japan', 'England', 'USA'], 2),
  Q('Science', 'What is the chemical symbol for gold?', ['Gd', 'Go', 'Au', 'Ag'], 2),
  Q('Science', 'Which gas do plants absorb from the air?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], 2),
  Q('Science', 'How many bones are in the adult human body?', ['186', '206', '226', '246'], 1),
];

export const QUIZ_ROUND_SIZE = 5;
export const QUIZ_ENTRY = 2;
export const QUIZ_PRIZE_TUESDAY = 50;
export const QUIZ_PRIZE_OTHER = 20;
export const QUIZ_CONSOLATION = 5;

/** Deal a round: distinct questions, options shuffled (answer tracked). */
export function quizRound(rng: () => number = Math.random, n: number = QUIZ_ROUND_SIZE): QuizQuestion[] {
  return shuffled(QUIZ_QUESTIONS, rng)
    .slice(0, Math.max(1, Math.min(n, QUIZ_QUESTIONS.length)))
    .map((q) => {
      const order = shuffled(q.options.map((_, i) => i), rng);
      return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
    });
}

/**
 * What a score pays. 4+ out of 5 wins the night (Tuesday is the Big Quiz);
 * exactly 3 gets your entry back and a fiver's worth of dignity. The entry
 * fee is charged by the action, not here.
 */
export function quizPrize(correct: number, total: number, tuesday: boolean): { prize: number; won: boolean } {
  if (total > 0 && correct / total >= 0.8) return { prize: tuesday ? QUIZ_PRIZE_TUESDAY : QUIZ_PRIZE_OTHER, won: true };
  if (total > 0 && correct / total >= 0.6) return { prize: QUIZ_CONSOLATION, won: false };
  return { prize: 0, won: false };
}

// ------------------------------------------------------------------ scratchcards
export const SCRATCH_STAKE = 2;
/**
 * Honest paytable (the old card paid back ~£2.90 per £1 — a money printer
 * wearing a fish costume). This one returns ~72p in the £1, like the real
 * thing, and the copy on the card says so. Match 3 prize panels to win it.
 */
export const SCRATCH_PAYTABLE: { prize: number; weight: number }[] = [
  { prize: 0, weight: 62 },
  { prize: 1, weight: 15 },
  { prize: 2, weight: 12 },
  { prize: 5, weight: 7 },
  { prize: 10, weight: 3 },
  { prize: 25, weight: 0.8 },
  { prize: 100, weight: 0.2 },
];
export const scratchRtp = () => {
  const total = SCRATCH_PAYTABLE.reduce((a, x) => a + x.weight, 0);
  return SCRATCH_PAYTABLE.reduce((a, x) => a + (x.weight / total) * x.prize, 0) / SCRATCH_STAKE;
};

export interface ScratchPanel {
  emoji: string;
  /** prize amount this panel shows (0 = a dud symbol) */
  prize: number;
}
export interface Scratchcard {
  panels: ScratchPanel[];
  /** total return (0 = nothing); three panels show this amount on a win */
  prize: number;
}
const DUDS = ['🐟', '🍋', '🔔', '⭐', '🍒', '🧦', '☂️', '🚌'];

export function makeScratchcard(rng: () => number = Math.random): Scratchcard {
  const total = SCRATCH_PAYTABLE.reduce((a, x) => a + x.weight, 0);
  let r = rng() * total;
  let prize = 0;
  for (const row of SCRATCH_PAYTABLE) {
    r -= row.weight;
    if (r < 0) {
      prize = row.prize;
      break;
    }
  }
  const duds = shuffled(DUDS, rng);
  const panels: ScratchPanel[] = [];
  if (prize > 0) {
    // three matching prize panels + three duds, shuffled into place
    for (let i = 0; i < 3; i++) panels.push({ emoji: '💷', prize });
    for (let i = 0; i < 3; i++) panels.push({ emoji: duds[i], prize: 0 });
  } else {
    // six duds with at most a pair of anything — the classic near-miss
    panels.push({ emoji: duds[0], prize: 0 }, { emoji: duds[0], prize: 0 });
    for (let i = 1; i < 5; i++) panels.push({ emoji: duds[i], prize: 0 });
  }
  return { panels: shuffled(panels, rng), prize: r2(prize) };
}
