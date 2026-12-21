import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrate, newSave, tick, type GameEvent } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import {
  castVote,
  checkPayday,
  dailyTasksFor,
  ensureDaily,
  ensureWeek,
  ladderTier,
  leaderboard,
  mayorCandidates,
  mayorPoll,
  netWorth,
  npcWorth,
  resolveMayor,
  settleDaily,
  standForMayor,
  storyForWeek,
  streakMult,
  taskProgress,
  weekKeyOf,
} from '../game/retention';
import { analyticsEnabled, setAnalyticsOptOut, track } from '../game/analytics';
import { sanitizePlayer } from '../net/types';
import '../game/actions'; // registers hooks like the real game

const fresh = () => newSave('Test', randomAvatar());
const MON = '2026-07-13'; // a Monday
const TUE = '2026-07-14';

describe('Daily 3', () => {
  it('is deterministic: one earn, one life, one social, same for everyone', () => {
    const a = dailyTasksFor(TUE);
    expect(a).toEqual(dailyTasksFor(TUE));
    expect(a.map((t) => t.cat)).toEqual(['earn', 'life', 'social']);
    // different days rotate at least sometimes
    const sets = new Set(Array.from({ length: 14 }, (_, i) => dailyTasksFor(`2026-07-${String(13 + i).padStart(2, '0')}`).map((t) => t.id).join(',')));
    expect(sets.size).toBeGreaterThan(3);
  });

  it('progress is measured from the day-start baseline and pays once', () => {
    const s = fresh();
    s.stats.sausageRolls = 5; // history must not count
    const out: GameEvent[] = [];
    ensureDaily(s, out, TUE);
    const tasks = dailyTasksFor(TUE);
    for (const t of tasks) expect(taskProgress(s, t)).toBe(0);
    const before = s.money;
    // complete all three by moving the underlying stats
    s.shifts += 1;
    s.stats.earned += 100;
    s.stats.sausageRolls += 1;
    s.stats.ducksFed += 1;
    s.stats.actions += 10;
    s.stats.tubeTrips += 1;
    s.stats.pints += 1;
    s.stats.posts += 1;
    s.rel['npc:Nan'] = { pts: 20, last: 0, streak: 1, day: TUE, cds: {} };
    s.follows.push('npc:nan');
    settleDaily(s, out);
    expect(s.retention.daily.done).toHaveLength(3);
    expect(s.retention.daily.bonus).toBe(true);
    expect(s.money).toBeGreaterThan(before);
    const paid = s.money;
    settleDaily(s, out); // idempotent
    expect(s.money).toBe(paid);
  });

  it('streak multiplier scales rewards up to 1.5x', () => {
    const s = fresh();
    s.streak.count = 1;
    expect(streakMult(s)).toBe(1);
    s.streak.count = 3;
    expect(streakMult(s)).toBeCloseTo(1.2);
    s.streak.count = 30;
    expect(streakMult(s)).toBeCloseTo(1.5);
  });

  it('rollover settles yesterday before resetting', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    ensureDaily(s, out, MON);
    s.stats.earned += 100;
    s.shifts += 1;
    s.stats.posts += 1;
    s.stats.actions += 10;
    s.stats.sausageRolls += 1;
    s.stats.ducksFed += 1;
    s.stats.tubeTrips += 1;
    s.stats.pints += 1;
    s.rel['npc:Nan'] = { pts: 20, last: 0, streak: 1, day: MON, cds: {} };
    s.follows.push('x');
    const before = s.money;
    ensureDaily(s, out, TUE); // never settled Monday explicitly
    expect(s.money).toBeGreaterThan(before);
    expect(s.retention.daily.day).toBe(TUE);
    expect(s.retention.daily.done).toEqual([]);
  });
});

