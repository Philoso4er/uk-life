// Pop-up cards (random events, invites, rent/payment summaries) must not
// ambush a player mid-walk: the modal backdrop covers Go in / Leave / zoom
// and setPaused() stops the walk dead. Cards queue instead and surface the
// moment the player stops moving. Urgent cards (passed out) and cards that
// are the direct result of a choice the player just made still show at once
// because the player is already standing still then.
export interface PopupGate {
  /** player is currently walking/jogging/riding */
  moving: boolean;
  /** a journey overlay (train/bus/flight) is on screen */
  travelling?: boolean;
  /** bypass the queue (e.g. you passed out — the world already moved you) */
  urgent?: boolean;
}

export function shouldShowPopup(gate: PopupGate): boolean {
  if (gate.urgent) return true;
  return !gate.moving && !gate.travelling;
}

/** Label for the little non-modal "waiting" pill, or null when nothing waits. */
export function queuedPopupLabel(queued: number): string | null {
  if (queued <= 0) return null;
  return queued === 1 ? '📩 1 update waiting — stop to read' : `📩 ${queued} updates waiting — stop to read`;
}
