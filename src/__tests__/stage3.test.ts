import { describe, expect, it } from 'vitest';
import { migrate, newSave, switchCity, syncCityLife } from '../game/economy';
import { CITY_OPTIONS, PECKWELL, cityById } from '../game/cities';
import type { CityDef } from '../game/city';
import { randomAvatar } from '../game/avatar';
import { SocialStore } from '../game/social';
import { CompositeTransport } from '../net/composite';
import { sanitizePlayer, sanitizeSocial, type NetHandlers, type PlayerState, type SocialWire, type Transport } from '../net/types';

// A stand-in second city (Boro content is stage 4+): Peckwell's def with a
// different id/spawn/channel, enough to prove travel + per-city life.
const BORO: CityDef = { ...PECKWELL, id: 'middlesbrough', name: 'Middlesbrough', shortName: 'Middlesbrough', spawn: { x: 5, y: 5 }, channel: 'uklife:middlesbrough' };

describe('save v3 (per-city life)', () => {
  it('migrates a v2 Peckwell save to v3 without losing pos/home/job', () => {
    const v2 = { ...newSave('V2', randomAvatar()), version: 2, pos: { x: 12, y: 20 }, home: 'studio', rent: 295, job: 'barista', jobLevel: 3, jobXp: 60, money: 777 } as unknown as Record<string, unknown>;
    delete v2.city; delete v2.posByCity; delete v2.homeByCity; delete v2.jobByCity; delete v2.cityLife;
    const s = migrate(v2)!;
    expect(s.version).toBe(3);
    expect(s.city).toBe('peckwell');
    expect(s.money).toBe(777);
    expect(s.pos).toEqual({ x: 12, y: 20 });
    expect(s.posByCity.peckwell).toEqual({ x: 12, y: 20 });
    expect(s.homeByCity.peckwell).toBe('studio');
    expect(s.jobByCity.peckwell).toBe('barista');
    expect(s.cityLife.peckwell).toMatchObject({ home: 'studio', rent: 295, job: 'barista', jobLevel: 3, jobXp: 60 });
  });

  it('repairs wonky v3 city data and drops unknown cities', () => {
    const raw = { ...newSave('X', randomAvatar()), city: 'atlantis', cityLife: { atlantis: { pos: { x: 1, y: 1 }, home: 'onebed', job: 'bus' }, peckwell: { pos: { x: 'east', y: 2 }, home: 'castle', job: 'wizard', jobLevel: 99 } } };
    const s = migrate(raw)!;
    expect(s.city).toBe('peckwell');
    expect(s.cityLife.atlantis).toBeUndefined();
    expect(s.cityLife.peckwell.home).toBe(s.home); // mirrors win for current city
    expect(s.jobLevel).toBeLessThanOrEqual(5);
  });

  it('travel parks one city life and restores it on return; money/skills are global', () => {
    const s = newSave('Traveller', randomAvatar());
    s.pos = { x: 30, y: 19 };
    s.home = 'flatshare'; s.rent = 165; s.arrears = 1; s.meter = 8; s.damp = 40;
    s.job = 'barista'; s.jobLevel = 3; s.jobXp = 70;
    s.money = 500; s.skills.charm = 4;
    expect(switchCity(s, BORO)).toBe(true);
    expect(s.city).toBe('middlesbrough');
    expect(s.pos).toEqual({ x: 5, y: 5 }); // Boro spawn, fresh start there
    expect(s.home).toBe('sofa');
    expect(s.job).toBeNull();
    expect(s.money).toBe(500);
    expect(s.skills.charm).toBe(4);
    // live a bit in Boro
    s.pos = { x: 9, y: 9 }; s.home = 'studio'; s.rent = 130; s.job = 'rider'; s.jobLevel = 2;
    expect(switchCity(s, PECKWELL)).toBe(true);
    expect(s.pos).toEqual({ x: 30, y: 19 });
    expect(s.home).toBe('flatshare');
    expect(s.rent).toBe(165);
    expect(s.arrears).toBe(1);
    expect(s.job).toBe('barista');
    expect(s.jobLevel).toBe(3);
    expect(switchCity(s, BORO)).toBe(true);
    expect(s.pos).toEqual({ x: 9, y: 9 });
    expect(s.home).toBe('studio');
    expect(s.job).toBe('rider');
    expect(switchCity(s, BORO)).toBe(false); // already there
    expect(s.homeByCity).toEqual({ peckwell: 'flatshare', middlesbrough: 'studio' });
    expect(s.jobByCity).toEqual({ peckwell: 'barista', middlesbrough: 'rider' });
  });

  it('syncCityLife snapshots mirrors; newSave honours a known city, falls back otherwise', () => {
    const s = newSave('S', randomAvatar(), 'nowhere');
    expect(s.city).toBe('peckwell');
    s.pos = { x: 1, y: 2 }; s.home = 'onebed';
    syncCityLife(s);
    expect(s.posByCity.peckwell).toEqual({ x: 1, y: 2 });
    expect(s.homeByCity.peckwell).toBe('onebed');
  });

  it('city select lists Peckwell playable and Middlesbrough coming soon', () => {
    expect(CITY_OPTIONS.find((c) => c.id === 'peckwell')?.available).toBe(true);
    expect(CITY_OPTIONS.find((c) => c.id === 'middlesbrough')?.available).toBe(false);
    expect(cityById('middlesbrough')).toBe(PECKWELL); // no def yet: fallback, never selectable
  });
});

