import { useRef, useState } from 'react';
import {
  ROOM_H, ROOM_W, WALLS, arrangementScore, canPlace, defaultLayout, firstFit, footprint,
  placeItem, removeItem, resolveLayout, roomShareText, roomSummary, wallById, type RoomLayout,
} from '../game/room';
import { FURNITURE_BY_ID } from '../game/tier3';
import type { SaveState } from '../game/types';
import { track } from '../game/analytics';

const SHORT: Record<string, string> = {
  plant: 'Plant', rug2: 'Rug', books: 'Books', art: 'Art',
  sofa2: 'Sofa', console: 'Console', desk2: 'Desk', piano: 'Piano',
};
const TILE_BG: Record<string, string> = {
  plant: '#2e6f4e', rug2: '#2e6f6a', books: '#7a4a2b', art: '#8a6d1f',
  sofa2: '#31517d', console: '#3b2d5c', desk2: '#22262e', piano: '#17130f',
};

/** Draw the room as a 1080x1080 PNG snapshot, made for sharing. */
async function renderRoomPng(save: SaveState, homeName: string, cityName: string): Promise<Blob | null> {
  const W = 1080;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = W;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const r = roomSummary(save);
  ctx.fillStyle = '#101523';
  ctx.fillRect(0, 0, W, W);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 0, W, 16);
  ctx.textAlign = 'left';
  ctx.font = '800 40px Rubik, system-ui, sans-serif';
  ctx.fillText('🏡 UK LIFE · HOME SHOWCASE', 56, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px Rubik, system-ui, sans-serif';
  ctx.fillText(`${r.title} · ${r.score}/100`, 56, 172);
  ctx.font = '600 36px Rubik, system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`${homeName} · ${cityName} · ${r.wall.name} walls`, 56, 226);

  // the room itself
  const rx = 56;
  const ry = 268;
  const rw = W - 112;
  const rh = Math.round((rw * ROOM_H) / ROOM_W);
  const cw = rw / ROOM_W;
  const ch = rh / ROOM_H;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 24);
  ctx.clip();
  ctx.fillStyle = r.wall.wall;
  ctx.fillRect(rx, ry, rw, rh * 0.4);
  for (let y = 0; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) {
      if (ry + y * ch < ry + rh * 0.4 && (y + 1) * ch <= rh * 0.4) continue;
      ctx.fillStyle = r.wall.floor[(x + y) % 2];
      ctx.fillRect(rx + x * cw, Math.max(ry + y * ch, ry + rh * 0.4), cw, ch);
    }
  ctx.fillStyle = r.wall.trim;
  ctx.fillRect(rx, ry + rh * 0.4 - 8, rw, 8);
  // window on the back wall
  ctx.fillStyle = '#bcd9ea';
  ctx.beginPath();
  ctx.roundRect(rx + rw * 0.62, ry + 36, 150, 120, 10);
  ctx.fill();
  ctx.strokeStyle = r.wall.trim;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rx + rw * 0.62 + 75, ry + 36);
  ctx.lineTo(rx + rw * 0.62 + 75, ry + 156);
  ctx.stroke();
  // furniture
  ctx.textAlign = 'center';
  for (const [id, p] of Object.entries(r.layout)) {
    const f = FURNITURE_BY_ID[id];
    const fp = footprint(id, p.rot);
    if (!f || !fp) continue;
    const x = rx + p.x * cw + 6;
    const y = ry + p.y * ch + 6;
    const w = fp.w * cw - 12;
    const h = fp.h * ch - 12;
    ctx.fillStyle = TILE_BG[id] ?? '#333';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = `${Math.min(72, h * 0.55)}px system-ui, sans-serif`;
    ctx.fillText(f.emoji, x + w / 2, y + h / 2 + Math.min(26, h * 0.2));
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Rubik, system-ui, sans-serif';
    ctx.fillText(SHORT[id] ?? f.name, x + w / 2, y + h - 12);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 24);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 44px Rubik, system-ui, sans-serif';
  ctx.fillText(`Arrangement ${r.arrangement}/10 · ${Object.keys(r.layout).length}/${r.ownedIds.length} pieces out`, 56, ry + rh + 76);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '600 36px Rubik, system-ui, sans-serif';
  ctx.fillText('Rate my gaff at uklife.vercel.app', 56, ry + rh + 134);
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
}

interface DragState {
  id: string;
  startX: number;
  startY: number;
  grabDX: number; // cells from item's top-left to the grab point
  grabDY: number;
  cellX: number;
  cellY: number;
  moved: boolean;
}

