import type { SupabaseClient, User } from '@supabase/supabase-js';
import { SAVE_KEY, loadSave, migrate, saveListeners, writeSave } from '../game/economy';
import type { SaveState } from '../game/types';
import { cityById } from '../game/cities';
import { getSupabaseClient, hasSupabase } from './client';
import { decideMerge, saveFingerprint, type SyncMeta } from './merge';

/**
 * Accounts + cloud save. Anonymous play is untouched: with no env vars or no
 * session this module does nothing. Local save stays the always-playable
 * cache; sync is debounced, revision-checked, and never blocks play.
 * Email is never sent over Realtime or shown to other players.
 */

export type SyncStatus =
  | 'unavailable' // no Supabase env vars
  | 'signed-out'
  | 'checking'
  | 'synced'
  | 'saving'
  | 'dirty' // local changes waiting / offline, will sync
  | 'conflict' // same character changed both sides — player must choose
  | 'choose' // different characters (or foreign local) — player must choose
  | 'error';

export interface LifeSummary {
  name: string;
  city: string;
  money: number;
  shifts: number;
  streak: number;
  lastPlayed: number;
}

export interface AccountState {
  status: SyncStatus;
  email: string | null;
  message: string | null;
  linkSentTo: string | null;
  /** set when status is conflict/choose */
  localLife: LifeSummary | null;
  cloudLife: LifeSummary | null;
  lastSyncedAt: number | null;
  /** A real conflict/choose exists but its prompt is deferred (checkout
   *  return must not ambush the player); revealed when they open Account. */
  choiceDeferred?: boolean;
}

const META_KEY = 'uklife.sync';
const DEBOUNCE_MS = 3000;
const MAX_DIRTY_MS = 30000;

interface CloudRow {
  character_id: string;
  save: unknown;
  save_version: number;
  revision: number;
  updated_at: string;
}

const summarise = (s: SaveState): LifeSummary => ({
  name: s.name,
  city: cityById(s.city).shortName,
  money: Math.round(s.money),
  shifts: s.shifts,
  streak: s.streak.count,
  lastPlayed: s.lastSeen,
});

function readMeta(): SyncMeta | null {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as SyncMeta;
    return m && typeof m.userId === 'string' && typeof m.characterId === 'string' ? m : null;
  } catch {
    return null;
  }
}
function writeMeta(m: SyncMeta | null) {
  try {
    if (m) localStorage.setItem(META_KEY, JSON.stringify(m));
    else localStorage.removeItem(META_KEY);
  } catch { /* private mode */ }
}
function backupLocalSave(reason: string) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) localStorage.setItem(`uklife.save.backup.${Date.now()}`, JSON.stringify({ reason, save: JSON.parse(raw) }));
  } catch { /* ignore */ }
}