describe('wire: PlayerState.city + social city tags', () => {
  const base = { id: 'a.1', name: 'Al', avatar: {}, x: 3, y: 4 };
  it('legacy players default to Peckwell; unknown cities are dropped', () => {
    expect(sanitizePlayer(base)!.city).toBe('peckwell');
    expect(sanitizePlayer({ ...base, city: 'peckwell' })!.city).toBe('peckwell');
    expect(sanitizePlayer({ ...base, city: 'middlesbrough' })).toBeNull(); // not a playable def yet
    expect(sanitizePlayer({ ...base, city: 'atlantis' })).toBeNull();
    expect(sanitizePlayer({ ...base, x: PECKWELL.size.w + 1 })).toBeNull();
  });
  it('posts/likes/say/act keep their city tag; DMs stay untagged (global)', () => {
    const post = sanitizeSocial({ t: 'post', id: 'p', from: 'x', name: 'Bob', text: 'hi', city: 'peckwell' })!;
    expect(post.t === 'post' && post.city).toBe('peckwell');
    const dm = sanitizeSocial({ t: 'dm', id: 'd', from: 'x', name: 'Bob', to: 'me', text: 'hi', city: 'peckwell' })!;
    expect('city' in dm).toBe(false);
  });
});

class FakeTransport implements Transport {
  readonly mode = 'local' as const;
  sentState: PlayerState[] = [];
  sentSocial: SocialWire[] = [];
  handlers: NetHandlers | null = null;
  stopped = false;
  async start(_me: PlayerState, h: NetHandlers) { this.handlers = h; }
  sendState(p: PlayerState) { this.sentState.push(p); }
  sendSocial(m: SocialWire) { this.sentSocial.push(m); }
  stop() { this.stopped = true; }
}

describe('CompositeTransport (per-city channel + global DMs)', () => {
  it('routes state/Natter to the city channel and DMs to global', async () => {
    const cityT = new FakeTransport();
    const globalT = new FakeTransport();
    const t = new CompositeTransport(cityT, globalT);
    const got: SocialWire[] = [];
    let count = 0;
    const me: PlayerState = { id: 'me.1', name: 'Me', avatar: randomAvatar(), x: 1, y: 2, facing: 'down', moving: false, city: 'peckwell' };
    await t.start(me, { onState: () => {}, onLeave: () => {}, onSocial: (m) => got.push(m), onCount: (n) => (count = n) });
    t.sendState(me);
    t.sendSocial({ t: 'post', id: 'p1', from: 'me', name: 'Me', text: 'hi', ts: 1, city: 'peckwell' });
    t.sendSocial({ t: 'dm', id: 'd1', from: 'me', name: 'Me', to: 'bob', text: 'psst', ts: 1 });
    expect(cityT.sentState).toHaveLength(1);
    expect(cityT.sentSocial.map((m) => m.t)).toEqual(['post']);
    expect(globalT.sentSocial.map((m) => m.t)).toEqual(['dm']);
    // incoming: global posts are dropped, global DMs + city traffic pass, count is per-city
    globalT.handlers!.onSocial({ t: 'post', id: 'p2', from: 'bob', name: 'Bob', text: 'wrong channel', ts: 1 });
    globalT.handlers!.onSocial({ t: 'dm', id: 'd2', from: 'bob', name: 'Bob', to: 'me', text: 'any city?', ts: 1 });
    cityT.handlers!.onCount(3);
    globalT.handlers!.onCount(99);
    expect(got.map((m) => m.id)).toEqual(['d2']);
    expect(count).toBe(3);
    t.stop();
    expect(cityT.stopped && globalT.stopped).toBe(true);
  });
});

describe('SocialStore: Natter per city, DMs global', () => {
  // node test env has no localStorage; SocialStore persists through it
  const backing = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => void backing.set(k, v),
    removeItem: (k: string) => void backing.delete(k),
  };
  const me = { id: 'me1', name: 'Me', avatar: randomAvatar() };
  it('tags outgoing posts, filters incoming by city, threads survive travel', () => {
    const key = 'test.stage3.' + Math.random();
    const peck = new SocialStore(key, me, 'peckwell');
    const sent: SocialWire[] = [];
    peck.sender = (m) => sent.push(m);
    expect(peck.post('Peckwell news')).toBeNull();
    expect(sent[0]).toMatchObject({ t: 'post', city: 'peckwell' });
    peck.receive({ t: 'post', id: 'b1', from: 'bob1', name: 'Bob', text: 'Boro news', ts: Date.now(), city: 'middlesbrough' });
    peck.receive({ t: 'post', id: 'p9', from: 'bob1', name: 'Bob', text: 'More Peckwell', ts: Date.now(), city: 'peckwell' });
    peck.receive({ t: 'dm', id: 'd9', from: 'bob1', name: 'Bob', to: 'me1', text: 'see you in Boro', ts: Date.now() });
    expect(peck.getSnapshot().posts.map((p) => p.text)).toEqual(['More Peckwell', 'Peckwell news']);
    peck.persist();
    // travel: same storage, new city — feed swaps, DM thread stays
    const boro = new SocialStore(key, me, 'middlesbrough');
    expect(boro.getSnapshot().posts).toHaveLength(0);
    expect(boro.getSnapshot().threads[0].msgs[0].text).toBe('see you in Boro');
    boro.receive({ t: 'post', id: 'b2', from: 'bob1', name: 'Bob', text: 'Boro news', ts: Date.now(), city: 'middlesbrough' });
    expect(boro.getSnapshot().posts.map((p) => p.text)).toEqual(['Boro news']);
  });
});
