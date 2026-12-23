import { useMemo, useState, useSyncExternalStore } from 'react';
import { accountSync } from '../net/sync';
import {
  BILLBOARD_PRICE_PER_WEEK_GBP, BILLBOARD_WEEKS, DEFAULT_BILLBOARD_WEEKS, CUSTOM_TOPUP_MAX_GBP, CUSTOM_TOPUP_MIN_GBP,
  TOPUP_GAME_MONEY_PER_GBP, TOPUP_MAX_GBP, TOPUP_PACKS,
  billboardPreviewCopy, billboardQuote, billboardReservationItem, billboardTotal, checkoutLive, checkoutUrl, customTopupQuote, gbp,
  loadReservations, makeReservation, monetisationConfig, saveReservation,
  topupLive, validateEnquiry, type Reservation,
} from '../game/monetisation';
import { track } from '../game/analytics';

// Shared checkout tail for both flows: reserve first (reference + 48h hold,
// stored locally), then either a real Stripe Payment Link or an honest
// "not live yet — nothing charged" state. No card fields ever render here.
// `note` carries the one thing Payment Links can't prefill (quantity /
// customer-set amount) so the buyer sets it on Stripe's page.
export function CheckoutTail({ reservation, link, liveLabel, note }: { reservation: Reservation; link: string; liveLabel: string; note?: string }) {
  const [opened, setOpened] = useState(false);
  const acct = useSyncExternalStore(accountSync.subscribe, accountSync.getSnapshot);
  // Prefill Stripe's receipt email only from a signed-in account. Signed
  // out / anonymous: pass nothing — checkout must not sign anyone in or
  // link the email they type on Stripe to a UK Life account.
  const signedInEmail = acct.status !== 'signed-out' && acct.status !== 'unavailable' ? acct.email : null;
  const url = checkoutUrl(link, reservation.reference, reservation.item, { prefilledEmail: signedInEmail });
  return (
    <div className="checkout-tail">
      <div className="stats">
        <div className="stat-row"><span>Reference</span><b>{reservation.reference}</b></div>
        <div className="stat-row"><span>Held until</span><b>{new Date(reservation.expiresAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</b></div>
        <div className="stat-row"><span>Total</span><b>{gbp(reservation.totalGbp)}</b></div>
      </div>
      {url ? (
        <>
          {note ? <div className="notice checkout-note" role="note"><b>On Stripe’s page:</b> {note}</div> : null}
          <a
            className="btn btn-primary btn-big checkout-btn"
            href={url}
            target="_blank"
            rel="noreferrer"
            onClick={() => { saveReservation({ ...reservation, status: 'checkout-opened' }); setOpened(true); track('checkout_opened', { kind: reservation.kind }); void accountSync.prepareForCheckout(); }}
          >
            {liveLabel} · {gbp(reservation.totalGbp)}
          </a>
          <p className="muted small">Payment happens on Stripe’s secure page — card details never touch UK Life. Stripe asks for an email for your receipt; that doesn’t create or sign into a UK Life account, and playing without an account stays exactly as it is. After paying you’ll come back to your life in-game and the credit lands automatically once Stripe confirms. Keep your reference just in case.</p>
          {opened ? <div className="notice">Checkout opened in a new tab. Pay there, then return here — confirmation and credit happen automatically.</div> : null}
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
export interface BillboardSlotOption { id: string; name: string }

/** Live preview of the buyer's ad as it will read on the board in-world:
 *  same frame, stripes and AD label, updating as they type/pick slots. */
export function BillboardPreview({ business, headline, slotName, cityName, weeks, count, bg, fg }: {
  business: string; headline: string; slotName: string; cityName: string;
  weeks: number; count: number; bg?: [string, string]; fg?: string;
}) {
  const copy = billboardPreviewCopy(business, headline);
  const [c0, c1] = bg ?? ['#26498c', '#1b3568'];
  return (
    <div className="bb-live-preview" aria-label="Live preview of your billboard">
      <div className="bb-live-scene" aria-hidden>
        <div className="bb-live-board" style={{ background: `linear-gradient(135deg, ${c0}, ${c1})`, color: fg ?? '#ffd23f' }}>
          <span className="bb-live-ad">AD</span>
          <b>{copy.head}</b>
          <span className="bb-live-sub">{copy.sub}</span>
        </div>
        <div className="bb-live-legs"><i /><i /></div>
        <div className="bb-live-street">🚶 🐕 &nbsp;·&nbsp; players walking past see this</div>
      </div>
      <p className="muted small bb-live-caption">
        Live preview — {slotName}, {cityName}
        {count > 1 ? ` + ${count - 1} more board${count > 2 ? 's' : ''}` : ''} · {weeks} week{weeks > 1 ? 's' : ''} · labelled as advertising in-world. Final creative is checked before it goes live.
      </p>
    </div>
  );
}

export function BillboardBooking({ cityName, slotId, slotName, slots, previewBg, previewFg }: {
  cityName: string; slotId: string; slotName: string;
  /** Every slot in this city, so one booking can rent several billboards. */
  slots?: BillboardSlotOption[];
  /** Colours of the board you tapped, so the live preview matches in-world. */
  previewBg?: [string, string];
  previewFg?: string;
}) {
  const cfg = useMemo(() => monetisationConfig(), []);
  const allSlots = useMemo<BillboardSlotOption[]>(() => {
    const list = slots?.length ? slots : [{ id: slotId, name: slotName }];
    return list.some((s) => s.id === slotId) ? list : [{ id: slotId, name: slotName }, ...list];
  }, [slots, slotId, slotName]);
  const [step, setStep] = useState<'enquire' | 'reserve'>('enquire');
  const [business, setBusiness] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState('');
  const [weeks, setWeeks] = useState<number>(DEFAULT_BILLBOARD_WEEKS);
  const [selected, setSelected] = useState<string[]>([slotId]);
  const [errors, setErrors] = useState<string[]>([]);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const quote = billboardQuote(weeks, selected.length);
  const total = quote?.totalGbp ?? billboardTotal(weeks, selected.length);

  const toggleSlot = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const reserve = () => {
    const errs = validateEnquiry({ business, email, headline, weeks, billboardCount: selected.length });
    if (!selected.length) errs.push('Pick at least one billboard.');
    setErrors(errs);
    if (errs.length || !quote) return;
    const names = allSlots.filter((s) => selected.includes(s.id)).map((s) => s.name);
    const r = makeReservation(
      'billboard',
      billboardReservationItem(cityName, selected, weeks),
      `${selected.length} billboard${selected.length > 1 ? 's' : ''} (${cityName}: ${names.join(', ')}) · ${weeks} week${weeks > 1 ? 's' : ''} · “${headline.trim()}”`,
      total,
    );
    saveReservation(r);
    setReservation(r);
    setStep('reserve');
    track('billboard_reserved', { weeks, billboards: selected.length, quantity: quote.quantity, live: checkoutLive(cfg) });
  };

  if (step === 'reserve' && reservation)
    return (
      <div>
        <BillboardPreview business={business} headline={headline} slotName={slotName} cityName={cityName} weeks={weeks} count={Math.max(selected.length, 1)} bg={previewBg} fg={previewFg} />
        <p>Reserved for <b>{business.trim()}</b>: {reservation.label}. Creative is checked before it goes live and labelled as advertising in-world.</p>
        <CheckoutTail
          reservation={reservation}
          link={cfg.billboardLink}
          liveLabel="Pay with Stripe"
          note={quote ? `set quantity to ${quote.quantity} (${quote.billboardCount} billboard${quote.billboardCount > 1 ? 's' : ''} × ${quote.weeks} week${quote.weeks > 1 ? 's' : ''} at ${gbp(BILLBOARD_PRICE_PER_WEEK_GBP)} each) so the total is ${gbp(total)}. Check the total matches before paying — a different quantity won’t auto-activate, it goes to manual review.` : undefined}
        />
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
      <BillboardPreview business={business} headline={headline} slotName={slotName} cityName={cityName} weeks={weeks} count={Math.max(selected.length, 1)} bg={previewBg} fg={previewFg} />
      <p className="muted small">Fixed launch rate: <b>{gbp(BILLBOARD_PRICE_PER_WEEK_GBP)}/week per billboard</b>, every slot, every city. Rent as many as you like — total is billboards × weeks × {gbp(BILLBOARD_PRICE_PER_WEEK_GBP)}.</p>
      <div className="field">
        <span>Which billboards in {cityName}? ({selected.length} selected)</span>
        <ul className="item-list bb-slot-list">
          {allSlots.map((s) => (
            <li key={s.id} className={'item' + (selected.includes(s.id) ? ' item-selected' : '')}>
              <label className="bb-slot-check">
                <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggleSlot(s.id)} />
                <span className="item-main">
                  <span className="item-name">{s.name}</span>
                  <span className="item-note">{gbp(BILLBOARD_PRICE_PER_WEEK_GBP)}/week</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <div className="field">
        <span>How long?</span>
        <div className="btn-row" role="radiogroup" aria-label="Booking length">
          {BILLBOARD_WEEKS.map((w) => (
            <button key={w} type="button" role="radio" aria-checked={weeks === w} className={'btn ' + (weeks === w ? 'btn-primary' : 'btn-ghost')} onClick={() => setWeeks(w)}>
              {w} week{w > 1 ? 's' : ''} · {gbp(billboardTotal(w, Math.max(selected.length, 1)))}
            </button>
          ))}
        </div>
      </div>
      {quote ? (
        <p className="muted small">
          {quote.billboardCount} billboard{quote.billboardCount > 1 ? 's' : ''} × {quote.weeks} week{quote.weeks > 1 ? 's' : ''} × {gbp(BILLBOARD_PRICE_PER_WEEK_GBP)} = <b>{gbp(total)}</b>
          {' '}(Stripe quantity {quote.quantity}).
        </p>
      ) : null}
      {errors.length ? (
        <div className="notice notice-bad" role="alert">{errors.map((e) => <div key={e}>{e}</div>)}</div>
      ) : null}
      <button className="btn btn-primary btn-big" type="submit" disabled={!selected.length}>
        Reserve {selected.length} billboard{selected.length === 1 ? '' : 's'} · {gbp(total)}
      </button>
      <p className="muted small">
        {checkoutLive(cfg)
          ? 'Next step is Stripe checkout. The ad goes live after verified payment + a quick creative check.'
          : 'Payments aren’t switched on yet: reserving is free, sends nothing, and charges nothing.'}
      </p>
    </form>
  );
}

// ------------------------------------------------------------- top-up flow
// Custom amount is the primary way to top up: any amount £1–£1,000 at 10x.
// The fixed packs below are just optional quick amounts, and they can also
// be bought in quantity (webhook credits 10x the total paid, £1,000 cap).
export function Topups() {
  const cfg = useMemo(() => monetisationConfig(), []);
  const [packId, setPackId] = useState('custom');
  const [customAmount, setCustomAmount] = useState('');
  const [customError, setCustomError] = useState('');
  const [packQuantity, setPackQuantity] = useState('1');
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const isCustom = packId === 'custom';
  const pack = TOPUP_PACKS.find((p) => p.id === packId) ?? TOPUP_PACKS[0];
  const quote = customTopupQuote(customAmount);
  const maxQuantity = Math.floor(TOPUP_MAX_GBP / pack.priceGbp);
  const quantity = Number(packQuantity);
  const quantityValid = Number.isInteger(quantity) && quantity >= 1 && quantity <= maxQuantity;
  const packTotalGbp = quantityValid ? pack.priceGbp * quantity : 0;
  const packGameMoney = quantityValid ? pack.gameMoney * quantity : 0;
  const priceGbp = isCustom ? (quote?.priceGbp ?? 0) : packTotalGbp;
  const link = cfg.topupLinks[isCustom ? 'custom' : pack.id] || '';
  const live = topupLive(cfg, isCustom ? 'custom' : pack.id);
  const held = loadReservations().filter((r) => r.kind === 'topup');

  const choose = (id: string) => { setPackId(id); setReservation(null); setCustomError(''); if (id !== 'custom') setPackQuantity('1'); };

  const reserve = () => {
    if (isCustom && !quote) {
      setCustomError(`Enter an amount from ${gbp(CUSTOM_TOPUP_MIN_GBP)} to £${CUSTOM_TOPUP_MAX_GBP.toLocaleString('en-GB')}.`);
      return;
    }
    if (!isCustom && !quantityValid) return;
    const item = isCustom ? quote!.item : pack.id;
    const label = isCustom
      ? `Custom ${gbp(quote!.priceGbp)} top-up · £${quote!.gameMoney.toLocaleString('en-GB')} game money`
      : `${pack.label}${quantity > 1 ? ` × ${quantity}` : ''} · £${packGameMoney.toLocaleString('en-GB')} game money`;
    const r = makeReservation('topup', item, label, priceGbp);
    saveReservation(r);
    setReservation(r);
    track('topup_reserved', { pack: isCustom ? 'custom' : pack.id, quantity: isCustom ? 1 : quantity, amount_gbp: priceGbp, live });
  };

  return (
    <div className="topups">
      <div className="section-label">💷 Top up game money</div>
      <p className="muted small">Top up <b>any amount from {gbp(CUSTOM_TOPUP_MIN_GBP)} to £{TOPUP_MAX_GBP.toLocaleString('en-GB')}</b> — £1 real = £{TOPUP_GAME_MONEY_PER_GBP} in-game (10×), so £1,000 becomes £10,000 in-game. Optional, and purely in-game: top-up pounds can’t be withdrawn or turned back into real money. Credited only after verified payment — never from a “success” page alone.</p>
      <ul className="item-list">
        <li className={'item' + (isCustom ? ' item-selected' : '')}>
          <div className="item-main">
            <div className="item-name">Your amount <span className="muted">· {quote ? `£${quote.gameMoney.toLocaleString('en-GB')} in-game` : '10× in-game'}</span></div>
            <div className="item-note">Pay what you like, {gbp(CUSTOM_TOPUP_MIN_GBP)}–£{CUSTOM_TOPUP_MAX_GBP.toLocaleString('en-GB')} at a time. You get 10× in-game.</div>
            <label className="field custom-topup-field">
              <span>Real amount (£)</span>
              <input
                value={customAmount}
                onChange={(e) => { setCustomAmount(e.target.value); setCustomError(''); setReservation(null); }}
                onFocus={() => { if (!isCustom) choose('custom'); }}
                type="number"
                inputMode="decimal"
                min={CUSTOM_TOPUP_MIN_GBP}
                max={CUSTOM_TOPUP_MAX_GBP}
                step="0.01"
                placeholder="e.g. 37 or 1000"
                aria-label="Top-up amount in pounds"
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
      <div className="section-label">Quick amounts (optional)</div>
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
      </ul>
      {!isCustom ? (
        <label className="field custom-topup-field">
          <span>Quantity (max {maxQuantity.toLocaleString('en-GB')} = £{TOPUP_MAX_GBP.toLocaleString('en-GB')})</span>
          <input
            value={packQuantity}
            onChange={(e) => { setPackQuantity(e.target.value); setReservation(null); }}
            type="number"
            inputMode="numeric"
            min={1}
            max={maxQuantity}
            step="1"
            aria-label="Quick-amount quantity"
            aria-invalid={!quantityValid}
          />
          {quantityValid
            ? <span className="item-note">You pay {gbp(packTotalGbp)} real → £{packGameMoney.toLocaleString('en-GB')} in-game.</span>
            : <span className="item-note">Quantity must be 1–{maxQuantity.toLocaleString('en-GB')} (total max £{TOPUP_MAX_GBP.toLocaleString('en-GB')}).</span>}
        </label>
      ) : null}
      {reservation ? (
        <CheckoutTail
          reservation={reservation}
          link={link}
          liveLabel="Pay with Stripe"
          note={link
            ? isCustom
              ? `the amount should already show ${gbp(reservation.totalGbp)} — check it matches before paying, and don’t change it. A different amount won’t auto-credit; it goes to manual review.`
              : `set quantity to ${quantity} so the total is ${gbp(reservation.totalGbp)}. Check the total matches before paying — a different total won’t auto-credit; it goes to manual review. You’re credited 10× the reserved total.`
            : undefined}
        />
      ) : (
        <button
          className="btn btn-primary"
          onClick={reserve}
          disabled={(isCustom && customAmount.trim() !== '' && !quote) || (!isCustom && !quantityValid)}
        >
          {live
            ? `Continue to checkout${priceGbp ? ` · ${gbp(priceGbp)}` : ''}`
            : `Reserve ${isCustom ? 'top-up' : pack.label}${priceGbp ? ` · ${gbp(priceGbp)}` : ''}`}
        </button>
      )}
      {!live ? <p className="muted small">Top-ups aren’t live yet — reserving charges nothing and credits nothing.</p> : null}
      {held.length && !reservation ? <p className="muted small">Held on this device: {held.map((r) => r.reference).join(', ')}</p> : null}
    </div>
  );
}
