import { useEffect, useState, useSyncExternalStore } from 'react';
import { accountSync, maskEmail, type LifeSummary } from '../net/sync';
import { money } from '../game/economy';

const STATUS_LABEL: Record<string, string> = {
  unavailable: 'Accounts not configured',
  'signed-out': 'Not signed in — progress saved on this device',
  checking: 'Checking cloud save…',
  synced: 'Synced ✓',
  saving: 'Saving…',
  dirty: 'Saved on this device — will sync',
  conflict: 'Conflict — choose below',
  choose: 'Choose which life to keep',
  error: 'Cloud unreachable — playing on this device',
};

function LifeCard({ title, life }: { title: string; life: LifeSummary | null }) {
  if (!life) return null;
  return (
    <div className="life-card">
      <b>{title}: {life.name}</b>
      <span className="muted small">
        {life.city} · {money(life.money)} · {life.shifts} shifts{life.streak > 1 ? ` · 🔥 ${life.streak}` : ''} · last played {new Date(life.lastPlayed).toLocaleString('en-GB')}
      </span>
    </div>
  );
}

/** Sign-in + sync status. Compact on the title screen, full in Settings. Never a gate. */
export function AccountPanel({ compact = false }: { compact?: boolean }) {
  const acct = useSyncExternalStore(accountSync.subscribe, accountSync.getSnapshot);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Full panel (Settings) is an explicit visit: a choice deferred on
  // checkout return may surface here. The compact title line only
  // surfaces it when tapped open, below.
  useEffect(() => { if (!compact) accountSync.revealDeferredChoice(); }, [compact]);

  if (acct.status === 'unavailable') return null;
  const signedIn = acct.status !== 'signed-out';
  const needsChoice = acct.status === 'conflict' || acct.status === 'choose';

  const run = async (fn: () => Promise<string | null>) => {
    setBusy(true);
    setErr(await fn());
    setBusy(false);
  };

  if (compact && !open && !needsChoice) {
    return (
      <button className="account-line" onClick={() => { accountSync.revealDeferredChoice(); setOpen(true); }}>
        {signedIn
          ? `☁️ Synced as ${maskEmail(acct.email)} · ${STATUS_LABEL[acct.status]}`
          : '☁️ Sign in to sync your life across devices (optional)'}
      </button>
    );
  }

  return (
    <div className="account-panel">
      {!compact ? <div className="section-label">Account & cloud save</div> : null}
      <p className="muted small">
        {signedIn ? <>Signed in as <b>{acct.email}</b> · {STATUS_LABEL[acct.status]}</> : STATUS_LABEL[acct.status]}
        {acct.lastSyncedAt ? ` · last synced ${new Date(acct.lastSyncedAt).toLocaleTimeString('en-GB')}` : ''}
      </p>
      {acct.message ? <p className="small">{acct.message}</p> : null}
      {err ? <p className="small account-err">{err}</p> : null}

      {needsChoice ? (
        <div className="account-choices">
          <LifeCard title="This device" life={acct.localLife} />
          <LifeCard title="Cloud" life={acct.cloudLife} />
          <div className="btn-row">
            <button className="btn btn-primary btn-small" disabled={busy} onClick={() => void run(async () => { await accountSync.resolveChoice('local'); return null; })}>
              Keep this device’s life
            </button>
            {acct.cloudLife ? (
              <button className="btn btn-ghost btn-small" disabled={busy} onClick={() => void run(async () => { await accountSync.resolveChoice('cloud'); return null; })}>
                Keep cloud life
              </button>
            ) : (
              <button className="btn btn-ghost btn-small" disabled={busy} onClick={() => void run(async () => { await accountSync.resolveChoice('unsynced'); return null; })}>
                Keep playing unsynced
              </button>
            )}
          </div>
          <p className="muted small">The life you don’t pick is backed up, not deleted.</p>
        </div>
      ) : !signedIn ? (
        <form
          className="account-form"
          onSubmit={(e) => { e.preventDefault(); void run(() => accountSync.signIn(email)); }}
        >
          <label className="field">
            <span>Email for a sign-in link (no password). 13+ only. We store your email + game save; delete any time in Settings.</span>
            <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button className="btn btn-primary btn-small" disabled={busy} type="submit">
            {acct.linkSentTo ? 'Resend sign-in link' : 'Email me a sign-in link'}
          </button>
          {acct.linkSentTo ? (
            <div className="account-code">
              <label className="field">
                <span>Link opened in the wrong browser? Type the 6-digit code from the email:</span>
                <input inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <button type="button" className="btn btn-ghost btn-small" disabled={busy || code.trim().length < 6}
                onClick={() => void run(() => accountSync.verifyCode(acct.linkSentTo!, code))}>
                Use code
              </button>
            </div>
          ) : null}
        </form>
      ) : (
        <div className="btn-row">
          <button className="btn btn-ghost btn-small" disabled={busy} onClick={() => void run(async () => { await accountSync.syncNow(); return null; })}>
            Sync now
          </button>
          <button className="btn btn-ghost btn-small" disabled={busy}
            onClick={() => {
              const keep = confirm('Sign out? OK = keep this life on this device. Cancel = remove it from this device (cloud copy stays).');
              void accountSync.signOut(keep);
            }}>
            Sign out
          </button>
          {!compact ? (
            <>
              <button className="btn btn-ghost btn-small" onClick={() => accountSync.exportSave()}>Export save</button>
              <button className="btn btn-danger btn-small" disabled={busy}
                onClick={() => {
                  if (confirm('Delete your account and cloud save permanently? The life on this device stays.'))
                    void run(() => accountSync.deleteAccount());
                }}>
                Delete account
              </button>
            </>
          ) : null}
        </div>
      )}
      {compact ? (
        <button className="account-line" onClick={() => setOpen(false)}>Close</button>
      ) : (
        <p className="muted small">Reset save (below) only clears this device — a synced life will download again. Delete account removes the cloud copy.</p>
      )}
    </div>
  );
}
