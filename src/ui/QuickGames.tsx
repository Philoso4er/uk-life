// Quick minigames in the place dialog: answer the pub quiz, scratch the
// card. The round/card is dealt from a seed (see Place.tsx) so walking
// away and coming back deals the SAME game — entry/stake is only charged
// when the result settles through completeAction, and scratchcards still
// count towards the casino caps. No rerolling your way to a win.
import { useMemo, useState } from 'react';
import { money } from '../game/economy';
import { makeScratchcard, quizPrize, quizRound, seededRng, SCRATCH_STAKE } from '../game/quickGames';

export interface QuickResult {
  quizCorrect?: number;
  quizTotal?: number;
  scratchPrize?: number;
}

export function QuickGame({
  kind,
  seed,
  tuesday,
  onDone,
  onCancel,
}: {
  kind: 'quiz' | 'scratch';
  seed: string;
  tuesday: boolean;
  onDone: (r: QuickResult) => void;
  onCancel: () => void;
}) {
  return kind === 'quiz' ? (
    <PubQuiz seed={seed} tuesday={tuesday} onDone={onDone} onCancel={onCancel} />
  ) : (
    <Scratchcard seed={seed} onDone={onDone} onCancel={onCancel} />
  );
}

function PubQuiz({ seed, tuesday, onDone, onCancel }: { seed: string; tuesday: boolean; onDone: (r: QuickResult) => void; onCancel: () => void }) {
  const questions = useMemo(() => quizRound(seededRng(seed)), [seed]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [lifeline, setLifeline] = useState(false);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const q = questions[idx];
  const done = idx >= questions.length;
  const { prize, won } = quizPrize(correct, questions.length, tuesday);

  const pick = (i: number) => {
    if (picked != null || eliminated.includes(i)) return;
    setPicked(i);
    if (i === q.answer) setCorrect((n) => n + 1);
  };
  const askTeam = () => {
    if (lifeline || picked != null) return;
    setLifeline(true);
    // the team confidently rules out two wrong answers (Kev is sure)
    setEliminated(q.options.map((_, i) => i).filter((i) => i !== q.answer).slice(0, 2));
  };
  const next = () => {
    setPicked(null);
    setEliminated([]);
    setIdx((n) => n + 1);
  };

  if (done) {
    return (
      <div className="minigame" data-testid="pub-quiz">
        <div className="mg-head">
          <h3>🧠 Pub quiz · marking…</h3>
        </div>
        <p className="mg-msg">
          {correct}/{questions.length} correct. {won ? `You’ve won the night — ${money(prize)}!` : prize ? `${money(prize)} back. Respectable.` : 'Fourth out of five. The shame is traditional.'}
        </p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => onDone({ quizCorrect: correct, quizTotal: questions.length })} autoFocus>
            {prize ? `Collect ${money(prize)}` : 'Take the shame'}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="minigame" data-testid="pub-quiz">
      <div className="mg-head">
        <h3>🧠 Pub quiz · {q.round}</h3>
        <span className="mg-pill">
          Q{idx + 1}/{questions.length} · {correct} right
        </span>
      </div>
      <p className="qg-question">{q.q}</p>
      <div className="qg-options">
        {q.options.map((opt, i) => {
          const state = picked == null ? (eliminated.includes(i) ? ' out' : '') : i === q.answer ? ' right' : i === picked ? ' wrong' : ' dim';
          return (
            <button key={i} className={'mg-btn qg-option' + state} onClick={() => pick(i)} disabled={picked != null || eliminated.includes(i)}>
              <span className="qg-letter">{'ABCD'[i]}</span> {opt}
            </button>
          );
        })}
      </div>
      <p className="mg-msg" aria-live="polite">
        {picked == null
          ? lifeline && eliminated.length
            ? 'The team has ruled two out. Kev is nodding like this was his idea.'
            : 'Your team is looking at you. No pressure.'
          : picked === q.answer
            ? 'Correct! The table erupts (quietly, it’s a pub).'
            : `Nope — it was ${q.options[q.answer]}. Someone at the next table knew. Of course they did.`}
      </p>
      <div className="btn-row">
        {picked == null ? (
          <>
            <button className="btn btn-ghost" onClick={askTeam} disabled={lifeline}>
              🙋 Ask the team {lifeline ? '(used)' : '(once)'}
            </button>
            <button className="btn btn-ghost" onClick={onCancel}>
              Walk away (same questions if you return)
            </button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={next} autoFocus>
            {idx + 1 >= questions.length ? 'Hand the sheet in' : 'Next question'}
          </button>
        )}
      </div>
    </div>
  );
}

function Scratchcard({ seed, onDone, onCancel }: { seed: string; onDone: (r: QuickResult) => void; onCancel: () => void }) {
  const card = useMemo(() => makeScratchcard(seededRng(seed)), [seed]);
  const [revealed, setRevealed] = useState<boolean[]>(() => card.panels.map(() => false));
  const all = revealed.every(Boolean);
  const reveal = (i: number) => setRevealed((r) => r.map((v, j) => (j === i ? true : v)));
  return (
    <div className="minigame" data-testid="scratchcard">
      <div className="mg-head">
        <h3>🎟️ Scratchcard · {money(SCRATCH_STAKE)}</h3>
        <span className="mg-pill">match 3 prize panels</span>
      </div>
      <p className="muted small">
        Tap each panel to scratch. Pays back ~72p in the £1 over time; top prize £100. Counts towards the £20/day betting cap — when the fun stops, stop.
      </p>
      <div className="qg-scratch">
        {card.panels.map((p, i) => (
          <button
            key={i}
            className={'qg-panel' + (revealed[i] ? ' revealed' : '') + (revealed[i] && p.prize > 0 ? ' prize' : '')}
            onClick={() => reveal(i)}
            disabled={revealed[i]}
            aria-label={revealed[i] ? (p.prize > 0 ? money(p.prize) : p.emoji) : `Scratch panel ${i + 1}`}
          >
            {revealed[i] ? (p.prize > 0 ? money(p.prize) : p.emoji) : '✨'}
          </button>
        ))}
      </div>
      <p className="mg-msg" aria-live="polite">
        {all
          ? card.prize > SCRATCH_STAKE
            ? `Three matching panels — ${money(card.prize)}! Raj is pretending not to be impressed.`
            : card.prize > 0
              ? `${money(card.prize)} back. The card calls this a win. The card is cheeky.`
              : 'Nothing. Two matching symbols and then a picture of a fish. Shocking.'
          : `${revealed.filter(Boolean).length}/6 scratched…`}
      </p>
      <div className="btn-row">
        {!all ? (
          <>
            <button className="btn btn-ghost" onClick={() => setRevealed(card.panels.map(() => true))}>
              Scratch the lot
            </button>
            <button className="btn btn-ghost" onClick={onCancel}>
              Put it back (same card if you return)
            </button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={() => onDone({ scratchPrize: card.prize })} autoFocus>
            {card.prize ? `Collect ${money(card.prize)}` : 'Bin it'}
          </button>
        )}
      </div>
    </div>
  );
}