describe('weekly rhythm', () => {
  it('week key is the Monday', () => {
    expect(weekKeyOf('2026-07-13')).toBe(MON);
    expect(weekKeyOf('2026-07-19')).toBe(MON); // Sunday belongs to the week that started Monday
    expect(weekKeyOf('2026-07-20')).toBe('2026-07-20');
  });

  it('story arc is deterministic per week', () => {
    expect(storyForWeek(MON)).toEqual(storyForWeek(MON));
    expect(storyForWeek(MON).bonus).toBeGreaterThan(0);
  });

  it('Friday payday pays 5% capped, once, only Fri-Sun and only if you earned', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    ensureWeek(s, out, MON);
    s.stats.earned += 200;
    const before = s.money;
    checkPayday(s, out, 3); // Thursday: too early
    expect(s.money).toBe(before);
    checkPayday(s, out, 4); // Friday
    expect(s.money).toBe(before + 10);
    checkPayday(s, out, 5); // once only
    expect(s.money).toBe(before + 10);

    const broke = fresh();
    ensureWeek(broke, [], MON);
    const b = broke.money;
    checkPayday(broke, [], 4);
    expect(broke.money).toBe(b);
  });

  it('week rollover announces the story and resets claims', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    ensureWeek(s, out, MON);
    expect(out).toHaveLength(0); // first ever week: no spam
    s.retention.week.payday = true;
    ensureWeek(s, out, '2026-07-20');
    expect(s.retention.week.key).toBe('2026-07-20');
    expect(s.retention.week.payday).toBe(false);
    expect(out.some((e) => e.type === 'phone')).toBe(true);
  });
});

describe('Mayor vote', () => {
  it('three deterministic candidates; your vote counts', () => {
    expect(mayorCandidates(MON)).toEqual(mayorCandidates(MON));
    expect(mayorCandidates(MON)).toHaveLength(3);
    const s = fresh();
    ensureWeek(s, [], MON);
    const target = mayorCandidates(MON)[0].name;
    const before = mayorPoll(s, MON).find((c) => c.id === target)!.votes;
    castVote(s, target);
    expect(mayorPoll(s, MON).find((c) => c.id === target)!.votes).toBe(before + 1);
  });

  it('standing puts you on the ballot; mates are votes', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    standForMayor(s, true);
    const me = mayorPoll(s, MON).find((c) => c.you)!;
    expect(me).toBeTruthy();
    expect(s.retention.mayor.vote).toBe('you');
    const lonely = me.votes;
    for (let i = 0; i < 6; i++) s.rel[`npc:X${i}`] = { pts: 60, last: 0, streak: 1, day: MON, cds: {} };
    expect(mayorPoll(s, MON).find((c) => c.you)!.votes).toBeGreaterThan(lonely);
    standForMayor(s, false);
    expect(mayorPoll(s, MON).some((c) => c.you)).toBe(false);
    expect(s.retention.mayor.vote).toBe('');
  });

  it('resolving a term crowns a winner once; a player win pays the allowance', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    ensureWeek(s, out, MON);
    standForMayor(s, true);
    for (let i = 0; i < 20; i++) s.rel[`npc:X${i}`] = { pts: 80, last: 0, streak: 1, day: MON, cds: {} };
    s.streak.count = 10;
    const before = s.money;
    resolveMayor(s, out);
    expect(s.retention.mayor.lastWinner).toBe(s.name);
    expect(s.money).toBe(before + 50);
    expect(s.moodlets.some((m) => m.id === 'mayor')).toBe(true);
    resolveMayor(s, out); // once only
    expect(s.money).toBe(before + 50);
  });

  it('week rollover resolves last term and clears the ballot', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    ensureWeek(s, out, MON);
    castVote(s, mayorCandidates(MON)[0].name);
    ensureWeek(s, out, '2026-07-20');
    expect(s.retention.mayor.lastTerm).toBe(MON);
    expect(s.retention.mayor.lastWinner).not.toBe('');
    expect(s.retention.mayor.vote).toBe('');
    expect(s.retention.mayor.term).toBe('2026-07-20');
  });
});

