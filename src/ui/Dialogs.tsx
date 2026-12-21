import { useState } from 'react';
import { INTERCITY_FARE, jobTitle, levelPay, money, shiftAvailability } from '../game/economy';
import { ACTIVE_CITY, CITY_OPTIONS } from '../game/cities';
import { journeyLabel } from '../game/worldmap';
import type { CityDef } from '../game/city';
import type { SaveState, HomeId, JobId } from '../game/types';
import type { Billboard } from '../game/world';
import type { Snapshot } from '../game/engine';
import { fakeAdFor } from '../game/render';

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
      <p className="muted small">Shifts happen at the employer’s building. Switching jobs starts you at the bottom of the new ladder.</p>
    </>
  );
}

export function HomesList({ save, onRent, onSofa, city = ACTIVE_CITY }: { save: SaveState; onRent: (h: HomeId) => void; onSofa: () => void; city?: CityDef }) {
  return (
    <>
      <ul className="item-list">
        {(['flatshare', 'studio', 'onebed'] as HomeId[]).map((id) => {
          const h = city.homes[id];
          const current = save.home === id;
          const upfront = h.rent * 2;
          return (
            <li key={id} className="item">
              <div className="item-main">
                <div className="item-name">{h.name}</div>
                <div className="item-note">{h.pitch}</div>
                <div className="item-fx">
                  <span className="fx">{money(h.rent)}/week</span>
                  <span className="fx">+ council tax {money(h.councilTax)}/wk</span>
                  <span className="fx up">Sleep: 🙂 {h.sleepMood >= 0 ? '+' : ''}{h.sleepMood}</span>
                </div>
              </div>
              <button className="btn btn-primary" disabled={current || save.money < upfront} onClick={() => onRent(id)}>
                {current ? 'Your place' : `Move in · ${money(upfront)}`}
              </button>
            </li>
          );
        })}
      </ul>
      {save.home !== 'sofa' ? (
        <button className="btn btn-ghost" onClick={onSofa}>
          Hand in notice & go back to {city.homes.sofa.landlord}’s sofa
        </button>
      ) : null}
      <p className="muted small">Move-in cost = first week + deposit (you will never see the deposit again). Rent and council tax leave your account every real Monday at 09:00.</p>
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
}: {
  from: string;
  snap: Snapshot;
  onTravel: (id: string) => void;
  city?: CityDef;
  /** intercity train to another playable city (station menu, stage 3) */
  onTravelCity?: (cityId: string) => void;
  onOpenWorldMap?: () => void;
}) {
  const here = city.stations.find((s) => s.id === from)!;
  const fare = city.travelFare;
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
        <button className="btn btn-ghost wide" onClick={onOpenWorldMap}>🗺️ See the UK map, districts & who’s where</button>
      ) : null}
      <ul className="item-list">
        {elsewhere.map((c) => (
          <li key={c.id} className={'item' + (c.available ? '' : ' locked')}>
            <div className="item-main">
              <div className="item-name">{c.name}</div>
              <div className="item-note">{c.available ? `${c.tagline} ${journeyLabel(city.id, c.id)} · ${snap.worldCounts[c.id] ?? 0} online there now. One character, free travel — your home and job here will be waiting when you get back.` : `${c.tagline} Trains aren't running yet (engineering works, obviously).`}</div>
            </div>
            <button className="btn btn-primary" disabled={!c.available || snap.money < INTERCITY_FARE} onClick={() => onTravelCity?.(c.id)}>
              {c.available ? `Train · ${money(INTERCITY_FARE)}` : 'Coming soon'}
            </button>
          </li>
        ))}
      </ul>
      {elsewhere.some((c) => c.available) && snap.money < INTERCITY_FARE ? <p className="warn">Advance single is {money(INTERCITY_FARE)}. The ticket machine is judging your balance.</p> : null}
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
export function BusList({ snap, onRide, city = ACTIVE_CITY }: { snap: Snapshot; onRide: (id: string) => void; city?: CityDef }) {
  return (
    <>
      <div className="oyster">
        <div className="oyster-card">
          <span>{city.economy.currencyLabel.toUpperCase()}-ISH</span>
          <b>{money(snap.oyster)}</b>
        </div>
        <span className="muted small">Hopper fare: {money(BUS_FARE)} wherever you go. Upstairs, front seat, obviously.</span>
      </div>
      <ul className="item-list">
        {(city.busStops ?? BUS_STOPS).map((s) => (
          <li key={s.id} className="item">
            <div className="item-main">
              <div className="item-name">🚌 {city.strings.busRoute} to {s.name}</div>
              <div className="item-note">{s.note}</div>
            </div>
            <button className="btn btn-primary" disabled={snap.oyster < BUS_FARE} onClick={() => onRide(s.id)}>
              Ride · {money(BUS_FARE)}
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
  const [asked, setAsked] = useState(false);
  return (
    <Modal title={bb.name} sub={`Advertising slot · ${city.shortName}`} onClose={onClose} className="billboard-modal">
      <div className="bb-preview">
        <div className="bb-board" style={{ background: `linear-gradient(135deg, ${fakeAdFor(bb, city).bg[0]}, ${fakeAdFor(bb, city).bg[1]})`, color: fakeAdFor(bb, city).fg }}>
          <b>{fakeAdFor(bb, city).head}</b>
          <span>{fakeAdFor(bb, city).sub}</span>
          <span className="small">This slot could be yours · £{bb.price}/week</span>
        </div>
      </div>
      <div className="bb-stats">
        <div>
          <span className="muted small">Price</span>
          <b>£{bb.price} / week</b>
        </div>
        <div>
          <span className="muted small">Est. footfall</span>
          <b>{bb.footfall}</b>
        </div>
      </div>
      <p>{bb.blurb}</p>
      <p className="muted small">Real businesses will be able to rent these in-game billboards: every player walking past sees your brand. Self-serve booking (Stripe) is on the roadmap.</p>
      {asked ? (
        <div className="notice">Booking isn’t live yet: this is a prototype, so no payment or enquiry was sent. Watch this space!</div>
      ) : (
        <button className="btn btn-primary" onClick={() => setAsked(true)}>
          Enquire about this slot
        </button>
      )}
    </Modal>
  );
}

