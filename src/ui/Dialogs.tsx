
import { JOB_SKILL, SKILL_LABEL, intercityFare, isFlight, jobTitle, levelPay, money, shiftAvailability } from '../game/economy';
import { ACTIVE_CITY, CITY_OPTIONS } from '../game/cities';
import { journeyLabel } from '../game/worldmap';
import type { CityDef } from '../game/city';
import type { SaveState, HomeId, JobId } from '../game/types';
import type { Billboard } from '../game/world';
import type { Snapshot } from '../game/engine';
import { fakeAdFor } from '../game/render';
import { homePrice, mortgageQuote } from '../game/tier3';
import { BillboardBooking } from './Monetisation';
import { BILLBOARD_PRICE_PER_WEEK_GBP } from '../game/monetisation';

export function Modal({ title, sub, onClose, children, className = '' }: { title: React.ReactNode; sub?: React.ReactNode; onClose: () => void; children: React.ReactNode; className?: string }) {
  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'panel modal ' + className} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {sub ? <p className="muted">{sub}</p> : null}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ShiftBanner({ jobId, save, onStart, city = ACTIVE_CITY }: { jobId: JobId; save: SaveState; onStart: () => void; city?: CityDef }) {
  const j = city.jobs[jobId];
  const avail = shiftAvailability(save);
  return (
    <div className="shift-banner">
      <div>
        <b>You work here!</b> {jobTitle(save, city)} · {j.hours}h shift · {jobId === 'rider' ? 'paid per drop + tips' : `up to ${money(Math.round(j.pay * 1.3 * levelPay(save)))}`}
        {!avail.ok ? <div className="warn">{avail.reason}</div> : null}
      </div>
      <button className="btn btn-go" disabled={!avail.ok} onClick={onStart}>
        Start shift
      </button>
    </div>
  );
}