class AccountSync {
  private state: AccountState = {
    status: hasSupabase() ? 'signed-out' : 'unavailable',
    email: null, message: null, linkSentTo: null,
    localLife: null, cloudLife: null, lastSyncedAt: null,
  };
  private listeners = new Set<() => void>();
  private client: SupabaseClient | null = null;
  private user: User | null = null;
  private cloud: CloudRow | null = null;
  private meta: SyncMeta | null = readMeta();
  private started = false;
  private applyingRemote = false;
  private uploadTimer: ReturnType<typeof setTimeout> | null = null;
  private dirtySince = 0;
  private uploading = false;
  private lastFocusCheck = 0;
  private deferChoicePrompt = false;
  private choiceRevealed = false;
  private pendingChoice: { status: 'conflict' | 'choose'; message: string; localLife: LifeSummary | null; cloudLife: LifeSummary | null } | null = null;
  /** App registers this so a downloaded life remounts the game. */
  onSaveReplaced: ((s: SaveState) => void) | null = null;

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getSnapshot = () => this.state;
  private set(patch: Partial<AccountState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  async init(opts: { deferChoicePrompt?: boolean } = {}) {
    // Checkout return: resume silently. A pre-existing session may sync,
    // but returning from Stripe must never sign anyone in (it can't — no
    // auth params in the return URL) nor ambush them with a device/cloud
    // choice; a genuine divergence is deferred until they open Account.
    if (opts.deferChoicePrompt) this.deferChoicePrompt = true;
    if (this.started || !hasSupabase()) return;
    this.started = true;
    saveListeners.add(this.onLocalWrite);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('online', this.onOnline);
    window.addEventListener('focus', this.onFocus);
    window.addEventListener('storage', this.onStorage);
    this.client = await getSupabaseClient();
    if (!this.client) return;
    this.client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      if (user?.id !== this.user?.id) {
        this.user = user;
        if (user) { this.set({ email: user.email ?? null }); void this.reconcile(); }
        else this.set({ status: 'signed-out', email: null, localLife: null, cloudLife: null });
      }
    });
    const { data } = await this.client.auth.getSession();
    this.user = data.session?.user ?? null;
    if (this.user) { this.set({ email: this.user.email ?? null }); await this.reconcile(); }
  }

  // ------------------------------------------------------------ auth
  async signIn(email: string): Promise<string | null> {
    if (!this.client) this.client = await getSupabaseClient();
    if (!this.client) return 'Accounts are not configured on this deployment.';
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return 'That email looks off — check it and try again.';
    const { error } = await this.client.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    });
    if (error) return 'Could not send the link. Wait a minute and try again.';
    this.set({ linkSentTo: clean, message: 'Link sent. Open it on this device, in this browser — or type the 6-digit code from the email below.' });
    return null;
  }

  async verifyCode(email: string, code: string): Promise<string | null> {
    if (!this.client) return 'Accounts are not configured.';
    const { error } = await this.client.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
    if (error) return 'That code did not work — check it, or request a fresh link.';
    this.set({ linkSentTo: null, message: null });
    return null; // onAuthStateChange reconciles
  }

  async signOut(keepLocal = true) {
    if (!this.client) return;
    await this.flushUpload().catch(() => undefined);
    await this.client.auth.signOut();
    this.user = null;
    this.cloud = null;
    if (!keepLocal) {
      backupLocalSave('sign-out-remove');
      try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
      writeMeta(null);
      this.meta = null;
      // reload so the game drops the removed life cleanly
      window.location.reload();
      return;
    }
    // keep the life; keep meta so a different account later is case F, not a silent claim
    this.set({ status: 'signed-out', email: null, message: 'Signed out. Your life stays on this device.', localLife: null, cloudLife: null });
  }

  async deleteAccount(): Promise<string | null> {
    if (!this.client || !this.user) return 'Not signed in.';
    const { error } = await this.client.rpc('delete_my_account');
    if (error) return 'Delete failed — try again, or contact support.';
    writeMeta(null);
    this.meta = null;
    this.cloud = null;
    await this.client.auth.signOut().catch(() => undefined);
    this.user = null;
    this.set({ status: 'signed-out', email: null, message: 'Account and cloud save deleted. The life on this device is untouched.', localLife: null, cloudLife: null });
    return null;
  }

  exportSave() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const blob = new Blob([raw], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'uk-life-save.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ------------------------------------------------------------ reconcile / merge
  private async fetchCloud(): Promise<CloudRow | null> {
    if (!this.client || !this.user) return null;
    const { data, error } = await this.client
      .from('saves')
      .select('character_id, save, save_version, revision, updated_at')
      .eq('user_id', this.user.id)
      .maybeSingle();
    if (error) throw error;
    return (data as CloudRow | null) ?? null;
  }

  async reconcile() {
    if (!this.client || !this.user) return;
    this.set({ status: 'checking', email: this.user.email ?? null, message: null });
    try {
      await this.client.realtime.setAuth().catch(() => undefined);
      this.cloud = await this.fetchCloud();
    } catch {
      this.set({ status: 'error', message: 'Could not reach your cloud save. Playing on this device; will retry.' });
      return;
    }
    // Another tab of this device (e.g. the game tab left open while
    // checkout ran in a new tab) may have uploaded and updated meta since
    // this instance booted — adopt the stored copy before deciding.
    const storedMeta = readMeta();
    if (storedMeta) this.meta = storedMeta;
    const local = loadSave();
    const cloudSave = this.cloud ? migrate(this.cloud.save) : null;
    const decision = decideMerge(
      local ? { id: local.id, fingerprint: saveFingerprint(local) } : null,
      this.cloud ? { characterId: this.cloud.character_id, revision: this.cloud.revision, fingerprint: cloudSave ? saveFingerprint(cloudSave) : undefined } : null,
      this.meta,
      this.user.id,
    );
    if (decision.kind !== 'conflict' && decision.kind !== 'choose' && decision.kind !== 'foreign') {
      this.pendingChoice = null;
    }
    switch (decision.kind) {
      case 'await-local':
        this.set({ status: 'synced', message: 'Signed in. Your new life will sync as you play.', choiceDeferred: false });
        return;
      case 'claim':
        await this.upload(local!, 0, 'Your life is now synced across devices.');
        return;
      case 'download':
        this.applyCloud();
        return;
      case 'upload':
        // Base on the cloud revision we just read: when the cloud content
        // is our own last-synced/dispatched snapshot, its revision may be
        // ahead of meta.baseRevision (lost ack) and the RPC guard expects it.
        await this.upload(local!, this.cloud?.revision ?? this.meta!.baseRevision);
        return;
      case 'in-sync': {
        // Adopt the cloud revision/fingerprint so a lost-ack upload does
        // not re-decide as a conflict on every boot.
        if (local && this.cloud && this.cloud.character_id === local.id) {
          this.meta = { userId: this.user.id, characterId: local.id, baseRevision: this.cloud.revision, dirty: false, fingerprint: saveFingerprint(local) };
          writeMeta(this.meta);
        }
        this.set({ status: 'synced', lastSyncedAt: Date.now(), choiceDeferred: false });
        return;
      }
      case 'conflict':
        this.presentChoice({
          status: 'conflict',
          message: 'This life changed on another device since you last synced. Which one wins? The other is backed up.',
          localLife: local ? summarise(local) : null,
          cloudLife: cloudSave ? summarise(cloudSave) : null,
        });
        return;
      case 'choose':
      case 'foreign':
        this.presentChoice({
          status: 'choose',
          message: decision.kind === 'foreign'
            ? 'The life on this device belongs to a different account. Use it for this account, or keep playing it unsynced?'
            : 'One character per account — you have a different life in the cloud. Pick one; the other is backed up.',
          localLife: local ? summarise(local) : null,
          cloudLife: cloudSave ? summarise(cloudSave) : null,
        });
        return;
    }
  }

  /** Surface a device/cloud choice — or, on checkout return, hold it
   *  quietly until the player opens Account. Nothing uploads meanwhile:
   *  onLocalWrite waits while a choice is pending, and the server revision
   *  guard blocks any stale write, so deferring cannot overwrite a life. */
  private presentChoice(choice: NonNullable<AccountSync['pendingChoice']>) {
    this.pendingChoice = choice;
    if (this.deferChoicePrompt && !this.choiceRevealed) {
      this.set({ status: 'dirty', message: 'Saved on this device — will sync.', localLife: null, cloudLife: null, choiceDeferred: true });
      return;
    }
    this.set({ ...choice, choiceDeferred: false });
  }

  /** Player explicitly opened Account: now the deferred choice may show. */
  revealDeferredChoice() {
    this.choiceRevealed = true;
    if (this.pendingChoice) this.set({ ...this.pendingChoice, choiceDeferred: false });
  }

  /** Player picked a side in conflict/choose/foreign. */
  async resolveChoice(side: 'local' | 'cloud' | 'unsynced') {
    if (!this.client || !this.user) return;
    this.pendingChoice = null;
    const local = loadSave();
    try {
      if (side === 'unsynced') {
        this.set({ status: 'dirty', message: 'Playing unsynced on this device. Sign in with the other account to sync this life.', localLife: null, cloudLife: null });
        return;
      }
      if (side === 'cloud') {
        backupLocalSave('merge-keep-cloud');
        this.applyCloud();
        return;
      }
      // side === local
      if (!local) return;
      if (this.cloud && this.cloud.character_id === local.id) {
        // conflict: back the cloud loser up, then force-write at its revision
        await this.backupCloud('conflict-use-device');
        await this.upload(local, this.cloud.revision, 'This device’s life is now the synced one.');
      } else if (this.cloud) {
        // replace cloud character: archive, delete row, claim local
        await this.backupCloud('merge-replace-cloud');
        const { error } = await this.client.from('saves').delete().eq('user_id', this.user.id);
        if (error) throw error;
        this.cloud = null;
        await this.upload(local, 0, 'This device’s life is now the synced one.');
      } else {
        await this.upload(local, 0, 'Your life is now synced across devices.');
      }
      this.set({ localLife: null, cloudLife: null });
    } catch {
      this.set({ status: 'error', message: 'That did not go through — nothing was overwritten. Try again.' });
    }
  }

  private async backupCloud(reason: string) {
    if (!this.client || !this.user || !this.cloud) return;
    await this.client.from('save_backups').insert({
      user_id: this.user.id, character_id: this.cloud.character_id,
      save: this.cloud.save, save_version: this.cloud.save_version, reason,
    });
  }

  private applyCloud() {
    if (!this.cloud || !this.user) return;
    const save = migrate(this.cloud.save);
    if (!save) {
      this.set({ status: 'error', message: 'Your cloud save could not be read. Playing on this device.' });
      return;
    }
    this.applyingRemote = true;
    try { writeSave(save); } finally { this.applyingRemote = false; }
    this.meta = { userId: this.user.id, characterId: save.id, baseRevision: this.cloud.revision, dirty: false, fingerprint: saveFingerprint(save) };
    writeMeta(this.meta);
    this.set({ status: 'synced', message: 'Cloud life loaded on this device.', localLife: null, cloudLife: null, lastSyncedAt: Date.now() });
    this.onSaveReplaced?.(save);
  }

  // ------------------------------------------------------------ upload path
  private onLocalWrite = (s: SaveState) => {
    if (this.applyingRemote || !this.user) return;
    if (this.pendingChoice || this.state.status === 'conflict' || this.state.status === 'choose') return; // wait for the player
    const fp = saveFingerprint(s);
    if (this.meta && this.meta.userId === this.user.id && this.meta.characterId === s.id && this.meta.fingerprint === fp && !this.meta.dirty) return;
    if (!this.meta || this.meta.characterId !== s.id || this.meta.userId !== this.user.id) {
      // new character while signed in (case B) or a swapped life: reconcile decides
      void this.reconcile();
      return;
    }
    this.meta = { ...this.meta, dirty: true };
    writeMeta(this.meta);
    if (!this.dirtySince) this.dirtySince = Date.now();
    this.set({ status: 'dirty' });
    this.scheduleUpload();
  };

  private scheduleUpload() {
    if (this.uploadTimer) clearTimeout(this.uploadTimer);
    const wait = Math.max(0, Math.min(DEBOUNCE_MS, this.dirtySince + MAX_DIRTY_MS - Date.now()));
    this.uploadTimer = setTimeout(() => { void this.flushUpload(); }, wait);
  }

  async flushUpload() {
    if (!this.user || !this.meta?.dirty || this.uploading) return;
    const local = loadSave();
    if (!local || local.id !== this.meta.characterId) return;
    await this.upload(local, this.meta.baseRevision);
  }

  /** Leaving for Stripe checkout: push any pending save first (bounded, so
   *  checkout never waits on the cloud) so the return tab reconciles
   *  against a settled revision instead of a half-finished upload.
   *  Anonymous players: no-op — checkout never signs anyone in. */
  async prepareForCheckout() {
    if (!this.user || this.pendingChoice) return;
    const local = loadSave();
    if (local && this.meta && this.meta.userId === this.user.id && this.meta.characterId === local.id &&
        saveFingerprint(local) !== this.meta.fingerprint && !this.meta.dirty) {
      this.meta = { ...this.meta, dirty: true };
      writeMeta(this.meta);
    }
    await Promise.race([
      this.flushUpload(),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  }

  private async upload(save: SaveState, expectedRevision: number, doneMessage?: string) {
    if (!this.client || !this.user || this.uploading) return;
    this.uploading = true;
    this.set({ status: 'saving' });
    // Record what we are about to dispatch, persisted before the RPC: if
    // the page navigates away (Stripe) after the server commits but before
    // the ack lands, reconcile can recognise the cloud content as our own
    // upload instead of prompting device-vs-cloud.
    if (this.meta && this.meta.userId === this.user.id && this.meta.characterId === save.id) {
      this.meta = { ...this.meta, pendingFingerprint: saveFingerprint(save) };
      writeMeta(this.meta);
    }
    try {
      const { data, error } = await this.client.rpc('upsert_save', {
        p_character_id: save.id,
        p_save: save,
        p_save_version: save.version,
        p_expected_revision: expectedRevision,
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        // revision conflict or different character in cloud: refetch and let merge decide
        this.uploading = false;
        await this.reconcile();
        return;
      }
      this.cloud = { character_id: save.id, save, save_version: save.version, revision: Number(row.revision), updated_at: row.updated_at };
      const uploadedFp = saveFingerprint(save);
      const current = loadSave();
      // The game kept ticking during the upload: stay dirty if the local
      // life has already moved past the snapshot we just synced.
      const stillDirty = !!(current && current.id === save.id && saveFingerprint(current) !== uploadedFp);
      this.meta = { userId: this.user.id, characterId: save.id, baseRevision: Number(row.revision), dirty: stillDirty, fingerprint: uploadedFp };
      writeMeta(this.meta);
      if (!stillDirty) this.dirtySince = 0;
      this.set({ status: stillDirty ? 'dirty' : 'synced', message: doneMessage ?? this.state.message, lastSyncedAt: Date.now(), choiceDeferred: false });
      if (stillDirty) this.scheduleUpload();
    } catch {
      // stay dirty; retry on online/next change. Play never blocks.
      if (this.meta) { this.meta = { ...this.meta, dirty: true }; writeMeta(this.meta); }
      this.set({ status: 'dirty', message: 'Offline or cloud unreachable — progress is safe on this device and will sync.' });
    } finally {
      this.uploading = false;
    }
  }

  async syncNow() {
    if (!this.user) return;
    await this.flushUpload();
    if (this.state.status === 'synced' || this.state.status === 'dirty') await this.reconcile();
  }

  // ------------------------------------------------------------ ambient triggers
  private onVisibility = () => {
    if (document.visibilityState === 'hidden') void this.flushUpload();
    else this.maybeFocusCheck();
  };
  private onOnline = () => { void this.flushUpload(); };
  private onFocus = () => this.maybeFocusCheck();
  private maybeFocusCheck() {
    if (!this.user || Date.now() - this.lastFocusCheck < 5 * 60 * 1000) return;
    this.lastFocusCheck = Date.now();
    if (!this.meta?.dirty) void this.reconcile();
  }
  private onStorage = (e: StorageEvent) => {
    // another tab wrote the save/meta: adopt its meta so tabs don't fight
    if (e.key === META_KEY) this.meta = readMeta();
  };
}

export const accountSync = new AccountSync();

export const maskEmail = (email: string | null) => {
  if (!email) return '';
  const [name, domain] = email.split('@');
  return `${name.slice(0, 1)}•••@${domain ?? ''}`;
};
