import { useEffect, useMemo, useRef, useState } from 'react';
import { ACTION_BY_ID, PLACE_HOURS, actionCost, actionsFor, blockReason, completeAction, isHidden, placeOpen, secsFor, type ActionCtx, type ActionDef, type ActionOutcome } from '../game/actions';
import { venueOf } from '../game/city';
import { ACTIVE_CITY } from '../game/cities';
import type { CityDef } from '../game/city';
import { money, type GameEvent } from '../game/economy';
import { MOODLETS } from '../game/needs';
import { london } from '../game/time';
import type { SaveState } from '../game/types';
import type { Building } from '../game/world';
import { BUS_FARE, Modal } from './Dialogs';
import { sfx } from '../game/audio';
import { CASINO_DAILY_LOSS_CAP, CASINO_DAILY_PLAYS_CAP, CASINO_DAILY_STAKE_CAP, casinoNet, casinoOf, isSelfExcluded } from '../game/casino';
import { QuickGame, type QuickResult } from './QuickGames';
import { AvatarCanvas } from './AvatarCanvas';
import type { Avatar } from '../game/types';

export interface PlaceTab {
  id: string;
  label: string;
  node: React.ReactNode;
}

const FX_ICON: Record<string, string> = { hunger: '🍔', energy: '⚡', social: '💬', hygiene: '🫧', warmth: '🧣', mood: '🙂' };