export function JobsList({ save, onTake, city = ACTIVE_CITY }: { save: SaveState; onTake: (j: JobId) => void; city?: CityDef }) {
  return (
    <>
      <ul className="item-list">
        {Object.values(city.jobs).map((j) => {
          const locked = save.shifts < j.unlockShifts;
          const current = save.job === j.id;
          return (
            <li key={j.id} className={'item' + (locked ? ' locked' : '')}>
              <div className="item-main">
                <div className="item-name">
                  {j.title} <span className="muted">· {j.employer}</span>
                </div>
                <div className="item-note">{j.desc}</div>
                <div className="item-fx">
                  <span className="fx up">{j.id === 'rider' ? '£7–12 per drop' : `${money(j.pay)} base / ${j.hours}h shift`}</span>
                  <span className="fx down">⚡ -{j.energy}</span>
                  <span className="fx">📈 up to {j.titles[4]}</span>
                  <span className="fx">⭐ trains {SKILL_LABEL[JOB_SKILL[j.id]]}</span>
                  {locked ? <span className="fx lock">🔒 Needs {j.unlockShifts} shift{j.unlockShifts > 1 ? 's' : ''} of experience</span> : null}
                </div>
              </div>
              <button className="btn btn-primary" disabled={locked || current} onClick={() => onTake(j.id)}>
                {current ? 'Your job' : locked ? 'Locked' : 'Take job'}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted small">Shifts happen at the employer’s building (⏰ clock-in spot inside). Switching jobs starts you at the bottom of the new ladder. Sixteen careers in every city — unlock more with shifts worked.</p>
    </>
  );
}

export function HomesList({ save, onRent, onBuy, onSell, onSofa, city = ACTIVE_CITY }: { save: SaveState; onRent: (h: HomeId) => void; onBuy?: (h: HomeId, mortgage: boolean) => void; onSell?: () => void; onSofa: () => void; city?: CityDef }) {
  return (
    <>
      <ul className="item-list">
        {(['flatshare', 'studio', 'onebed'] as HomeId[]).map((id) => {
          const h = city.homes[id];
          const current = save.home === id;
          const owned = current && save.ownsHome;
          const upfront = h.rent * 2;
          const q = mortgageQuote(id, city);
          return (
            <li key={id} className="item">
              <div className="item-main">
                <div className="item-name">{h.name}{owned ? ' · 🏠 yours' : ''}</div>
                <div className="item-note">{h.pitch}</div>
                <div className="item-fx">
                  {owned ? <span className="fx up">No rent — you own it</span> : <span className="fx">{money(h.rent)}/week rent</span>}
                  <span className="fx">+ council tax {money(h.councilTax)}/wk</span>
                  <span className="fx up">Sleep: 🙂 {h.sleepMood >= 0 ? '+' : ''}{h.sleepMood}</span>
                  {!owned ? <span className="fx">Buy: {money(homePrice(id, city))} · or {money(q.deposit)} deposit + {money(q.weekly)}/wk mortgage</span> : null}
                  {owned && save.mortgageBalance > 0 ? <span className="fx lock">Mortgage left: {money(save.mortgageBalance)} ({money(save.mortgageWeekly)}/wk)</span> : null}
                  {owned && save.mortgageBalance <= 0 ? <span className="fx up">Owned outright. No rent, no mortgage.</span> : null}
                </div>
                {onBuy && !owned && !save.ownsHome ? (
                  <div className="item-fx">
                    <button className="btn btn-ghost" disabled={save.money < q.deposit} onClick={() => onBuy(id, true)}>
                      Buy · {money(q.deposit)} deposit
                    </button>
                    <button className="btn btn-ghost" disabled={save.money < q.price} onClick={() => onBuy(id, false)}>
                      Buy outright · {money(q.price)}
                    </button>
                  </div>
                ) : null}
              </div>
              <button className="btn btn-primary" disabled={current || save.ownsHome || save.money < upfront} onClick={() => onRent(id)}>
                {owned ? 'Your place' : save.ownsHome ? 'Sell yours first' : current ? 'Renting here' : `Move in · ${money(upfront)}`}
              </button>
            </li>
          );
        })}
      </ul>
      {save.ownsHome && onSell ? (
        <button className="btn btn-ghost" onClick={onSell}>
          Sell your place · about {money(Math.round(homePrice(save.home, city) * 0.75) - save.mortgageBalance)} after mortgage
        </button>
      ) : save.home !== 'sofa' ? (
        <button className="btn btn-ghost" onClick={onSofa}>
          Hand in notice & go back to {city.homes.sofa.landlord}’s sofa
        </button>
      ) : null}
      <p className="muted small">Rent move-in = first week + deposit (gone forever). Buying kills the rent: council tax and the meter remain, plus the mortgage if you took one (three missed payments and the bank repossesses). Everything leaves your account every real Monday at 09:00. Own a place? Furnish/customise it in 📱 → My Stuff → Home showcase; host an open house at home.</p>
    </>
  );
}

export function TravelList({
  from,
  snap,
  onTravel,
  city = ACTIVE_CITY,
  onTravelCity,
  onOpenWorldMap,
  fare: fareProp,
  drivePetrol = null,
}: {
  from: string;
  snap: Snapshot;
  onTravel: (id: string) => void;
  city?: CityDef;
  /** local fare after any mayor cheap-travel policy (defaults to city fare) */
  fare?: number;
  /** intercity train to another playable city (station menu, stage 3) */
  onTravelCity?: (cityId: string) => void;
  onOpenWorldMap?: () => void;
  /** petrol price if the player can drive themselves (UK trips only), else null */
  drivePetrol?: number | null;
}) {
  const fareTo = (id: string) => (!isFlight(city.id, id) && drivePetrol !== null ? drivePetrol : intercityFare(city.id, id));
  const here = city.stations.find((s) => s.id === from)!;
  const fare = fareProp ?? city.travelFare;
  const elsewhere = CITY_OPTIONS.filter((c) => c.id !== city.id);
  return (
    <>
      <div className="oyster">
        <div className="oyster-card">
          <span>{city.economy.currencyLabel.toUpperCase()}-ISH</span>
          <b>{money(snap.oyster)}</b>
        </div>
        <span className="muted small">{here.line}. Top up at {city.id === 'peckwell' ? 'Kwik Mart' : 'the corner shop'}.</span>
      </div>
      <ul className="item-list">
        {city.stations
          .filter((s) => s.id !== from)
          .map((s) => (
            <li key={s.id} className="item">
              <div className="item-main">
                <div className="item-name">
                  <span className="line-dot" style={{ background: s.color }} /> {s.name}
                </div>
                <div className="item-note">{s.line} · about 12 minutes, signals permitting</div>
              </div>
              <button className="btn btn-primary" disabled={snap.oyster < fare} onClick={() => onTravel(s.id)}>
                Tap in · {money(fare)}
              </button>
            </li>
          ))}
      </ul>
      {snap.oyster < fare ? <p className="warn">The barrier beeps at you. “SEEK ASSISTANCE.” Top up at {city.id === 'peckwell' ? 'Kwik Mart' : 'the corner shop'}.</p> : null}
      <div className="section-label">🚆 Further afield</div>
      {onOpenWorldMap ? (
        <button className="btn btn-ghost wide" onClick={onOpenWorldMap}>🗺️ See the map, districts & who’s where</button>
      ) : null}
      <ul className="item-list">
        {elsewhere.map((c) => (
          <li key={c.id} className={'item' + (c.available ? '' : ' locked')}>
            <div className="item-main">
              <div className="item-name">{c.name}</div>
              <div className="item-note">{c.available ? `${c.tagline} ${journeyLabel(city.id, c.id)} · ${snap.worldCounts[c.id] ?? 0} online there now. One character, free travel — your home and job here will be waiting when you get back.` : `${c.tagline} Trains aren't running yet (engineering works, obviously).`}</div>
            </div>
            <button className="btn btn-primary" disabled={!c.available || snap.money < fareTo(c.id)} onClick={() => onTravelCity?.(c.id)}>
              {c.available ? `${isFlight(city.id, c.id) ? '✈️ Flight' : drivePetrol !== null ? '🚗 Drive' : 'Train'} · ${money(fareTo(c.id))}` : 'Coming soon'}
            </button>
          </li>
        ))}
      </ul>
      {elsewhere.some((c) => c.available && snap.money < fareTo(c.id)) ? <p className="warn">Some fares are out of reach right now. The ticket machine is judging your balance.</p> : null}
    </>
  );
}

export const BUS_FARE = 1.75;
export const BUS_STOPS: { id: string; name: string; note: string }[] = [
  { id: 'albion', name: 'Albion Road', note: 'Up by the Overground and the posh flats.' },
  { id: 'pond', name: 'Peckwell Common (pond)', note: 'Ducks. Swan. Trolley.' },
  { id: 'allotments', name: 'Inkerman Allotments', note: 'Nan’s turf. Mind the marrows.' },
  { id: 'common', name: 'Peckwell Common station', note: 'The far end of the park.' },
];
export function BusList({ snap, onRide, city = ACTIVE_CITY, fare = BUS_FARE }: { snap: Snapshot; onRide: (id: string) => void; city?: CityDef; fare?: number }) {
  return (
    <>
      <div className="oyster">
        <div className="oyster-card">
          <span>{city.economy.currencyLabel.toUpperCase()}-ISH</span>
          <b>{money(snap.oyster)}</b>
        </div>
        <span className="muted small">Hopper fare: {money(fare)} wherever you go. Upstairs, front seat, obviously.</span>
      </div>
      <ul className="item-list">
        {(city.busStops ?? BUS_STOPS).map((s) => (
          <li key={s.id} className="item">
            <div className="item-main">
              <div className="item-name">🚌 {city.strings.busRoute} to {s.name}</div>
              <div className="item-note">{s.note}</div>
            </div>
            <button className="btn btn-primary" disabled={snap.oyster < fare} onClick={() => onRide(s.id)}>
              Ride · {money(fare)}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export interface CardChoice {
  label: string;
  note?: string;
  tone?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  onPick: () => void;
}
/** A big British life-event card: a picture, a bit of drama, and a choice or two. */
export function EventCard({ emoji, kicker, title, children, choices }: { emoji: string; kicker?: string; title: string; children: React.ReactNode; choices: CardChoice[] }) {
  return (
    <div className="modal-backdrop card-backdrop">
      <div className="panel event-card" role="alertdialog" aria-label={title} data-testid="event-card">
        <div className="event-art" aria-hidden>
          <span>{emoji}</span>
        </div>
        {kicker ? <div className="event-kicker">{kicker}</div> : null}
        <h2 className="event-title">{title}</h2>
        <div className="event-body">{children}</div>
        <div className="event-choices">
          {choices.map((c, i) => (
            <button key={c.label} className={'btn event-choice ' + (c.tone === 'ghost' ? 'btn-ghost' : c.tone === 'danger' ? 'btn-danger' : 'btn-primary')} disabled={c.disabled} onClick={c.onPick} autoFocus={i === 0}>
              <span>{c.label}</span>
              {c.note ? <span className="choice-note">{c.note}</span> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BillboardDialog({ bb, onClose, city = ACTIVE_CITY }: { bb: Billboard; onClose: () => void; city?: CityDef }) {
  const ad = fakeAdFor(bb, city);
  return (
    <Modal title={bb.name} sub={`Advertising slot · ${city.shortName}`} onClose={onClose} className="billboard-modal">
      <p className="muted small">Currently showing a house ad (“{ad.head}”). Type below and the live preview shows your ad on this board instead.</p>
      <div className="bb-stats">
        <div>
          <span className="muted small">Price</span>
          <b>£{BILLBOARD_PRICE_PER_WEEK_GBP} / week</b> <span className="muted small">fixed launch rate</span>
        </div>
        <div>
          <span className="muted small">Est. footfall</span>
          <b>{bb.footfall}</b>
        </div>
      </div>
      <p>{bb.blurb}</p>
      <p className="muted small">Real businesses can book this in-game billboard — or several at once: every player walking past sees your brand, labelled as advertising. Enquire, reserve for 48 hours, then check out securely with Stripe when payments are live.</p>
      <BillboardBooking cityName={city.shortName} slotId={bb.id} slotName={bb.name} slots={city.billboards.map((b) => ({ id: b.id, name: b.name }))} previewBg={ad.bg} previewFg={ad.fg} />
    </Modal>
  );
}
