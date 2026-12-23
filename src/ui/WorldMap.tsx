import { useEffect, useRef, useState } from 'react';
import { T, type CityDef, type Point } from '../game/city';
import { intercityFare, isFlight, money } from '../game/economy';
import { FLIGHT_LINKS, RAIL_LINKS, WORLD_NODES, districtFor, journeyLabel, nodeCity, worldNode, type WorldNode } from '../game/worldmap';
import { Modal } from './Dialogs';

// Stylised Great Britain + Northern Ireland silhouette, hand-drawn for the
// game (no map tiles / third-party geography). Coordinates are in the same
// 0–100 space as the city nodes in worldmap.ts.
const GB_PATH =
  'M38 4 L46 2 L52 7 L50 13 L56 16 L54 22 L59 25 L62 31 L66 34 L64 40 L67 46 L65 54 L68 60 L66 68 L70 74 L66 82 L61 86 L57 92 L50 90 L45 94 L39 90 L35 94 L30 88 L34 82 L28 78 L31 71 L25 67 L29 60 L24 54 L29 47 L25 40 L31 34 L28 27 L34 21 L31 14 L37 10 Z';
const NI_PATH = 'M12 34 L20 31 L24 36 L21 43 L14 44 L10 39 Z';
// Stylised world view (Europe + Africa), same hand-drawn spirit: UK cities
// cluster at the top, Lagos sits on the West African coast. Not to scale.
const EUROPE_PATH = 'M30 22 L42 14 L58 12 L70 18 L74 28 L64 34 L54 32 L48 38 L40 34 L30 32 Z';
const AFRICA_PATH = 'M34 44 L52 40 L66 46 L70 58 L62 76 L52 90 L44 82 L38 66 L32 54 Z';