/** A building (or park spot) with its menu of timed actions. */
export function PlaceDialog({
  b,
  city = ACTIVE_CITY,
  save,
  ctxFn,
  onEvents,
  onClose,
  tabs = [],
  top,
  greeting,
  defaultTab,
  closed,
  only,
  title,
  onAll,
  playerPos,
  onWalkThere,
}: {
  b: Building;
  city?: CityDef;
  save: SaveState;
  ctxFn: () => ActionCtx;
  onEvents: (ev: GameEvent[]) => void;
  onClose: () => void;
  /** extra tabs (Jobs, Homes, Travel…) shown next to "Things to do" */
  tabs?: PlaceTab[];
  /** shown above the list (shift banner etc.) */
  top?: React.ReactNode;
  greeting?: string;
  defaultTab?: string;
  /** replaces the action list (e.g. someone else's house) */
  closed?: React.ReactNode;
  /** indoors: only the actions done at this spot (the till, the bar…) */
  only?: string[];
  /** replaces the building name in the header */
  title?: React.ReactNode;
  /** "Everything here": switch to the building's full menu */
  onAll?: () => void;
  /** place sheet: where you are, for distance/travel compare */
  playerPos?: { x: number; y: number };
  /** place sheet: walk here (pathfind, no teleport) */
  onWalkThere?: () => void;
}) {
  const [tab, setTab] = useState(defaultTab ?? (only && tabs.length && !actionsFor(b, undefined, city).some((a) => only.includes(a.id)) ? tabs[0].id : 'do'));
  const [run, setRun] = useState<{ a: ActionDef; secs: number; started: number } | null>(null);
  const [quick, setQuick] = useState<{ a: ActionDef; seed: string } | null>(null);
  const [result, setResult] = useState<{ a: ActionDef; o: ActionOutcome } | null>(null);
  const [, force] = useState(0);
  const list = actionsFor(b, undefined, city).filter((a) => !only || only.includes(a.id));
  const ctx = ctxFn();
  // a spot with no actions of its own (e.g. the ticket machines) goes straight to its tab
  const noDo = !!only && !list.length && !top && tabs.length > 0;

  // refresh cooldowns / opening hours every few seconds while open
  useEffect(() => {
    const i = setInterval(() => force((n) => n + 1), 5000);
    return () => clearInterval(i);
  }, []);

  const start = (a: ActionDef) => {
    if (blockReason(save, a, ctxFn())) return;
    setResult(null);
    // quick minigames are played, not waited through; the seed only moves
    // on when a game completes, so walking away deals the same game again
    if (a.id === 'quiz' || a.id === 'scratch') {
      const day = london().dateKey;
      const seed = a.id === 'quiz' ? `quiz:${day}:${Number(save.flags.quizPlays ?? 0)}` : `scratch:${day}:${casinoOf(save).plays}`;
      setQuick({ a, seed });
      return;
    }
    setRun({ a, secs: secsFor(a), started: performance.now() });
  };
  const finishQuick = (r: QuickResult) => {
    if (!quick) return;
    const a = quick.a;
    setQuick(null);
    const c = { ...ctxFn(), quick: r };
    // re-check caps/cooldowns at settlement; opening hours were checked at
    // the start, so a quiz that runs past midnight still pays out
    const why = blockReason(save, a, c);
    if (why && !why.startsWith('Open ')) {
      setResult({ a, o: { text: why, tone: 'bad', deltas: [], moodlets: [] } });
      return;
    }
    const out: GameEvent[] = [];
    const o = completeAction(save, a, c, out);
    if (o.deltas.some((d) => d.money && d.v < 0)) sfx.till();
    setResult({ a, o });
    onEvents(out.filter((e) => e.type !== 'moodlet'));
  };
  const finish = () => {
    if (!run) return;
    const c = ctxFn();
    const why = blockReason(save, run.a, c);
    setRun(null);
    if (why) {
      setResult({ a: run.a, o: { text: why, tone: 'bad', deltas: [], moodlets: [] } });
      return;
    }
    const out: GameEvent[] = [];
    const o = completeAction(save, run.a, c, out);
    if (o.deltas.some((d) => d.money && d.v < 0)) sfx.till();
    setResult({ a: run.a, o });
    onEvents(out.filter((e) => e.type !== 'moodlet'));
  };

  const head = (
    <>
      {b.emoji ? <span className="place-emoji">{b.emoji}</span> : null}
      {b.name.split(' · ')[0]}
    </>
  );

  let body: React.ReactNode;
  if (quick)
    body = (
      <QuickGame
        key={quick.seed}
        kind={quick.a.id === 'quiz' ? 'quiz' : 'scratch'}
        seed={quick.seed}
        tuesday={ctx.t.dayIdx === 1}
        onDone={finishQuick}
        onCancel={() => setQuick(null)}
      />
    );
  else if (run) body = <Progress key={run.started} a={run.a} secs={run.secs} avatar={save.avatar} placeEmoji={b.emoji} onDone={finish} onCancel={() => setRun(null)} />;
  else if (result)
    body = (
      <ResultCard
        a={result.a}
        o={result.o}
        again={!blockReason(save, result.a, ctxFn()) && !isHidden(save, result.a, ctxFn()) ? () => start(result.a) : null}
        onBack={() => setResult(null)}
      />
    );
  else
    body = (
      <>
        {!only && playerPos ? (() => {
          const dist = Math.hypot(b.x + b.w / 2 - playerPos.x, b.y + b.h - playerPos.y);
          const ph = PLACE_HOURS[venueOf(b)];
          const open = placeOpen(b.id, ctx.t, city);
          const here = list.filter((a) => !isHidden(save, a, ctx)).slice(0, 6);
          const cab = Math.round((4 + dist * 0.35) * 100) / 100;
          return (
            <div className="stats" data-testid="place-sheet">
              <div className="stat-row"><span className="muted">
                {ph ? <><b>{open ? '🟢 Open now' : '🔴 Shut'}</b> · {ph.label}</> : <b>🟢 Always open</b>}
                {' · '}{Math.round(dist)} tiles away
              </span></div>
              {here.length ? <div className="stat-row"><span className="muted small">What’s here: {here.map((a) => `${a.emoji} ${a.label}`).join(' · ')}{tabs.length ? ` · ${tabs.map((x) => x.label).join(' · ')}` : ''}</span></div> : null}
              <div className="stat-row"><span className="muted small">
                🚶 Walk ~{Math.max(1, Math.round(dist * 0.9))} min · ⚡{Math.max(1, Math.round(dist * 0.15))} energy · free
                {' · '}🚌 Bus {money(BUS_FARE)} · 🚇 Tube/train {money(city.travelFare)}
                {' · '}🚕 Cab ~{money(cab)}{(save as { car?: unknown }).car ? ` · 🚗 Your car ~${money(Math.round(dist * 8) / 100)} petrol` : ''}
              </span>
              {dist > 2 && onWalkThere ? <button className="btn btn-primary btn-small" onClick={onWalkThere}>🚶 Walk there</button> : null}
              </div>
            </div>
          );
        })() : null}
        {tabs.length ? (
          <div className="tabs place-tabs" role="tablist">
            {noDo ? null : (
              <button role="tab" className={'tab' + (tab === 'do' ? ' on' : '')} onClick={() => setTab('do')}>
                Things to do
              </button>
            )}
            {tabs.map((t) => (
              <button key={t.id} role="tab" className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        ) : null}
        {tab !== 'do' ? (
          tabs.find((t) => t.id === tab)?.node
        ) : (
          <>
            {top}
            {closed ?? (only && !list.length ? <p className="muted small">Nothing to do at this spot right now.</p> : null)}
            {closed ? null : (
              <>
              {list.some((a) => a.id === 'slots' || a.id === 'scratch') ? (() => {
                const c = casinoOf(save);
                const net = casinoNet(save);
                return (
                  <p className="muted small" data-testid="casino-caps">
                    🎰 Casino floor — in-game money only, nothing cashes out. Hard caps across all betting today:{' '}
                    staked {money(c.staked)}/{money(CASINO_DAILY_STAKE_CAP)} · plays {c.plays}/{CASINO_DAILY_PLAYS_CAP} ·{' '}
                    {net >= 0 ? `up ${money(net)}` : `down ${money(-net)}`} (loss cap {money(CASINO_DAILY_LOSS_CAP)})
                    {isSelfExcluded(save) ? ' · 🔒 self-excluded' : ''}. When the fun stops, stop.
                  </p>
                );
              })() : null}
              <ul className="item-list action-list">
                {list
                  .filter((a) => !isHidden(save, a, ctx))
                  .map((a) => (
                    <ActionRow key={a.id} a={a} save={save} ctx={ctx} onGo={() => start(a)} />
                  ))}
              </ul>
              </>
            )}
          </>
        )}
        {onAll ? (
          <button className="btn btn-ghost wide place-all" onClick={onAll} data-testid="place-all">
            📋 Everything at {b.name.split(' · ')[0]}
          </button>
        ) : null}
      </>
    );

  return (
    <Modal title={title ?? head} sub={run || result ? undefined : greeting ?? b.blurb} onClose={onClose} className="place-modal">
      {body}
    </Modal>
  );
}

function ActionRow({ a, save, ctx, onGo }: { a: ActionDef; save: SaveState; ctx: ActionCtx; onGo: () => void }) {
  const why = blockReason(save, a, ctx);
  const cost = actionCost(save, a, ctx);
  const secs = secsFor(a);
  return (
    <li className={'item action' + (why ? ' blocked' : '')}>
      <button className="action-btn" onClick={onGo} disabled={!!why} aria-label={`${a.label}${cost ? `, ${money(cost)}` : ''}`}>
        <span className="action-emoji" aria-hidden>
          {a.emoji}
        </span>
        <span className="item-main">
          <span className="item-name">{a.label}</span>
          <span className="item-note">{why ?? a.note}</span>
          <span className="item-fx">
            <span className="fx time">⏱ {secs}s</span>
            {Object.entries(a.fx ?? {}).map(([k, v]) => (
              <span key={k} className={v! > 0 ? 'fx up' : 'fx down'}>
                {FX_ICON[k]} {v! > 0 ? '+' : ''}
                {v}
              </span>
            ))}
            {a.gig ? <span className="fx up">+{money(a.gig[0])}{a.gig[1] !== a.gig[0] ? `–${money(a.gig[1])}` : ''}</span> : null}
            {a.moodlet && MOODLETS[a.moodlet] ? <span className="fx moodlet">{MOODLETS[a.moodlet].emoji} {MOODLETS[a.moodlet].name}</span> : null}
          </span>
        </span>
        <span className={'action-cost' + (cost || a.price ? '' : ' free')}>{a.price ?? (cost ? money(cost) : 'Free')}</span>
      </button>
    </li>
  );
}

const NPC_BY_VENUE: Record<string, string> = { pub: '🍻', bakery: '👩‍🍳', cafe: '☕', shop: '🧑‍💼', gym: '🏋️', home: '🛋️', park: '🌳', library: '📚', jobcentre: '🧑‍💼', bookies: '🎰', arcade: '🕹️', gig: '🎤' };
const EMOTES = ['✨', '💬', '🎵', '❤️', '👍', '😄'];
function Progress({ a, secs, avatar, placeEmoji, onDone, onCancel }: { a: ActionDef; secs: number; avatar?: Avatar; placeEmoji?: string; onDone: () => void; onCancel: () => void }) {
  const lines = useMemo(() => a.progress ?? ['Getting on with it…', 'Still going…', 'Nearly there…'], [a]);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(secs);
  const venue = Array.isArray(a.venue) ? a.venue[0] : a.venue;
  const frac = secs ? 1 - left / secs : 1;
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t0 = performance.now();
    const iv = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      setLeft(Math.max(0, Math.ceil(secs - el)));
      setI(Math.min(lines.length - 1, Math.floor((el / secs) * lines.length)));
      if (el >= secs) {
        clearInterval(iv);
        done.current();
      }
    }, 200);
    return () => clearInterval(iv);
  }, [secs, lines]);
  return (
    <div className="progress-view" data-testid="action-progress">
      <div className="action-scene" aria-hidden data-phase={frac < 0.33 ? 'approach' : frac < 0.75 ? 'interact' : 'enjoy'}>
        <div className="scene-backdrop">{placeEmoji ?? NPC_BY_VENUE[venue] ?? '🏠'}</div>
        <div className="scene-bubble">{lines[i]}</div>
        {EMOTES.map((e, k) => <span key={k} className="scene-emote" style={{ left: `${18 + k * 13}%`, animationDelay: `${k * 0.45}s` }}>{e}</span>)}
        <div className="scene-player">{avatar ? <AvatarCanvas avatar={avatar} size={92} animate facing="right" /> : <span className="scene-figure">🧍</span>}</div>
        <div className="scene-object" style={{ animationDuration: `${secs}s` }}>{a.emoji}</div>
        <div className="scene-npc"><span className="scene-figure">{NPC_BY_VENUE[venue] ?? '🧑'}</span><span className="scene-npc-emote">{frac < 0.33 ? '👋' : frac < 0.75 ? '💬' : '👍'}</span></div>
        <div className="scene-floor" />
      </div>
      <div className="progress-title">{a.label}</div>
      <div className="progress-line" aria-live="polite">
        {lines[i]}
      </div>
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={secs} aria-valuenow={secs - left}>
        <div className="progress-fill" style={{ animationDuration: `${secs}s` }} />
      </div>
      <div className="progress-meta">
        <span className="muted small">{left}s left</span>
        <button className="btn btn-ghost btn-small" onClick={onCancel}>
          Never mind
        </button>
      </div>
    </div>
  );
}

