import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BTL_DEPOSIT, BTL_RENT, CROP_BY_ID, PLOT_RENT, STATUS_ITEMS, buyStatus, cropLeft } from '../game/owning';
import { EMERGENCY_CREDIT, UC_SEARCHES, UC_WORK_ALLOWANCE, meterDaily, ucAward } from '../game/events';
import type { Engine, Snapshot } from '../game/engine';
import { GRAPHICS_QUALITIES, type GraphicsQuality } from '../game/lighting';
import { JOB_SKILL, LEVEL_PAY, SKILL_LABEL, careerPerk, goalsFor, completeGoal, jobTitle, levelPay, money, nextLevelXp, shiftAvailability, weeklyBills, writeSave, type GameEvent } from '../game/economy';
import { castVote, rhythmFor, dailyTasksFor, ladderTier, leaderboard, mayorPoll, standForMayor, storyForWeek, streakMult, taskProgress, weekKeyOf } from '../game/retention';
import { CAMPAIGN_ACTIONS, MAYOR_POLICIES, activePolicy, campaignBlock, campaignBoostFor, campaignTarget, doCampaign, platformOf, setPlatform } from '../game/mayor';
import { analyticsEnabled, analyticsOptedOut, setAnalyticsOptOut } from '../game/analytics';
import { checkReminders, notifyOptedIn, notifySupported, pwa, setNotifyOptIn } from '../game/pwa';
import { NEEDS, moodPayMult } from '../game/needs';
import { CONTACTS, contactAuthor, personasFor, systemAuthor } from '../game/npcs';
import type { Author, Post, SocialSnapshot } from '../game/social';
import { DOW_LONG, RENT_HOUR, fmtDuration, london, msUntilRent } from '../game/time';
import type { SaveState } from '../game/types';
import { audioSettings, sfx } from '../game/audio';
import { MAX_DM, MAX_POST } from '../net/filter';
import { avatarUrl } from './avatarUrl';
import { LifeCard } from './LifeCard';
import { RoomView } from './RoomView';
import { IdentityEditor } from './Identity';
import { AccountPanel } from './Account';
import { levelOf, wishesFor } from '../game/people';
import { Topups } from './Monetisation';
import { Dating } from './Dating';
import { LegalLinks } from './Legal';
import { cityById } from '../game/cities';
import { FUNDS, buyFund, fundChange, fundPrice, portfolioValue, sellFund } from '../game/investments';
import { BUSINESSES, BUSINESS_BY_TYPE, FURNITURE, MAX_BUSINESSES, PRICE_TIERS, businessBuyPrice, businessForecast, businessRent, businessValue, buyBusiness, buyFurniture, restoreDecor, sellFurniture, snapshotDecor, empireLadderCopy, fireStaff, hireStaff, rebrandBusiness, sellBusiness, setPriceTier, showcaseScore, showcaseTitle, staffNames, staffWage, tier3Of } from '../game/tier3';
import { CarShop } from './CarShop';
import { currentHome, homeDirection, homeDistance, otherCityHomes } from '../game/homeNav';
import { firstFit, resolveLayout } from '../game/room';
import { redeemTestCredit } from '../game/testCredit';
import { wantsFears, type WantFear } from '../game/wants';
import { venueOf } from '../game/city';

export type PhoneApp = 'home' | 'today' | 'natter' | 'messages' | 'new' | 'work' | 'bank' | 'goals' | 'me' | 'settings' | 'shop' | 'stuff' | 'empire' | 'dating' | 'forbes' | `thread:${string}`;

const ago = (ts: number) => {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 45) return 'now';
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
};
const REPLYABLE_SYS = new Set(['sys:mum', 'sys:dave']);
const readOnly = (a: Author) => a.kind === 'system' && !REPLYABLE_SYS.has(a.id);
const bioOf = (a: Author, city = cityById('peckwell')) => personasFor(city).find((p) => p.name === a.name)?.bio ?? Object.values(CONTACTS).find((c) => c.name === a.name)?.bio ?? (a.kind === 'player' ? `A real person, somewhere in ${city.shortName}.` : a.kind === 'system' ? 'Automated. Does not do replies.' : '');

export function Face({ a, size = 36 }: { a: Author; size?: number }) {
  if (a.avatar) return <img className="face" src={avatarUrl(a.avatar, size)} width={size} height={size} alt="" style={{ background: a.colour ?? '#2b3550' }} />;
  return (
    <span className="face face-initial" style={{ width: size, height: size, background: a.colour ?? '#636e72', fontSize: size * 0.45 }} aria-hidden>
      {a.name[0]}
    </span>
  );
}