export function RoomView({ save, homeName, cityName, toast, persist }: {
  save: SaveState;
  homeName: string;
  cityName: string;
  toast: (t: string, tone?: 'good' | 'bad' | 'info') => void;
  persist: () => void;
}) {
  const [, force] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [busy, setBusy] = useState(false);
  const roomRef = useRef<HTMLDivElement>(null);

  const sc = save.tier3.showcase;
  const layout = resolveLayout(save);
  const wall = wallById(sc.wall);
  const summary = roomSummary(save);
  const placedCount = Object.keys(layout).length;

  if (save.home === 'sofa') {
    return <p className="muted small">🛋️ The room view unlocks with your own place — Dave won’t let you rearrange his flat.</p>;
  }

  const commit = (next: RoomLayout) => {
    sc.layout = next;
    persist();
    force((n) => n + 1);
  };

  const tryPlace = (id: string, x: number, y: number, rot = layout[id]?.rot ?? false): boolean => {
    const fp = footprint(id, rot);
    if (!fp) return false;
    // clamp the anchor so tapping near an edge still lands the piece
    const cx = Math.max(0, Math.min(ROOM_W - fp.w, x));
    const cy = Math.max(0, Math.min(ROOM_H - fp.h, y));
    const next = placeItem(layout, id, cx, cy, rot);
    if (!next) {
      toast('No room there — something’s in the way.', 'bad');
      return false;
    }
    commit(next);
    return true;
  };

  const cellAt = (clientX: number, clientY: number) => {
    const rect = roomRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      fx: ((clientX - rect.left) / rect.width) * ROOM_W,
      fy: ((clientY - rect.top) / rect.height) * ROOM_H,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-room-item]');
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    if (el?.dataset.roomItem) {
      const id = el.dataset.roomItem;
      const p = layout[id];
      if (!p) return;
      roomRef.current?.setPointerCapture(e.pointerId);
      setDrag({ id, startX: e.clientX, startY: e.clientY, grabDX: cell.fx - p.x, grabDY: cell.fy - p.y, cellX: p.x, cellY: p.y, moved: false });
    } else if (selected) {
      // tap an empty spot to move the selected piece there
      if (tryPlace(selected, Math.floor(cell.fx), Math.floor(cell.fy))) setSelected(null);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8;
    setDrag({ ...drag, moved, cellX: Math.round(cell.fx - drag.grabDX), cellY: Math.round(cell.fy - drag.grabDY) });
  };
  const onPointerUp = () => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) {
      setSelected(selected === d.id ? null : d.id); // tap = select
      return;
    }
    const p = layout[d.id];
    if (p && (d.cellX !== p.x || d.cellY !== p.y)) {
      if (tryPlace(d.id, d.cellX, d.cellY, p.rot ?? false)) setSelected(d.id);
    }
  };

  const rotateSelected = () => {
    if (!selected) return;
    const p = layout[selected];
    if (!p) {
      // still in storage: drop it in rotated at the first free spot
      const spot = firstFit(layout, selected);
      if (spot && tryPlace(selected, spot.x, spot.y, true)) return;
      toast('No room for that just now.', 'bad');
      return;
    }
    if (tryPlace(selected, p.x, p.y, !(p.rot ?? false))) return;
    const spot = firstFit(removeItem(layout, selected), selected);
    if (spot) commit({ ...removeItem(layout, selected), [selected]: spot });
  };

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const text = roomShareText(save, homeName, cityName);
      const blob = await renderRoomPng(save, homeName, cityName);
      const file = blob ? new File([blob], 'my-uk-life-room.png', { type: 'image/png' }) : null;
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (file && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: 'My UK Life room', text });
        track('room_shared', { method: 'file' });
      } else if (nav.share) {
        await nav.share({ title: 'My UK Life room', text, url: 'https://uklife.vercel.app' });
        track('room_shared', { method: 'text' });
      } else if (blob) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'my-uk-life-room.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('Room snapshot downloaded — post it wherever.', 'good');
        track('room_shared', { method: 'download' });
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast('Sharing didn’t work here — try Copy text.', 'bad');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(roomShareText(save, homeName, cityName));
      toast('Room caption copied. Paste it anywhere.', 'good');
      track('room_shared', { method: 'copy' });
    } catch {
      toast('Copy blocked by the browser, sorry.', 'bad');
    }
  };

  const dragValid = drag ? canPlace(layout, drag.id, drag.cellX, drag.cellY, layout[drag.id]?.rot ?? false) : false;

  return (
    <div className="room-view">
      <div className="room-score">
        <span>🏡 {summary.title} · <b>{summary.score}/100</b></span>
        <span>Arrangement <b>{arrangementScore(layout, summary.ownedIds.length)}/10</b></span>
        <span>{placedCount}/{summary.ownedIds.length} pieces out</span>
      </div>
      <div
        ref={roomRef}
        className="room-grid"
        role="application"
        aria-label={`Your room, ${ROOM_W} by ${ROOM_H} grid. Drag furniture, or tap a piece then tap a spot.`}
        style={{
          background: `linear-gradient(180deg, ${wall.wall} 0 40%, ${wall.trim} 40% calc(40% + 3px), ${wall.floor[0]} calc(40% + 3px) 100%)`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        <div className="room-window" style={{ borderColor: wall.trim }} aria-hidden />
        {Object.entries(layout).map(([id, p]) => {
          const f = FURNITURE_BY_ID[id];
          const fp = footprint(id, p.rot);
          if (!f || !fp) return null;
          const isDrag = drag?.id === id && drag.moved;
          const x = isDrag ? drag.cellX : p.x;
          const y = isDrag ? drag.cellY : p.y;
          return (
            <button
              key={id}
              type="button"
              data-room-item={id}
              className={'room-item' + (selected === id ? ' selected' : '') + (isDrag ? (dragValid ? ' dragging' : ' dragging invalid') : '')}
              style={{
                left: `${(x / ROOM_W) * 100}%`,
                top: `${(y / ROOM_H) * 100}%`,
                width: `${(fp.w / ROOM_W) * 100}%`,
                height: `${(fp.h / ROOM_H) * 100}%`,
                background: TILE_BG[id] ?? '#333',
              }}
              aria-label={`${f.name} at column ${p.x + 1}, row ${p.y + 1}${selected === id ? ', selected' : ''}. Arrow keys move it.`}
              onKeyDown={(e) => {
                const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                if (!d) return;
                e.preventDefault();
                setSelected(id);
                tryPlace(id, p.x + d[0], p.y + d[1], p.rot ?? false);
              }}
            >
              <span className="room-item-emoji" aria-hidden>{f.emoji}</span>
              <span className="room-item-label">{SHORT[id] ?? f.name}</span>
            </button>
          );
        })}
        {summary.ownedIds.length === 0 ? (
          <div className="room-empty">An empty room, full of potential.<br />Buy furniture below, then arrange it here.</div>
        ) : null}
      </div>
      <p className="muted small room-hint">
        {selected
          ? `${FURNITURE_BY_ID[selected]?.emoji} ${SHORT[selected] ?? ''} selected — tap a spot to move it, drag it, or use the buttons.`
          : 'Drag pieces around, or tap one then tap where it should go. It shows in your home interior too.'}
      </p>
      {summary.storedIds.length ? (
        <div className="room-tray" aria-label="Furniture in storage">
          <span className="muted small">In storage:</span>
          {summary.storedIds.map((id) => (
            <button
              key={id}
              type="button"
              className={'btn btn-ghost btn-small' + (selected === id ? ' room-tray-selected' : '')}
              onClick={() => setSelected(selected === id ? null : id)}
            >
              {FURNITURE_BY_ID[id].emoji} {SHORT[id] ?? id}
            </button>
          ))}
        </div>
      ) : null}
      <div className="btn-row room-actions">
        <button type="button" className="btn btn-ghost btn-small" disabled={!selected} onClick={rotateSelected}>↻ Rotate</button>
        <button
          type="button" className="btn btn-ghost btn-small" disabled={!selected || !layout[selected ?? '']}
          onClick={() => { if (selected) { commit(removeItem(layout, selected)); setSelected(null); } }}
        >Put away</button>
        <button
          type="button" className="btn btn-ghost btn-small" disabled={!summary.ownedIds.length}
          onClick={() => { commit(defaultLayout(summary.ownedIds)); setSelected(null); toast('Auto-arranged. Interior designer energy.', 'info'); }}
        >Auto-arrange</button>
        <button
          type="button" className="btn btn-ghost btn-small" disabled={!placedCount}
          onClick={() => { commit({}); setSelected(null); }}
        >Clear room</button>
      </div>
      <div className="room-walls" role="radiogroup" aria-label="Wall colour">
        <span className="muted small">Walls: <b>{wall.name}</b></span>
        <div className="room-swatches">
          {WALLS.map((w) => (
            <button
              key={w.id}
              type="button"
              role="radio"
              aria-checked={wall.id === w.id}
              aria-label={`${w.name} walls`}
              title={w.name}
              className={'room-swatch' + (wall.id === w.id ? ' selected' : '')}
              style={{ background: w.wall, borderColor: w.trim }}
              onClick={() => {
                sc.wall = w.id;
                persist();
                force((n) => n + 1);
                toast(`🎨 ${w.name} walls. The damp patch has never looked better.`, 'info');
              }}
            />
          ))}
        </div>
      </div>
      <div className="btn-row">
        <button type="button" className="btn btn-primary" onClick={() => void share()} disabled={busy}>
          {busy ? 'Taking snapshot…' : '📸 Share my room'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => void copy()}>Copy caption</button>
      </div>
    </div>
  );
}