function ResultCard({ a, o, again, onBack }: { a: ActionDef; o: ActionOutcome; again: (() => void) | null; onBack: () => void }) {
  return (
    <div className={'result-card ' + o.tone} data-testid="action-result">
      <div className="result-emoji" aria-hidden>
        {a.emoji}
      </div>
      <p className="result-text">{o.text}</p>
      {o.deltas.length ? (
        <div className="item-fx result-fx">
          {o.deltas.map((d) => (
            <span key={d.k} className={'fx ' + (d.v > 0 ? 'up' : 'down')}>
              {d.money ? `${d.v > 0 ? '+' : '-'}${money(Math.abs(d.v))}` : `${d.k} ${d.v > 0 ? '+' : ''}${d.v}`}
            </span>
          ))}
        </div>
      ) : null}
      {o.moodlets.map((id) => {
        const m = MOODLETS[id];
        return (
          <div key={id} className={'moodlet-get ' + (m.mood >= 0 ? 'good' : 'bad')}>
            <span className="moodlet-emoji">{m.emoji}</span>
            <div>
              <b>{m.name}</b> <span className="muted">({m.mood > 0 ? '+' : ''}{m.mood} mood)</span>
              <div className="small muted">{m.desc}</div>
            </div>
          </div>
        );
      })}
      <div className="btn-row">
        {again ? (
          <button className="btn btn-ghost" onClick={again}>
            Again
          </button>
        ) : null}
        <button className="btn btn-primary" onClick={onBack} autoFocus>
          {o.tone === 'bad' ? 'Right…' : 'Lovely'}
        </button>
      </div>
    </div>
  );
}

export const ctxNow = (raining: boolean, regulars: number, city: CityDef = ACTIVE_CITY): ActionCtx => ({ raining, regulars, t: london(), city });
export { ACTION_BY_ID };
