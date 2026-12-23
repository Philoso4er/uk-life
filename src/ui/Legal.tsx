import { useState } from 'react';

// In-game privacy/terms. Plain-English summary; the full static pages at
// /privacy.html and /terms.html are the canonical versions (also what a
// payment provider / app review can link to). Keep the three in sync —
// tests assert the key promises appear in all of them.
export type LegalPage = 'privacy' | 'terms';

export function LegalContent({ page }: { page: LegalPage }) {
  if (page === 'privacy')
    return (
      <div className="legal-body">
        <p><b>Short version:</b> UK Life is a fictional game. We collect as little as possible, we never sell your data, and game money is not real money.</p>
        <h3>What stays on your device</h3>
        <p>Your character, save, settings and local social history live in your browser storage. Deleting site data deletes them. Anonymous play needs no account and sends no save anywhere.</p>
        <h3>Accounts & cloud save (optional)</h3>
        <p>If you sign in, your email is used only to send a magic sign-in link and identify your cloud save (via Supabase). Your email is never shown to other players, never put in multiplayer presence, and never sold. You can delete your account and cloud save in Settings.</p>
        <h3>Multiplayer</h3>
        <p>Other players can see your character name, look, city and in-game position, plus anything you post on Natter or send in DMs. Don’t share personal details in chat. Muting and DM opt-out are in Settings.</p>
        <h3>Analytics</h3>
        <p>Off unless a collector is configured at build time. If on, it is anonymous counts only (never name, email or save) and can be switched off in Settings.</p>
        <h3>Payments (when live)</h3>
        <p>Card payments are handled by Stripe on Stripe’s pages — card details never touch this game. We keep the order reference needed to fulfil a billboard booking or top-up and reconcile refunds.</p>
        <h3>Children</h3>
        <p>UK Life is a general-audience game with mild British humour and fictional alcohol references. It is not directed at children under 13; account holders should be old enough to agree to these terms where they live.</p>
        <p className="muted small">Full text: <a href="/privacy.html" target="_blank" rel="noreferrer">privacy.html</a></p>
      </div>
    );
  return (
    <div className="legal-body">
      <p><b>Short version:</b> be decent, don’t cheat other players, and remember every place, business and pint price here is fictional/parody.</p>
      <h3>The game</h3>
      <p>UK Life is a fictional life sim. Peckwell is invented; real place names are used for flavour and businesses are parodies. Nothing here is financial, benefits or legal advice.</p>
      <h3>Game money & top-ups</h3>
      <p>In-game pounds have no cash value, cannot be withdrawn, transferred for real money, or refunded once credited and spent, except where consumer law says otherwise. Top-ups (when live) are credited only after verified payment.</p>
      <h3>Casino floor & betting</h3>
      <p>Casino-style games (slots, roulette-lite, scratchcards, betting) use in-game money only: stakes cannot be bought with real money for gambling, winnings have no cash value and cannot be withdrawn. Hard daily caps, cooldowns and a self-exclusion lock apply in-game. If gambling stops being fun in real life, visit BeGambleAware.org or call the National Gambling Helpline on 0808 8020 133.</p>
      <h3>Billboard advertising</h3>
      <p>Booked billboards are labelled as advertising in-world. Creative must be lawful, not misleading, and suitable for a general audience; we may reject or remove ads and refund unused weeks. Footfall figures are estimates, not guarantees.</p>
      <h3>Behaviour</h3>
      <p>No harassment, hate speech, scams, impersonation or sharing other people’s personal data in Natter/DMs. We may mute, remove content or restrict accounts that break this.</p>
      <h3>Availability</h3>
      <p>The game is provided “as is”. Saves can be lost if you clear browser data without an account; cloud save is best-effort. Features and prices may change.</p>
      <p className="muted small">Full text: <a href="/terms.html" target="_blank" rel="noreferrer">terms.html</a></p>
    </div>
  );
}

/** Privacy / Terms buttons + expandable panel, for title screen & Settings. */
export function LegalLinks({ compact = false }: { compact?: boolean }) {
  const [page, setPage] = useState<LegalPage | null>(null);
  return (
    <div className={'legal-links' + (compact ? ' legal-compact' : '')}>
      <div className="btn-row legal-row">
        <button className="btn btn-ghost btn-small" aria-expanded={page === 'privacy'} onClick={() => setPage(page === 'privacy' ? null : 'privacy')}>Privacy</button>
        <button className="btn btn-ghost btn-small" aria-expanded={page === 'terms'} onClick={() => setPage(page === 'terms' ? null : 'terms')}>Terms</button>
        <span className="muted small">Fictional places · parody businesses · game money isn’t real</span>
      </div>
      {page ? (
        <div className="legal-panel" role="region" aria-label={page === 'privacy' ? 'Privacy summary' : 'Terms summary'}>
          <LegalContent page={page} />
        </div>
      ) : null}
    </div>
  );
}
