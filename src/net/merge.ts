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
  /** fingerprint of an upload this device dispatched whose ack may have
   *  been lost (page navigated to Stripe checkout, tab closed, …). If the
   *  cloud holds exactly this content, the revision bump was our own
   *  upload landing — local is its descendant, not a divergence. */
  pendingFingerprint?: string;
}

export interface CloudInfo {
  characterId: string;
  revision: number;
  /** fingerprint of the cloud save content, when readable */
  fingerprint?: string;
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
  local: { id: string; fingerprint?: string } | null,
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
  const localFp = local.fingerprint;
  const cloudFp = cloud.fingerprint;
  // Identical content is in sync whatever the revision/dirty flags say
  // (e.g. our upload landed but the ack was lost to a checkout redirect).
  if (localFp && cloudFp && localFp === cloudFp) return { kind: 'in-sync' };
  const mine = meta && meta.userId === userId && meta.characterId === local.id ? meta : null;
  if (!mine) {
    // never synced this character on this device/account: can't prove either
    // side is newer (client clocks don't count) -> ask
    return { kind: 'conflict' };
  }
  // Cloud content is exactly what this device last synced, or exactly an
  // upload this device dispatched (lost ack / another tab of this device
  // uploaded while checkout was open in a new tab): the revision bump is
  // ours, and the local save — which kept ticking — is its descendant.
  // Upload silently; this is not a divergence and must not prompt.
  if (cloudFp && localFp && localFp !== cloudFp &&
      (cloudFp === mine.fingerprint || cloudFp === mine.pendingFingerprint))
    return { kind: 'upload' };
  // Local content is exactly what we last synced: only the cloud moved
  // (a stale shared dirty flag from another tab must not fake a conflict).
  if (localFp && mine.fingerprint && localFp === mine.fingerprint)
    return cloud.revision !== mine.baseRevision || (cloudFp && cloudFp !== mine.fingerprint)
      ? { kind: 'download' }
      : { kind: 'in-sync' };
  const cloudChanged = cloud.revision !== mine.baseRevision;
  const localChanged = !!mine.dirty || !!(localFp && mine.fingerprint && localFp !== mine.fingerprint);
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
