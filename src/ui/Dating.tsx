// Spark: the phone's dating/friends app. Swipe deck, matches, chat choices,
// dates, meters and partner status — all logic lives in game/dating.ts.
import { useEffect, useState } from 'react';
import type { Engine } from '../game/engine';
import { money, writeSave, type GameEvent } from '../game/economy';
import {
  APP_NAME,
  CHATS_PER_DAY,
  STAGE_LABEL,
  VENUES,
  askPartner,
  breakUp,
  chat,
  chatChoices,
  datingOf,
  datingTick,
  deckFor,
  friendshipPts,
  goOnDate,
  partnerCheck,
  partnerFavour,
  partnerMatch,
  partnerTime,
  profileFor,
  reshufflePasses,
  romanceLabel,
  setMode,
  shootYourShot,
  sortedMatches,
  superLikeLeft,
  swipe,
  unmatch,
  type ChatStyle,
  type DatingMode,
} from '../game/dating';
import { levelOf, checkWishes } from '../game/people';
import { london } from '../game/time';
import { avatarUrl } from './avatarUrl';

type Toast = (t: string, tone?: 'good' | 'bad' | 'info') => void;

export function Dating({ engine, toast, onEvents }: { engine: Engine; toast: Toast; onEvents: (ev: GameEvent[]) => void }) {
  const save = engine.save;
  const city = engine.city;
  const [, force] = useState(0);
  const [tab, setTab] = useState<'deck' | 'matches'>('deck');
  const [open, setOpen] = useState<string | null>(null);
  const [confirmBreak, setConfirmBreak] = useState(false);
  const today = london().dateKey;
  const d = datingOf(save);

  const commit = () => {
    const out: GameEvent[] = [];
    checkWishes(save, out, city);
    if (out.length) onEvents(out);
    writeSave(save);
    engine.touch();
    force((n) => n + 1);
  };

  // neglect/decay lands once a day, when you open the app
  useEffect(() => {
    const news = datingTick(save, today);
    if (news.length) {
      news.forEach((n) => toast(n, 'bad'));
      commit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deck = deckFor(save, city, today);
  const card = deck[0];
  const matches = sortedMatches(save);
  const partner = partnerMatch(save);
  const openMatch = open ? d.matches[open] : null;

  const doSwipe = (dir: 'like' | 'pass' | 'super') => {
    if (!card) return;
    const r = swipe(save, card, dir, today);
    if (r) toast(r.text, r.matched ? 'good' : 'info');
    commit();
  };

  if (open && openMatch) {
    const p = profileFor(save, openMatch.name, city);
    const pts = friendshipPts(save, openMatch.name);
    const lv = levelOf(pts);
    const check = partnerCheck(save, open);
    const chatsLeft = openMatch.chatDay === today ? Math.max(0, CHATS_PER_DAY - openMatch.chatsToday) : CHATS_PER_DAY;
    const isPartner = d.partner === open;
    return (
      <div className="app-pad dating" data-testid="dating-match">
        <button className="btn btn-ghost btn-small" onClick={() => setOpen(null)}>
          ‹ All matches
        </button>
        <div className="dating-card dating-card-small">
          {p ? <img className="dating-photo" src={avatarUrl(p.avatar, 96)} width={96} height={96} alt="" style={{ background: p.colour }} /> : null}
          <b className="big-title">
            {openMatch.name}
            {p ? `, ${p.age}` : ''}
          </b>
          <span className="muted small">
            {STAGE_LABEL[openMatch.stage]}
            {isPartner && d.partnerSince ? ` since ${d.partnerSince}` : ''} · {openMatch.dates} {openMatch.kind === 'friends' ? 'hangouts' : 'dates'} · {openMatch.chats} chats
          </span>
          {p ? <p className="muted small">{p.bio}</p> : null}
          <Meter label={`🤝 Friendship · ${lv.name}`} value={lv.progress * 100} text={`${pts} pts${lv.next ? ` · next at ${lv.next}` : ''}`} />
          {openMatch.kind === 'dating' ? <Meter label={`💘 Romance · ${romanceLabel(openMatch.romance)}`} value={openMatch.romance} text={`${Math.round(openMatch.romance)}/100`} heart /> : null}
        </div>

        {isPartner ? (
          <>
            <div className="section-label">💞 Partner perks</div>
            <div className="btn-row">
              <button className="btn btn-primary btn-small" disabled={d.timeDay === today} onClick={() => (toast(partnerTime(save, today).text, 'good'), commit())}>
                {d.timeDay === today ? 'Quality time ✓' : '💞 Quality time'}
              </button>
              <button className="btn btn-ghost btn-small" disabled={d.favourDay === today} onClick={() => (toast(partnerFavour(save, today).text, 'good'), commit())}>
                {d.favourDay === today ? 'Favour used ✓' : '🎁 Ask a favour'}
              </button>
            </div>
            <p className="muted small">Being together: +6 mood, Social drains slower. Go quiet for 3+ days and the romance cools.</p>
          </>
        ) : null}

        <div className="section-label">💬 Chat {chatsLeft ? `· ${chatsLeft} exchanges left today` : '· back tomorrow'}</div>
        <div className="dating-log">
          {openMatch.log.slice(-8).map((l, i) => (
            <div key={i} className={'msg ' + (l.from === 'me' ? 'out' : l.from === 'them' ? 'in' : 'dating-sys')}>
              <div className="msg-text">{l.text}</div>
            </div>
          ))}
        </div>
        <div className="dating-choices">
          {chatChoices(save, open, city).map((c) => (
            <button
              key={c.style}
              className="btn btn-ghost dating-choice"
              disabled={!chatsLeft}
              onClick={() => {
                const r = chat(save, open, c.style as ChatStyle, city, today);
                toast(r.text, r.ok ? (r.outcome === 'meh' ? 'info' : 'good') : 'bad');
                commit();
              }}
            >
              <b>{c.label}</b>
              <span className="muted small">“{c.text}”</span>
            </button>
          ))}
        </div>

        <div className="section-label">{openMatch.kind === 'friends' ? '🤝 Hang out' : '🌹 Go on a date'} {openMatch.dateDay === today ? '· already seen them today' : ''}</div>
        <div className="dating-venues">
          {VENUES.map((v) => (
            <button
              key={v.id}
              className="btn btn-ghost btn-small"
              disabled={openMatch.dateDay === today || save.money < v.cost}
              onClick={() => {
                const r = goOnDate(save, open, v.id, city, today);
                toast(r.text, r.ok ? 'good' : 'bad');
                if (r.jealous) toast(r.jealous, 'bad');
                commit();
              }}
            >
              {v.emoji} {v.label} · {v.cost ? money(v.cost) : 'Free'}
            </button>
          ))}
        </div>

        <div className="section-label">💞 Make it official</div>
        {isPartner ? (
          confirmBreak ? (
            <div className="btn-row">
              <button className="btn btn-danger btn-small" onClick={() => (toast(breakUp(save, today).text, 'bad'), setConfirmBreak(false), commit())}>
                💔 Yes, break up
              </button>
              <button className="btn btn-ghost btn-small" onClick={() => setConfirmBreak(false)}>
                Keep them
              </button>
            </div>
          ) : (
            <button className="btn btn-ghost btn-small" onClick={() => setConfirmBreak(true)}>
              💔 Break up…
            </button>
          )
        ) : openMatch.kind === 'friends' ? (
          <button
            className="btn btn-primary btn-small"
            onClick={() => {
              const r = shootYourShot(save, open, today);
              toast(r.text, r.ok ? 'good' : 'info');
              commit();
            }}
          >
            💘 Shoot your shot (mates → dating, needs Mate friendship)
          </button>
        ) : (
          <>
            <button
              className="btn btn-primary btn-small"
              disabled={openMatch.askDay === today}
              onClick={() => {
                const r = askPartner(save, open, today);
                toast(r.text, r.ok ? 'good' : 'info');
                commit();
              }}
            >
              💞 Ask {openMatch.name.split(' ')[0]} to be your partner
            </button>
            {!check.ok ? <p className="muted small">Not yet: {check.reasons.join(' ')}</p> : <p className="muted small">All signs point to yes. Go on.</p>}
          </>
        )}
        {!isPartner ? (
          <button
            className="btn btn-ghost btn-small dating-unmatch"
            onClick={() => {
              toast(unmatch(save, open).text, 'info');
              setOpen(null);
              commit();
            }}
          >
            Unmatch
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="app-pad dating" data-testid="dating">
      <div className="dating-head">
        <b className="dating-logo">⚡ {APP_NAME}</b>
        <span className="muted small">{partner ? `💞 With ${partner.name.split(' ')[0]}` : d.mode === 'dating' ? 'Locals, looking for love' : 'Locals, looking for mates'}</span>
      </div>
      <div className="btn-row dating-modes" role="tablist" aria-label="Looking for">
        {(['dating', 'friends'] as DatingMode[]).map((mode) => (
          <button
            key={mode}
            role="tab"
            aria-selected={d.mode === mode}
            className={'btn btn-small ' + (d.mode === mode ? 'btn-primary' : 'btn-ghost')}
            onClick={() => (setMode(save, mode), commit())}
          >
            {mode === 'dating' ? '💘 Dating' : '🤝 Friends'}
          </button>
        ))}
        <button className={'btn btn-small ' + (tab === 'matches' ? 'btn-primary' : 'btn-ghost')} onClick={() => setTab(tab === 'matches' ? 'deck' : 'matches')}>
          {tab === 'matches' ? '🃏 Deck' : `💬 Matches (${matches.length})`}
        </button>
      </div>

      {tab === 'matches' ? (
        matches.length ? (
          <ul className="wishes">
            {matches.map(([key, m]) => {
              const p = profileFor(save, m.name, city);
              return (
                <li key={key}>
                  {p ? <img className="face" src={avatarUrl(p.avatar, 42)} width={42} height={42} alt="" style={{ background: p.colour }} /> : <span className="wish-emoji">🙂</span>}
                  <span className="wish-main">
                    <b>{m.name}</b>
                    <span className="muted small">
                      {STAGE_LABEL[m.stage]} · 🤝 {levelOf(friendshipPts(save, m.name)).name}
                      {m.kind === 'dating' ? ` · 💘 ${Math.round(m.romance)}` : ''}
                    </span>
                    <span className="rel-track">
                      <span className="rel-fill dating-fill" style={{ width: `${m.kind === 'dating' ? m.romance : Math.min(100, friendshipPts(save, m.name))}%` }} />
                    </span>
                  </span>
                  <button className="btn btn-ghost btn-small" onClick={() => setOpen(key)}>
                    Open
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted center">No matches yet. Swipe right on someone lovely.</p>
        )
      ) : card ? (
        <>
          <div className="dating-card" data-testid="dating-card">
            <img className="dating-photo" src={avatarUrl(card.avatar, 160)} width={160} height={160} alt="" style={{ background: card.colour }} />
            <b className="big-title">
              {card.name}, {card.age}
            </b>
            <span className="muted small">
              📍 {card.distance} miles away in {city.shortName} · {card.lookingFor}
            </span>
            <p>{card.bio}</p>
            <div className="dating-tags">
              {card.interests.map((i) => (
                <span key={i} className="dating-tag">
                  {i}
                </span>
              ))}
            </div>
            <div className="dating-prompt">
              <span className="muted small">{card.promptQ}</span>
              <b>“{card.promptA}”</b>
            </div>
            {card.friendship > 0 ? (
              <span className="muted small">
                🤝 You already know them: {card.friendshipLevel} ({card.friendship} pts) — that helps.
              </span>
            ) : null}
          </div>
          <div className="dating-swipe">
            <button className="btn btn-ghost dating-pass" onClick={() => doSwipe('pass')} aria-label={`Pass on ${card.name}`}>
              ✕ Pass
            </button>
            <button className="btn btn-ghost" disabled={!superLikeLeft(save, today)} onClick={() => doSwipe('super')} aria-label={`Super-like ${card.name}`}>
              ⭐ {superLikeLeft(save, today) ? 'Super' : 'Super used'}
            </button>
            <button className="btn btn-primary dating-like" onClick={() => doSwipe('like')} aria-label={`Like ${card.name}`}>
              ♥ Like
            </button>
          </div>
          <p className="muted small center">
            {deck.length} {deck.length === 1 ? 'person' : 'people'} nearby · Charm and existing friendship improve your match odds.
          </p>
        </>
      ) : (
        <div className="big-card">
          <div className="big-emoji">🃏</div>
          <b>Out of {d.mode === 'dating' ? 'singles' : 'potential mates'} in {city.shortName}</b>
          <p className="muted">You've seen everyone. Travel to another city for a fresh deck, or bring back the people you passed on.</p>
          <button
            className="btn btn-primary btn-small"
            onClick={() => {
              const n = reshufflePasses(save);
              toast(n ? `♻️ ${n} passed profile${n === 1 ? '' : 's'} back in the deck.` : 'No passes to bring back.', 'info');
              commit();
            }}
          >
            ♻️ Bring back passes
          </button>
        </div>
      )}
    </div>
  );
}

function Meter({ label, value, text, heart }: { label: string; value: number; text: string; heart?: boolean }) {
  return (
    <span className="wish-main dating-meter">
      <span className="rel-row">
        <span>{label}</span>
        <span className="muted small">{text}</span>
      </span>
      <span className="rel-track">
        <span className={'rel-fill' + (heart ? ' dating-fill' : '')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </span>
    </span>
  );
}
