import { useCallback, useEffect, useRef, useState } from 'react';
import type { CityDef } from '../game/city';
import { ACTIVE_CITY } from '../game/cities';

const useCountdown = (secs: number, running: boolean, onEnd: () => void, paused = false) => {
  const [left, setLeft] = useState(secs);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (!running) return;
    let remaining = secs;
    let last = performance.now();
    const id = setInterval(() => {
      const t = performance.now();
      if (!pausedRef.current) remaining = Math.max(0, remaining - (t - last) / 1000);
      last = t;
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        endRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [secs, running]);
  return left;
};

function Timer({ left, total }: { left: number; total: number }) {
  return (
    <div className="mg-timer">
      <div className="mg-timer-bar" style={{ width: `${(left / total) * 100}%`, background: left < 8 ? '#e74c3c' : '#ffd23f' }} />
      <span>{Math.ceil(left)}s</span>
    </div>
  );
}

// ------------------------------------------------------------------ barista
const INGREDIENTS = [
  { id: 'espresso', label: 'Espresso', icon: '☕' },
  { id: 'whole', label: 'Whole milk', icon: '🥛' },
  { id: 'oat', label: 'Oat milk', icon: '🌾' },
  { id: 'foam', label: 'Foam', icon: '☁️' },
  { id: 'syrup', label: 'Caramel', icon: '🍯' },
  { id: 'ice', label: 'Ice', icon: '🧊' },
  { id: 'choc', label: 'Choc dust', icon: '🍫' },
];
const DRINKS = [
  { name: 'Flat white', steps: ['espresso', 'whole'] },
  { name: 'Oat flat white', steps: ['espresso', 'oat'] },
  { name: 'Oat latte', steps: ['espresso', 'oat', 'foam'] },
  { name: 'Cappuccino', steps: ['espresso', 'whole', 'foam', 'choc'] },
  { name: 'Iced oat latte', steps: ['ice', 'espresso', 'oat'] },
  { name: 'Caramel latte', steps: ['espresso', 'syrup', 'whole', 'foam'] },
  { name: 'Double espresso', steps: ['espresso', 'espresso'] },
  { name: 'Babyccino (it’s for a dog)', steps: ['foam', 'choc'] },
];
const CUP_NAMES = [['Siobhan', 'Shivorn'], ['John', 'Jhon'], ['Mohammed', 'Mohamed'], ['Sarah', 'Sarah (no H)'], ['Xander', 'Zander'], ['Niamh', 'Neve'], ['Tarquin', 'Tarkwin'], ['Ngozi', 'Gozi'], ['Dave', 'Dave'], ['Ffion', 'Fion']];
const COMPLAINTS = ['"I said OAT."', '"Is this... dairy?"', '"Erm, that’s not what I ordered, babe."', '"I’m literally lactose intolerant."', '"Can you start again? Sorry. Sorry."'];

export function BaristaGame({ onDone, paused = false }: { onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const TOTAL = 35;
  const [order, setOrder] = useState(() => newOrder());
  const [progress, setProgress] = useState(0);
  const [served, setServed] = useState(0);
  const [msg, setMsg] = useState('Order up! Tap the ingredients in order.');
  const [shake, setShake] = useState(false);
  const [running, setRunning] = useState(true);
  const servedRef = useRef(0);
  const end = useCallback(() => {
    setRunning(false);
    const n = servedRef.current;
    onDone(Math.min(1, n / 7), `${n} drink${n === 1 ? '' : 's'} served. ${n >= 7 ? 'Absolute machine.' : n >= 4 ? 'Solid shift.' : 'The queue is now out the door and round the corner.'}`);
  }, [onDone]);
  const left = useCountdown(TOTAL, running, end, paused);

  function newOrder() {
    const d = DRINKS[Math.floor(Math.random() * DRINKS.length)];
    const n = CUP_NAMES[Math.floor(Math.random() * CUP_NAMES.length)];
    return { ...d, customer: n[0], cup: n[1] };
  }
  const tap = (id: string) => {
    if (!running || paused) return;
    if (order.steps[progress] === id) {
      if (progress + 1 >= order.steps.length) {
        servedRef.current += 1;
        setServed(servedRef.current);
        setMsg(`Served "${order.cup}" ✓ (${order.customer} looks at the cup. Says nothing.)`);
        setOrder(newOrder());
        setProgress(0);
      } else setProgress(progress + 1);
    } else {
      setMsg(COMPLAINTS[Math.floor(Math.random() * COMPLAINTS.length)] + ' Start again.');
      setProgress(0);
      setShake(true);
      setTimeout(() => setShake(false), 300);
    }
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>☕ Barista shift · Prêt-à-Pricey</h3>
        <Timer left={left} total={TOTAL} />
      </div>
      <div className={'mg-order' + (shake ? ' shake' : '')}>
        <div className="mg-cup">
          <div className="mg-cup-name">{order.cup}</div>
        </div>
        <div>
          <div className="mg-order-title">{order.name}</div>
          <div className="mg-steps">
            {order.steps.map((s, i) => {
              const ing = INGREDIENTS.find((x) => x.id === s)!;
              return (
                <span key={i} className={'mg-step' + (i < progress ? ' done' : i === progress ? ' next' : '')}>
                  {ing.icon} {ing.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mg-msg">{msg}</p>
      <div className="mg-grid">
        {INGREDIENTS.map((i) => (
          <button key={i.id} className="mg-btn" onClick={() => tap(i.id)}>
            <span className="mg-btn-icon">{i.icon}</span>
            {i.label}
          </button>
        ))}
      </div>
      <div className="mg-foot">Served: {served}</div>
    </div>
  );
}

// ------------------------------------------------------------------ office temp
type Ans = 'reply' | 'archive' | 'report';
const EMAILS: { from: string; subject: string; answer: Ans }[] = [
  { from: 'Linda (your boss)', subject: 'Need this by EOD pls x', answer: 'reply' },
  { from: 'Linda (your boss)', subject: 'Quick call? 5 mins (it will be 50 mins)', answer: 'reply' },
  { from: 'Client · Hargreaves & Sons', subject: 'Invoice query (third time of asking)', answer: 'reply' },
  { from: 'Linda (your boss)', subject: 'Per my last email...', answer: 'reply' },
  { from: 'Client · Pemberton Ltd', subject: 'Can we circle back on the deck?', answer: 'reply' },
  { from: 'All Staff', subject: 'RE: RE: RE: RE: Who took my yoghurt', answer: 'archive' },
  { from: 'Facilities', subject: 'Cake in the kitchen!! (Gone now)', answer: 'archive' },
  { from: 'Synergy Weekly', subject: '10 ways to leverage your synergies', answer: 'archive' },
  { from: 'HR', subject: 'Mandatory fun: team bowling, Thursday', answer: 'archive' },
  { from: 'All Staff', subject: 'Reply-all: please remove me from this list', answer: 'archive' },
  { from: '1T-Supp0rt@m1crosoft-help.biz', subject: 'Ur password is expire, click here NOW', answer: 'report' },
  { from: 'R0yal Ma1l', subject: 'Parcel held: pay £1.99 customs fee', answer: 'report' },
  { from: 'HMRC Refunds Dept (gmail.com)', subject: 'You are due a tax refund of £847.20', answer: 'report' },
  { from: 'CEO (definitely)', subject: 'Buy 10 gift cards, urgent, keep it secret', answer: 'report' },
];

export function OfficeGame({ onDone, paused = false }: { onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const TOTAL = 35;
  const [mail, setMail] = useState(() => EMAILS[Math.floor(Math.random() * EMAILS.length)]);
  const [stats, setStats] = useState({ right: 0, wrong: 0 });
  const [msg, setMsg] = useState('Inbox: 2,847 unread. Let’s go.');
  const [running, setRunning] = useState(true);
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const end = useCallback(() => {
    setRunning(false);
    const { right, wrong } = statsRef.current;
    const total = right + wrong;
    const acc = total ? right / total : 0;
    const score = acc * Math.min(1, total / 10);
    onDone(score, `${right}/${total} emails handled correctly. ${score > 0.8 ? 'Linda says "great stuff" (highest honour).' : score > 0.45 ? 'Linda is "a little concerned".' : 'You replied-all to the yoghurt thread. Legend, but no.'}`);
  }, [onDone]);
  const left = useCountdown(TOTAL, running, end, paused);
  const answer = (a: Ans) => {
    if (!running || paused) return;
    const ok = a === mail.answer;
    setStats((s) => ({ right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
    setMsg(ok ? ['Nice.', 'Inbox zero is a myth but nice.', 'Efficient.', 'Linda would be proud.'][Math.floor(Math.random() * 4)] : mail.answer === 'report' ? 'That was phishing! IT are sending you on a course.' : mail.answer === 'reply' ? 'You ignored Linda. Linda noticed.' : 'You replied to a reply-all. Everyone hates you now.');
    let next = mail;
    while (next === mail) next = EMAILS[Math.floor(Math.random() * EMAILS.length)];
    setMail(next);
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>💼 Temp shift · Synergy House</h3>
        <Timer left={left} total={TOTAL} />
      </div>
      <div className="mg-rules">
        <span>
          <b>Reply</b> to Linda & clients
        </span>
        <span>
          <b>Archive</b> reply-alls, cake & HR
        </span>
        <span>
          <b>Report</b> anything dodgy
        </span>
      </div>
      <div className="mg-email">
        <div className="mg-email-from">From: {mail.from}</div>
        <div className="mg-email-subject">{mail.subject}</div>
      </div>
      <p className="mg-msg">{msg}</p>
      <div className="mg-row">
        <button className="mg-btn wide" onClick={() => answer('reply')}>
          ↩️ Reply
        </button>
        <button className="mg-btn wide" onClick={() => answer('archive')}>
          🗄️ Archive
        </button>
        <button className="mg-btn wide danger" onClick={() => answer('report')}>
          🚩 Report phish
        </button>
      </div>
      <div className="mg-foot">
        ✓ {stats.right} · ✗ {stats.wrong}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ bus driver
const BUS_QUIPS = ['"Does this go to town?" (It says so on the front.)', 'Someone taps their card four times. "Is it working?"', 'A man boards with a full-size fridge freezer.', '"Cheers drive!" (×14)', 'A schoolkid rings the bell 37 times.', 'Somebody is eating a hot McDonald’s upstairs. Everyone knows.', 'A pensioner gives you a Werther’s Original. Best part of the day.'];

export function BusGame({ onDone, paused = false, city = ACTIVE_CITY }: { onDone: (score: number, summary: string) => void; paused?: boolean; city?: CityDef }) {
  const STOPS = 6;
  const STOP_AT = 0.72;
  const [stop, setStop] = useState(0);
  const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState<'driving' | 'boarding' | 'done'>('driving');
  const [msg, setMsg] = useState('Tap STOP (or press Space) so the bus doors line up with the stop.');
  const scores = useRef<number[]>([]);
  const posRef = useRef(0);
  const speedRef = useRef(0.32);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (phase !== 'driving') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = pausedRef.current ? 0 : (now - last) / 1000;
      last = now;
      posRef.current += speedRef.current * dt;
      if (posRef.current > 1.05) {
        brake();
        return;
      }
      setPos(posRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stop]);

  const brake = () => {
    if (phase !== 'driving' || pausedRef.current) return;
    const err = Math.abs(posRef.current - STOP_AT);
    const s = Math.max(0, 1 - err / 0.16);
    scores.current.push(s);
    setPos(posRef.current);
    setPhase('boarding');
    const verdict = s > 0.85 ? 'Perfect stop!' : s > 0.5 ? 'Close enough.' : s > 0 ? 'Passengers had to jog a bit.' : 'Missed it! They will be writing to the council.';
    setMsg(`${verdict} ${BUS_QUIPS[Math.floor(Math.random() * BUS_QUIPS.length)]}`);
    setTimeout(() => {
      if (scores.current.length >= STOPS) {
        setPhase('done');
        const avg = scores.current.reduce((a, b) => a + b, 0) / STOPS;
        onDone(avg, `${scores.current.filter((x) => x > 0.5).length}/${STOPS} clean stops on the ${city.strings.busRoute}. ${avg > 0.75 ? 'They want to put you on a poster.' : 'Nobody died. Good enough.'}`);
      } else {
        posRef.current = 0;
        speedRef.current = 0.32 + scores.current.length * 0.07;
        setPos(0);
        setStop((x) => x + 1);
        setPhase('driving');
      }
    }, 1500);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        brake();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const stopNames = city.busStops?.map((x) => x.name) ?? ['Peckwell Broadway', 'Albion Road', 'The Leaky Brolly', 'Jobcentre Minus', 'Inkerman Terrace', 'Peckwell Common'];
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>🚌 Bus shift · Route {city.strings.busRoute}</h3>
        <div className="mg-pill">
          Stop {Math.min(stop + 1, STOPS)}/{STOPS}
        </div>
      </div>
      <div className="mg-road">
        <div className="mg-stop" style={{ left: `${STOP_AT * 100}%` }}>
          <div className="mg-stop-flag">
            <b>BUS STOP</b>
            <span>{stopNames[stop % stopNames.length]}</span>
          </div>
          <div className="mg-stop-zone" />
        </div>
        <div className="mg-bus" style={{ left: `calc(${pos * 100}% - 70px)` }}>
          <div className="mg-bus-top">{city.strings.busBlind ?? '436 PECKWELL'}</div>
          <div className="mg-bus-door" />
        </div>
      </div>
      <p className="mg-msg">{msg}</p>
      <button className="mg-btn stop" onClick={brake} disabled={phase !== 'driving'}>
        🛑 STOP
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ career shells
// Template careers reuse shells: triage (sort into 3 buckets), sequence
// (tap steps in order), timing (stop on the marker), memory, plus rhythm
// (tap every beat, streamer) and haggle (negotiate offers, estate agent)
// added with careers 10 -> 16 (depth audit #3).
import type { CareerId } from '../game/careers';

interface TriageItem { from: string; subject: string; answer: 0 | 1 | 2 }
interface TriageCfg { title: string; buckets: [string, string, string]; rules: [string, string, string]; items: TriageItem[]; good: string; bad: string }
const TRIAGE: Partial<Record<CareerId, TriageCfg>> = {
  nurse: {
    title: '🩺 Nurse shift · triage',
    buckets: ['🚨 Urgent', '🪑 Wait', '🏠 Home'],
    rules: ['Urgent: chest pain, bleeding, can’t breathe', 'Wait: sprains, fevers, mystery rashes', 'Home: colds, hiccups, “just checking”'],
    items: [
      { from: 'Bed 4', subject: 'Chest pain, sweating', answer: 0 },
      { from: 'Walk-in', subject: 'Can’t breathe properly', answer: 0 },
      { from: 'Walk-in', subject: 'Deep cut, bleeding through the towel', answer: 0 },
      { from: 'Walk-in', subject: 'Twisted ankle at five-a-side', answer: 1 },
      { from: 'Bed 7', subject: 'Fever, needs obs', answer: 1 },
      { from: 'Walk-in', subject: 'Rash shaped like Italy', answer: 1 },
      { from: 'Walk-in', subject: 'Hiccups since Tuesday', answer: 2 },
      { from: 'Walk-in', subject: '“Just checking” (a cold)', answer: 2 },
      { from: 'Walk-in', subject: 'Splinter. Tiny. Historic.', answer: 2 },
    ],
    good: 'Matron nodded at you. Highest honour.',
    bad: 'The waiting room is in revolt. Gently.',
  },
  teacher: {
    title: '🍎 Teacher shift · classroom triage',
    buckets: ['🚨 Now', '✋ Wait', '🙄 Ignore'],
    rules: ['Now: tears, fights, nosebleeds', 'Wait: hands up, toilet, lost pens', 'Ignore: “miss, he’s breathing at me”'],
    items: [
      { from: 'Year 9', subject: 'Two students squaring up', answer: 0 },
      { from: 'Year 7', subject: 'Crying, won’t say why', answer: 0 },
      { from: 'Year 8', subject: 'Nosebleed, dramatic', answer: 0 },
      { from: 'Year 9', subject: 'Hand up: “toilet?”', answer: 1 },
      { from: 'Year 7', subject: 'Lost pen (third this week)', answer: 1 },
      { from: 'Year 10', subject: '“When is this due?”', answer: 1 },
      { from: 'Year 9', subject: '“Miss, he’s breathing at me”', answer: 2 },
      { from: 'Year 8', subject: '“Is this on the test?” (it is)', answer: 2 },
      { from: 'Year 7', subject: 'Making a paper plane fleet', answer: 2 },
    ],
    good: 'The class left in an orderly line. A miracle.',
    bad: 'Someone is standing on a chair. Again.',
  },
  council: {
    title: '🏛️ Council shift · inbox triage',
    buckets: ['🚨 Urgent', '📋 Log it', '🗄️ Archive'],
    rules: ['Urgent: floods, danger, no heating', 'Log it: potholes, bins, planning', 'Archive: newsletters, “FYI”, cake'],
    items: [
      { from: 'Resident', subject: 'Burst main flooding the street', answer: 0 },
      { from: 'Resident', subject: 'No heating, baby in the flat', answer: 0 },
      { from: 'Highways', subject: 'Traffic lights out at the junction', answer: 0 },
      { from: 'Resident', subject: 'Pothole (with duck)', answer: 1 },
      { from: 'Resident', subject: 'Bin missed again (email 402)', answer: 1 },
      { from: 'Planning', subject: 'Extension objection, 14 pages', answer: 1 },
      { from: 'All Staff', subject: 'Cake in the kitchen!!', answer: 2 },
      { from: 'Newsletter', subject: 'Synergies: a quarterly update', answer: 2 },
      { from: 'HR', subject: 'Mandatory fun: bowling', answer: 2 },
    ],
    good: 'Inbox zero-ish. The council tax payers salute you.',
    bad: 'Email 403 has arrived. In all caps.',
  },
  paramedic: {
    title: '🚑 Paramedic shift · 999 triage',
    buckets: ['🚨 Blue lights', '🩹 Treat here', '🫖 Tea & advice'],
    rules: ['Blue lights: chest pain, stroke signs, can’t breathe', 'Treat here: sprains, cuts, fevers', 'Tea & advice: colds, hiccups, “just checking”'],
    items: [
      { from: '999 call', subject: 'Chest pain, grey and sweaty', answer: 0 },
      { from: '999 call', subject: 'Face drooping, speech slurred', answer: 0 },
      { from: '999 call', subject: 'Can’t breathe, lips blue', answer: 0 },
      { from: '999 call', subject: 'Fell off a ladder, wrist bent wrong', answer: 1 },
      { from: '999 call', subject: 'Cut hand on a tin lid, bleeding slowed', answer: 1 },
      { from: '999 call', subject: 'Fever and shivering, alert and chatting', answer: 1 },
      { from: '999 call', subject: 'Hiccups since Tuesday', answer: 2 },
      { from: '999 call', subject: '“Just checking” (a cold)', answer: 2 },
      { from: '999 call', subject: 'Splinter. Tiny. Historic.', answer: 2 },
    ],
    good: 'Control called you “a safe pair of hands”. Highest honour.',
    bad: 'Control is doing the voice. The disappointed one.',
  },
  postie: {
    title: '📮 Postie shift · sort the round',
    buckets: ['🏠 Acacia Ave', '🏘️ Coronation St-ish', '🏢 Station Road'],
    rules: ['Acacia Ave: numbers 1–40, the dog at 42 is a liar', 'Coronation St-ish: terraces, red doors', 'Station Road: flats, buzzers, parcels'],
    items: [
      { from: 'Envelope', subject: '14 Acacia Ave — birthday card, glitter risk', answer: 0 },
      { from: 'Parcel', subject: '3 Acacia Ave — “fragile” (it rattles)', answer: 0 },
      { from: 'Envelope', subject: '39 Acacia Ave — brown envelope, sorry', answer: 0 },
      { from: 'Envelope', subject: '7 Coronation St-ish — red door', answer: 1 },
      { from: 'Parcel', subject: '22 Coronation St-ish — heavy, books?', answer: 1 },
      { from: 'Envelope', subject: '1 Coronation St-ish — “do not bend” (bent)', answer: 1 },
      { from: 'Parcel', subject: 'Flat 4, Station Road — buzzer roulette', answer: 2 },
      { from: 'Envelope', subject: 'Flat 9, Station Road — takeaway menus', answer: 2 },
      { from: 'Parcel', subject: 'Flat 2, Station Road — “leave with neighbour”', answer: 2 },
    ],
    good: 'Round sorted before the kettle boiled. Old hands nod.',
    bad: 'Mrs Patel got Mr Patel’s post. Again. Awkward.',
  },
};

export function TriageGame({ job, onDone, paused = false }: { job: CareerId; onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const cfg = TRIAGE[job]!;
  const TOTAL = 35;
  const [item, setItem] = useState(() => cfg.items[Math.floor(Math.random() * cfg.items.length)]);
  const [stats, setStats] = useState({ right: 0, wrong: 0 });
  const [msg, setMsg] = useState('Sort them out. Quickly, kindly.');
  const [running, setRunning] = useState(true);
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const end = useCallback(() => {
    setRunning(false);
    const { right, wrong } = statsRef.current;
    const total = right + wrong;
    const score = total ? (right / total) * Math.min(1, total / 10) : 0;
    onDone(score, `${right}/${total} sorted correctly. ${score > 0.7 ? cfg.good : cfg.bad}`);
  }, [onDone, cfg]);
  const left = useCountdown(TOTAL, running, end, paused);
  const answer = (a: 0 | 1 | 2) => {
    if (!running || paused) return;
    const ok = a === item.answer;
    setStats((s) => ({ right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }));
    setMsg(ok ? ['Sorted.', 'Correct call.', 'Smooth.'][Math.floor(Math.random() * 3)] : 'Hmm. That one needed a different bucket.');
    let next = item;
    while (next === item) next = cfg.items[Math.floor(Math.random() * cfg.items.length)];
    setItem(next);
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>{cfg.title}</h3>
        <Timer left={left} total={TOTAL} />
      </div>
      <div className="mg-rules">
        {cfg.rules.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
      <div className="mg-email">
        <div className="mg-email-from">{item.from}</div>
        <div className="mg-email-subject">{item.subject}</div>
      </div>
      <p className="mg-msg">{msg}</p>
      <div className="mg-row">
        {cfg.buckets.map((b, i) => (
          <button key={b} className="mg-btn wide" onClick={() => answer(i as 0 | 1 | 2)}>
            {b}
          </button>
        ))}
      </div>
      <div className="mg-foot">
        ✓ {stats.right} · ✗ {stats.wrong}
      </div>
    </div>
  );
}

interface SeqCfg { title: string; parts: { id: string; label: string; icon: string }[]; jobs: { name: string; steps: string[] }[]; done: string; cheer: string }
const SEQUENCE: Partial<Record<CareerId, SeqCfg>> = {
  mechanic: {
    title: '🔧 Mechanic shift · workshop',
    parts: [
      { id: 'lift', label: 'Lift it', icon: '🏗️' },
      { id: 'wheel', label: 'Wheel off', icon: '🛞' },
      { id: 'oil', label: 'Drain oil', icon: '🛢️' },
      { id: 'filter', label: 'New filter', icon: '🧽' },
      { id: 'plug', label: 'Spark plugs', icon: '⚡' },
      { id: 'brake', label: 'Brake pads', icon: '🛑' },
      { id: 'test', label: 'Road test', icon: '🚗' },
      { id: 'tea', label: 'Tea', icon: '🫖' },
    ],
    jobs: [
      { name: 'Full service', steps: ['lift', 'oil', 'filter', 'plug', 'test'] },
      { name: 'Brake job', steps: ['lift', 'wheel', 'brake', 'wheel', 'test'] },
      { name: 'MOT prep', steps: ['lift', 'wheel', 'brake', 'test', 'tea'] },
      { name: 'Oil change', steps: ['lift', 'oil', 'filter', 'tea'] },
    ],
    done: 'cars fixed',
    cheer: 'Customer: “Feels like a new car.”',
  },
  chef: {
    title: '👨‍🍳 Chef shift · work the pass',
    parts: [
      { id: 'pan', label: 'Pan on', icon: '🍳' },
      { id: 'season', label: 'Season', icon: '🧂' },
      { id: 'sear', label: 'Sear it', icon: '🔥' },
      { id: 'sauce', label: 'Sauce', icon: '🥣' },
      { id: 'plate', label: 'Plate up', icon: '🍽️' },
      { id: 'garnish', label: 'Garnish', icon: '🌿' },
      { id: 'wipe', label: 'Wipe rim', icon: '🧽' },
      { id: 'pass', label: 'To the pass', icon: '🛎️' },
    ],
    jobs: [
      { name: 'Table 9: steak, medium rare', steps: ['pan', 'season', 'sear', 'plate', 'pass'] },
      { name: 'Table 4: risotto (extra cheese)', steps: ['pan', 'sauce', 'season', 'plate', 'garnish', 'pass'] },
      { name: 'Table 12: chef’s special', steps: ['season', 'sear', 'sauce', 'plate', 'wipe', 'pass'] },
      { name: 'Staff food: leftovers, magic', steps: ['pan', 'sauce', 'plate', 'pass'] },
    ],
    done: 'tickets cleared',
    cheer: '“Service!” Nobody sent it back.',
  },
  sparky: {
    title: '⚡ Sparky shift · isolate & certify',
    parts: [
      { id: 'isolate', label: 'Isolate', icon: '🔌' },
      { id: 'test', label: 'Test dead', icon: '🧪' },
      { id: 'strip', label: 'Strip cable', icon: '✂️' },
      { id: 'wire', label: 'Wire it', icon: '🔀' },
      { id: 'earth', label: 'Earth it', icon: '🌍' },
      { id: 'board', label: 'Consumer unit', icon: '🎛️' },
      { id: 'cert', label: 'Certify', icon: '📋' },
      { id: 'tea', label: 'Tea', icon: '🫖' },
    ],
    jobs: [
      { name: 'New socket, kitchen', steps: ['isolate', 'test', 'strip', 'wire', 'earth', 'cert'] },
      { name: 'Consumer unit swap', steps: ['isolate', 'test', 'board', 'earth', 'cert', 'tea'] },
      { name: '“Quick job” (not quick)', steps: ['isolate', 'test', 'strip', 'wire', 'cert'] },
      { name: 'Fault find: tripping RCD', steps: ['test', 'isolate', 'wire', 'board', 'cert'] },
    ],
    done: 'jobs certified',
    cheer: 'Signed off. Tea earned.',
  },
};

export function SequenceGame({ job, onDone, paused = false }: { job: CareerId; onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const cfg = SEQUENCE[job]!;
  const TOTAL = 35;
  const [order, setOrder] = useState(() => cfg.jobs[Math.floor(Math.random() * cfg.jobs.length)]);
  const [progress, setProgress] = useState(0);
  const [served, setServed] = useState(0);
  const [msg, setMsg] = useState('Tap the steps in order.');
  const [running, setRunning] = useState(true);
  const servedRef = useRef(0);
  const end = useCallback(() => {
    setRunning(false);
    const n = servedRef.current;
    onDone(Math.min(1, n / 5), `${n} ${cfg.done}. ${n >= 5 ? 'Absolute machine.' : n >= 3 ? 'Solid shift.' : 'The foreman is doing the face.'}`);
  }, [onDone, cfg]);
  const left = useCountdown(TOTAL, running, end, paused);
  const tap = (id: string) => {
    if (!running || paused) return;
    if (order.steps[progress] === id) {
      if (progress + 1 >= order.steps.length) {
        servedRef.current += 1;
        setServed(servedRef.current);
        setMsg(`${order.name} done ✓ ${cfg.cheer}`);
        setOrder(cfg.jobs[Math.floor(Math.random() * cfg.jobs.length)]);
        setProgress(0);
      } else setProgress(progress + 1);
    } else {
      setMsg('Wrong order. Start the job again.');
      setProgress(0);
    }
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>{cfg.title}</h3>
        <Timer left={left} total={TOTAL} />
      </div>
      <div className="mg-order">
        <div>
          <div className="mg-order-title">{order.name}</div>
          <div className="mg-steps">
            {order.steps.map((s, i) => {
              const part = cfg.parts.find((x) => x.id === s)!;
              return (
                <span key={i} className={'mg-step' + (i < progress ? ' done' : i === progress ? ' next' : '')}>
                  {part.icon} {part.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mg-msg">{msg}</p>
      <div className="mg-grid">
        {cfg.parts.map((part) => (
          <button key={part.id} className="mg-btn" onClick={() => tap(part.id)}>
            <span className="mg-btn-icon">{part.icon}</span>
            {part.label}
          </button>
        ))}
      </div>
      <div className="mg-foot">Done: {served}</div>
    </div>
  );
}

const TIMING: Partial<Record<CareerId, { title: string; verb: string; zone: string; quips: string[] }>> = {
  dj: { title: '🎧 DJ shift · drop it on the beat', verb: '🎧 DROP', zone: 'THE DROP', quips: ['Hands in the air!', 'Someone’s nan is dancing.', 'The request man approves.', 'Phones down, hands up.'] },
  trainer: { title: '🏋️ Trainer shift · spot the rep', verb: '💪 SPOT', zone: 'LOCKOUT', quips: ['Clean rep!', 'Form: immaculate.', 'One more! (It’s always one more.)', 'January energy, sustained.'] },
};

export function TimingGame({ job, onDone, paused = false }: { job: CareerId; onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const cfg = TIMING[job]!;
  const ROUNDS = 6;
  const STOP_AT = 0.72;
  const [round, setRound] = useState(0);
  const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState<'moving' | 'done'>('moving');
  const [msg, setMsg] = useState(`Tap ${cfg.verb} when the marker hits ${cfg.zone}.`);
  const scores = useRef<number[]>([]);
  const posRef = useRef(0);
  const speedRef = useRef(0.34);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (phase !== 'moving') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = pausedRef.current ? 0 : (now - last) / 1000;
      last = now;
      posRef.current += speedRef.current * dt;
      if (posRef.current > 1.05) {
        hit();
        return;
      }
      setPos(posRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round]);
  const hit = () => {
    if (phase !== 'moving' || pausedRef.current) return;
    const err = Math.abs(posRef.current - STOP_AT);
    const s = Math.max(0, 1 - err / 0.16);
    scores.current.push(s);
    setMsg(`${s > 0.85 ? 'Perfect!' : s > 0.5 ? 'Close.' : s > 0 ? 'Bit early/late.' : 'Missed it entirely.'} ${cfg.quips[Math.floor(Math.random() * cfg.quips.length)]}`);
    if (scores.current.length >= ROUNDS) {
      setPhase('done');
      const avg = scores.current.reduce((a, b) => a + b, 0) / ROUNDS;
      onDone(avg, `${scores.current.filter((x) => x > 0.5).length}/${ROUNDS} clean. ${avg > 0.75 ? 'They want you back every week.' : 'Nobody died. Good enough.'}`);
    } else {
      posRef.current = 0;
      speedRef.current = 0.34 + scores.current.length * 0.07;
      setPos(0);
      setRound((x) => x + 1);
    }
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>{cfg.title}</h3>
        <div className="mg-pill">
          {Math.min(round + 1, ROUNDS)}/{ROUNDS}
        </div>
      </div>
      <div className="mg-road">
        <div className="mg-stop" style={{ left: `${STOP_AT * 100}%` }}>
          <div className="mg-stop-flag">
            <b>{cfg.zone}</b>
          </div>
          <div className="mg-stop-zone" />
        </div>
        <div className="mg-bus" style={{ left: `calc(${pos * 100}% - 70px)` }}>
          <div className="mg-bus-top">{cfg.verb}</div>
          <div className="mg-bus-door" />
        </div>
      </div>
      <p className="mg-msg">{msg}</p>
      <button className="mg-btn stop" onClick={hit} disabled={phase !== 'moving'}>
        {cfg.verb}
      </button>
    </div>
  );
}

// Teacher shell: remember the class list (new shell, depth audit — careers
// no longer all share triage). Study 4 names+needs, then answer from memory.
const CLASS_LIST = [
  ['Amara', 'inhaler in bag'], ['Jayden', 'no pen, again'], ['Priya', 'gifted, bored'], ['Leo', 'allergic to nuts'],
  ['Sofia', 'new, shy'], ['Kofi', 'football trials Friday'], ['Evie', 'reads ahead'], ['Noah', 'loses every jumper'],
  ['Zainab', 'class rep'], ['Tommy', 'sit near front'], ['Isla', 'violin at lunch'], ['Reuben', 'needs movement breaks'],
] as const;
export function MemoryGame({ onDone, paused = false }: { onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'study' | 'ask'>('study');
  const [set4, setSet4] = useState(() => [...CLASS_LIST].sort(() => Math.random() - 0.5).slice(0, 4));
  const [ask, setAsk] = useState(0);
  const [right, setRight] = useState(0);
  const [msg, setMsg] = useState('Memorise your class…');
  const rightRef = useRef(0); const totalRef = useRef(0);
  useEffect(() => {
    if (phase !== 'study' || paused) return;
    const id = setTimeout(() => { setPhase('ask'); setAsk(0); setMsg('No peeking. Who needs what?'); }, 5000);
    return () => clearTimeout(id);
  }, [phase, round, paused]);
  const answer = (name: string) => {
    if (phase !== 'ask' || paused) return;
    totalRef.current += 1;
    const ok = name === set4[ask][0];
    if (ok) { rightRef.current += 1; setRight(rightRef.current); }
    setMsg(ok ? 'Exactly right. They feel seen.' : `That was ${set4[ask][0]}. Awkward.`);
    if (ask + 1 < set4.length) { setAsk(ask + 1); return; }
    if (round + 1 >= 3) {
      const score = totalRef.current ? rightRef.current / totalRef.current : 0;
      onDone(score, `${rightRef.current}/${totalRef.current} students remembered. ${score > 0.7 ? 'The class trusts you. Rare air.' : 'Name badges. Consider them.'}`);
    } else { setRound(round + 1); setSet4([...CLASS_LIST].sort(() => Math.random() - 0.5).slice(0, 4)); setPhase('study'); setMsg('New class. Memorise…'); }
  };
  return (
    <div className="minigame">
      <div className="mg-head"><h3>🍎 Teacher shift · know your class</h3><div className="mg-pill">{round + 1}/3</div></div>
      {phase === 'study' ? (
        <div className="mg-rules">{set4.map(([n, need]) => <span key={n}><b>{n}</b> — {need}</span>)}</div>
      ) : (
        <>
          <div className="mg-email"><div className="mg-email-from">Who…</div><div className="mg-email-subject">{set4[ask][1]}?</div></div>
          <div className="mg-grid">{set4.map(([n]) => <button key={n} className="mg-btn" onClick={() => answer(n)}>{n}</button>)}</div>
        </>
      )}
      <p className="mg-msg">{msg}</p>
      <div className="mg-foot">✓ {right}</div>
    </div>
  );
}

// Streamer shell (depth audit #3): rhythm — the hype marker sweeps to the
// beat, faster every round; tap HYPE as it crosses the zone, every beat.
// Unlike TimingGame's one-shot rounds, the sweep never resets: miss a beat
// and the next one is already coming, like chat.
export function RhythmGame({ onDone, paused = false }: { onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const BEATS = 10;
  const ZONE = 0.8; // phase the marker should be tapped at
  const [beat, setBeat] = useState(0);
  const [pos, setPos] = useState(0);
  const [msg, setMsg] = useState('Tap 🎙️ HYPE on every beat, as the marker crosses the zone. Chat is watching.');
  const scores = useRef<number[]>([]);
  const phaseRef = useRef(0);
  const tappedRef = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const doneRef = useRef(false);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const avg = scores.current.reduce((a, b) => a + b, 0) / BEATS;
    onDone(avg, `${scores.current.filter((x) => x > 0.5).length}/${BEATS} beats nailed. ${avg > 0.75 ? 'Chat clipped it. Twice.' : avg > 0.45 ? 'Chat stayed. Mostly.' : 'Chat has gone to make tea.'}`);
  }, [onDone]);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (nowMs: number) => {
      const dt = pausedRef.current ? 0 : (nowMs - last) / 1000;
      last = nowMs;
      const tempo = 0.55 + scores.current.length * 0.06; // beats per second, rising
      phaseRef.current += tempo * dt;
      if (phaseRef.current >= 1) {
        phaseRef.current -= 1;
        if (!tappedRef.current) {
          scores.current.push(0);
          setMsg('Missed that beat — chat noticed. Next one’s coming.');
          setBeat(scores.current.length);
          if (scores.current.length >= BEATS) { finish(); return; }
        }
        tappedRef.current = false;
      }
      setPos(phaseRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [finish]);
  const hit = () => {
    if (pausedRef.current || tappedRef.current || doneRef.current) return;
    tappedRef.current = true;
    const err = Math.abs(phaseRef.current - ZONE);
    const s = Math.max(0, 1 - err / 0.18);
    scores.current.push(s);
    setBeat(scores.current.length);
    setMsg(s > 0.85 ? 'PERFECT. Chat is feral. 🔥' : s > 0.5 ? 'On beat. Chat approves.' : s > 0 ? 'Off-beat, but committed.' : 'That was not the beat. At all.');
    if (scores.current.length >= BEATS) finish();
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>🎙️ Streamer shift · ride the hype</h3>
        <div className="mg-pill">{Math.min(beat + 1, BEATS)}/{BEATS}</div>
      </div>
      <div className="mg-road">
        <div className="mg-stop" style={{ left: `${ZONE * 100}%` }}>
          <div className="mg-stop-flag"><b>THE BEAT</b></div>
          <div className="mg-stop-zone" />
        </div>
        <div className="mg-bus" style={{ left: `calc(${pos * 100}% - 70px)` }}>
          <div className="mg-bus-top">🎙️ LIVE</div>
          <div className="mg-bus-door" />
        </div>
      </div>
      <p className="mg-msg">{msg}</p>
      <button className="mg-btn stop" onClick={hit}>🎙️ HYPE</button>
    </div>
  );
}

// Estate-agent shell (depth audit #3): haggle — five buyers, each with a
// hidden ceiling and limited patience. Counter for more, accept to bank it,
// or push your luck and watch them walk to the agent across the road.
interface Buyer { name: string; place: string; asking: number; offer: number; ceiling: number; patience: number }
const BUYER_NAMES: [string, string][] = [
  ['First-time buyers', 'the cosy two-bed'], ['A landlord', 'the “deceptively spacious” flat'],
  ['Downsizers', 'the bungalow by the park'], ['A young family', 'the terrace with the yard'],
  ['An investor-ish type', 'the flat above the shops'], ['Relocating couple', 'the semi near the station'],
];
const newBuyer = (used: number[]): Buyer => {
  let i = Math.floor(Math.random() * BUYER_NAMES.length);
  while (used.includes(i)) i = (i + 1) % BUYER_NAMES.length;
  used.push(i);
  const asking = Math.round((120 + Math.random() * 280)) * 1000;
  return {
    name: BUYER_NAMES[i][0], place: BUYER_NAMES[i][1], asking,
    offer: Math.round(asking * (0.84 + Math.random() * 0.08) / 1000) * 1000,
    ceiling: asking * (0.94 + Math.random() * 0.09),
    patience: 3,
  };
};
export function HaggleGame({ onDone, paused = false }: { onDone: (score: number, summary: string) => void; paused?: boolean }) {
  const TOTAL = 5;
  const usedRef = useRef<number[]>([]);
  const [buyer, setBuyer] = useState<Buyer>(() => newBuyer(usedRef.current));
  const [round, setRound] = useState(0);
  const [msg, setMsg] = useState('They’ve made an offer. Accept, counter, or hold firm — but patience runs out.');
  const scores = useRef<number[]>([]);
  const doneRef = useRef(false);
  const k = (n: number) => `£${Math.round(n / 1000)}k`;
  const settle = (score: number, text: string) => {
    scores.current.push(score);
    if (scores.current.length >= TOTAL) {
      if (doneRef.current) return;
      doneRef.current = true;
      const avg = scores.current.reduce((a, b) => a + b, 0) / TOTAL;
      onDone(Math.min(1, avg), `${text} Shift done: ${scores.current.filter((x) => x > 0.8).length}/${TOTAL} sales near asking. ${avg > 0.8 ? 'Branch manager material. Shiny suit pending.' : avg > 0.5 ? 'Solid negotiating. The vendor is “pleased-ish”.' : 'The agent across the road sends their regards.'}`);
      return;
    }
    setRound(scores.current.length);
    setBuyer(newBuyer(usedRef.current));
    setMsg(text);
  };
  const accept = () => {
    if (paused) return;
    settle(Math.min(1.05, buyer.offer / buyer.asking), `SOLD ${buyer.place} for ${k(buyer.offer)} (asking ${k(buyer.asking)}).`);
  };
  const counter = (push: number) => {
    if (paused) return;
    const ask = Math.round(buyer.offer * (1 + push) / 1000) * 1000;
    if (ask <= buyer.ceiling) {
      settle(Math.min(1.05, ask / buyer.asking), `They accepted ${k(ask)} for ${buyer.place}! Handshakes all round.`);
      return;
    }
    const patience = buyer.patience - 1;
    if (patience <= 0) {
      settle(0.25, `They walked. ${buyer.place} is back on the market and the vendor is ringing you.`);
      return;
    }
    const raised = Math.round((buyer.offer + (buyer.ceiling - buyer.offer) * 0.5) / 1000) * 1000;
    setBuyer({ ...buyer, offer: Math.max(raised, buyer.offer + 1000), patience });
    setMsg(`“${k(ask)}? Bit steep…” They’ve come up to ${k(Math.max(raised, buyer.offer + 1000))}. Patience: ${'😐'.repeat(patience)}`);
  };
  return (
    <div className="minigame">
      <div className="mg-head">
        <h3>🏠 Estate agent shift · negotiate</h3>
        <div className="mg-pill">{round + 1}/{TOTAL}</div>
      </div>
      <div className="mg-email">
        <div className="mg-email-from">{buyer.name} · {buyer.place}</div>
        <div className="mg-email-subject">Asking {k(buyer.asking)} · their offer {k(buyer.offer)} · patience {'😐'.repeat(buyer.patience)}</div>
      </div>
      <p className="mg-msg">{msg}</p>
      <div className="mg-row">
        <button className="mg-btn wide" onClick={accept}>🤝 Accept {k(buyer.offer)}</button>
        <button className="mg-btn wide" onClick={() => counter(0.03)}>Counter +3%</button>
        <button className="mg-btn wide" onClick={() => counter(0.07)}>Hold firm +7%</button>
      </div>
      <div className="mg-foot">Push too far and they walk. Bank it and move on.</div>
    </div>
  );
}