export function Phone({
  engine,
  snap,
  app,
  setApp,
  onClose,
  onEvents,
  toast,
  onQuit,
  onReset,
}: {
  engine: Engine;
  snap: Snapshot;
  app: PhoneApp;
  setApp: (a: PhoneApp) => void;
  onClose: () => void;
  onEvents: (ev: GameEvent[]) => void;
  toast: (t: string, tone?: 'good' | 'bad' | 'info') => void;
  onQuit: () => void;
  onReset: () => void;
}) {
  const social = useSyncExternalStore(engine.social.subscribe, engine.social.getSnapshot);
  const t = london(snap.now);
  const back = () => setApp(app.startsWith('thread:') ? 'messages' : app === 'new' ? 'messages' : 'home');
  const title: Record<string, string> = { today: 'Today', natter: 'Natter', messages: 'Messages', new: 'New message', work: 'Work', bank: 'Bank', goals: 'Goals', me: 'Me', settings: 'Settings', shop: 'Amazin’', stuff: 'My Stuff', empire: 'Empire', dating: 'Spark', forbes: '🏆 Forbes' };
  const peer = app.startsWith('thread:') ? social.authors[app.slice(7)] ?? engine.social.author(app.slice(7)) : null;

  return (
    <div className="phone-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="phone" role="dialog" aria-modal="true" aria-label="Your phone">
        <div className="phone-status">
          <span>{t.label.slice(4)}</span>
          <span className="phone-island" />
          <span>4G ▂▄▆ 3%</span>
        </div>
        {app !== 'home' ? (
          <div className="phone-appbar">
            <button className="icon-btn" onClick={back} aria-label="Back">
              ‹
            </button>
            {peer ? (
              <ThreadHead peer={peer} engine={engine} toast={toast} onGone={() => setApp('messages')} />
            ) : (
              <h2>{app === 'natter' ? <span className="natter-logo">natter</span> : title[app]}</h2>
            )}
            <button className="icon-btn" onClick={onClose} aria-label="Close phone">
              ✕
            </button>
          </div>
        ) : null}
        <div className={'phone-screen app-' + app.split(':')[0]}>
          {app === 'home' ? (
            <Home engine={engine} snap={snap} social={social} setApp={setApp} onClose={onClose} />
          ) : app === 'today' ? (
            <Today engine={engine} snap={snap} toast={toast} onClose={onClose} />
          ) : app === 'natter' ? (
            <Natter engine={engine} social={social} onEvents={onEvents} toast={toast} openDM={(id) => setApp(`thread:${id}`)} />
          ) : app === 'messages' ? (
            <Threads social={social} setApp={setApp} />
          ) : app === 'new' ? (
            <NewMessage engine={engine} setApp={setApp} />
          ) : peer ? (
            <Thread engine={engine} social={social} peer={peer} onEvents={onEvents} toast={toast} />
          ) : app === 'work' ? (
            <Work engine={engine} save={engine.save} toast={toast} onClose={onClose} />
          ) : app === 'bank' ? (
            <Bank save={engine.save} snap={snap} />
          ) : app === 'goals' ? (
            <Goals snap={snap} save={engine.save} />
          ) : app === 'me' ? (
            <Me engine={engine} save={engine.save} snap={snap} toast={toast} />
          ) : app === 'shop' ? (
            <Shop engine={engine} onEvents={onEvents} toast={toast} />
          ) : app === 'stuff' ? (
            <Stuff engine={engine} onEvents={onEvents} toast={toast} onClose={onClose} />
          ) : app === 'empire' ? (
            <Empire engine={engine} onEvents={onEvents} toast={toast} />
          ) : app === 'dating' ? (
            <Dating engine={engine} toast={toast} onEvents={onEvents} />
          ) : app === 'forbes' ? (
            <Forbes engine={engine} snap={snap} />
          ) : app === 'settings' ? (
            <Settings engine={engine} social={social} onQuit={onQuit} onReset={onReset} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ home screen
function Home({ engine, snap, social, setApp, onClose }: { engine: Engine; snap: Snapshot; social: SocialSnapshot; setApp: (a: PhoneApp) => void; onClose: () => void }) {
  const t = london(snap.now);
  const city = engine.city;
  const goals = goalsFor(city);
  const goalsLeft = goals.filter((g) => !snap.goals[g.id]).length;
  const dailyLeft = dailyTasksFor(t.dateKey, city).filter((x) => !engine.save.retention.daily.done.includes(x.id)).length;
  const apps: { id: PhoneApp; icon: string; label: string; badge?: number; bg: string }[] = [
    { id: 'today', icon: '📅', label: 'Today', badge: dailyLeft || undefined, bg: 'linear-gradient(135deg,#f7971e,#ffd200)' },
    { id: 'natter', icon: '💬', label: 'Natter', badge: social.feedUnread, bg: 'linear-gradient(135deg,#ff7a59,#ff3d6e)' },
    { id: 'messages', icon: '✉️', label: 'Messages', badge: social.dmUnread, bg: 'linear-gradient(135deg,#3ddc84,#11998e)' },
    { id: 'work', icon: '💼', label: 'Work', bg: 'linear-gradient(135deg,#5b8cff,#3a56d4)' },
    { id: 'bank', icon: '🏦', label: 'Bank', bg: 'linear-gradient(135deg,#2c3e50,#4ca1af)' },
    { id: 'goals', icon: '🎯', label: 'Goals', badge: goalsLeft ? undefined : 0, bg: 'linear-gradient(135deg,#ffd23f,#ff9f1c)' },
    { id: 'me', icon: '🙂', label: 'Me', bg: 'linear-gradient(135deg,#a18cd1,#7b5cc4)' },
    { id: 'shop', icon: '📦', label: 'Amazin’', bg: 'linear-gradient(135deg,#232f3e,#ff9900)' },
    { id: 'stuff', icon: '🏡', label: 'My Stuff', bg: 'linear-gradient(135deg,#56ab2f,#a8e063)' },
    { id: 'empire', icon: '🏪', label: 'Empire', badge: engine.save.tier3?.businesses.length || undefined, bg: 'linear-gradient(135deg,#f7971e,#ff416c)' },
    { id: 'dating', icon: '⚡', label: 'Spark', badge: Object.keys(engine.save.dating?.matches ?? {}).length || undefined, bg: 'linear-gradient(135deg,#ff416c,#ff4b2b)' },
    { id: 'forbes', icon: '🏆', label: 'Forbes', bg: 'linear-gradient(135deg,#111,#b8901a)' },
    { id: 'settings', icon: '⚙️', label: 'Settings', bg: 'linear-gradient(135deg,#636e72,#2d3436)' },
  ];
  return (
    <div className="phone-home">
      <div className="lock-clock">
        <div className="lock-time">{t.label.slice(4)}</div>
        <div className="lock-date">
          {DOW_LONG[t.dayIdx]} · {snap.raining ? '🌧️ Raining (obviously)' : t.hh >= 20 || t.hh < 6 ? '🌙 Clear-ish' : '⛅ Grey but dry'}
        </div>
      </div>
      <div className="app-grid">
        {apps.map((a) => (
          <button key={a.id} className="app-icon" onClick={() => setApp(a.id)} aria-label={a.label + (a.badge ? ` (${a.badge} new)` : '')}>
            <span className="app-tile" style={{ background: a.bg }}>
              {a.icon}
              {a.badge ? <span className="badge">{a.badge > 9 ? '9+' : a.badge}</span> : null}
            </span>
            <span className="app-label">{a.label}</span>
          </button>
        ))}
      </div>
      <div className="widgets">
        <button className="widget widget-wide" onClick={() => setApp('today')}>
          <span className="muted small">🎯 Daily 3 · {storyForWeek(weekKeyOf(t.dateKey), city).emoji} {storyForWeek(weekKeyOf(t.dateKey), city).title}</span>
          <b>{dailyLeft ? `${3 - dailyLeft}/3 done — ${dailyLeft} to go` : 'All three done. Legend.'}</b>
        </button>
        <button className="widget widget-wide" onClick={() => { onClose(); engine.goHome(); }}>
          <span className="muted small">🏠 {currentHome(engine.save).label}</span>
          <b>Go home →</b>
        </button>
        <button className="widget widget-wide" onClick={() => setApp('forbes')}>
          <span className="muted small">🏆 Forbes leaderboard · net worth</span>
          <b>See where you rank →</b>
        </button>
        <button className="widget" onClick={() => setApp('bank')}>
          <span className="muted small">Rent day</span>
          <b>{snap.home === 'sofa' ? `Free (${city.homes.sofa.landlord})` : `in ${fmtDuration(msUntilRent(snap.now))}`}</b>
        </button>
        <button className="widget" onClick={() => setApp('goals')}>
          <span className="muted small">Next goal</span>
          <b>{goals.find((g) => !snap.goals[g.id])?.label ?? 'All done. Legend.'}</b>
        </button>
      </div>
      <button className="btn btn-ghost phone-pocket" onClick={onClose}>
        Put phone away
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ find my home
export function HomeCard({ engine, toast, onClose }: { engine: Engine; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onClose: () => void }) {
  const save = engine.save;
  const home = currentHome(save);
  const others = otherCityHomes(save);
  const dist = Math.round(homeDistance(engine.playerPos, home));
  const insideHome = engine.inside?.id === home.building.id;
  return (
    <div className="stats home-card">
      <div className="uc-head">🏠 {home.label}</div>
      <Row k="Home" v={`${home.homeName} · ${home.city.shortName} · ${home.status}`} />
      <Row k="Where" v={insideHome ? 'You are home. Kettle on.' : dist < 2 ? 'Right here — at your door' : `${dist} tiles ${homeDirection(engine.playerPos, home)} · follow the 🏠 marker`} />
      {others.map((h) => (
        <Row key={h.city.id} k={`Also in ${h.city.shortName}`} v={`${h.label} (${h.status.toLowerCase()}) — travel there, then Go home`} />
      ))}
      <div className="btn-row">
        <button
          type="button" className="btn btn-primary"
          disabled={insideHome}
          onClick={() => { onClose(); if (!engine.goHome()) toast('Finish your delivery shift first, then head home.', 'bad'); else toast(`🏠 Walking home to ${home.buildingName}…`, 'info'); }}
        >{insideHome ? '🏠 You’re home' : '🏠 Go home'}</button>
        <button
          type="button" className="btn btn-ghost"
          onClick={() => { onClose(); engine.focusHome(); toast(`🏠 ${home.label} — there it is.`, 'info'); }}
        >🗺️ Show on map</button>
      </div>
    </div>
  );
}


// ------------------------------------------------------------------ Forbes leaderboard
function Forbes({ engine, snap }: { engine: Engine; snap: Snapshot }) {
  const save = engine.save;
  const city = cityById(save.city);
  const weekKey = weekKeyOf(london(snap.now).dateKey);
  const tier = ladderTier(save, city);
  const board = leaderboard(save, engine.ladderPlayers(), weekKey, city);
  const myRank = board.findIndex((e) => e.kind === 'you') + 1;
  return (
    <div className="app-pad" data-testid="forbes">
      <div className="section-label">🏆 Forbes leaderboard · {city.shortName}</div>
      <p className="muted small">Ranked by net worth — cash, home, businesses, car and investments. You are <b>#{myRank}</b> ({tier.emoji} {tier.name}, {money(tier.worth)}).</p>
      <ol className="board">
        {board.slice(0, 25).map((e, i) => (
          <li key={e.kind + e.name} className={e.kind === 'you' ? 'you' : ''}>
            <span className="board-rank">{i + 1}</span>
            <span className="board-name"><b>{e.name}</b> <span className="muted small">{e.tier}{e.kind === 'player' ? ' · real player' : e.kind === 'npc' ? ' · local' : ' · you'}</span></span>
            <b>{money(e.worth)}</b>
          </li>
        ))}
      </ol>
      {tier.next ? <p className="muted small">Next tier: {tier.next.emoji} {tier.next.name} at {money(tier.next.at)} ({money(tier.next.at - tier.worth)} to go).</p> : <p className="muted small">Top of the ladder. 👑</p>}
    </div>
  );
}

// ------------------------------------------------------------------ Today (Tier 2 retention)
function Today({ engine, snap, toast, onClose }: { engine: Engine; snap: Snapshot; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onClose: () => void }) {
  const save = engine.save;
  const [, force] = useState(0);
  const t = london(snap.now);
  const city = cityById(save.city);
  const weekKey = weekKeyOf(t.dateKey);
  const story = storyForWeek(weekKey, city);
  const tasks = dailyTasksFor(t.dateKey, city);
  const mult = streakMult(save);
  const mayor = save.retention.mayor;
  const poll = mayorPoll(save, weekKey, city);
  const inForce = activePolicy(save, city.id, t.dateKey);
  const campTarget = campaignTarget(save);
  const pollTotal = Math.max(1, poll.reduce((a, c) => a + c.votes, 0));
  const tier = ladderTier(save, city);
  const board = leaderboard(save, engine.ladderPlayers(), weekKey, city);
  const myRank = board.findIndex((e) => e.kind === 'you') + 1;
  const act = (fn: () => void) => {
    fn();
    writeSave(save);
    engine.touch();
    force((n) => n + 1);
  };
  const rhythmState = (dayIdx: number): string => {
    if (dayIdx === 0) return save.home === 'sofa' && !Object.values(save.cityLife).some((l) => l.home !== 'sofa') ? `Free (${city.homes.sofa.landlord})` : t.dayIdx === 0 ? 'Today!' : `in ${fmtDuration(msUntilRent(snap.now))}`;
    if (dayIdx === 1) return t.dayIdx === 1 ? 'Tonight!' : 'Tuesday';
    if (dayIdx === 4) return save.retention.week.payday ? '✓ Paid' : t.dayIdx >= 4 ? 'Lands when you check in' : 'Friday';
    if (dayIdx === 5) return save.flags.showDay && weekKeyOf(String(save.flags.showDay)) === weekKey ? '✓ Entered' : t.dayIdx === 5 ? 'Today, allotments' : 'Saturday';
    return save.flags.roastDay && weekKeyOf(String(save.flags.roastDay)) === weekKey ? '✓ Roasted' : t.dayIdx === 6 ? 'Today!' : 'Sunday';
  };
  return (
    <div className="app-pad" data-testid="today">
      <HomeCard engine={engine} toast={toast} onClose={onClose} />
      {(() => {
        const wf = wantsFears(save);
        const go = (w: WantFear) => {
          if (w.go === 'none') return;
          onClose();
          if (w.go === 'home') { engine.goHome(); return; }
          const kinds: Record<string, string[]> = {
            food: ['cafe', 'takeaway', 'chippy', 'kebab', 'cornershop', 'market'],
            work: ['jobcentre'], social: ['pub'], wash: ['gym'], warm: ['cafe', 'library', 'pub'],
          };
          const targets = city.buildings.filter((b) => (kinds[w.go] ?? []).includes(venueOf(b)));
          targets.sort((a, b) => Math.hypot(a.x - save.pos.x, a.y - save.pos.y) - Math.hypot(b.x - save.pos.x, b.y - save.pos.y));
          if (targets[0] && engine.walkToBuilding(targets[0].id)) toast(`${w.emoji} Heading to ${targets[0].name.split(' · ')[0]}…`, 'info');
          else toast('Could not find a route there right now.', 'bad');
        };
        return (
          <div className="stats" data-testid="wants-fears">
            <div className="stat-row"><span className="muted"><b>{wf.want.emoji} {wf.want.label}</b><br /><span className="small">{wf.want.hint}</span></span>
              {wf.want.go !== 'none' ? <button className="btn btn-primary btn-small" onClick={() => go(wf.want)}>Go →</button> : null}</div>
            <div className="stat-row"><span className="muted"><b>{wf.fear.emoji} {wf.fear.label}</b><br /><span className="small">{wf.fear.hint}</span></span>
              {wf.fear.go !== 'none' && wf.fear.go !== wf.want.go ? <button className="btn btn-ghost btn-small" onClick={() => go(wf.fear)}>Sort it →</button> : null}</div>
            <div className="stat-row"><span className="muted small">Lowest need: <b>{wf.lowest.emoji} {wf.lowest.label} {Math.round(wf.lowest.value)}/100</b></span></div>
          </div>
        );
      })()}
      <div className="section-label">🎯 Daily hustles (3) · resets midnight{mult > 1 ? ` · 🔥 streak x${mult.toFixed(1)} rewards` : ''}</div>
      <ul className="wishes">
        {tasks.map((task) => {
          const done = save.retention.daily.done.includes(task.id);
          const prog = Math.min(task.target, taskProgress(save, task));
          const reward = Math.round((task.reward + (story.bonusCat === task.cat ? story.bonus : 0)) * mult * 100) / 100;
          return (
            <li key={task.id} className={done ? 'done' : ''}>
              <span className="wish-emoji">{task.emoji}</span>
              <span className="wish-main">
                <b>{task.label}</b>
                <span className="muted small">{task.hint} Reward: {money(reward)}{story.bonusCat === task.cat ? ` (incl. ${story.emoji} week bonus)` : ''}</span>
                <span className="rel-track">
                  <span className="rel-fill" style={{ width: `${Math.round((done ? 1 : prog / task.target) * 100)}%` }} />
                </span>
              </span>
              <span className="wish-count">{done ? '✓' : task.money ? `${money(prog)}/${money(task.target)}` : `${prog}/${task.target}`}</span>
            </li>
          );
        })}
      </ul>
      <p className="muted small">{save.retention.daily.bonus ? '🎯 All-three bonus claimed. Same time tomorrow.' : `Finish all three for a ${money(Math.round(12 * mult * 100) / 100)} bonus.`}</p>

      <div className="section-label">{story.emoji} {story.title} · this week in {city.shortName}</div>
      <p className="muted small">{story.blurb}</p>
      {city.divergence ? <p className="muted small">{city.divergence.signature.emoji} <b>{city.divergence.signature.label}</b> — {city.divergence.signature.blurb}</p> : null}
      <ul className="goals">
        {rhythmFor(city).map((r) => (
          <li key={r.dayIdx} className={t.dayIdx === r.dayIdx ? 'today-row' : ''}>
            <span className="tick">{r.emoji}</span>
            <span className="rhythm-main">
              <b>{DOW_LONG[r.dayIdx]} · {r.label}</b>
              <span className="muted small">{r.hint}</span>
            </span>
            <span className="wish-count">{rhythmState(r.dayIdx)}</span>
          </li>
        ))}
      </ul>

      <div className="section-label">🗳️ Mayor of {city.shortName} · weekly vote, result Monday</div>
      {mayor.lastWinner ? <p className="muted small">Current mayor: <b>{mayor.lastWinner}</b>{mayor.lastWinner === save.name ? ' (you! 🎖️)' : ''}</p> : null}
      {inForce ? <p className="muted small">📜 In force this week in {city.shortName}: <b>{inForce.policy.emoji} {inForce.policy.label}</b> ({inForce.mayor}) — {inForce.policy.effect}</p> : null}
      <p className="muted small">Every candidate stands on a policy. The winner’s policy is real for the following week: prices, bills, fares and event cards all move.</p>
      <ul className="wishes">
        {poll.map((c) => (
          <li key={c.id} className={mayor.vote === c.id ? 'done' : ''}>
            <span className="wish-emoji">{c.you ? '🪧' : '🎩'}</span>
            <span className="wish-main">
              <b>{c.name}{c.you ? ' (you)' : ''}</b>
              <span className="muted small">{c.policy.emoji} <b>{c.policy.label}</b> — {c.policy.pledge}</span>
              <span className="muted small">{c.bio}</span>
              <span className="rel-track">
                <span className="rel-fill" style={{ width: `${Math.round((c.votes / pollTotal) * 100)}%` }} />
              </span>
            </span>
            <span className="mayor-side">
              <span className="wish-count">{Math.round((c.votes / pollTotal) * 100)}%</span>
              <button className="btn btn-ghost btn-small" disabled={mayor.vote === c.id} onClick={() => act(() => { castVote(save, c.id); toast(`🗳️ Vote cast for ${c.name}`, 'good'); })}>
                {mayor.vote === c.id ? 'Voted ✓' : 'Vote'}
              </button>
            </span>
          </li>
        ))}
      </ul>
      <button className="btn btn-ghost" onClick={() => act(() => { standForMayor(save, !mayor.standing); toast(mayor.standing ? '🪧 You’re standing for Mayor! Mates = votes.' : 'Stood down. The sash dream dies.', 'info'); })}>
        {mayor.standing ? 'Withdraw candidacy' : '🪧 Stand for Mayor yourself'}
      </button>
      {mayor.standing ? (
        <>
          <div className="section-label">📜 Your platform (in force next week if you win)</div>
          <ul className="wishes">
            {MAYOR_POLICIES.map((pol) => (
              <li key={pol.id} className={platformOf(save).id === pol.id ? 'done' : ''}>
                <span className="wish-emoji">{pol.emoji}</span>
                <span className="wish-main">
                  <b>{pol.label}</b>
                  <span className="muted small">{pol.effect}</span>
                </span>
                <button className="btn btn-ghost btn-small" disabled={platformOf(save).id === pol.id} onClick={() => act(() => { setPlatform(save, pol.id); toast(`📜 Platform: ${pol.label}`, 'good'); })}>
                  {platformOf(save).id === pol.id ? 'Standing on it ✓' : 'Pick'}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="section-label">🪧 Campaign{campTarget ? ` for ${campTarget === 'you' ? 'yourself' : campTarget} · +${campaignBoostFor(save, campTarget)} votes banked` : ''}</div>
      {campTarget ? (
        <ul className="wishes">
          {CAMPAIGN_ACTIONS.map((a) => {
            const why = campaignBlock(save, a.id, t.dateKey);
            return (
              <li key={a.id} className={why ? '' : ''}>
                <span className="wish-emoji">{a.emoji}</span>
                <span className="wish-main">
                  <b>{a.label}</b>
                  <span className="muted small">{why ?? `${a.note} +${a.votes}${a.charmScaled ? '+Charm' : ''} votes, ${a.perDay}×/day.`}</span>
                </span>
                <button className="btn btn-ghost btn-small" disabled={!!why} onClick={() => act(() => toast(doCampaign(save, a.id, t.dateKey), 'good'))}>
                  {a.cost ? `Do it · ${money(a.cost)}` : 'Do it · Free'}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">Stand yourself or vote for someone, then campaign for them: leaflets, hustings, posters and door-knocking all bank real votes.</p>
      )}
      <p className="muted small">Winner gets the sash{mayor.standing ? ' and a £50 allowance if it’s you' : ''}, and their policy runs {city.shortName} for a week. Your support grows with mates, streak and campaigning.</p>

      <div className="section-label">{tier.emoji} 🏆 Forbes leaderboard · {city.shortName} · you’re #{myRank}</div>
      <div className="stats">
        <Row k="Your tier" v={`${tier.emoji} ${tier.name} · net worth ${money(tier.worth)}`} />
        {tier.next ? <Row k="Next tier" v={`${tier.next.emoji} ${tier.next.name} at ${money(tier.next.at)} (${money(tier.next.at - tier.worth)} to go)`} /> : <Row k="Next tier" v="Top of the ladder. 👑" />}
      </div>
      <ol className="board">
        {board.slice(0, 10).map((e, i) => (
          <li key={e.kind + e.name} className={e.kind === 'you' ? 'you' : ''}>
            <span className="board-rank">{i + 1}</span>
            <span className="board-name">
              <b>{e.name}</b> <span className="muted small">{e.tier}{e.kind === 'player' ? ' · real player' : e.kind === 'npc' ? ' · local' : ' · you'}</span>
            </span>
            <b>{money(e.worth)}</b>
          </li>
        ))}
        {myRank > 10 ? (
          <li className="you">
            <span className="board-rank">{myRank}</span>
            <span className="board-name"><b>{save.name}</b> <span className="muted small">{tier.name} · you</span></span>
            <b>{money(tier.worth)}</b>
          </li>
        ) : null}
      </ol>
      <label className="toggle-row">
        <span>
          <b>Appear on other players’ ladders</b>
          <span className="muted small">Shares your net worth + tier with players online. Off = invisible, still ranked locally.</span>
        </span>
        <input type="checkbox" checked={save.retention.ladderOptIn} onChange={(e) => act(() => (save.retention.ladderOptIn = e.target.checked))} />
      </label>
    </div>
  );
}

// ------------------------------------------------------------------ Natter (the feed)
function Natter({ engine, social, onEvents, toast, openDM }: { engine: Engine; social: SocialSnapshot; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; openDM: (id: string) => void }) {
  const [text, setText] = useState('');
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [limit, setLimit] = useState(25);
  useEffect(() => {
    engine.social.markFeedSeen();
  }, [engine, social.posts.length]);
  const tops = useMemo(() => social.posts.filter((p) => !p.replyTo), [social.posts]);
  const replies = useMemo(() => {
    const m = new Map<string, Post[]>();
    for (const p of social.posts) if (p.replyTo) m.set(p.replyTo, [p, ...(m.get(p.replyTo) ?? [])]);
    return m;
  }, [social.posts]);
  const send = (raw: string, parent?: string) => {
    const err = engine.social.post(raw, parent);
    if (err) {
      toast(err, 'bad');
      return false;
    }
    const s = engine.save;
    s.stats.posts++;
    if (!parent) engine.say(raw);
    const out: GameEvent[] = [];
    completeGoal(s, 'chat', out);
    onEvents(out);
    return true;
  };
  const placeholder = useMemo(() => engine.city.strings.feedPlaceholders[Math.floor(Math.random() * engine.city.strings.feedPlaceholders.length)], [engine.city]);
  return (
    <div className="natter" onClick={() => menu && setMenu(null)}>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          const raw = composerRef.current?.value ?? text;
          if (send(raw)) {
            if (composerRef.current) composerRef.current.value = '';
            setText('');
          }
        }}
      >
        <Face a={social.me} size={36} />
        <div className="composer-main">
          {/* uncontrolled on purpose: see the IME note above — the field owns its text */}
          <textarea ref={composerRef} defaultValue="" onInput={(e) => setText(e.currentTarget.value)} placeholder={placeholder} rows={2} maxLength={MAX_POST} aria-label="New post" enterKeyHint="send" onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              const raw = e.currentTarget.value;
              if (send(raw)) {
                e.currentTarget.value = '';
                setText('');
              }
            }
          }} />
          <div className="composer-foot">
            <span className={'muted small' + (text.length > MAX_POST - 15 ? ' warn' : '')}>{MAX_POST - text.length}</span>
            <button className="btn btn-primary btn-small" disabled={!text.trim()}>
              Post
            </button>
          </div>
        </div>
      </form>
      <ul className="feed">
        {tops.slice(0, limit).map((p) => {
          const a = social.authors[p.authorId] ?? engine.social.author(p.authorId);
          const rs = replies.get(p.id) ?? [];
          return (
            <li key={p.id} className={'post' + (a.kind === 'me' ? ' mine' : '')}>
              <PostBody p={p} a={a} engine={engine} menuOpen={menu === p.id} setMenu={setMenu} openDM={openDM} toast={toast} onReply={() => setReplyTo(replyTo === p.id ? null : p.id)} replies={rs.length} />
              {rs.length ? (
                <ul className="replies">
                  {rs.slice(-4).map((r) => {
                    const ra = social.authors[r.authorId] ?? engine.social.author(r.authorId);
                    return (
                      <li key={r.id} className="post reply">
                        <PostBody p={r} a={ra} engine={engine} menuOpen={menu === r.id} setMenu={setMenu} openDM={openDM} toast={toast} small />
                      </li>
                    );
                  })}
                  {rs.length > 4 ? <li className="muted small more-replies">+{rs.length - 4} earlier replies</li> : null}
                </ul>
              ) : null}
              {replyTo === p.id ? <ReplyBox to={a.name} onSend={(t) => send(t, p.id) && (setReplyTo(null), true)} /> : null}
            </li>
          );
        })}
      </ul>
      {tops.length > limit ? (
        <button className="btn btn-ghost load-more" onClick={() => setLimit((l) => l + 25)}>
          Show older posts
        </button>
      ) : (
        <p className="muted small feed-end">That’s everything. Go outside. (It’s raining.)</p>
      )}
    </div>
  );
}

function PostBody({ p, a, engine, menuOpen, setMenu, openDM, toast, onReply, replies = 0, small }: { p: Post; a: Author; engine: Engine; menuOpen: boolean; setMenu: (id: string | null) => void; openDM: (id: string) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onReply?: () => void; replies?: number; small?: boolean }) {
  const canDM = a.kind === 'npc' || a.kind === 'player';
  const mine = a.kind === 'me';
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <div className="post-body">
      <button className="face-btn" onClick={() => canDM && openDM(a.id)} aria-label={canDM ? `Message ${a.name}` : a.name} disabled={!canDM}>
        <Face a={a} size={small ? 28 : 38} />
      </button>
      <div className="post-main">
        <div className="post-head">
          <b>{a.name}</b>
          {a.kind === 'player' ? <span className="tag-real">REAL</span> : null}
          <span className="muted">
            {a.handle} · {ago(p.ts)}
          </span>
          <button
            className="post-more"
            aria-label="More"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmDelete(false);
              setMenu(menuOpen ? null : p.id);
            }}
          >
            ⋯
          </button>
          {menuOpen ? (
            <div className="post-menu" onClick={(e) => e.stopPropagation()}>
              {mine ? (
                confirmDelete ? (
                  <>
                    <button
                      className="post-menu-danger"
                      onClick={() => {
                        setMenu(null);
                        setConfirmDelete(false);
                        if (engine.social.deletePost(p.id)) toast(p.replyTo ? 'Reply deleted.' : 'Post deleted. Gone from the feed.', 'info');
                      }}
                    >
                      🗑️ Tap again to delete{p.replyTo ? '' : replies ? ` (and ${replies} ${replies === 1 ? 'reply' : 'replies'})` : ''}
                    </button>
                    <button onClick={() => setConfirmDelete(false)}>Keep it</button>
                  </>
                ) : (
                  <button className="post-menu-danger" onClick={() => setConfirmDelete(true)}>
                    🗑️ Delete {p.replyTo ? 'reply' : 'post'}
                  </button>
                )
              ) : (
                <>
                  {canDM ? <button onClick={() => (setMenu(null), openDM(a.id))}>✉️ Message {a.name.split(' ')[0]}</button> : null}
                  <button
                    onClick={() => {
                      setMenu(null);
                      engine.social.mute(a.id);
                      toast(`Muted ${a.name}. Peace at last. (Unmute in Settings.)`, 'info');
                    }}
                  >
                    🔇 Mute {a.name.split(' ')[0]}
                  </button>
                  <button
                    onClick={() => {
                      setMenu(null);
                      engine.social.report('post', p.id);
                      toast(`Reported and hidden. Thanks for keeping ${engine.city.shortName} nice.`, 'info');
                    }}
                  >
                    🚩 Report post
                  </button>
                </>
              )}
            </div>
          ) : null}
        </div>
        <div className="post-text">{p.text}</div>
        <div className="post-actions">
          <button className={'like' + (p.liked ? ' on' : '')} onClick={() => engine.social.like(p.id)} aria-pressed={p.liked} aria-label="Like">
            {p.liked ? '♥' : '♡'} {p.likes || ''}
          </button>
          {onReply ? (
            <button onClick={onReply} aria-label="Reply">
              💬 {replies || ''}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReplyBox({ to, onSend }: { to: string; onSend: (t: string) => boolean | void }) {
  const [t, setT] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <form
      className="reply-box"
      onSubmit={(e) => {
        e.preventDefault();
        // uncontrolled field (IME-safe, as the composer): read the DOM value
        if (onSend(ref.current?.value ?? t)) {
          if (ref.current) ref.current.value = '';
          setT('');
        }
      }}
    >
      <input ref={ref} defaultValue="" onInput={(e) => setT(e.currentTarget.value)} placeholder={`Reply to ${to}…`} maxLength={MAX_POST} enterKeyHint="send" />
      <button className="btn btn-primary btn-small" disabled={!t.trim()}>
        Reply
      </button>
    </form>
  );
}

// ------------------------------------------------------------------ Messages
function Threads({ social, setApp }: { social: SocialSnapshot; setApp: (a: PhoneApp) => void }) {
  return (
    <div className="threads">
      <button className="btn btn-primary new-msg" onClick={() => setApp('new')}>
        ✏️ New message
      </button>
      {social.threads.length === 0 ? <p className="muted center">No messages. Nobody texts any more. They just send voice notes.</p> : null}
      <ul className="thread-list">
        {social.threads.map((th) => {
          const a = social.authors[th.peerId] ?? { id: th.peerId, name: 'Someone', handle: '', kind: 'player' as const };
          const last = th.msgs.at(-1);
          const typing = (th.typing ?? 0) > Date.now();
          return (
            <li key={th.peerId}>
              <button className={'thread-row' + (th.unread ? ' unread' : '')} onClick={() => setApp(`thread:${th.peerId}`)}>
                <Face a={a} size={42} />
                <span className="thread-main">
                  <span className="thread-top">
                    <b>{a.name}</b>
                    {a.kind === 'player' ? <span className="tag-real">REAL</span> : null}
                    <span className="muted small">{last ? ago(last.ts) : ''}</span>
                  </span>
                  <span className="thread-last">{typing ? <i>typing…</i> : last ? (last.from === social.me.id ? 'You: ' : '') + last.text : 'Say hello'}</span>
                </span>
                {th.unread ? <span className="badge static">{th.unread}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NewMessage({ engine, setApp }: { engine: Engine; setApp: (a: PhoneApp) => void }) {
  const online = engine.onlinePlayers();
  const people: Author[] = [
    ...online.map((p) => ({ id: p.pid, name: p.name, handle: '@' + p.name, kind: 'player' as const, avatar: p.avatar })),
    contactAuthor('mum'),
    engine.city.id === 'peckwell' ? contactAuthor('dave') : systemAuthor(engine.city.homes.sofa.landlord),
    ...personasFor(engine.city).map((p) => engine.brain.author(p)),
  ];
  const go = (a: Author) => {
    engine.social.openThread(a);
    setApp(`thread:${a.id}`);
  };
  return (
    <div className="threads">
      <div className="section-label">{online.length ? `In ${engine.city.shortName} right now` : 'No other players around. Open a second tab to test, or chat to the locals.'}</div>
      <ul className="thread-list">
        {people.map((a, i) => (
          <li key={a.id}>
            {i === online.length && online.length ? <div className="section-label">Locals</div> : null}
            <button className="thread-row" onClick={() => go(a)}>
              <Face a={a} size={40} />
              <span className="thread-main">
                <span className="thread-top">
                  <b>{a.name}</b>
                  {a.kind === 'player' ? <span className="tag-real">REAL</span> : null}
                </span>
                <span className="thread-last">{bioOf(a, engine.city)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ThreadHead({ peer, engine, toast, onGone }: { peer: Author; engine: Engine; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onGone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="thread-head">
      <Face a={peer} size={30} />
      <div className="thread-head-name">
        <b>{peer.name}</b>
        <span className="muted small">{peer.kind === 'player' ? 'Real player' : peer.kind === 'npc' ? 'Local' : bioOf(peer, engine.city).split('.')[0]}</span>
      </div>
      {peer.kind !== 'system' || REPLYABLE_SYS.has(peer.id) ? (
        <div className="thread-menu-wrap">
          <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Options">
            ⋯
          </button>
          {open ? (
            <div className="post-menu right">
              <button
                onClick={() => {
                  engine.social.mute(peer.id);
                  toast(`Muted ${peer.name}. (Unmute in Settings.)`, 'info');
                  onGone();
                }}
              >
                🔇 Mute
              </button>
              <button
                onClick={() => {
                  engine.social.report('person', peer.id);
                  engine.social.mute(peer.id);
                  toast(`Reported and muted ${peer.name}. Thanks.`, 'info');
                  onGone();
                }}
              >
                🚩 Report
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Thread({ engine, social, peer, onEvents, toast }: { engine: Engine; social: SocialSnapshot; peer: Author; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const th = social.threads.find((x) => x.peerId === peer.id);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const typing = (th?.typing ?? 0) > Date.now();
  useEffect(() => {
    engine.social.markThreadRead(peer.id);
  }, [engine, peer.id, th?.msgs.length]);
  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [th?.msgs.length, typing]);
  const send = () => {
    // uncontrolled field (IME-safe, as the composer): read the DOM value
    const err = engine.social.dm(peer.id, inputRef.current?.value ?? text);
    if (err) return toast(err, 'bad');
    if (inputRef.current) inputRef.current.value = '';
    setText('');
    const out: GameEvent[] = [];
    completeGoal(engine.save, 'dm', out);
    onEvents(out);
  };
  const ro = readOnly(peer);
  return (
    <div className="thread">
      <div className="msgs">
        {peer.kind === 'player' ? <div className="sys-note">Messages to real players go via the game’s relay and aren’t end-to-end encrypted. Be nice. Mute or report from ⋯.</div> : null}
        {!th || th.msgs.length === 0 ? <div className="sys-note">This is the start of your chat with {peer.name}. {peer.kind === 'npc' ? 'Locals reply when they feel like it.' : ''}</div> : null}
        {th?.msgs.map((m) => (
          <div key={m.id} className={'msg ' + (m.from === social.me.id ? 'out' : 'in') + (m.tone ? ' ' + m.tone : '')}>
            <div className="msg-text">{m.text}</div>
            {m.lines ? (
              <div className="bill">
                {m.lines.map((l) => (
                  <div key={l.label} className="bill-row">
                    <span>{l.label}</span>
                    <b>{l.amount < 0 ? '+' : '-'}{money(Math.abs(l.amount))}</b>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="msg-time">{ago(m.ts)}</div>
          </div>
        ))}
        {typing ? (
          <div className="msg in typing" aria-label={`${peer.name} is typing`}>
            <i />
            <i />
            <i />
          </div>
        ) : null}
        <div ref={end} />
      </div>
      {ro ? (
        <div className="sys-note">This is an automated sender. Replies go nowhere (much like your deposit).</div>
      ) : !social.allowDMs && peer.kind === 'player' ? (
        <div className="sys-note">You’ve turned off messages from players in Settings.</div>
      ) : (
        <form
          className="msg-compose"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input ref={inputRef} defaultValue="" onInput={(e) => setText(e.currentTarget.value)} placeholder={`Message ${peer.name}`} maxLength={MAX_DM} enterKeyHint="send" aria-label="Message" />
          <button className="btn btn-primary" disabled={!text.trim()} aria-label="Send">
            ➤
          </button>
        </form>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Work, Bank, Goals, Me, Settings
function UcCard({ save }: { save: SaveState }) {
  if (!save.uc.claiming) return null;
  const a = ucAward(save);
  return (
    <div className="stats uc-card">
      <div className="uc-head">📄 Universal Credit-ish journal</div>
      <Row k="This week (est.)" v={`${money(a.total)} on Monday`} />
      <Row k="Breakdown" v={`£${a.base} standard${a.housing ? ` + ${money(a.housing)} housing` : ''}${a.taper ? ` − ${money(a.taper)} taper` : ''}${a.sanction ? ` − ${money(a.sanction)} sanction` : ''}`} />
      <Row k="Earned this week" v={`${money(save.uc.weekEarned)} (first ${money(UC_WORK_ALLOWANCE)} is yours, then 55p in £1 comes off)`} />
      <Row k="Job searches" v={`${save.uc.searches}/${UC_SEARCHES}${save.uc.searches >= UC_SEARCHES ? ' ✓' : ' · library Wi-Fi or the job board'}`} />
      <Row k="Work coach" v={save.uc.appt ? `Sandra, ${save.uc.appt === london().dateKey ? 'TODAY' : save.uc.appt}` : '-'} />
    </div>
  );
}

function ShiftsBoard({ engine, save, toast, onClose }: { engine: Engine; save: SaveState; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onClose: () => void }) {
  const city = cityById(save.city);
  const avail = shiftAvailability(save);
  const rows = Object.values(city.jobs).map((j) => {
    const b = city.buildings.find((x) => x.id === j.building);
    const dist = b ? Math.round(Math.hypot(b.x + b.w / 2 - save.pos.x, b.y + b.h - save.pos.y)) : 999;
    return { j, b, dist };
  }).sort((a, b) => a.dist - b.dist);
  return (
    <div className="stats" data-testid="shifts-board">
      <div className="uc-head">🪧 Shifts going right now near you</div>
      <p className="muted small">{avail.ok ? 'You can clock in now — nearest first.' : avail.reason}</p>
      {rows.map(({ j, b, dist }) => (
        <div key={j.id} className="stat-row">
          <span className="muted"><b>{j.title}</b> · {j.employer}<br />
            <span className="small">{j.id === 'rider' ? 'per drop + tips' : `${money(j.pay)} base`} · {j.hours}h · {dist} tiles away{save.job === j.id ? ' · your job ✓' : ''}</span></span>
          {b ? <button className="btn btn-ghost btn-small" onClick={() => { onClose(); if (engine.walkToBuilding(b.id)) toast(`💼 Heading to ${b.name.split(' · ')[0]}…`, 'info'); else toast('Finish your delivery first.', 'bad'); }}>Go →</button> : null}
        </div>
      ))}
    </div>
  );
}

function Work({ engine, save, toast, onClose }: { engine: Engine; save: SaveState; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onClose: () => void }) {
  const avail = shiftAvailability(save);
  if (!save.job)
    return (
      <div className="app-pad">
        <div className="big-card">
          <div className="big-emoji">🪑</div>
          <b>Between opportunities</b>
          <p className="muted">Pop into Jobcentre Minus on the high street to sign up for a job, or start a Universal Credit-ish claim. Odd jobs (glass collecting, the 8am rush, busking) pay cash in hand meanwhile.</p>
        </div>
        <ShiftsBoard engine={engine} save={save} toast={toast} onClose={onClose} />
        <UcCard save={save} />
      </div>
    );
  const j = cityById(save.city).jobs[save.job];
  const next = nextLevelXp(save);
  const prev = [0, 20, 50, 95, 155][save.jobLevel - 1] ?? 0;
  const pct = next ? ((save.jobXp - prev) / (next - prev)) * 100 : 100;
  return (
    <div className="app-pad">
      <div className="big-card">
        <div className="muted small">{j.employer}</div>
        <b className="big-title">{jobTitle(save)}</b>
        <div className="muted small">
          Level {save.jobLevel}/5 · pay ×{levelPay(save).toFixed(2)}
        </div>
        <div className="xp-track">
          <div className="xp-fill" style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <div className="muted small">{next ? `${Math.max(0, Math.round(next - save.jobXp))} XP to a performance review` : 'Top of the ladder. You now say “circle back” unironically.'}</div>
      </div>
      <div className="stats">
        <Row k="Shift" v={`${j.hours}h at ${j.employer}`} />
        <Row k="Base pay" v={j.id === 'rider' ? 'per drop + tips' : `${money(j.pay)} × ${levelPay(save).toFixed(2)}`} />
        <Row k="Next shift" v={avail.ok ? 'Ready now' : avail.reason ?? ''} />
        <Row k="Shifts worked" v={String(save.shifts)} />
        <Row k="Career ladder" v={j.titles.join(' → ')} />
        <Row k="Pay ranks" v={LEVEL_PAY.map((p) => `×${p}`).join(' ')} />
        <Row k="Signature skill" v={`${SKILL_LABEL[JOB_SKILL[j.id]]} — trains every shift`} />
        <Row k="Perk now" v={careerPerk(save.jobLevel)} />
        {save.jobLevel < 5 ? <Row k="Next rank" v={`${j.titles[save.jobLevel]} · pay ×${LEVEL_PAY[save.jobLevel]} (now ×${LEVEL_PAY[save.jobLevel - 1]})`} /> : null}
        {save.jobLevel < 5 ? <Row k="Next perk" v={careerPerk(save.jobLevel + 1)} /> : null}
      </div>
      <ShiftsBoard engine={engine} save={save} toast={toast} onClose={onClose} />
      <p className="muted small">Good mood = better tips: pay ×{moodPayMult(save.mood).toFixed(2)} right now. Every shift earns XP; fill the bar and you’ll get called in for a review.</p>
      <UcCard save={save} />
    </div>
  );
}

function Investments({ save }: { save: SaveState }) {
  const [, bump] = useState(0);
  const today = london().dateKey;
  const act = (fn: () => string | null) => { const err = fn(); writeSave(save); bump((x) => x + 1); if (err) alert(err); };
  return (
    <div className="stats">
      <div className="uc-head">📈 Investments · portfolio {money(portfolioValue(save, today))}</div>
      <p className="muted small">Game money only. Prices move daily — same market for everyone. Values can go down. Not financial advice, obviously.</p>
      {FUNDS.map((f) => { const h = save.investments?.[f.id]; const price = fundPrice(f, today); const ch = fundChange(f, today); return (
        <div key={f.id}>
          <Row k={`${f.emoji} ${f.name}`} v={`${money(price)} ${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch * 100).toFixed(1)}% today`} />
          <p className="muted small">{f.blurb}{h ? ` You hold ${money(h.units * price)} (cost ${money(h.cost)}).` : ''}</p>
          <div className="mg-row">
            {[10, 50, 250].map((a) => <button key={a} className="btn btn-ghost" disabled={save.money < a} onClick={() => act(() => buyFund(save, f.id, a, today))}>Buy {money(a)}</button>)}
            {h ? <button className="btn btn-primary" onClick={() => act(() => { const r = sellFund(save, f.id, today); return typeof r === 'string' ? r : null; })}>Sell all</button> : null}
          </div>
        </div>); })}
    </div>
  );
}
function Bank({ save, snap }: { save: SaveState; snap: Snapshot }) {
  const [, bumpBank] = useState(0);
  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const city = cityById(save.city);
  const bills = weeklyBills(save); // every city you have a home in, owned = council tax only
  const weekly = bills.reduce((a, b) => a + b.total, 0);
  const anyArrears = Object.values(save.cityLife).some((l) => l.arrears > 0);
  const toRent = msUntilRent(snap.now);
  return (
    <div className="app-pad">
      <div className="bank-card">
        <div className="muted small">Current account · {city.strings.bank}</div>
        <div className="bank-balance">{money(save.money)}</div>
        <div className="bank-row">
          <span>
            <span className="oyster-mini" /> {city.economy.currencyLabel} {money(save.oyster)}
          </span>
          <span className={save.meter <= 0 && save.home !== 'sofa' ? 'warn-text' : undefined}>⚡ Meter {save.home === 'sofa' ? `${city.homes.sofa.landlord}’s` : save.meter <= 0 ? `emergency (${money(save.meter + EMERGENCY_CREDIT)} left)` : money(save.meter)}</span>
        </div>
      </div>
      <div className="stats">
        <Row k="Rent day" v={`Monday ${String(RENT_HOUR).padStart(2, '0')}:00 (real time) · in ${fmtDuration(toRent)}`} />
        <Row k="Weekly bills" v={!bills.length ? `£0 (thanks ${city.homes.sofa.landlord})` : bills.map((b) => `${b.city.shortName}: ${b.life.ownsHome ? 'owned, ' : `${money(b.rentDue)} rent + `}${money(b.councilTax)} council tax`).join(' · ')} />
        {save.mortgageBalance > 0 ? <Row k="Mortgage" v={`${money(save.mortgageBalance)} left · ${money(save.mortgageWeekly)}/wk`} /> : null}
        {save.tier3?.businesses.length ? <Row k="Businesses" v={save.tier3.businesses.map((b) => `${b.name} (${cityById(b.city).shortName}, last ${money(b.lastNet)})`).join(' · ')} /> : null}
        {save.home !== 'sofa' ? <Row k="Electric" v={`Prepayment key, about ${money(meterDaily(london(snap.now)))}/day. Top up at Kwik Mart.`} /> : null}
        {save.home !== 'sofa' ? <Row k="Damp" v={`${Math.round(save.damp)}% ${save.damp >= 60 ? '(Kevin the mould is thriving)' : save.damp >= 30 ? '(a bit musty)' : '(fine, for now)'}`} /> : null}
        {weekly ? <Row k="After bills" v={money(save.money - weekly)} /> : null}
        {anyArrears ? <Row k="⚠️ Arrears" v="A missed payment somewhere. Another missed rent and that home is gone." /> : null}
        <Row k="Earned (lifetime)" v={money(save.stats.earned)} />
        <Row k="Rent paid (lifetime)" v={money(save.stats.rentPaid)} />
      </div>
      <p className="muted small">Statements from your bank and landlord land in Messages.</p>
      <div className="stats">
        <div className="uc-head">🎟️ Redeem a code</div>
        <div className="mg-row">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code" autoCapitalize="characters" style={{ flex: 1, minWidth: 0 }} />
          <button className="btn btn-primary" onClick={async () => {
            const err = await redeemTestCredit(save, code);
            if (err) { setCodeMsg(err); return; }
            writeSave(save); setCode(''); setCodeMsg('💷 Test credit applied. Happy testing.'); bumpBank((x) => x + 1);
          }}>Redeem</button>
        </div>
        {codeMsg ? <p className="muted small">{codeMsg}</p> : null}
      </div>
      <Investments save={save} />
      <Topups />
    </div>
  );
}

function Goals({ snap, save }: { snap: Snapshot; save: SaveState }) {
  const city = cityById(save.city);
  const goals = goalsFor(city);
  const done = goals.filter((g) => snap.goals[g.id]).length;
  const friends = Object.entries(save.rel ?? {})
    .map(([k, r]) => ({ k, r, lv: levelOf(r.pts) }))
    .filter((x) => x.lv.i > 0)
    .sort((a, b) => b.r.pts - a.r.pts)
    .slice(0, 8);
  return (
    <div className="app-pad">
      <div className="section-label">🌟 Lifetime wishes</div>
      <ul className="wishes" data-testid="wishes">
        {wishesFor(city).map((w) => {
          const [a, b] = w.progress(save);
          const got = !!save.wishes?.[w.id];
          return (
            <li key={w.id} className={got ? 'done' : ''}>
              <span className="wish-emoji">{w.emoji}</span>
              <span className="wish-main">
                <b>{w.label}</b>
                <span className="muted small">{w.desc} Reward: £{w.reward}</span>
                <span className="rel-track">
                  <span className="rel-fill" style={{ width: `${Math.round((got ? 1 : a / b) * 100)}%` }} />
                </span>
              </span>
              <span className="wish-count">{got ? '✓' : `${a}/${b}`}</span>
            </li>
          );
        })}
      </ul>
      {friends.length ? (
        <>
          <div className="section-label">🤝 People you know</div>
          <ul className="wishes">
            {friends.map(({ k, r, lv }) => (
              <li key={k}>
                <span className="wish-emoji">{lv.emoji}</span>
                <span className="wish-main">
                  <b>{r.name ?? k.replace(/^\w+:/, '')}</b>
                  <span className="muted small">
                    {lv.name}
                    {save.dating?.partner && save.dating.matches[save.dating.partner]?.name === r.name ? ' · 💞 Partner' : ''}
                    {r.streak > 1 ? ` · 🔥 ${r.streak}-day streak` : ''}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="section-label">🎯 Getting started</div>
      <div className="muted small">
        {done}/{goals.length} done
      </div>
      <ul className="goals">
        {goals.map((g) => (
          <li key={g.id} className={snap.goals[g.id] ? 'done' : ''}>
            <span className="tick">{snap.goals[g.id] ? '✓' : ''}</span>
            {g.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Me({ engine, save, snap, toast }: { engine: Engine; save: SaveState; snap: Snapshot; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const val: Record<string, number> = { energy: snap.energy, hunger: snap.hunger, social: snap.social, hygiene: snap.hygiene, warmth: snap.warmth };
  return (
    <div className="app-pad">
      <div className="me-needs">
        {NEEDS.map((n) => (
          <div key={n.id} className="me-need">
            <span>
              {n.icon} {n.label}
            </span>
            <b>{Math.round(val[n.id])}</b>
          </div>
        ))}
        <div className="me-need">
          <span>🙂 Mood</span>
          <b>{Math.round(snap.mood)}</b>
        </div>
      </div>
      <div className="section-label">🎲 Your starting roll</div>
      <LifeCard save={save} city={engine.city} toast={toast} />
      <div className="section-label">You</div>
      <IdentityEditor engine={engine} />
      <div className="section-label">How you’re feeling</div>
      <ul className="moodlet-list">
        {snap.moodlets.length === 0 ? <li className="muted small">Nothing in particular. Very British.</li> : null}
        {snap.moodlets.map((m) => (
          <li key={m.id} className={m.mood >= 0 ? 'good' : 'bad'}>
            <span className="moodlet-emoji">{m.emoji}</span>
            <div>
              <b>{m.name}</b> <span className="muted small">{m.mood > 0 ? '+' : ''}{m.mood} mood{m.dynamic ? '' : ` · ${fmtDuration(m.left * 60000)} (life time)`}</span>
              <div className="muted small">{m.desc}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="section-label">Skills</div>
      <div className="stats">
        <Row k="💪 Fitness" v={`${save.skills.fitness.toFixed(1)} (slower energy drain)`} />
        <Row k="😏 Charm" v={`${save.skills.charm.toFixed(1)} (busking, quiz banter)`} />
        <Row k="🧠 Brains" v={`${save.skills.brains.toFixed(1)} (quiz nights, office)`} />
        <Row k="🛠️ Graft" v={`${save.skills.graft.toFixed(1)} (cash-in-hand pay)`} />
      </div>
      <div className="section-label">Life so far</div>
      <div className="stats">
        <Row k="Ladder tier" v={`${ladderTier(save, engine.city).emoji} ${ladderTier(save, engine.city).name} · net worth ${money(ladderTier(save, engine.city).worth)}`} />
        <Row k="Daily streak" v={`${save.streak.count} day${save.streak.count === 1 ? '' : 's'} (best ${save.streak.best})`} />
        <Row k="Sausage rolls" v={String(save.stats.sausageRolls)} />
        <Row k="Pints" v={String(save.stats.pints)} />
        <Row k="Ducks fed" v={String(save.stats.ducksFed)} />
        <Row k="Quiz wins" v={String(save.stats.quizWins)} />
        <Row k="Things done" v={String(save.stats.actions)} />
        <Row k="Natter posts" v={String(save.stats.posts)} />
      </div>
    </div>
  );
}

/** Tier 2: install prompt, local notification opt-in, analytics opt-out. */
function SettingsExtras({ engine }: { engine: Engine }) {
  const [, force] = useState(0);
  useEffect(() => pwa.subscribe(() => force((n) => n + 1)), []);
  const [notify, setNotify] = useState(notifyOptedIn());
  const [optOut, setOptOut] = useState(analyticsOptedOut());
  return (
    <>
      {pwa.isInstalled() ? (
        <p className="muted small">📲 UK Life is installed on this device. Lovely.</p>
      ) : pwa.canInstall() ? (
        <div className="btn-row">
          <button className="btn" onClick={() => void pwa.promptInstall().then(() => force((n) => n + 1))}>
            📲 Install UK Life
          </button>
        </div>
      ) : (
        <p className="muted small">📲 Tip: add UK Life to your home screen (browser menu → Add to Home Screen) for the full app feel + offline play.</p>
      )}
      {notifySupported() ? (
        <label className="toggle-row">
          <span>
            <b>Reminders</b>
            <span className="muted small">Rent tomorrow, quiz tonight, payday, unfinished Daily 3. Local only — no push server, nothing leaves your phone.</span>
          </span>
          <input
            type="checkbox"
            aria-label="Reminders"
            checked={notify}
            onChange={(e) => {
              const on = e.target.checked;
              void setNotifyOptIn(on).then((ok) => {
                setNotify(ok && on);
                if (ok && on) {
                  const save = engine.save;
                  const t = london();
                  checkReminders(t, { rentDue: Object.values(save.cityLife).some((l) => l.home !== 'sofa'), dailyLeft: dailyTasksFor(t.dateKey, engine.city).filter((x) => !save.retention.daily.done.includes(x.id)).length });
                }
              });
            }}
          />
        </label>
      ) : null}
      <label className="toggle-row">
        <span>
          <b>Anonymous usage stats</b>
          <span className="muted small">
            {analyticsEnabled() || !optOut
              ? 'Helps us see where new players get stuck. Anonymous counts only — never your name, email or save.'
              : 'Off. Nothing is sent.'}
          </span>
        </span>
        <input
          type="checkbox"
          aria-label="Anonymous usage stats"
          checked={!optOut}
          onChange={(e) => {
            setAnalyticsOptOut(!e.target.checked);
            setOptOut(!e.target.checked);
          }}
        />
      </label>
    </>
  );
}

function Settings({ engine, social, onQuit, onReset }: { engine: Engine; social: SocialSnapshot; onQuit: () => void; onReset: () => void }) {
  const audio = useSyncExternalStore(audioSettings.subscribe, () => `${audioSettings.sound}|${audioSettings.haptics}`);
  const [soundOn, hapticsOn] = audio.split('|').map((x) => x === 'true');
  const [, forceQuality] = useState(0);
  return (
    <div className="app-pad">
      <AccountPanel />
      <label className="toggle-row">
        <span>
          <b>Sound</b>
          <span className="muted small">Rain, footsteps, the Tube chime, the till. Quiet and synthesised.</span>
        </span>
        <input type="checkbox" aria-label="Sound" checked={soundOn} onChange={(e) => audioSettings.setSound(e.target.checked)} />
      </label>
      <label className="toggle-row">
        <span>
          <b>Vibration</b>
          <span className="muted small">A little buzz for messages and purchases (phones that support it).</span>
        </span>
        <input type="checkbox" aria-label="Vibration" checked={hapticsOn} onChange={(e) => audioSettings.setHaptics(e.target.checked)} />
      </label>
      <label className="toggle-row">
        <span>
          <b>Messages from players</b>
          <span className="muted small">Let real players DM you. Locals can always text.</span>
        </span>
        <input type="checkbox" checked={social.allowDMs} onChange={(e) => engine.social.setAllowDMs(e.target.checked)} />
      </label>
      <div className="section-label">Graphics</div>
      <div className="btn-row" role="group" aria-label="Graphics quality">
        {GRAPHICS_QUALITIES.map((q) => (
          <button key={q.id} className={'btn' + (engine.quality === q.id ? '' : ' btn-ghost')} aria-pressed={engine.quality === q.id}
            onClick={() => { engine.setGraphicsQuality(q.id as GraphicsQuality); forceQuality((n) => n + 1); }}>{q.label}</button>
        ))}
      </div>
      <p className="muted small">{GRAPHICS_QUALITIES.find((q) => q.id === engine.quality)?.blurb}</p>
      <SettingsExtras engine={engine} />
      <div className="section-label">Gender & pronouns</div>
      <IdentityEditor engine={engine} />
      <div className="section-label">Muted ({social.muted.length})</div>
      {social.muted.length === 0 ? <p className="muted small">Nobody. You’re very tolerant.</p> : null}
      <ul className="thread-list">
        {social.muted.map((id) => {
          const a = social.authors[id] ?? engine.social.author(id);
          return (
            <li key={id} className="muted-row">
              <Face a={a} size={28} />
              <span>{a.name}</span>
              <button className="btn btn-ghost btn-small" onClick={() => engine.social.unmute(id)}>
                Unmute
              </button>
            </li>
          );
        })}
      </ul>
      <div className="section-label">Privacy & terms</div>
      <LegalLinks />
      <div className="section-label">How to play</div>
      <div className="help">
        <p>
          <b>Move:</b> tap where you want to go, or WASD / arrows. <b>Go in:</b> tap a building or a floating 🦆 marker, or press <kbd>E</kbd>.
        </p>
        <p>
          <b>Time is real:</b> {engine.city.shortName} runs on UK time. Rent leaves your account on the real Monday at 09:00. Your needs tick faster while you’re out and about, and things you do take a few seconds but use up “life minutes”.
        </p>
        <p>
          <b>Needs:</b> ⚡ energy, 🍔 fullness, 💬 social, 🫧 hygiene, 🧣 warmth. Keep them up and your 🙂 mood (and your pay) follows. Moodlets like “Had a Crumbs” or “Soaked” nudge your mood for a while.
        </p>
        <p>
          <b>Phone:</b> Natter is the local feed: post, like and reply. Messages are one-to-one with locals and other players. <kbd>T</kbd> opens Natter.
        </p>
      </div>
      <div className="btn-row">
        <button className="btn btn-ghost" onClick={onQuit}>
          Title screen
        </button>
        <button
          className="btn btn-danger"
          onClick={() => {
            if (confirm('Start again from scratch? Your save will be deleted.')) onReset();
          }}
        >
          Reset save
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Phase 3: shopping + owning
function Shop({ engine, onEvents, toast }: { engine: Engine; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const save = engine.save;
  const [, force] = useState(0);
  return (
    <div className="app-pad">
      <p className="muted small">Next-day delivery*. Free returns**. <i>*Some day. **Not free.</i> Balance: <b>{money(save.money)}</b></p>
      <ul className="item-list shop-list">
        {STATUS_ITEMS.map((it) => {
          const got = save.owned.items.includes(it.id);
          return (
            <li key={it.id} className="item">
              <div className="shop-emoji">{it.emoji}</div>
              <div className="item-main">
                <div className="item-name">{it.name}</div>
                <div className="item-note">{it.blurb}</div>
              </div>
              <button
                className={'btn ' + (got ? 'btn-ghost' : 'btn-primary')}
                disabled={got || save.money < it.price}
                onClick={() => {
                  const out: GameEvent[] = [];
                  const why = buyStatus(save, it.id, out);
                  if (why) return toast(why, 'bad');
                  sfx.till();
                  onEvents(out);
                  force((n) => n + 1);
                }}
              >
                {got ? 'Owned' : money(it.price)}
              </button>
            </li>
          );
        })}
      </ul>
      <CarShop engine={engine} onEvents={onEvents} toast={toast} />
      <p className="muted small">Pretend money only. Nothing here costs real money, ever.</p>
    </div>
  );
}

function Stuff({ engine, onEvents, toast, onClose }: { engine: Engine; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void; onClose: () => void }) {
  const save = engine.save;
  const [, force] = useState(0);
  const [basket, setBasket] = useState<string[]>([]);
  const sc = tier3Of(save).showcase;
  const score = showcaseScore(save);
  const a = save.owned.allotment;
  const h = save.owned.hustle;
  const left = cropLeft(save);
  const items = STATUS_ITEMS.filter((i) => save.owned.items.includes(i.id));
  return (
    <div className="app-pad">
      <HomeCard engine={engine} toast={toast} onClose={onClose} />
      <div className="stats">
        <div className="uc-head">🌱 Allotment</div>
        {a ? (
          <>
            <Row k="Plot" v={`Maureen’s old plot · £${PLOT_RENT}/wk`} />
            <Row k="Growing" v={a.crop ? `${CROP_BY_ID[a.crop].emoji} ${CROP_BY_ID[a.crop].name} · ${left ? `ready in ${fmtDuration(left)}` : 'READY to harvest'}` : 'Nothing. Kenneth the gnome is lonely.'} />
          </>
        ) : (
          <Row k="Plot" v="None yet. Help Nan at the allotments: she knows people." />
        )}
        <Row k="Veg in the cupboard" v={String(save.inv.veg)} />
      </div>
      <div className="stats">
        <div className="uc-head">📸 Flogit</div>
        <Row k="Stock in the hallway" v={h?.stock.length ? `${h.stock.length} (list it at home)` : 'None. Rummage at Second Chances.'} />
        {h?.listings.map((l, i) => <Row key={i} k={money(l.price)} v={l.item} />)}
        <Row k="Sold" v={String(save.flags.flips ?? 0)} />
      </div>
      <div className="stats">
        <div className="uc-head">🏘️ Property</div>
        <Row k="Buy-to-let flats" v={save.owned.btl ? `${save.owned.btl} · about ${money(BTL_RENT * save.owned.btl)}/wk in, before everything breaks` : `None. ${money(BTL_DEPOSIT)} deposit at Fleecems Lettings.`} />
      </div>
      <div className="stats">
        <div className="uc-head">🏡 Home showcase · {showcaseTitle(score)} {score}/100</div>
        <Row k="Visits / likes" v={`${sc.visits} visits · ${sc.likes} likes`} />
        <Row k="Drop-ins" v={save.home === 'sofa' ? 'Get your own place first' : sc.open ? 'Open — neighbours pop round' : 'Closed'} />
        {save.home !== 'sofa' ? (
          <button
            className="btn btn-ghost"
            onClick={() => {
              sc.open = !sc.open;
              writeSave(save);
              engine.touch();
              force((n) => n + 1);
              toast(sc.open ? 'Showcase open. Neighbours will drop in.' : 'Showcase closed. Curtains shut.', 'info');
            }}
          >
            {sc.open ? 'Close showcase' : 'Open showcase for drop-ins'}
          </button>
        ) : null}
        <RoomView
          save={save}
          homeName={engine.city.homes[save.home].name}
          cityName={engine.city.shortName}
          toast={toast}
          persist={() => { writeSave(save); engine.touch(); force((n) => n + 1); }}
        />
        {sc.undo ? (
          <button className="btn btn-primary" onClick={() => {
            const label = restoreDecor(save);
            writeSave(save); engine.touch(); force((n) => n + 1);
            toast(label ? `↩ Undone: ${label}. Items and money restored.` : 'Nothing to undo.', 'good');
          }}>↩ Undo {sc.undo.label} — restore items + money</button>
        ) : null}
        <p className="muted small">Testing is safe: refunds are full price, and Undo restores your items and money after any decor change.</p>
        <div className="section-label">🛋️ Decor shop · balance {money(save.money)}{save.home === 'sofa' ? ' · get your own place first' : ''}</div>
        {(['Comfort', 'Decor', 'Tech', 'Sleep', 'Kitchen', 'Showpiece'] as const).map((cat) => (
          <div key={cat}>
            <div className="muted small decor-cat">{cat}</div>
            {FURNITURE.filter((f) => f.cat === cat).map((f) => {
              const got = sc.furniture.includes(f.id);
              return (
                <div key={f.id} className="stat-row decor-row">
                  <span className="muted decor-main">
                    <b>{f.emoji} {f.name}</b> · +{f.points}
                    <span className="decor-blurb">{f.blurb} <i>{f.bonus}.</i></span>
                  </span>
                  <button
                    className="btn btn-ghost"
                    disabled={got || save.home === 'sofa' || save.money < f.price}
                    onClick={() => {
                      const out: GameEvent[] = [];
                      const why = buyFurniture(save, f.id, out);
                      if (why) return toast(why, 'bad');
                      // drop it straight into the room if there's a free spot
                      if (sc.layout !== undefined) {
                        const layout = resolveLayout(save);
                        const spot = firstFit(layout, f.id);
                        if (spot) sc.layout = { ...layout, [f.id]: spot };
                      }
                      sfx.till();
                      onEvents(out);
                      writeSave(save);
                      engine.touch();
                      force((n) => n + 1);
                      toast(`${f.emoji} ${f.name} is in — arrange it in the room above.`, 'good');
                    }}
                  >
                    {got ? 'Owned ✓' : money(f.price)}
                  </button>
                  {got ? (
                    <button
                      className="btn btn-ghost"
                      onClick={() => {
                        const why = sellFurniture(save, f.id);
                        if (why) return toast(why, 'bad');
                        writeSave(save);
                        engine.touch();
                        force((n) => n + 1);
                        toast(`${f.emoji} Refunded in full: ${money(f.price)}. Undo restores it.`, 'info');
                      }}
                    >
                      Refund {money(f.price)}
                    </button>
                  ) : (
                    <button
                      className="btn btn-ghost"
                      aria-pressed={basket.includes(f.id)}
                      onClick={() => setBasket((b) => (b.includes(f.id) ? b.filter((x) => x !== f.id) : [...b, f.id]))}
                    >
                      {basket.includes(f.id) ? '🧺 In basket ✓' : '🧺 Basket'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        {basket.length ? (
          <div className="stat-row decor-row">
            <span className="muted decor-main">
              <b>🧺 Basket ({basket.length})</b>
              <span className="decor-blurb">{basket.map((id) => FURNITURE.find((x) => x.id === id)?.name).join(', ')}</span>
            </span>
            <button
              className="btn btn-primary"
              disabled={save.home === 'sofa' || save.money < basket.reduce((n, id) => n + (FURNITURE.find((x) => x.id === id)?.price ?? 0), 0)}
              onClick={() => {
                const out: GameEvent[] = [];
                snapshotDecor(save, `basket of ${basket.length} piece${basket.length > 1 ? 's' : ''}`);
                let bought = 0;
                for (const id of basket) {
                  if (buyFurniture(save, id, out, { snapshot: false })) continue;
                  bought++;
                  if (sc.layout !== undefined) {
                    const layout = resolveLayout(save);
                    const spot = firstFit(layout, id);
                    if (spot) sc.layout = { ...layout, [id]: spot };
                  }
                }
                setBasket([]);
                if (bought) sfx.till();
                onEvents(out);
                writeSave(save);
                engine.touch();
                force((n) => n + 1);
                toast(bought ? `🧺 ${bought} piece${bought > 1 ? 's' : ''} delivered — arrange them above.` : 'Basket checkout failed.', bought ? 'good' : 'bad');
              }}
            >
              Checkout {money(basket.reduce((n, id) => n + (FURNITURE.find((x) => x.id === id)?.price ?? 0), 0))}
            </button>
          </div>
        ) : null}
        <p className="muted small">Arrange pieces in the room above — anything in storage can be tapped, then tapped into place. Themes, flooring, lighting and your arrangement all show in your walk-in home interior too. Host an open house at home to farm likes.</p>
      </div>
      <div className="stats">
        <div className="uc-head">✨ Nice things</div>
        {items.length ? items.map((i) => <Row key={i.id} k={i.emoji} v={i.name} />) : <Row k="—" v="Nothing yet. The Amazin’ app is right there." />}
      </div>
    </div>
  );
}


function Empire({ engine, onEvents, toast }: { engine: Engine; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const save = engine.save;
  const city = engine.city;
  const [, force] = useState(0);
  const t3 = tier3Of(save);
  const act = (fn: (out: GameEvent[]) => string | null) => {
    const out: GameEvent[] = [];
    const why = fn(out);
    if (why) return toast(why, 'bad');
    sfx.till();
    onEvents(out);
    writeSave(save);
    engine.touch();
    force((n) => n + 1);
  };
  return (
    <div className="app-pad">
      <p className="muted small">Your empire: {t3.businesses.length}/{MAX_BUSINESSES} businesses. Statements land every Monday. Walk into the venue to see your staff on shift under your sign. Balance: <b>{money(save.money)}</b></p>
      <p className="muted small">🪜 {empireLadderCopy(city)}</p>
      {t3.businesses.map((b) => {
        const def = BUSINESS_BY_TYPE[b.type];
        const f = businessForecast(b);
        const staff = staffNames(b);
        return (
          <div key={b.id} className="stats">
            <div className="uc-head">{def.emoji} {b.name} · {cityById(b.city).shortName}</div>
            <Row k="Reputation" v={`${Math.round(b.reputation)}/100 · ${b.weeks} week${b.weeks === 1 ? '' : 's'} trading`} />
            <Row k="Forecast" v={`takings ${money(f.gross)} − stock ${money(f.stock)} − lease ${money(f.rent)} − wages ${money(f.wages)} = ${money(f.net)}/wk`} />
            <Row k="Last week" v={b.weeks ? money(b.lastNet) : 'first statement Monday'} />
            <Row k={`Staff (${def.staffRole})`} v={staff.length ? `${staff.join(', ')} · ${money(staffWage(b.type, cityById(b.city)))}/wk each${def.wageFactor < 1 ? ' (part-time)' : ''}` : 'Just you'} />
            {b.staff < 3 ? <Row k="Hiring one more" v={`${businessForecast({ ...b, staff: b.staff + 1 }).net - f.net >= 0 ? '+' : ''}${money(businessForecast({ ...b, staff: b.staff + 1 }).net - f.net)}/wk forecast`} /> : null}
            <div className="item-fx">
              {PRICE_TIERS.map((pt, i) => (
                <button key={pt.label} className={'btn ' + (b.priceTier === i ? 'btn-primary' : 'btn-ghost')} onClick={() => act(() => setPriceTier(save, b.id, i as 0 | 1 | 2))}>
                  {pt.label} prices
                </button>
              ))}
            </div>
            <div className="item-fx">
              <button className="btn btn-ghost" disabled={b.staff >= 3} onClick={() => act(() => hireStaff(save, b.id))}>Hire staff</button>
              <button className="btn btn-ghost" disabled={b.staff <= 0} onClick={() => act(() => fireStaff(save, b.id))}>Let staff go</button>
              <button className="btn btn-ghost" onClick={() => act(() => rebrandBusiness(save, b.id))}>Rebrand</button>
              <button className="btn btn-ghost" onClick={() => act((out) => sellBusiness(save, b.id, out))}>Sell · {money(businessValue(b))}</button>
            </div>
          </div>
        );
      })}
      <div className="section-label">Buy in {city.shortName}</div>
      <ul className="item-list">
        {BUSINESSES.map((def) => {
          const owned = t3.businesses.some((b) => b.type === def.type && b.city === city.id);
          const price = businessBuyPrice(def.type, city);
          return (
            <li key={def.type} className="item">
              <div className="shop-emoji">{def.emoji}</div>
              <div className="item-main">
                <div className="item-name">{def.label}</div>
                <div className="item-note">{def.blurb}</div>
                <div className="item-fx">
                  <span className="fx">Lease {money(businessRent(def.type, city))}/wk</span>
                  <span className="fx">Staff {money(staffWage(def.type, city))}/wk each{def.wageFactor < 1 ? ' (part-time)' : ''}</span>
                  {def.type === 'stall' ? <span className="fx up">Start here</span> : null}
                </div>
              </div>
              <button className="btn btn-primary" disabled={owned || save.money < price || t3.businesses.length >= MAX_BUSINESSES} onClick={() => act((out) => buyBusiness(save, def.type, city, out))}>
                {owned ? 'Yours' : money(price)}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted small">Budget prices build reputation, premium prices milk it. Work a shift at your own place to boost both. Pretend money only.</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="stat-row">
      <span className="muted">{k}</span>
      <span>{v}</span>
    </div>
  );
}
