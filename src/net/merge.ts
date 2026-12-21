/**
 * First-login / reconnect merge decision — pure function, unit-tested.
 * Cases A–F from the accounts scope: no case silently overwrites a life.
 */
export interface SyncMeta {
  userId: string;
  characterId: string;
  /** cloud revision at last successful sync; 0 = never synced */
  baseRevision: number;
  /** local save changed since baseRevision */
  dirty: boolean;
  /** fingerprint of the save as last synced (excl. lastSeen) */
  fingerprint?: string;
}

export interface CloudInfo {
  characterId: string;
  revision: number;
}

export type MergeDecision =
  | { kind: 'claim' } // A: no cloud, local exists -> upload local as the account's character
  | { kind: 'await-local' } // B: no cloud, no local -> creator first, upload on first write
  | { kind: 'download' } // C / D cloud-only-changed
  | { kind: 'upload' } // D local-only-changed
  | { kind: 'in-sync' } // D neither changed
  | { kind: 'conflict' } // D both changed, same character -> prompt
  | { kind: 'choose' } // E: different characters -> player picks, loser archived
  | { kind: 'foreign' }; // F: local life belongs to a different account, no cloud here -> prompt, never auto-upload

export function decideMerge(
  local: { id: string } | null,
  cloud: CloudInfo | null,
  meta: SyncMeta | null,
  userId: string,
): MergeDecision {
  const foreign = !!(meta && meta.userId !== userId && local && meta.characterId === local.id);
  if (!cloud) {
    if (!local) return { kind: 'await-local' };
    if (foreign) return { kind: 'foreign' };
    return { kind: 'claim' };
  }
  if (!local) return { kind: 'download' };
  if (cloud.characterId !== local.id) return { kind: 'choose' };
  // same character both sides
  const base = meta && meta.userId === userId && meta.characterId === local.id ? meta.baseRevision : null;
  if (base === null) {
    // never synced this character on this device/account: can't prove either
    // side is newer (client clocks don't count) -> ask, unless fingerprints match
    return { kind: 'conflict' };
  }
  const cloudChanged = cloud.revision !== base;
  const localChanged = !!meta?.dirty;
  if (cloudChanged && localChanged) return { kind: 'conflict' };
  if (cloudChanged) return { kind: 'download' };
  if (localChanged) return { kind: 'upload' };
  return { kind: 'in-sync' };
}

/** Fingerprint ignoring volatile fields writeSave touches every few seconds. */
export function saveFingerprint(save: unknown): string {
  if (!save || typeof save !== 'object') return '';
  const { lastSeen: _lastSeen, ...rest } = save as Record<string, unknown>;
  return JSON.stringify(rest);
}
