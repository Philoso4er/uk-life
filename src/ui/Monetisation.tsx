import { useMemo, useState } from 'react';
import {
  BILLBOARD_PRICE_PER_WEEK_GBP, BILLBOARD_WEEKS, CUSTOM_TOPUP_MAX_GBP, CUSTOM_TOPUP_MIN_GBP, TOPUP_GAME_MONEY_PER_GBP, TOPUP_PACKS,
  billboardTotal, checkoutLive, checkoutUrl, customTopupQuote, gbp,
  loadReservations, makeReservation, monetisationConfig, saveReservation,
  topupLive, validateEnquiry, type Reservation,
} from '../game/monetisation';
import { track } from '../game/analytics';

// Shared checkout tail for both flows: reserve first (reference + 48h hold,
// stored locally), then either a real Stripe Payment Link or an honest
// "not live yet — nothing charged" state. No card fields ever render here.
export function CheckoutTail({ reservation, link, liveLabel }: { reservation: Reservation; link: string; liveLabel: string }) {
  const [opened, setOpened] = useState(false);
  const url = checkoutUrl(link, reservation.reference, reservation.item);
  return (
    <div className="checkout-tail">
      <div className="stats">
        <div className="stat-row"><span>Reference</span><b>{reservation.reference}</b></div>
        <div className="stat-row"><span>Held until</span><b>{new Date(reservation.expiresAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</b></div>
        <div className="stat-row"><span>Total</span><b>{gbp(reservation.totalGbp)}</b></div>
      </div>
      {url ? (
        <>
          <a
            className="btn btn-primary btn-big checkout-btn"
            href={url}
            target="_blank"
            rel="noreferrer"
            onClick={() => { saveReservation({ ...reservation, status: 'checkout-opened' }); setOpened(true); track('checkout_opened', { kind: reservation.kind }); }}
          >
            {liveLabel} · {gbp(reservation.totalGbp)}
          </a>
          <p className="muted small">Payment happens on Stripe’s secure page — card details never touch UK Life. Keep your reference; fulfilment is confirmed after verified payment, not from this tab.</p>
          {opened ? <div className="notice">Checkout opened in a new tab. This reservation stays “pending verification” until payment is confirmed server-side.</div> : null}
        </>
      ) : (
        <div className="notice" role="status">
          <b>Checkout isn’t live yet — nothing has been charged.</b> Your reservation reference is saved on this device for 48 hours so booking is one tap when payments switch on.
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------- billboard flow
export function BillboardBooking({ cityName, slotId, slotName }: { cityName: string; slotId: string; slotName: string }) {
  const cfg = useMemo(() => monetisationConfig(), []);
  const [step, setStep] = useState<'enquire' | 'reserve'>('enquire');
  const [business, setBusiness] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState('');
  const [weeks, setWeeks] = useState<number>(2);
  const [errors, setErrors] = useState<string[]>([]);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const total = billboardTotal(weeks);

  const reserve = () => {
    const errs = validateEnquiry({ business, email, headline, weeks });
    setErrors(errs);
    if (errs.length) return;
    const r = makeReservation('billboard', `${cityName}:${slotId}:${weeks}w`, `${slotName} (${cityName}) · ${weeks} week${weeks > 1 ? 's' : ''} · “${headline.trim()}”`, total);
    saveReservation(r);
    setReservation(r);
    setStep('reserve');
    track('billboard_reserved', { weeks, live: checkoutLive(cfg) });
  };

  if (step === 'reserve' && reservation)
    return (
      <div>
        <p>Reserved for <b>{business.trim()}</b>: {reservation.label}. Creative is checked before it goes live and labelled as advertising in-world.</p>
        <CheckoutTail reservation={reservation} link={cfg.billboardLink} liveLabel="Pay with Stripe" />
        {!cfg.billboardLink && cfg.adsEmail ? (
          <p className="muted small">Want it sooner? Email <a href={`mailto:${cfg.adsEmail}?subject=${encodeURIComponent('UK Life billboard ' + reservation.reference)}`}>{cfg.adsEmail}</a> with your reference.</p>
        ) : null}
        <button className="btn btn-ghost" onClick={() => setStep('enquire')}>Edit enquiry</button>
      </div>
    );

  return (
    <form className="bb-form" onSubmit={(e) => { e.preventDefault(); reserve(); }}>
      <label className="field">
        <span>Business name</span>
        <input value={business} onChange={(e) => setBusiness(e.target.value)} maxLength={60} placeholder="e.g. Crumbs & Co. (real one)" autoComplete="organization" />
      </label>
      <label className="field">
        <span>Contact email</span>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@business.example" autoComplete="email" />
      </label>
      <label className="field">
        <span>Headline on the board (42 characters)</span>
        <input value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={42} placeholder="e.g. HOT SAUSAGE ROLLS THIS WAY" />
      </label>
      <p className="muted small">Fixed launch rate: <b>{gbp(BILLBOARD_PRICE_PER_WEEK_GBP)}/week</b> for every billboard, every city.</p>
      <div className="field">
        <span>How long?</span>
        <div className="btn-row" role="radiogroup" aria-label="Booking length">
          {BILLBOARD_WEEKS.map((w) => (
            <button key={w} type="button" role="radio" aria-checked={weeks === w} className={'btn ' + (weeks === w ? 'btn-primary' : 'btn-ghost')} onClick={() => setWeeks(w)}>
              {w} week{w > 1 ? 's' : ''} · {gbp(billboardTotal(w))}
            </button>
          ))}
        </div>
      </div>
      {errors.length ? (
        <div className="notice notice-bad" role="alert">{errors.map((e) => <div key={e}>{e}</div>)}</div>
      ) : null}
      <button className="btn btn-primary btn-big" type="submit">Reserve this slot · {gbp(total)}</button>
      <p className="muted small">
        {checkoutLive(cfg)
          ? 'Next step is Stripe checkout. The ad goes live after verified payment + a quick creative check.'
          : 'Payments aren’t switched on yet: reserving is free, sends nothing, and charges nothing.'}
      </p>
    </form>
  );
}

// ------------------------------------------------------------- top-up flow
export function Topups() {
  const cfg = useMemo(() => monetisationConfig(), []);
  const [packId, setPackId] = useState(TOPUP_PACKS[1].id);
  const [customAmount, setCustomAmount] = useState('');
  const [customError, setCustomError] = useState('');
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const isCustom = packId === 'custom';
  const pack = TOPUP_PACKS.find((p) => p.id === packId) ?? TOPUP_PACKS[0];
  const quote = customTopupQuote(customAmount);
  const priceGbp = isCustom ? (quote?.priceGbp ?? 0) : pack.priceGbp;
  const link = cfg.topupLinks[isCustom ? 'custom' : pack.id] || '';
  const live = topupLive(cfg, isCustom ? 'custom' : pack.id);
  const held = loadReservations().filter((r) => r.kind === 'topup');

  const choose = (id: string) => { setPackId(id); setReservation(null); setCustomError(''); };

  const reserve = () => {
    if (isCustom && !quote) {
      setCustomError(`Enter an amount from ${gbp(CUSTOM_TOPUP_MIN_GBP)} to £${CUSTOM_TOPUP_MAX_GBP.toLocaleString('en-GB')}.`);
      return;
    }
    const item = isCustom ? quote!.item : pack.id;
    const label = isCustom
      ? `Custom ${gbp(quote!.priceGbp)} top-up · £${quote!.gameMoney.toLocaleString('en-GB')} game money`
      : `${pack.label} · £${pack.gameMoney.toLocaleString('en-GB')} game money`;
    const r = makeReservation('topup', item, label, priceGbp);
    saveReservation(r);
    setReservation(r);
    track('topup_reserved', { pack: isCustom ? 'custom' : pack.id, amount_gbp: priceGbp, live });
  };

  return (
    <div className="topups">
      <div className="section-label">💷 Top up game money</div>
      <p className="muted small">£1 real = £{TOPUP_GAME_MONEY_PER_GBP} in-game (10×). Optional, and purely in-game: top-up pounds can’t be withdrawn or turned back into real money. Credited only after verified payment — never from a “success” page alone.</p>
      <ul className="item-list">
        {TOPUP_PACKS.map((p) => (
          <li key={p.id} className={'item' + (packId === p.id ? ' item-selected' : '')}>
            <div className="item-main">
              <div className="item-name">{p.label} <span className="muted">· £{p.gameMoney.toLocaleString('en-GB')} in-game</span></div>
              <div className="item-note">{p.blurb}</div>
            </div>
            <button className={'btn ' + (packId === p.id ? 'btn-primary' : 'btn-ghost')} aria-pressed={packId === p.id} onClick={() => choose(p.id)}>
              {gbp(p.priceGbp)}
            </button>
          </li>
        ))}
        <li className={'item' + (isCustom ? ' item-selected' : '')}>
          <div className="item-main">
            <div className="item-name">Custom amount <span className="muted">· {quote ? `£${quote.gameMoney.toLocaleString('en-GB')} in-game` : '10× in-game'}</span></div>
            <div className="item-note">Any amount from {gbp(CUSTOM_TOPUP_MIN_GBP)} to £{CUSTOM_TOPUP_MAX_GBP.toLocaleString('en-GB')} — £1,000 becomes £10,000 in-game.</div>
            <label className="field custom-topup-field">
              <span>Real amount (£)</span>
              <input
                value={customAmount}
                onChange={(e) => { setCustomAmount(e.target.value); setCustomError(''); setReservation(null); }}
                onFocus={() => choose('custom')}
                type="number"
                inputMode="decimal"
                min={CUSTOM_TOPUP_MIN_GBP}
                max={CUSTOM_TOPUP_MAX_GBP}
                step="0.01"
                placeholder="e.g. 1000"
                aria-label="Custom top-up amount in pounds"
                aria-invalid={!!customError}
              />
            </label>
            {quote ? <div className="item-note">You pay {gbp(quote.priceGbp)} real → £{quote.gameMoney.toLocaleString('en-GB')} in-game.</div> : null}
            {customError ? <div className="notice notice-bad" role="alert">{customError}</div> : null}
          </div>
          <button className={'btn ' + (isCustom ? 'btn-primary' : 'btn-ghost')} aria-pressed={isCustom} onClick={() => choose('custom')}>
            Custom
          </button>
        </li>
      </ul>
      {reservation ? (
        <>
          <CheckoutTail reservation={reservation} link={link} liveLabel="Pay with Stripe" />
          {isCustom && link ? <p className="muted small">On Stripe’s page, enter the same amount: <b>{gbp(reservation.totalGbp)}</b>. A different amount won’t auto-credit — it goes to manual review.</p> : null}
        </>
      ) : (
        <button className="btn btn-primary" onClick={reserve} disabled={isCustom && customAmount.trim() !== '' && !quote}>
          {live
            ? `Continue to checkout${priceGbp ? ` · ${gbp(priceGbp)}` : ''}`
            : `Reserve ${isCustom ? 'custom top-up' : pack.label}${priceGbp ? ` · ${gbp(priceGbp)}` : ''}`}
        </button>
      )}
      {!live ? <p className="muted small">Top-ups aren’t live yet — reserving charges nothing and credits nothing.</p> : null}
      {held.length && !reservation ? <p className="muted small">Held on this device: {held.map((r) => r.reference).join(', ')}</p> : null}
    </div>
  );
}