export interface MapHome { cityId: string; door: Point; label: string; }
function CityMinimap({ city, playerPos, showPlayer, home }: { city: CityDef; playerPos: Point; showPlayer: boolean; home?: MapHome }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const scale = 8;
    canvas.width = city.size.w * scale;
    canvas.height = city.size.h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const colours: Record<number, string> = {
      [T.Grass]: '#2e5d3a',
      [T.Pave]: '#8b93a3',
      [T.Road]: '#3c4250',
      [T.Building]: '#6b7280',
      [T.Water]: '#2f6f9f',
      [T.Tree]: '#1f4630',
      [T.Path]: '#b8a888',
      [T.Rail]: '#565d6b',
      [T.Plaza]: '#a8a29a',
      [T.Fence]: '#4a4038',
      [T.Hedge]: '#24513a',
      [T.Soil]: '#6b4a2f',
      [T.Solid]: '#555b66',
    };
    for (let y = 0; y < city.size.h; y++)
      for (let x = 0; x < city.size.w; x++) {
        ctx.fillStyle = colours[city.tiles[y * city.size.w + x]] ?? '#333';
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    // buildings in their facade colours, spots as dots, stations ringed
    for (const b of city.buildings) {
      ctx.fillStyle = b.facade;
      ctx.fillRect(b.x * scale + 1, b.y * scale + 1, b.w * scale - 2, b.h * scale - 2);
      ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.strokeRect(b.x * scale + 1, b.y * scale + 1, b.w * scale - 2, b.h * scale - 2);
    }
    for (const s of city.spots) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(s.x * scale, s.y * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const st of city.stations) {
      const b = city.places.find((p) => p.id === st.id);
      if (!b) continue;
      const cx = (b.kind === 'spot' ? b.x : b.x + b.w / 2) * scale;
      const cy = (b.kind === 'spot' ? b.y : b.y + b.h / 2) * scale;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (home) {
      const x = home.door.x * scale;
      const y = home.door.y * scale;
      ctx.fillStyle = 'rgba(255,210,63,.4)';
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.font = '17px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🏠', x, y - 2);
      ctx.font = '800 8px Rubik, system-ui, sans-serif';
      const label = 'YOUR HOME';
      const w = ctx.measureText(label).width + 8;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.roundRect(x - w / 2, y + 9, w, 12, 6); ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      ctx.fillText(label, x, y + 15.5);
    }
    if (showPlayer) {
      const x = playerPos.x * scale;
      const y = playerPos.y * scale;
      ctx.fillStyle = 'rgba(255,210,63,.35)';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#1b1b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [city, playerPos.x, playerPos.y, showPlayer, home]);
  return <canvas ref={ref} className="city-minimap" role="img" aria-label={`Map of ${city.name}: ${city.size.w} by ${city.size.h} tiles${home ? `. Your home is marked: ${home.label}` : ''}`}  />;
}

export function WorldMap({
  currentCityId,
  money: balance,
  counts,
  netMode,
  netStatus,
  playerPos,
  travelBlocked,
  drivePetrol = null,
  homes = [],
  onTravel,
  onClose,
}: {
  currentCityId: string;
  money: number;
  counts: Record<string, number>;
  netMode: string;
  netStatus: string;
  playerPos: Point;
  travelBlocked?: string;
  /** petrol price if the player can drive themselves (UK trips only), else null */
  drivePetrol?: number | null;
  /** your homes (current city + any rented/owned elsewhere), pinned on the map */
  homes?: MapHome[];
  onTravel: (cityId: string) => void;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState(currentCityId);
  const [view, setView] = useState<'uk' | 'world'>(worldNode(currentCityId).scope);
  const selected: WorldNode = worldNode(selectedId);
  const city = nodeCity(selected);
  const here = selected.id === currentCityId;
  const live = netMode === 'online' && netStatus === 'online';
  const countLabel = (n: WorldNode) => {
    if (!n.available) return 'Coming soon';
    const c = counts[n.id];
    if (live) return `${c ?? 0} online`;
    if (netMode === 'local') return c ? `${c} tab${c === 1 ? '' : 's'} here` : 'No tabs here';
    return 'Offline';
  };
  const currentDistrict = districtFor(currentCityId, playerPos);
  const flight = isFlight(currentCityId, selected.id);
  const driving = !flight && drivePetrol !== null;
  const fare = driving ? drivePetrol : intercityFare(currentCityId, selected.id);
  const canTravel = selected.available && !here && balance >= fare && !travelBlocked;
  const visibleNodes = view === 'uk' ? WORLD_NODES.filter((n) => n.scope === 'uk') : WORLD_NODES;
  const posOf = (n: WorldNode) => (view === 'uk' ? n.map : n.world);

  return (
    <Modal
      title="🗺️ UK Life map — UK & world"
      sub={`You are in ${worldNode(currentCityId).name}${currentDistrict ? ` · ${currentDistrict.name}` : ''}. One character, every city.`}
      onClose={onClose}
      className="world-map-modal"
    >
      <div className="world-view-toggle" role="group" aria-label="Map view">
        <button className={'btn btn-small' + (view === 'uk' ? ' btn-primary' : ' btn-ghost')} aria-pressed={view === 'uk'} onClick={() => setView('uk')}>🇬🇧 UK</button>
        <button className={'btn btn-small' + (view === 'world' ? ' btn-primary' : ' btn-ghost')} aria-pressed={view === 'world'} onClick={() => setView('world')}>🌍 World</button>
      </div>
      <div className="world-map" role="group" aria-label={view === 'uk' ? 'Map of the United Kingdom with UK Life cities' : 'World map with UK Life cities including Lagos'}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden>
          {view === 'uk' ? (
            <>
              <path d={NI_PATH} className="uk-land uk-land-ni" />
              <path d={GB_PATH} className="uk-land" />
              {RAIL_LINKS.map(([a, b]) => {
                const na = worldNode(a);
                const nb = worldNode(b);
                const active = (a === currentCityId && b === selectedId) || (b === currentCityId && a === selectedId);
                return (
                  <line key={`${a}-${b}`} x1={na.map.x} y1={na.map.y} x2={nb.map.x} y2={nb.map.y}
                    className={'rail-link' + (active ? ' active' : '') + (!na.available || !nb.available ? ' soon' : '')} />
                );
              })}
              <text x="43" y="18" className="uk-region">SCOTLAND</text>
              <text x="34" y="62" className="uk-region">WALES</text>
              <text x="52" y="58" className="uk-region">ENGLAND</text>
              <text x="7" y="50" className="uk-region">NI</text>
            </>
          ) : (
            <>
              <path d={EUROPE_PATH} className="uk-land" />
              <path d={AFRICA_PATH} className="uk-land uk-land-ni" />
              {FLIGHT_LINKS.map(([a, b]) => {
                const na = worldNode(a);
                const nb = worldNode(b);
                const active = (a === currentCityId && b === selectedId) || (b === currentCityId && a === selectedId);
                return (
                  <line key={`${a}-${b}`} x1={na.world.x} y1={na.world.y} x2={nb.world.x} y2={nb.world.y}
                    className={'rail-link flight-link' + (active ? ' active' : '')} />
                );
              })}
              <text x="50" y="10" className="uk-region">EUROPE</text>
              <text x="52" y="52" className="uk-region">AFRICA</text>
            </>
          )}
        </svg>
        {visibleNodes.map((n) => (
          <button
            key={n.id}
            className={
              'world-node' +
              (n.id === selectedId ? ' selected' : '') +
              (n.id === currentCityId ? ' here' : '') +
              (!n.available ? ' soon' : '') +
              (posOf(n).x >= 55 ? ' east' : '')
            }
            style={{ left: `${posOf(n).x}%`, top: `${posOf(n).y}%` }}
            onClick={() => setSelectedId(n.id)}
            aria-pressed={n.id === selectedId}
            aria-label={`${n.name}, ${countLabel(n)}${n.id === currentCityId ? ', you are here' : ''}`}
          >
            <span className="world-node-dot" aria-hidden>{homes.some((h) => h.cityId === n.id) ? '🏠' : n.id === currentCityId ? '📍' : n.available ? '●' : '○'}</span>
            <span className="world-node-label">
              {n.shortName}
              <small>{countLabel(n)}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="world-detail" aria-live="polite">
        <div className="world-detail-head">
          <div>
            <h3>{selected.name}</h3>
            <p className="muted small">{selected.region} · {selected.landmark}</p>
          </div>
          <span className={'pill ' + (selected.available ? 'pill-on' : '')}>{here ? 'You are here' : countLabel(selected)}</span>
        </div>
        <p>{selected.tagline}</p>
        <div className="district-chips" aria-label={`${selected.shortName} districts`}>
          {selected.districts.map((d) => (
            <span key={d.name} className="district-chip" title={d.blurb}>{d.name}</span>
          ))}
        </div>
        {city ? (
          <>
            <CityMinimap city={city} playerPos={playerPos} showPlayer={here} home={homes.find((h) => h.cityId === city.id)} />
            <p className="muted small">
              {city.size.w}×{city.size.h} tiles · {city.buildings.length} buildings · {city.stations.length} stations
              {here && currentDistrict ? ` · you are in ${currentDistrict.name}` : ''}
              {homes.find((h) => h.cityId === city.id) ? ` · 🏠 ${homes.find((h) => h.cityId === city.id)!.label}` : ''}
            </p>
          </>
        ) : (
          <p className="notice">Trains aren’t running yet (engineering works, obviously). Districts above are the planned slice.</p>
        )}
        {!here && selected.available ? (
          <>
            <button className="btn btn-primary wide" disabled={!canTravel} onClick={() => onTravel(selected.id)}>
              {flight ? '✈️ Fly' : driving ? '🚗 Drive' : '🚆 Travel'} to {selected.shortName} · {money(fare)}{driving ? ' petrol' : ''} · {journeyLabel(currentCityId, selected.id)}
            </button>
            {travelBlocked ? <p className="warn">{travelBlocked}</p> : null}
            {!travelBlocked && balance < fare ? <p className="warn">{flight ? 'Flight' : driving ? 'Petrol' : 'Advance single'} is {money(fare)}. The ticket machine is judging your balance.</p> : null}
            <p className="muted small">Your home, job and exact spot in {worldNode(currentCityId).shortName} will be waiting when you come back. Rent still bills every city on Monday.</p>
          </>
        ) : null}
      </div>

      <ul className="item-list world-list">
        {WORLD_NODES.map((n) => (
          <li key={n.id} className={'item' + (!n.available ? ' locked' : '')}>
            <div className="item-main">
              <div className="item-name">{n.id === currentCityId ? '📍 ' : ''}{n.name}</div>
              <div className="item-note">{n.region} · {n.districts.map((d) => d.name).join(' · ')}</div>
            </div>
            <button className="btn btn-ghost btn-small" onClick={() => setSelectedId(n.id)}>
              {n.id === currentCityId ? 'Here' : countLabel(n)}
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small">Stylised game map, not to scale. Player counts are live presence where available; NPC locals keep every city alive either way.</p>
    </Modal>
  );
}