describe('ladder + leaderboard', () => {
  it('net worth counts money, home, buy-to-let and status items', () => {
    const s = fresh();
    const base = netWorth(s);
    s.money += 1000;
    expect(netWorth(s)).toBe(base + 1000);
    s.home = 'onebed';
    expect(netWorth(s)).toBe(base + 1000 + 4000);
    s.ownsHome = true;
    expect(netWorth(s)).toBe(base + 1000 + 12000);
    s.owned.btl = 1;
    expect(netWorth(s)).toBe(base + 1000 + 12000 + 6000);
    expect(ladderTier(s).name).toBe('Landlord Energy');
  });

  it('tiers progress and report the next rung', () => {
    const s = fresh();
    s.money = 100;
    s.oyster = 0;
    expect(ladderTier(s).name).toBe('Sofa Surfer');
    expect(ladderTier(s).next?.name).toBe('Peckwell Newcomer');
    s.money = 99999;
    expect(ladderTier(s).name).toBe('Peckwell Royalty');
    expect(ladderTier(s).next).toBeNull();
  });

  it('board mixes locals, you and opted-in online players, sorted', () => {
    const s = fresh();
    const board = leaderboard(s, [{ name: 'RealPlayer', worth: 5000 }, { name: 'Shy', worth: undefined }], MON);
    expect(board.some((e) => e.kind === 'you')).toBe(true);
    expect(board.some((e) => e.name === 'RealPlayer' && e.kind === 'player')).toBe(true);
    expect(board.some((e) => e.name === 'Shy')).toBe(false);
    expect(board.filter((e) => e.kind === 'npc')).toHaveLength(12);
    for (let i = 1; i < board.length; i++) expect(board[i - 1].worth).toBeGreaterThanOrEqual(board[i].worth);
    expect(npcWorth('Posh Rupert', MON)).toBeGreaterThan(npcWorth('Hamza', MON));
  });

  it('presence worth is sanitised and bounded', () => {
    const ok = sanitizePlayer({ id: 'a', name: 'X', x: 1, y: 1, facing: 'down', moving: false, worth: 1234.6, tier: 'Box Room Boss' });
    expect(ok?.worth).toBe(1235);
    expect(ok?.tier).toBe('Box Room Boss');
    const bad = sanitizePlayer({ id: 'a', name: 'X', x: 1, y: 1, facing: 'down', moving: false, worth: 1e12 });
    expect(bad?.worth).toBe(10_000_000);
    const none = sanitizePlayer({ id: 'a', name: 'X', x: 1, y: 1, facing: 'down', moving: false });
    expect(none?.worth).toBeUndefined();
  });
});

describe('save compatibility + tick integration', () => {
  it('old saves migrate with retention defaults', () => {
    const s = fresh() as unknown as Record<string, unknown>;
    delete s.retention;
    const m = migrate(s)!;
    expect(m.retention.daily.day).toBe('');
    expect(m.retention.ladderOptIn).toBe(true);
    expect(m.retention.mayor.vote).toBe('');
  });

  it('tick initialises daily/week without spamming a brand-new player', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    tick(s, { raining: false, outdoors: true, inPark: false, onShift: false, dtMs: 1000, active: true }, out);
    expect(s.retention.daily.day).not.toBe('');
    expect(s.retention.week.key).toBe(weekKeyOf(s.retention.daily.day));
  });
});

describe('analytics + PWA assets', () => {
  it('analytics is inert without an env URL and never throws', () => {
    expect(analyticsEnabled()).toBe(false); // no VITE_ANALYTICS_URL in tests
    expect(() => track('test_event', { x: 1 })).not.toThrow();
    setAnalyticsOptOut(true);
    expect(analyticsEnabled()).toBe(false);
    setAnalyticsOptOut(false);
  });

  it('manifest + service worker + icons ship in public/', () => {
    const manifest = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'));
    expect(manifest.name).toContain('UK Life');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    const sw = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
    expect(sw).toContain("addEventListener('fetch'");
    expect(sw).toContain("addEventListener('notificationclick'");
    for (const icon of manifest.icons) {
      const buf = readFileSync(new URL('../../public' + icon.src, import.meta.url));
      expect(buf.subarray(1, 4).toString()).toBe('PNG');
    }
  });
});
