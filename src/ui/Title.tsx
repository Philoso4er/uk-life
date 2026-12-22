import { useMemo } from 'react';
import type { SaveState } from '../game/types';
import { money, jobTitle } from '../game/economy';
import { hasRealtime } from '../net';
import { CITY_OPTIONS, cityById } from '../game/cities';
import { titlePicker } from './titlePicker';
import { AvatarCanvas } from './AvatarCanvas';
import { AccountPanel } from './Account';
import { LegalLinks } from './Legal';
import { checkoutReturnState } from '../game/monetisation';

export function Title({ save, cityId, onSelectCity, onContinue, onNew }: { save: SaveState | null; cityId: string; onSelectCity: (id: string) => void; onContinue: () => void; onNew: () => void }) {
  const picker = titlePicker(save, cityId);
  const selected = picker.selected;
  const tagline = useMemo(() => {
    const t = [
      'Rent is due. It is always due.',
      'Now with 40% more drizzle.',
      'Mind the gap (in your finances).',
      'Population: you, 8 NPCs and several thousand pigeons.',
      'Sausage rolls are a currency here.',
      'Where a pint costs £7.20 in Peckwell, £4.50 in Manchester, £3.50 in Boro, £3.40 in Sunderland and £3.20 in Hartlepool. Nobody knows why.',
      'Parmos. Garlic sauce. No further questions.',
      'Manchester: rain, trams, rice and three. Bring a coat.',
      'Hartlepool: marina, monkey legend, lemon tops. Guard your chips.',
      'Sunderland: bridges, beaches, saveloy dips. Dip it properly.',
      'London: Rye Lane, markets, chicken shops. £7.20 pints. Peckwell was just the beginning.',
    ];
    return t[Math.floor(Math.random() * t.length)];
  }, []);
  const drops = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 0.137) % 1.6, dur: 0.6 + ((i * 7) % 5) / 10 })), []);
  return (
    <div className="title-screen">
      <div className="title-rain" aria-hidden>
        {drops.map((d, i) => (
          <span key={i} style={{ left: d.left + '%', animationDelay: d.delay + 's', animationDuration: d.dur + 's' }} />
        ))}
      </div>
      <svg className="skyline" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <path fill="#232c43" d="M0 120V70h20V55h14v15h10V40h18v80zM62 120V60h12l6-20 6 20h12v60zM98 120V30l18-26 18 26v90zM134 120V65h24V50h10v70zM168 120V35c0-14 26-14 26 0v85zM194 120V58h30v62zM224 120V8l10 28v84zM234 120V45h22v75zM256 120V62h14V48h12v72zM282 120V25h6V10h4v15h6v95zM298 120V55h28v65zM326 120V40h16l4-8 4 8h14v80zM364 120V60h36v60z" />
        <path fill="#1a2135" d="M0 120V92h400v28z" />
        <g fill="#f5d77a" opacity=".8">
          <rect x="104" y="40" width="3" height="4" /><rect x="112" y="52" width="3" height="4" /><rect x="120" y="44" width="3" height="4" /><rect x="174" y="50" width="3" height="4" /><rect x="182" y="62" width="3" height="4" /><rect x="240" y="60" width="3" height="4" /><rect x="304" y="70" width="3" height="4" /><rect x="333" y="56" width="3" height="4" /><rect x="70" y="70" width="3" height="4" />
        </g>
      </svg>
      <div className="title-bus" aria-hidden>
        <div className="bus-body">
          <div className="bus-windows top">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
          <div className="bus-windows">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
          <div className="bus-blind">{cityById(selected.id).strings.busBlind ?? '436 PECKWELL'}</div>
        </div>
        <div className="bus-wheels"><i /><i /></div>
      </div>
      <div className="title-card">
        <div className="title-kicker">PECKWELL · MIDDLESBROUGH · MANCHESTER · HARTLEPOOL · SUNDERLAND · LONDON · EST. YESTERDAY</div>
        <h1 className="title-logo">
          UK <span>LIFE</span>
        </h1>
        <p className="title-tagline">{tagline}</p>
        {save ? (
          <div className="title-save">
            <AvatarCanvas avatar={save.avatar} size={64} />
            <div>
              <strong>{save.name}</strong>
              <div className="muted">
                {money(save.money)} · {jobTitle(save)} · {cityById(save.city).shortName} · {save.home === 'sofa' ? `on ${cityById(save.city).homes.sofa.landlord}'s sofa` : save.ownsHome ? 'homeowner' : 'renting'}{save.streak.count > 1 ? ` · 🔥 ${save.streak.count}` : ''}
              </div>
            </div>
          </div>
        ) : null}
        <div className="city-picker">
          <label className="city-picker-label" htmlFor="title-city">
            {save ? 'City — carry on, travel, or start fresh' : 'Choose your city'}
          </label>
          <select id="title-city" className="city-picker-select" value={selected.id} onChange={(e) => onSelectCity(e.target.value)} aria-label="Choose your city">
            {CITY_OPTIONS.map((c) => (
              <option key={c.id} value={c.id} disabled={!c.available}>
                {c.name}{c.available ? '' : ' — coming soon'}
              </option>
            ))}
          </select>
          <div className="muted small city-picker-tagline">{selected.tagline}</div>
          {picker.note ? <p className="muted small city-picker-note">{picker.note}</p> : null}
        </div>
        <div className="title-buttons">
          {save ? (
            <button className="btn btn-primary btn-big" onClick={onContinue} autoFocus>
              {picker.carryLabel}
            </button>
          ) : null}
          <button className={save ? 'btn btn-ghost' : 'btn btn-primary btn-big'} onClick={onNew} autoFocus={!save}>
            {save ? picker.newLabel : cityById(selected.id).strings.moveIn}
          </button>
        </div>
        <AccountPanel compact />
        {checkoutReturnState(window.location.search) === 'pending-verification' ? (
          <div className="notice" role="status">Thanks — payment is <b>pending verification</b>. Carry on into your life and it credits automatically once Stripe confirms; nothing is credited from this page alone.</div>
        ) : checkoutReturnState(window.location.search) === 'cancelled' ? (
          <div className="notice" role="status">Checkout cancelled — nothing was charged by UK Life.</div>
        ) : null}
        <LegalLinks compact />
        <div className="title-foot">
          <span className={hasRealtime() ? 'pill pill-on' : 'pill'}>{hasRealtime() ? 'Multiplayer on' : 'Offline mode · NPC locals'}</span>
          <span className="muted">Free · sign-in optional · progress saved on this device</span>
        </div>
      </div>
    </div>
  );
}
