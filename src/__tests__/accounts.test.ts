import { describe, expect, it } from 'vitest';
import { decideMerge, saveFingerprint, type SyncMeta } from '../net/merge';
import { migrate, newSave } from '../game/economy';
import { randomAvatar } from '../game/avatar';

const USER = 'user-1';
const meta = (over: Partial<SyncMeta> = {}): SyncMeta => ({
  userId: USER, characterId: 'char-a', baseRevision: 3, dirty: false, ...over,
});
const local = { id: 'char-a' };
const cloud = { characterId: 'char-a', revision: 3 };

describe('first-login merge (cases A–F)', () => {
  it('A: no cloud + local life -> claim it', () => {
    expect(decideMerge(local, null, null, USER).kind).toBe('claim');
  });
  it('B: no cloud + no local -> await creator, upload on first write', () => {
    expect(decideMerge(null, null, null, USER).kind).toBe('await-local');
  });
  it('C: cloud + no local -> download', () => {
    expect(decideMerge(null, cloud, null, USER).kind).toBe('download');
  });
  it('D: same character, neither changed -> in sync', () => {
    expect(decideMerge(local, cloud, meta(), USER).kind).toBe('in-sync');
  });
  it('D: same character, local only changed -> upload', () => {
    expect(decideMerge(local, cloud, meta({ dirty: true }), USER).kind).toBe('upload');
  });
  it('D: same character, cloud only changed -> download', () => {
    expect(decideMerge(local, { ...cloud, revision: 4 }, meta(), USER).kind).toBe('download');
  });
  it('D: same character, both changed -> conflict prompt, never silent overwrite', () => {
    expect(decideMerge(local, { ...cloud, revision: 4 }, meta({ dirty: true }), USER).kind).toBe('conflict');
  });
  it('D: same character but never synced here -> conflict (clocks do not arbitrate)', () => {
    expect(decideMerge(local, cloud, null, USER).kind).toBe('conflict');
  });
  it('E: different characters -> player chooses', () => {
    expect(decideMerge(local, { characterId: 'char-b', revision: 1 }, null, USER).kind).toBe('choose');
    expect(decideMerge(local, { characterId: 'char-b', revision: 1 }, meta(), USER).kind).toBe('choose');
  });
  it('F: local life belongs to a different account, no cloud here -> foreign, never auto-claim', () => {
    expect(decideMerge(local, null, meta({ userId: 'user-2' }), USER).kind).toBe('foreign');
  });
  it('F: foreign local + cloud life for this account -> choose', () => {
    expect(decideMerge(local, { characterId: 'char-b', revision: 2 }, meta({ userId: 'user-2' }), USER).kind).toBe('choose');
  });
});

describe('checkout-return false conflicts (lost ack / second tab)', () => {
  // Regression: signed-in player tops up via Stripe (new tab), game tab
  // keeps ticking/uploading, return tab reconciles. The cloud revision
  // bump was this device's own upload — never a device/cloud prompt.
  it('cloud holds our dispatched upload (ack lost to Stripe redirect), local ticked on -> upload silently', () => {
    const m = meta({ dirty: true, fingerprint: 'A', pendingFingerprint: 'B' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'C' }, { characterId: 'char-a', revision: 4, fingerprint: 'B' }, m, USER).kind).toBe('upload');
  });
  it('cloud content is exactly what we last synced, revision bumped by our other tab, local changed -> upload', () => {
    const m = meta({ dirty: true, fingerprint: 'A' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'C' }, { characterId: 'char-a', revision: 4, fingerprint: 'A' }, m, USER).kind).toBe('upload');
  });
  it('identical content both sides -> in-sync even with dirty flag and revision drift', () => {
    const m = meta({ dirty: true, fingerprint: 'A', pendingFingerprint: 'B' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'B' }, { characterId: 'char-a', revision: 4, fingerprint: 'B' }, m, USER).kind).toBe('in-sync');
  });
  it('local unchanged since sync, stale shared dirty flag, cloud moved -> download, no prompt', () => {
    const m = meta({ dirty: true, fingerprint: 'A' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'A' }, { characterId: 'char-a', revision: 4, fingerprint: 'B' }, m, USER).kind).toBe('download');
  });
  it('genuine divergence (cloud content is neither last-synced nor our dispatched upload) -> still conflict', () => {
    const m = meta({ dirty: true, fingerprint: 'A', pendingFingerprint: 'B' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'C' }, { characterId: 'char-a', revision: 4, fingerprint: 'X' }, m, USER).kind).toBe('conflict');
  });
  it('credit landed locally while signed out of sync loop (dirty flag never set), cloud unchanged -> upload', () => {
    const m = meta({ dirty: false, fingerprint: 'A' });
    expect(decideMerge({ id: 'char-a', fingerprint: 'C' }, { characterId: 'char-a', revision: 3, fingerprint: 'A' }, m, USER).kind).toBe('upload');
  });
});

describe('save fingerprint', () => {
  it('ignores lastSeen (writeSave touches it every few seconds)', () => {
    const s = newSave('Dee', randomAvatar());
    expect(saveFingerprint(s)).toBe(saveFingerprint({ ...s, lastSeen: s.lastSeen + 99999 }));
    expect(saveFingerprint(s)).not.toBe(saveFingerprint({ ...s, money: s.money + 1 }));
  });
  it('downloaded junk save goes through migrate() without crashing', () => {
    expect(migrate(null)).toBeNull();
    expect(migrate({ nonsense: true })).toBeNull();
    const s = migrate({ ...newSave('Cloud', randomAvatar()), money: 'lots', city: 'atlantis' });
    expect(s?.name).toBe('Cloud');
    expect(s?.city).toBe('peckwell');
  });
});
