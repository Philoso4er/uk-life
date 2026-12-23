import { T, TILE, tileIndex, venueOf, type Billboard, type Building, type CityDef } from './city';
import { ACTIVE_CITY } from './cities';
import { BILLBOARD_PRICE_PER_WEEK_GBP } from './monetisation';

// The city currently being drawn. prerenderWorld/billboardAt set it; drawing is
// synchronous, so module state is safe (same pattern as pathfind's grid).
let C: CityDef = ACTIVE_CITY;
let W = C.size.w;
let H = C.size.h;
let tiles = C.tiles;
let buildings = C.buildings;
let trees = C.trees;
let lamps = C.lamps;
let benches = C.benches;
let pond = C.pond;
let bandstand = C.bandstand;
const idx = (x: number, y: number) => tileIndex(C, x, y);
function useCity(city: CityDef) {
  C = city;
  W = city.size.w;
  H = city.size.h;
  tiles = city.tiles;
  buildings = city.buildings;
  trees = city.trees;
  lamps = city.lamps;
  benches = city.benches;
  pond = city.pond;
  bandstand = city.bandstand;
}

export const FONT = '"Rubik", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight = 700) {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && s > 6) {
    s -= 0.5;
    ctx.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}

/** A rectangle in world px. Static drawing culls to it so a chunk bake
 *  only pays for the tiles/buildings it actually shows. */
export interface ViewRect { x0: number; y0: number; x1: number; y1: number }
const FULL_VIEW = (): ViewRect => ({ x0: -64, y0: -64, x1: W * TILE + 64, y1: H * TILE + 64 });
const inView = (v: ViewRect, x: number, y: number, w = 0, h = 0, m = 0) =>
  x + w > v.x0 - m && x < v.x1 + m && y + h > v.y0 - m && y < v.y1 + m;

/** Soft-edged ground shadow: layered translucent ellipses, no hard rim. */
export function softShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.22) {
  for (const [k, a] of [[1.25, 0.35], [1.1, 0.55], [0.95, 1]] as const) {
    ctx.fillStyle = `rgba(20,26,18,${(alpha * a).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * k, ry * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Pre-render the static world (ground, buildings, trees) at `scale` device px per world px. */
export function prerenderWorld(scale: number, city: CityDef = ACTIVE_CITY): HTMLCanvasElement {
  useCity(city);
  const c = document.createElement('canvas');
  c.width = Math.round(W * TILE * scale);
  c.height = Math.round(H * TILE * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  drawStatic(ctx, FULL_VIEW());
  return c;
}

function drawStatic(ctx: CanvasRenderingContext2D, view: ViewRect) {
  drawGround(ctx, view);
  drawBackdrop(ctx, view);
  drawStreetMarkings(ctx, view);
  drawTramLines(ctx);
  drawPark(ctx, view);
  for (const b of buildings) if (inView(view, b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE, 24)) drawBuilding(ctx, b);
  drawFurniture(ctx);
  for (const t of trees) if (inView(view, t.x * TILE, t.y * TILE, 0, 0, t.r * TILE + 16)) drawTree(ctx, t.x * TILE, t.y * TILE, t.r * TILE);
}

// ---------------------------------------------------------- chunked static
// The whole-city prerender was fixed at 2x, so on a DPR-3 phone (displaying
// ~3.5 device px per world px at default zoom, ~6 zoomed in) it upscaled
// and went soft. A single canvas at display scale would be 6000x5600+
// (memory/canvas-limit risk), so the static world is baked in 8-tile
// chunks at the current display scale and only visible chunks exist.
export const CHUNK_TILES = 8;
/** world-px margin baked around each chunk so shadows/awnings that cross
 *  a chunk edge aren't clipped (the engine blits only the chunk proper) */
export const CHUNK_MARGIN = 24;

/** Static bake scale for a display scale (dpr x zoom): quantised up to
 *  half steps so pinch-zoom reuses bakes, capped for chunk memory. Pure. */
export function staticScaleFor(displayScale: number): number {
  return Math.max(2, Math.min(4, Math.ceil(displayScale * 2) / 2));
}

/** Chunk index range covering a view rect (world px), clamped to the city. Pure. */
export function chunkRangeForView(view: ViewRect, cityW: number, cityH: number) {
  const cs = CHUNK_TILES * TILE;
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
  return {
    cx0: clamp(Math.floor(view.x0 / cs), Math.ceil(cityW / CHUNK_TILES) - 1),
    cy0: clamp(Math.floor(view.y0 / cs), Math.ceil(cityH / CHUNK_TILES) - 1),
    cx1: clamp(Math.floor((view.x1 - 1) / cs), Math.ceil(cityW / CHUNK_TILES) - 1),
    cy1: clamp(Math.floor((view.y1 - 1) / cs), Math.ceil(cityH / CHUNK_TILES) - 1),
  };
}

/** Bake one static chunk (with margin) at `scale` device px per world px. */
export function prerenderChunk(city: CityDef, cx: number, cy: number, scale: number): HTMLCanvasElement {
  useCity(city);
  const cs = CHUNK_TILES * TILE;
  const x0 = cx * cs;
  const y0 = cy * cs;
  const c = document.createElement('canvas');
  c.width = Math.round((cs + CHUNK_MARGIN * 2) * scale);
  c.height = Math.round((cs + CHUNK_MARGIN * 2) * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.translate(CHUNK_MARGIN - x0, CHUNK_MARGIN - y0);
  const view: ViewRect = { x0: x0 - CHUNK_MARGIN, y0: y0 - CHUNK_MARGIN, x1: x0 + cs + CHUNK_MARGIN, y1: y0 + cs + CHUNK_MARGIN };
  ctx.beginPath();
  ctx.rect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  ctx.clip();
  // base coat so chunk edges beyond the city still read as ground
  ctx.fillStyle = '#69ab4e';
  ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  drawStatic(ctx, view);
  return c;
}

function drawGround(ctx: CanvasRenderingContext2D, view: ViewRect = FULL_VIEW()) {
  const tx0 = Math.max(0, Math.floor(view.x0 / TILE));
  const ty0 = Math.max(0, Math.floor(view.y0 / TILE));
  const tx1 = Math.min(W - 1, Math.floor(view.x1 / TILE));
  const ty1 = Math.min(H - 1, Math.floor(view.y1 / TILE));
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      const t = tiles[idx(x, y)];
      const px = x * TILE;
      const py = y * TILE;
      const r = hash(x, y);
      switch (t) {
        case T.Grass:
        case T.Tree:
        case T.Solid:
          ctx.fillStyle = r > 0.5 ? '#6db152' : '#69ab4e';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#5c9c43';
          for (let k = 0; k < 4; k++) {
            const hx = hash(x * 7 + k, y * 13) * 28;
            const hy = hash(x * 3, y * 11 + k) * 28;
            ctx.fillRect(px + hx, py + hy, 2, 3);
          }
          if (r > 0.93) {
            ctx.fillStyle = r > 0.965 ? '#ffffff' : '#f7d33b';
            ctx.fillRect(px + 10 + r * 10, py + 12, 3, 3);
          }
          break;
        case T.Pave:
          ctx.fillStyle = r > 0.5 ? '#cdc9bf' : '#c9c5ba';
          ctx.fillRect(px, py, TILE, TILE);
          // slab tint variation + aggregate speckle so pavements aren't flat
          ctx.fillStyle = r > 0.75 ? 'rgba(255,255,255,0.10)' : 'rgba(90,85,70,0.07)';
          ctx.fillRect(px, py, 16, 16);
          ctx.fillRect(px + 16, py + 16, 16, 16);
          ctx.fillStyle = 'rgba(105,100,88,0.35)';
          for (let k = 0; k < 5; k++) ctx.fillRect(px + hash(x * 5 + k, y * 3) * 30, py + hash(x, y * 7 + k) * 30, 1.4, 1.4);
          ctx.fillStyle = '#bab6ab';
          ctx.fillRect(px, py, TILE, 1);
          ctx.fillRect(px, py + 16, TILE, 1);
          ctx.fillRect(px + ((y % 2) * 16), py, 1, 16);
          ctx.fillRect(px + (((y + 1) % 2) * 16), py + 16, 1, 16);
          if (r > 0.9) {
            ctx.fillStyle = 'rgba(60,60,60,0.12)';
            ctx.beginPath();
            ctx.ellipse(px + 16, py + 18, 6, 3, 0, 0, Math.PI * 2);
            ctx.fill(); // chewing gum. Every London pavement has it.
          }
          break;
        case T.Road:
          ctx.fillStyle = r > 0.5 ? '#4b4e56' : '#494c54';
          ctx.fillRect(px, py, TILE, TILE);
          // asphalt aggregate + faint tyre-polish bands
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          for (let k = 0; k < 6; k++) ctx.fillRect(px + hash(x * 3 + k, y * 11) * 30, py + hash(x * 13, y + k) * 30, 1.3, 1.3);
          ctx.fillStyle = 'rgba(0,0,0,0.10)';
          for (let k = 0; k < 4; k++) ctx.fillRect(px + hash(x + k, y * 5) * 30, py + hash(x * 7, y * 3 + k) * 30, 1.6, 1.6);
          if (r > 0.85) {
            ctx.fillStyle = '#42454c';
            ctx.fillRect(px + r * 16, py + 8, 10, 6); // pothole patch
          }
          break;
        case T.Rail:
          ctx.fillStyle = '#857b70';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#6a6158';
          for (let k = 0; k < 6; k++) ctx.fillRect(px + hash(x, k) * 30, py + hash(k, y + x) * 30, 2, 2);
          break;
        case T.Fence:
          ctx.fillStyle = '#69ab4e';
          ctx.fillRect(px, py, TILE, TILE);
          break;
        case T.Hedge:
          ctx.fillStyle = '#69ab4e';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#2f6b2a';
          ctx.beginPath();
          ctx.roundRect(px - 1, py + 4, TILE + 2, 24, 8);
          ctx.fill();
          ctx.fillStyle = '#3f8436';
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.arc(px + 4 + k * 8, py + 9 + hash(x, k) * 6, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case T.Path:
          ctx.fillStyle = '#d9c99f';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#c6b385';
          for (let k = 0; k < 5; k++) ctx.fillRect(px + hash(x + k, y) * 30, py + hash(x, y + k) * 30, 2, 2);
          break;
        case T.Plaza:
          ctx.fillStyle = '#d8c3a5';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#c4ab89';
          for (let k = 0; k < 4; k++) {
            ctx.fillRect(px, py + k * 8, TILE, 1);
            ctx.fillRect(px + ((k % 2) * 8) + 4, py + k * 8, 1, 8);
            ctx.fillRect(px + ((k % 2) * 8) + 20, py + k * 8, 1, 8);
          }
          break;
        case T.Water:
          ctx.fillStyle = r > 0.5 ? '#3f7fb3' : '#3a76a8';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          if (r > 0.6) ctx.fillRect(px + r * 18, py + 8 + r * 14, 9, 2);
          break;
        case T.Soil:
          ctx.fillStyle = '#7a5a3c';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = '#5f4630';
          ctx.fillRect(px, py + 10, TILE, 2);
          ctx.fillRect(px, py + 22, TILE, 2);
          ctx.fillStyle = r > 0.3 ? '#4f9a3a' : '#c0532c';
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.arc(px + 4 + k * 8, py + 6, 2.6, 0, Math.PI * 2);
            ctx.arc(px + 4 + k * 8, py + 18, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case T.Building:
          ctx.fillStyle = '#5a5a5a';
          ctx.fillRect(px, py, TILE, TILE);
          break;
      }
    }

  // Railway: sleepers + rails along whichever rows are Rail tiles
  const vx0 = Math.max(0, Math.floor(view.x0 / 10) * 10);
  const vx1 = Math.min(W * TILE, view.x1);
  const railRows = [...new Set(Array.from({ length: H }, (_, y) => y).filter((y) => tiles[idx(Math.floor(W / 2), y)] === T.Rail && inView(view, 0, y * TILE, W * TILE, TILE)))];
  ctx.fillStyle = '#5b4632';
  for (const ry of railRows)
    for (let x = vx0; x < vx1; x += 10) ctx.fillRect(x, ry * TILE + 6, 5, 22);
  ctx.fillStyle = '#c9ced4';
  for (const ry of railRows) [10, 23].forEach((dy) => ctx.fillRect(vx0, ry * TILE + dy, vx1 - vx0, 2.5));
  // Fence (palisade) along Fence tile rows
  const fenceRows = [...new Set(Array.from({ length: H }, (_, y) => y).filter((y) => tiles[idx(Math.floor(W / 2), y)] === T.Fence && inView(view, 0, y * TILE, W * TILE, TILE)))];
  ctx.fillStyle = '#2b4d3a';
  for (const fy of fenceRows) {
    ctx.fillRect(vx0, fy * TILE + 8, vx1 - vx0, 3);
    ctx.fillRect(vx0, fy * TILE + 22, vx1 - vx0, 3);
    for (let x = Math.floor(view.x0 / 6) * 6; x < vx1; x += 6) ctx.fillRect(x, fy * TILE + 4, 2, 24);
  }

  // kerbs: darker edge where pavement meets road
  for (let y = ty0; y <= ty1; y++)
    for (let x = tx0; x <= tx1; x++) {
      if (tiles[idx(x, y)] !== T.Pave) continue;
      const px = x * TILE;
      const py = y * TILE;
      ctx.fillStyle = '#a19d93';
      if (y + 1 < H && tiles[idx(x, y + 1)] === T.Road) ctx.fillRect(px, py + TILE - 3, TILE, 3);
      if (y > 0 && tiles[idx(x, y - 1)] === T.Road) ctx.fillRect(px, py, TILE, 3);
      if (x + 1 < W && tiles[idx(x + 1, y)] === T.Road) ctx.fillRect(px + TILE - 3, py, 3, TILE);
      if (x > 0 && tiles[idx(x - 1, y)] === T.Road) ctx.fillRect(px, py, 3, TILE);
    }
}


/** Non-enterable scenery: river, bridge, stadium, street-name labels. */
function drawBackdrop(ctx: CanvasRenderingContext2D, view: ViewRect = FULL_VIEW()) {
  const bd = C.backdrop;
  if (!bd) return;
  if (bd.river) {
    const y0 = bd.river.y0 * TILE;
    const y1 = bd.river.y1 * TILE;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#2e6b9e');
    g.addColorStop(1, '#3f8fbf');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W * TILE, y1 - y0);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = Math.max(0, Math.floor(view.x0 / TILE)); x < Math.min(W, Math.ceil(view.x1 / TILE)); x++) for (let k = 0; k < 2; k++) {
      const r = hash(x * 3 + k, bd.river.y0);
      ctx.fillRect(x * TILE + r * 20, y0 + 6 + hash(k, x) * (y1 - y0 - 12), 10, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(bd.river.label, 14, y0 + 20);
  }
  if (bd.stadium) {
    const sx = bd.stadium.x * TILE, sy = bd.stadium.y * TILE, sw = bd.stadium.w * TILE, sh = bd.stadium.h * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(sx + sw / 2 + 5, sy + sh / 2 + 7, sw / 2, sh / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b03a2e';
    ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2 - 10, sh / 2 - 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4e9a3d';
    ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2 - 26, sh / 2 - 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + sh / 2, 16, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(bd.stadium.label, sx + sw / 2, sy + 16);
  }
  if (bd.bridge && bd.bridge.style === 'arch') {
    // Wearmouth-style arch bridge: one great steel arch over the river, deck below
    const bx = bd.bridge.x * TILE;
    const deckY = (bd.river ? bd.river.y1 : 3) * TILE - 6;
    ctx.strokeStyle = '#3d5a73';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx - 4.2 * TILE, deckY);
    ctx.quadraticCurveTo(bx, -2.2 * TILE, bx + 4.2 * TILE, deckY);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - 4.4 * TILE, deckY); ctx.lineTo(bx + 4.4 * TILE, deckY); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      const hx = bx + i * 1.1 * TILE;
      const hy = deckY - (1 - (i / 3.8) ** 2) * 2.1 * TILE;
      ctx.beginPath(); ctx.moveTo(hx, Math.max(4, hy)); ctx.lineTo(hx, deckY); ctx.stroke();
    }
    ctx.fillStyle = '#3d5a73';
    ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(bd.bridge.label, bx, 12);
  } else if (bd.bridge) {
    // Transporter Bridge silhouette: two towers, a high span, a hanging gondola
    const bx = bd.bridge.x * TILE;
    const top = 6;
    const deckY = (bd.river ? bd.river.y1 : 3) * TILE - 6;
    ctx.strokeStyle = '#274b73';
    ctx.lineWidth = 5;
    for (const tx of [bx - 3.2 * TILE, bx + 3.2 * TILE]) {
      ctx.beginPath();
      ctx.moveTo(tx - 14, deckY); ctx.lineTo(tx, top + 16); ctx.lineTo(tx + 14, deckY);
      ctx.moveTo(tx - 10, deckY - 26); ctx.lineTo(tx + 10, deckY - 26);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(bx - 3.6 * TILE, top + 14); ctx.lineTo(bx + 3.6 * TILE, top + 14); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(bx + i * TILE, top + 14); ctx.lineTo(bx + i * TILE * 1.25, deckY); ctx.stroke();
    }
    // gondola
    ctx.strokeStyle = '#274b73'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, top + 14); ctx.lineTo(bx, deckY - 18); ctx.stroke();
    ctx.fillStyle = '#e8b13a';
    ctx.fillRect(bx - 26, deckY - 18, 52, 13);
    ctx.fillStyle = '#274b73';
    ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(bd.bridge.label, bx, top + 10);
  }
  if (bd.tower) {
    // Beetham-ish tower: a slim glass slab with a blade on top, north-edge backdrop
    const tx = bd.tower.x * TILE;
    const tw = 1.6 * TILE;
    const top = 2;
    const base = 4.6 * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(tx - tw / 2 + 5, top + 6, tw, base - top);
    const g = ctx.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
    g.addColorStop(0, '#3d5a73');
    g.addColorStop(0.5, '#7fa3b8');
    g.addColorStop(1, '#33506a');
    ctx.fillStyle = g;
    ctx.fillRect(tx - tw / 2, top + 14, tw, base - top - 14);
    ctx.fillStyle = '#22384c';
    ctx.beginPath();
    ctx.moveTo(tx - tw / 2, top + 14);
    ctx.lineTo(tx + tw / 2, top + 14);
    ctx.lineTo(tx + tw / 2 + 10, top);
    ctx.lineTo(tx - tw / 2 + 10, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(245,215,122,0.85)';
    for (let r = 0; r < 9; r++) for (let cix = 0; cix < 3; cix++)
      if (hash(r * 3 + cix, bd.tower.x) > 0.45) ctx.fillRect(tx - tw / 2 + 6 + cix * 15, top + 24 + r * 13, 7, 6);
    ctx.fillStyle = '#22384c';
    ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(bd.tower.label, tx, base + 13);
  }
  if (bd.wheel) {
    // big wheel silhouette, north-edge backdrop
    const cx = bd.wheel.x * TILE;
    const cy = 2.1 * TILE;
    const r = 1.85 * TILE;
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, 4.6 * TILE); ctx.lineTo(cx, cy);
    ctx.moveTo(cx + r * 0.55, 4.6 * TILE); ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#f2b705' : '#e05fa8';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#4a5568';
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(bd.wheel.label, cx, 4.6 * TILE + 13);
  }
  for (const l of bd.labels ?? []) {
    if (!inView(view, l.x * TILE, l.y * TILE, 0, 0, 90)) continue;
    ctx.fillStyle = 'rgba(40,45,55,0.55)';
    ctx.font = `700 ${l.size ?? 11}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(l.text, l.x * TILE, l.y * TILE);
  }
}

/** Tram rails over the street markings (Manchester): twin steel lines + sleepers. */
function drawTramLines(ctx: CanvasRenderingContext2D) {
  for (const line of C.backdrop?.tram ?? []) {
    const pts = line.points.map(([x, y]) => [x * TILE, y * TILE] as const);
    // sleepers
    ctx.strokeStyle = 'rgba(70,58,44,0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const nx = (-(y1 - y0) / len) * 9;
      const ny = ((x1 - x0) / len) * 9;
      for (let d = 4; d < len; d += 16) {
        const px = x0 + ((x1 - x0) * d) / len;
        const py = y0 + ((y1 - y0) * d) / len;
        ctx.beginPath(); ctx.moveTo(px - nx, py - ny); ctx.lineTo(px + nx, py + ny); ctx.stroke();
      }
    }
    // rails
    ctx.strokeStyle = '#c9ced4';
    ctx.lineWidth = 2.5;
    for (const off of [-6, 6]) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const [px, py] = pts[Math.min(i + 1, pts.length - 1)];
        const [qx, qy] = pts[Math.max(i - 1, 0)];
        const len = Math.hypot(px - qx, py - qy) || 1;
        const nx = (-(py - qy) / len) * off;
        const ny = ((px - qx) / len) * off;
        if (i === 0) ctx.moveTo(x + nx, y + ny); else ctx.lineTo(x + nx, y + ny);
      });
      ctx.stroke();
    }
  }
}

function drawStreetMarkings(ctx: CanvasRenderingContext2D, view: ViewRect = FULL_VIEW()) {
  const { roads, zebras, crossStreet } = C.traffic;
  const inZebra = (x: number, roadIdx: number) => zebras.some((z) => z.road === roadIdx && x + 22 > z.x0 * TILE - 6 && x < z.x1 * TILE + 6);
  const inCross = (x: number) => !!crossStreet && x > (crossStreet.x0 - 1) * TILE && x < (crossStreet.x1 + 1) * TILE;
  // centre lines
  ctx.fillStyle = '#f2f2f2';
  roads.forEach((road, ri) => {
    const cy = ((road.y0 + road.y1) / 2) * TILE - 1.5;
    for (let x = Math.max(0, Math.floor(view.x0 / 40) * 40); x < Math.min(W * TILE, view.x1); x += 40) {
      if (inCross(x) || inZebra(x, ri)) continue;
      ctx.fillRect(x, cy, 22, 3);
    }
    // double yellows along both kerbs (no parking, obviously)
    ctx.fillStyle = '#f1c40f';
    for (const yy of [road.y0 * TILE + 3, road.y0 * TILE + 7, road.y1 * TILE - 4, road.y1 * TILE - 8]) {
      if (crossStreet) {
        ctx.fillRect(0, yy, crossStreet.x0 * TILE - 4, 2);
        ctx.fillRect(crossStreet.x1 * TILE + 4, yy, W * TILE, 2);
      } else ctx.fillRect(0, yy, W * TILE, 2);
    }
    ctx.fillStyle = '#f2f2f2';
  });
  // cross-street centre line
  if (crossStreet) {
    const cx = ((crossStreet.x0 + crossStreet.x1) / 2) * TILE - 1.5;
    for (let y = crossStreet.minY * TILE; y < H * TILE; y += 40) {
      if (roads.some((r) => y > (r.y0 - 0.5) * TILE && y < (r.y1 + 0.5) * TILE)) continue;
      if (tiles[idx(Math.floor(cx / TILE), Math.floor(y / TILE))] !== T.Road) continue;
      ctx.fillRect(cx, y, 3, 22);
    }
  }
  // zebras + zig-zags + LOOK texts
  ctx.fillStyle = '#f7f7f7';
  for (const z of zebras) {
    const road = roads[z.road];
    if (!road) continue;
    for (let i = 0; i < (road.y1 - road.y0) * 4; i++)
      ctx.fillRect(z.x0 * TILE + 4, road.y0 * TILE + 2 + i * 8, (z.x1 - z.x0) * TILE - 8, 4);
    ctx.strokeStyle = '#f7f7f7';
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      for (const yy of [road.y0 * TILE + 3, road.y1 * TILE - 3]) {
        ctx.beginPath();
        const x0 = side < 0 ? z.x0 * TILE - 4 - 64 : z.x1 * TILE + 4;
        for (let k = 0; k <= 8; k++) ctx.lineTo(x0 + k * 8, yy + (k % 2 ? 2.5 : -2.5) * (yy < ((road.y0 + road.y1) / 2) * TILE ? 1 : -1));
        ctx.stroke();
      }
    }
    ctx.font = `700 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f7f7f7';
    ctx.fillText('LOOK RIGHT →', (z.x0 + 1) * TILE, road.y0 * TILE - 5);
    ctx.fillText('← LOOK LEFT', (z.x0 + 1) * TILE, road.y1 * TILE + 14);
  }
  // bus lane on the last road's south lane, east end
  const last = roads[roads.length - 1];
  if (last) {
    ctx.fillStyle = 'rgba(160,50,50,0.7)';
    const bx = Math.max(0, W - 24) * TILE;
    ctx.fillRect(bx, (last.y1 - 1) * TILE + 2, 20 * TILE, TILE - 6);
    ctx.fillStyle = '#f2f2f2';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BUS LANE', bx + 10 * TILE, (last.y1 - 0.32) * TILE);
  }
}

function drawPark(ctx: CanvasRenderingContext2D, view: ViewRect = FULL_VIEW()) {
  if (pond) drawPond(ctx);
  if (bandstand) drawBandstand(ctx);
  // benches
  for (const b of benches) {
    if (!inView(view, b.x * TILE, b.y * TILE, 0, 0, 40)) continue;
    const x = b.x * TILE;
    const y = b.y * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(x - 13, y + 4, 30, 5);
    ctx.fillStyle = '#7a4f2a';
    ctx.fillRect(x - 15, y - 8, 30, 4);
    ctx.fillRect(x - 15, y - 2, 30, 5);
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(x - 13, y + 3, 2, 4);
    ctx.fillRect(x + 11, y + 3, 2, 4);
  }
  // park signs (city wording/positions, Peckwell defaults)
  const signs = C.strings.parkSigns ?? [
    { x: 31, y: 31.1, title: 'PECKWELL COMMON', sub: 'No ball games. No fun. Dogs welcome.' },
    { x: 47, y: 31.1, title: 'PECKWELL COMMON', sub: 'Please clean up after your dog (Gary).' },
  ];
  for (const sg of signs) if (inView(view, sg.x * TILE, sg.y * TILE, 0, 0, 60)) signPost(ctx, sg.x * TILE, sg.y * TILE, sg.title, sg.sub);
}

function drawPond(ctx: CanvasRenderingContext2D) {
  const pond = C.pond!;
  const cx = (pond.x + pond.w / 2) * TILE;
  const cy = (pond.y + pond.h / 2) * TILE;
  ctx.fillStyle = '#8f7a55';
  ctx.beginPath();
  ctx.ellipse(cx, cy, (pond.w / 2) * TILE + 4, (pond.h / 2) * TILE + 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7fb3';
  ctx.beginPath();
  ctx.ellipse(cx, cy, (pond.w / 2) * TILE - 2, (pond.h / 2) * TILE - 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a9ccc';
  ctx.beginPath();
  ctx.ellipse(cx - 30, cy - 18, 60, 18, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // lily pads + a shopping trolley, as is tradition
  ctx.fillStyle = '#4f9a3a';
  [[-70, 20], [60, -10], [90, 30], [-20, 40]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 6, 0.4, Math.PI * 2);
    ctx.lineTo(cx + dx, cy + dy);
    ctx.fill();
  });
  ctx.strokeStyle = '#b8bec4';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx + 40, cy + 10, 16, 10);
  ctx.beginPath();
  ctx.moveTo(cx + 40, cy + 15);
  ctx.lineTo(cx + 56, cy + 15);
  ctx.stroke();
}

function drawBandstand(ctx: CanvasRenderingContext2D) {
  const bandstand = C.bandstand!;
  const bx = bandstand.x * TILE;
  const by = bandstand.y * TILE;
  const bw = bandstand.w * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2 + 6, by + bw / 2 + 8, bw / 2, bw / 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath();
  ctx.ellipse(bx + bw / 2, by + bw / 2 + 6, bw / 2, bw / 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e6b46';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.lineTo(bx + bw / 2 + Math.cos(a) * (bw / 2 - 4), by + bw / 2 + Math.sin(a) * (bw / 2.4 - 4));
  }
  ctx.fill();
  ctx.fillStyle = '#3d8a5c';
  ctx.beginPath();
  ctx.moveTo(bx + bw / 2, by + 10);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.lineTo(bx + bw / 2 + Math.cos(a) * (bw / 2 - 4), by + bw / 2 + Math.sin(a) * (bw / 2.4 - 4));
  }
  ctx.fill();
  ctx.fillStyle = '#f1c40f';
  ctx.beginPath();
  ctx.arc(bx + bw / 2, by + bw / 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

function signPost(ctx: CanvasRenderingContext2D, x: number, y: number, title: string, sub: string) {
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 1.5, y, 3, 14);
  ctx.fillStyle = '#1f4d32';
  ctx.beginPath();
  ctx.roundRect(x - 44, y - 18, 88, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#f2ecd9';
  ctx.textAlign = 'center';
  ctx.font = `700 8px ${FONT}`;
  ctx.fillText(title, x, y - 9);
  ctx.font = `500 5px ${FONT}`;
  ctx.fillText(sub, x, y - 2);
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  softShadow(ctx, x + 5, y + r * 0.58, r * 0.92, r * 0.44, 0.24);
  ctx.fillStyle = '#5b3d24';
  ctx.fillRect(x - 3, y - 4, 6, r * 0.7);
  const g = ['#2f6f2c', '#3b8a35', '#4ea343'];
  ctx.fillStyle = g[0];
  ctx.beginPath();
  ctx.arc(x, y - r * 0.55, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g[1];
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.75, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g[2];
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.95, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  // sun rim on the top-left canopy edge + shaded underside
  ctx.strokeStyle = 'rgba(255,246,190,0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y - r * 0.55, r - 1.5, Math.PI * 0.95, Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = 'rgba(10,30,10,0.20)';
  ctx.beginPath(); ctx.ellipse(x + r * 0.2, y - r * 0.18, r * 0.75, r * 0.34, 0, 0, Math.PI); ctx.fill();
}

function windowRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lit = false) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x - 1.5, y + h + 1.5, w + 3, 2.5); // sill shadow
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  ctx.fillStyle = lit ? '#f5d77a' : '#7fa8c4';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.6);
  ctx.lineTo(x + w * 0.6, y);
  ctx.lineTo(x + w * 0.85, y);
  ctx.lineTo(x, y + h * 0.85);
  ctx.fill();
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(x, y + h / 2 - 0.75, w, 1.5);
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building) {
  const px = b.x * TILE;
  const py = b.y * TILE;
  const pw = b.w * TILE;
  const ph = b.h * TILE;
  const north = b.face === 'N';
  const isHome = b.kind === 'home' || b.id.startsWith('terrace');
  // soft drop shadow: layered offsets so the edge feathers instead of stamping
  for (const [off, a] of [[11, 0.05], [8, 0.07], [5, 0.09]] as const) {
    ctx.fillStyle = `rgba(18,24,16,${a})`;
    ctx.beginPath();
    ctx.roundRect(px + off, py + off, pw, ph, 6);
    ctx.fill();
  }

  // 2.5D extrusion: a darker raised silhouette peeking top-left gives the
  // block height without moving its footprint (taps stay exact).
  ctx.fillStyle = shade(b.facade, -52);
  ctx.beginPath(); ctx.roundRect(px - 5, py - 7, pw, ph, 6); ctx.fill();
  ctx.fillStyle = shade(b.roof, 26);
  ctx.fillRect(px - 5, py - 7, pw, 3);
  if (!north) {
    const roofH = isHome ? 1.85 * TILE : b.kind === 'tube' ? 1.35 * TILE : 1.5 * TILE; // slimmer roofs, more facade/shopfront
    drawRoof(ctx, b, px, py, pw, roofH, isHome);
    // facade (gentle vertical falloff + cornice shadow under the roof)
    const fy = py + roofH;
    const fh = ph - roofH;
    const fg = ctx.createLinearGradient(0, fy, 0, fy + fh);
    fg.addColorStop(0, shade(b.facade, 10));
    fg.addColorStop(0.25, b.facade);
    fg.addColorStop(1, shade(b.facade, -16));
    ctx.fillStyle = fg;
    ctx.fillRect(px, fy, pw, fh);
    // side-light: lit left edge falling to shade on the right (sun side)
    const sg = ctx.createLinearGradient(px, 0, px + pw, 0);
    sg.addColorStop(0, 'rgba(255,246,220,0.13)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0)');
    sg.addColorStop(1, 'rgba(10,14,24,0.20)');
    ctx.fillStyle = sg;
    ctx.fillRect(px, fy, pw, fh);
    // eaves shadow cast onto the facade
    const eg = ctx.createLinearGradient(0, fy, 0, fy + 14);
    eg.addColorStop(0, 'rgba(0,0,0,0.30)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg; ctx.fillRect(px, fy, pw, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(px, fy, pw, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px, fy + 3, pw, 1.5);
    // brick texture
    ctx.fillStyle = shade(b.facade, -14);
    for (let yy = fy + 4; yy < fy + fh; yy += 6)
      for (let xx = px + ((yy / 6) % 2) * 6; xx < px + pw; xx += 12) ctx.fillRect(xx, yy, 8, 1);
    ctx.fillStyle = shade(b.facade, 25);
    ctx.fillRect(px, fy, pw, 2);
    const shopH = isHome ? 0 : 1.35 * TILE;
    // upper floor windows
    const upTop = fy + 6;
    const upBottom = py + ph - (isHome ? 1.15 * TILE : shopH + 16);
    for (let yy = upTop; yy + 16 <= upBottom; yy += 24)
      for (let i = 0; i < b.w; i++) {
        if (isHome && i === b.door && yy + 40 > py + ph) continue;
        windowRect(ctx, px + i * TILE + 9, yy, 14, 16, hash(b.x + i, yy) > 0.8);
      }
    if (isHome) drawHomeDoor(ctx, b, px, py, ph);
    else drawShopfront(ctx, b, px, py + ph - shopH - 14, pw, shopH + 14, false);
    if (b.kind === 'tube') drawTubeMark(ctx, px + pw - 18, py + roofH - 2);
  } else {
    // North-facing: shopfront strip on the top edge, roof behind it.
    const shopH = 1.6 * TILE;
    drawRoof(ctx, b, px, py + shopH, pw, ph - shopH, false);
    ctx.fillStyle = b.facade;
    ctx.fillRect(px, py, pw, shopH);
    drawShopfront(ctx, b, px, py, pw, shopH, true);
  }
  // outline
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
}

function drawRoof(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, w: number, h: number, pitched: boolean) {
  const rg = ctx.createLinearGradient(x, y, x + w * 0.7, y + h);
  rg.addColorStop(0, shade(b.roof, 20));
  rg.addColorStop(0.5, b.roof);
  rg.addColorStop(1, shade(b.roof, -22));
  ctx.fillStyle = rg;
  ctx.fillRect(x, y, w, h);
  if (pitched) {
    ctx.fillStyle = shade(b.roof, -12);
    for (let yy = y + 5; yy < y + h; yy += 6) ctx.fillRect(x, yy, w, 1.5);
    ctx.fillStyle = shade(b.roof, 22);
    ctx.fillRect(x, y + h * 0.42, w, 3);
    // chimneys with pots
    for (let i = 1; i < b.w; i += 3) {
      const cx = x + i * TILE + 6;
      ctx.fillStyle = shade(b.facade, -20);
      ctx.fillRect(cx, y + 4, 14, 14);
      ctx.fillStyle = '#b5532f';
      ctx.fillRect(cx + 2, y + 1, 4, 5);
      ctx.fillRect(cx + 8, y + 1, 4, 5);
    }
    // satellite dish
    ctx.fillStyle = '#ddd';
    ctx.beginPath();
    ctx.arc(x + w - 16, y + h - 14, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = shade(b.roof, 18);
    ctx.fillRect(x, y, w, 3);
    ctx.fillRect(x, y, 3, h);
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillStyle = shade(b.roof, -10);
    ctx.fillRect(x, y + h - 3, w, 3);
    // parapet inset + skylights so flat roofs read as rooftops, not slabs
    ctx.strokeStyle = shade(b.roof, -26);
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
    ctx.fillStyle = 'rgba(170,205,230,0.55)';
    for (let i = 0; i < Math.max(1, Math.floor(b.w / 2)); i++) {
      const sx2 = x + 12 + hash(b.y, i * 3) * Math.max(4, w - 40);
      ctx.fillRect(sx2, y + 8 + hash(i, b.x) * Math.max(2, h - 22), 12, 7);
    }
    // AC units / vents
    const n = Math.max(1, Math.floor(b.w / 3));
    for (let i = 0; i < n; i++) {
      const vx = x + 10 + hash(b.x, i) * (w - 34);
      const vy = y + 8 + hash(i, b.y) * Math.max(2, h - 26);
      ctx.fillStyle = '#9aa1a8';
      ctx.fillRect(vx, vy, 14, 10);
      ctx.fillStyle = '#6f767d';
      ctx.beginPath();
      ctx.arc(vx + 7, vy + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHomeDoor(ctx: CanvasRenderingContext2D, b: Building, px: number, py: number, ph: number) {
  const dx = px + b.door * TILE + 6;
  const dy = py + ph - 30;
  const colours = ['#1f3f8a', '#8a1f2f', '#1f6a3f', '#222', '#e0b021'];
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(dx - 3, dy - 3, 26, 33);
  ctx.fillStyle = colours[(b.x + b.y) % colours.length];
  ctx.fillRect(dx, dy, 20, 30);
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(dx + 15, dy + 15, 2.5, 2.5);
  ctx.fillRect(dx + 7, dy + 7, 6, 2);
  ctx.fillStyle = '#9b9b9b';
  ctx.fillRect(dx - 5, py + ph - 2, 30, 2);
  // ground floor windows
  for (let i = 0; i < b.w; i++) {
    if (Math.abs(i - b.door) < 1) continue;
    windowRect(ctx, px + i * TILE + 8, py + ph - 26, 16, 18);
  }
  if (b.sign) {
    const sw = Math.min(b.w * TILE - 20, 120);
    ctx.fillStyle = b.signBg;
    ctx.fillRect(px + b.door * TILE + 16 - sw / 2, py + ph - 44, sw, 11);
    ctx.fillStyle = b.signFg;
    ctx.textAlign = 'center';
    fitText(ctx, b.sign, sw - 6, 8);
    ctx.fillText(b.sign, px + b.door * TILE + 16, py + ph - 35.5);
  }
  // wheelie bins
  ctx.fillStyle = '#2d6a3e';
  ctx.fillRect(px + 4, py + ph - 14, 8, 12);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(px + 13, py + ph - 14, 8, 12);
}

function drawShopfront(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, w: number, h: number, north: boolean) {
  // layout: sign band (14px) then glazing with door
  const signY = north ? y + 2 : y;
  const glassY = north ? y + 18 : y + 16;
  const glassH = h - 20;
  ctx.fillStyle = b.signBg;
  ctx.fillRect(x + 2, signY, w - 4, 14);
  ctx.fillStyle = shade(b.signBg, -30);
  ctx.fillRect(x + 2, signY + 12, w - 4, 2);
  ctx.fillStyle = b.signFg;
  ctx.textAlign = 'center';
  fitText(ctx, b.sign, w - 12, 10.5);
  ctx.fillText(b.sign, x + w / 2, signY + 10.5);
  // glazing with a lit interior behind it: warm back wall, shelf
  // silhouettes and hanging lights, then a cool glass tint over the top
  const ig = ctx.createLinearGradient(0, glassY, 0, glassY + glassH);
  ig.addColorStop(0, '#4a3b2c');
  ig.addColorStop(0.55, '#6b543a');
  ig.addColorStop(1, '#3a2f24');
  ctx.fillStyle = ig;
  ctx.fillRect(x + 4, glassY, w - 8, glassH);
  for (let i = 0; i < b.w; i++) {
    const gx = x + i * TILE + 6;
    // back shelves with stock blobs
    ctx.fillStyle = 'rgba(30,22,16,0.55)';
    ctx.fillRect(gx + 1, glassY + glassH * 0.42, TILE - 8, 2);
    ctx.fillRect(gx + 1, glassY + glassH * 0.68, TILE - 8, 2);
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = ['rgba(232,180,110,0.8)', 'rgba(190,120,80,0.8)', 'rgba(150,180,150,0.75)', 'rgba(220,210,190,0.8)'][(i + j) % 4];
      ctx.fillRect(gx + 2 + j * 6, glassY + glassH * 0.42 - 5 - hash(i, j) * 2, 4, 5);
      ctx.fillRect(gx + 3 + j * 6, glassY + glassH * 0.68 - 4, 3.5, 4);
    }
    // hanging light
    ctx.fillStyle = 'rgba(255,224,150,0.95)';
    ctx.beginPath();
    ctx.arc(gx + (TILE - 6) / 2, glassY + 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.16)';
    ctx.beginPath();
    ctx.arc(gx + (TILE - 6) / 2, glassY + 5, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(61,84,102,0.45)';
  for (let i = 0; i < b.w; i++) {
    ctx.fillRect(x + i * TILE + 6, glassY + 2, TILE - 6, glassH - 4);
  }
  // mullions
  ctx.fillStyle = 'rgba(24,30,38,0.85)';
  for (let i = 0; i <= b.w; i++) ctx.fillRect(x + i * TILE + 3, glassY, 2, glassH);
  ctx.fillRect(x + 4, glassY, w - 8, 2);
  ctx.fillRect(x + 4, glassY + glassH - 2, w - 8, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < b.w; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * TILE + 8, glassY + glassH - 4);
    ctx.lineTo(x + i * TILE + 20, glassY + 2);
    ctx.lineTo(x + i * TILE + 26, glassY + 2);
    ctx.lineTo(x + i * TILE + 14, glassY + glassH - 4);
    ctx.fill();
  }
  // goods in the window
  drawWindowGoods(ctx, b, x, glassY, w, glassH);
  // door
  const dx = x + b.door * TILE + 5;
  ctx.fillStyle = shade(b.facade, -35);
  ctx.fillRect(dx - 2, glassY - 1, 26, glassH + 1);
  ctx.fillStyle = '#5f7f95';
  ctx.fillRect(dx + 1, glassY + 2, 20, glassH - 2);
  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(dx + 16, glassY + glassH / 2, 2, 6);
  // awning
  if (b.awning) {
    const ay = north ? y - 4 : glassY - 4;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + 4, ay + 9, w - 4, 5); // awning shadow on the glass
    for (let i = 0; i < w - 4; i += 8) {
      ctx.fillStyle = (i / 8) % 2 ? '#ffffff' : b.awning;
      ctx.fillRect(x + 2 + i, ay, 8, 7);
      ctx.beginPath();
      ctx.arc(x + 6 + i, ay + 7, 4, 0, Math.PI);
      ctx.fill();
    }
  }
}

function drawWindowGoods(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, _w: number, h: number) {
  const k = venueOf(b);
  for (let i = 0; i < b.w; i++) {
    if (i === b.door) continue;
    const cx = x + i * TILE + 16;
    const cy = y + h - 6;
    if (k === 'bakery') {
      ctx.fillStyle = '#e0a458';
      for (let j = 0; j < 3; j++) ctx.fillRect(cx - 10 + j * 7, cy - 4, 6, 4);
    } else if (k === 'lettings') {
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(cx - 9, cy - 16, 8, 10);
      ctx.fillRect(cx + 1, cy - 16, 8, 10);
      ctx.fillStyle = '#7a1fa2';
      ctx.fillRect(cx - 9, cy - 9, 8, 2);
      ctx.fillRect(cx + 1, cy - 9, 8, 2);
    } else if (k === 'cornershop') {
      const cs = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'];
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = cs[(j + i) % 4];
        ctx.fillRect(cx - 11 + j * 6, cy - 8, 4, 8);
      }
    } else if (k === 'chicken') {
      ctx.fillStyle = '#ffe066';
      ctx.font = `700 7px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('£2.99', cx, cy - 6);
    } else if (k === 'jobcentre') {
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(cx - 8, cy - 14, 16, 10);
      ctx.fillStyle = '#00786f';
      ctx.fillRect(cx - 6, cy - 12, 12, 2);
    } else if (k === 'pub') {
      ctx.fillStyle = '#f5d77a';
      ctx.fillRect(cx - 10, cy - 14, 20, 12);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'cafe') {
      ctx.fillStyle = '#f6e7c1';
      ctx.fillRect(cx - 8, cy - 6, 5, 6);
      ctx.fillRect(cx + 2, cy - 6, 5, 6);
    } else if (k === 'market') {
      ctx.fillStyle = '#e05fa8';
      ctx.font = `700 7px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('MARKET', cx, cy - 6);
    } else if (k === 'chippy' || k === 'arcade') {
      ctx.fillStyle = k === 'chippy' ? '#ffd23f' : '#e05fa8';
      ctx.font = `700 7px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(k === 'chippy' ? 'CHIPPY' : '2p FALLS', cx, cy - 6);
    } else if (k === 'takeaway' || k === 'kebab') {
      ctx.fillStyle = '#ffb703';
      ctx.font = `700 7px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(k === 'kebab' ? 'KEBAB' : 'PARMO', cx, cy - 6);
    } else if (k === 'records') {
      ctx.fillStyle = '#111111';
      ctx.beginPath(); ctx.arc(cx, cy - 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2b705';
      ctx.beginPath(); ctx.arc(cx, cy - 8, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (k === 'gig') {
      ctx.fillStyle = ['#e05fa8', '#f2b705', '#3a6fd8'][i % 3];
      ctx.fillRect(cx - 8, cy - 16, 16, 12);
      ctx.fillStyle = '#111111';
      ctx.fillRect(cx - 6, cy - 13, 12, 2);
      ctx.fillRect(cx - 6, cy - 9, 9, 2);
    } else if (k === 'gallery') {
      ctx.fillStyle = ['#e63946', '#2d6cdf', '#f1c40f'][(i + 1) % 3];
      ctx.fillRect(cx - 8, cy - 16, 16, 12);
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(cx - 6, cy - 14, 12, 8);
    } else if (k === 'uni') {
      ctx.fillStyle = '#e8e4d8';
      ctx.fillRect(cx - 9, cy - 14, 18, 10);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(cx - 9, cy - 14, 18, 3);
    } else if (k === 'barber') {
      // barber pole
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2, cy - 18, 4, 16);
      ctx.fillStyle = '#e23b3b';
      for (let j = 0; j < 4; j++) ctx.fillRect(cx - 2, cy - 17 + j * 4, 4, 2);
    }
  }
}

function drawTubeMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Our own "Peckwell Transit" mark: a diamond with a bar. (Not the real roundel.)
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-11, 0);
  ctx.fill();
  ctx.strokeStyle = '#d0312d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#1d3f9a';
  ctx.fillRect(-14, -3, 28, 6);
  ctx.restore();
}

function drawFurniture(ctx: CanvasRenderingContext2D) {
  const busStop = C.spots.find((sp) => sp.venue === 'busstop');
  const station = C.buildings.find((b) => b.kind === 'tube');
  // red phone box near the station (or spawn)
  const phx = station ? (station.x + station.w + 0.15) * TILE : (C.spawn.x + 2) * TILE;
  const phy = station ? (station.y + station.h + 0.1) * TILE : C.spawn.y * TILE;
  phoneBox(ctx, phx, phy);
  // post box near spawn
  const pbx = (C.spawn.x + 1.5) * TILE;
  const pby = (C.spawn.y + 0.5) * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(pbx + 3, pby + 8, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8102e';
  ctx.beginPath();
  ctx.roundRect(pbx - 6, pby - 14, 12, 22, [6, 6, 1, 1]);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(pbx - 4, pby - 7, 8, 2);
  // bus shelter at the bus stop spot
  if (busStop) {
    const sx = (busStop.x - 0.3) * TILE;
    const sy = (busStop.y - 0.85) * TILE;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(sx + 4, sy + 4, 2 * TILE, 18);
    ctx.fillStyle = 'rgba(170,210,230,0.55)';
    ctx.fillRect(sx, sy, 2 * TILE, 16);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, 2 * TILE, 16);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(sx + 2 * TILE + 4, sy - 12, 3, 30);
    ctx.beginPath();
    ctx.arc(sx + 2 * TILE + 5.5, sy - 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 7px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(C.strings.busRoute, sx + 2 * TILE + 5.5, sy - 9.5);
  }
  // Belisha beacons at the zebras
  for (const z of C.traffic.zebras) {
    const road = C.traffic.roads[z.road];
    if (!road) continue;
    for (const [bx, by] of [[z.x0 - 0.2, road.y0 - 0.4], [z.x1 + 0.2, road.y1 + 0.4]]) {
      ctx.fillStyle = '#222';
      ctx.fillRect(bx * TILE - 1, by * TILE - 18, 2, 18);
      ctx.fillStyle = '#f39c12';
      ctx.beginPath();
      ctx.arc(bx * TILE, by * TILE - 20, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // lamp posts (heads drawn here, glow drawn at night dynamically)
  for (const l of lamps) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(l.x * TILE + 2, l.y * TILE + 2, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(l.x * TILE - 1.5, l.y * TILE - 26, 3, 26);
    ctx.fillRect(l.x * TILE - 2.5, l.y * TILE - 3, 5, 3);
    ctx.beginPath();
    ctx.roundRect(l.x * TILE - 5, l.y * TILE - 31, 10, 6, [4, 4, 1, 1]);
    ctx.fill();
    ctx.fillStyle = '#f3e3a6';
    ctx.fillRect(l.x * TILE - 3.5, l.y * TILE - 26, 7, 1.5);
  }
}

function phoneBox(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(x + 3, y + 3, 22, 26);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(x, y, 22, 26);
  ctx.fillStyle = '#a00d24';
  ctx.fillRect(x, y, 22, 4);
  ctx.fillStyle = '#f2f2f2';
  ctx.font = `700 4.5px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TELEPHONE', x + 11, y + 3.3);
  ctx.fillStyle = '#8fb3c9';
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 4, y + 6 + i * 6, 14, 4);
}

// -------------------------------------------------------------- dynamic bits

/** In-world fake campaigns until real ads book the slots. Deterministic per slot. */
export const FAKE_ADS: { head: string; sub: string; bg: [string, string]; fg: string }[] = [
  { head: 'CRUMBS & CO.', sub: 'Warm ones. Every morning. Probably.', bg: ['#26498c', '#1b3568'], fg: '#ffd23f' },
  { head: 'RIDE THE 436', sub: 'It goes to Peckwell. Eventually.', bg: ['#c8102e', '#8f0b21'], fg: '#ffffff' },
  { head: 'FLEECEMS', sub: 'Deceptively spacious. Book a viewing.', bg: ['#7a1fa2', '#55136f'], fg: '#ffffff' },
  { head: 'LEAKY BROLLY', sub: 'Quiz Tuesdays. Clive judges silently.', bg: ['#1e3a2b', '#122619'], fg: '#e4c46a' },
  { head: 'PUREGRIND 24/7', sub: 'Squat rack still occupied. Join anyway.', bg: ['#ff6a00', '#c24e00'], fg: '#141414' },
  { head: 'PECKWELL COUNCIL', sub: 'Bin day is Thursday. This week.', bg: ['#e8e4d8', '#cfc9b8'], fg: '#28334a' },
];
export const fakeAdFor = (bb: Billboard, city: CityDef = C) => {
  const ads = city.fakeAds ?? FAKE_ADS;
  return ads[Math.abs([...bb.id].reduce((a, c) => a + c.charCodeAt(0), 0)) % ads.length];
};

export function drawBillboard(ctx: CanvasRenderingContext2D, bb: Billboard, t: number, highlight: boolean, city: CityDef = C, labelAlpha = 1) {
  const x = bb.x * TILE;
  const y = bb.y * TILE;
  const w = bb.w * TILE;
  const h = bb.h * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 5, y + 6, w, h);
  // legs
  ctx.fillStyle = '#3b3f45';
  ctx.fillRect(x + w * 0.2, y + h, 4, 10);
  ctx.fillRect(x + w * 0.8 - 4, y + h, 4, 10);
  ctx.fillStyle = '#20242a';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  const ad = fakeAdFor(bb, city);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, ad.bg[0]);
  g.addColorStop(1, ad.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // diagonal promo stripes
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = -h; i < w; i += 18) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + 8, y + h);
    ctx.lineTo(x + i + 8 + h, y);
    ctx.lineTo(x + i + h, y);
    ctx.fill();
  }
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = ad.fg;
  const big = fitText(ctx, ad.head, w - 10, h * 0.34, 800);
  ctx.fillText(ad.head, x + w / 2, y + h * 0.16 + big);
  ctx.globalAlpha = 0.92 * labelAlpha;
  fitText(ctx, ad.sub, w - 12, h * 0.2, 600);
  ctx.fillText(ad.sub, x + w / 2, y + h * 0.68);
  ctx.globalAlpha = 0.75 * labelAlpha;
  fitText(ctx, `slot £${BILLBOARD_PRICE_PER_WEEK_GBP}/wk · tap`, w - 10, h * 0.16, 700);
  ctx.fillText(`slot £${BILLBOARD_PRICE_PER_WEEK_GBP}/wk · tap`, x + w / 2, y + h * 0.9);
  ctx.globalAlpha = 1;
  if (highlight) {
    // Hover/tap affordance: bright double outline + a "tap to book" tag so
    // it's obvious the board is interactive, not scenery. The padded tap
    // target (BILLBOARD_TAP_PAD) is drawn faintly so the forgiveness area
    // reads as part of the board.
    const pulse = 0.65 + Math.sin(t * 6) * 0.35;
    ctx.strokeStyle = `rgba(255,210,63,${0.35 * pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(x - BILLBOARD_TAP_PAD.x * TILE, y - BILLBOARD_TAP_PAD.top * TILE, w + BILLBOARD_TAP_PAD.x * TILE * 2, h + (BILLBOARD_TAP_PAD.top + BILLBOARD_TAP_PAD.bottom) * TILE);
    ctx.setLineDash([]);
    ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
    ctx.strokeStyle = `rgba(255,210,63,${pulse})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 9, y - 9, w + 18, h + 18);
    const tag = '🪧 tap to book';
    fitText(ctx, tag, w, 13, 800);
    const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = 'rgba(16,21,35,0.92)';
    ctx.beginPath();
    ctx.roundRect(x + w / 2 - tw / 2, y - 30, tw, 19, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(tag, x + w / 2, y - 16);
  }
  // little spotlights
  ctx.fillStyle = '#20242a';
  ctx.fillRect(x + w * 0.25 - 3, y - 7, 6, 4);
  ctx.fillRect(x + w * 0.75 - 3, y - 7, 6, 4);
}

export interface Vehicle {
  x: number; // tile units
  y: number;
  dir: 1 | -1;
  speed: number;
  kind: 'bus' | 'cab' | 'car' | 'van';
  color: string;
}

export function drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, city: CityDef = C) {
  const len = v.kind === 'bus' ? 3.4 * TILE : v.kind === 'van' ? 1.9 * TILE : 1.5 * TILE;
  const wid = v.kind === 'bus' ? 0.85 * TILE : 0.7 * TILE;
  const x = v.x * TILE - len / 2;
  const y = v.y * TILE - wid / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 3, y + 5, len, wid);
  ctx.fillStyle = v.color;
  ctx.beginPath();
  ctx.roundRect(x, y, len, wid, v.kind === 'bus' ? 4 : 6);
  ctx.fill();
  const front = v.dir > 0 ? x + len : x;
  if (v.kind === 'bus') {
    // double-decker roof from above
    ctx.fillStyle = city.id === 'peckwell' ? '#e8473f' : city.id === 'manchester' ? '#f2b705' : city.id === 'hartlepool' ? '#2f8f4e' : city.id === 'sunderland' ? '#c8102e' : '#0e7c86';
    ctx.fillRect(x + 4, y + 3, len - 8, wid - 6);
    ctx.fillStyle = city.id === 'peckwell' ? '#b81d1d' : city.id === 'manchester' ? '#c99300' : city.id === 'hartlepool' ? '#1f6b39' : city.id === 'sunderland' ? '#8f0b21' : '#0a5c64';
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 10 + i * 17, y + 6, 10, wid - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(city.strings.busBlind ?? '436 PECKWELL', x + len / 2, y + wid / 2 + 3.5);
  } else {
    ctx.fillStyle = 'rgba(160,200,230,0.85)';
    const wx = v.dir > 0 ? x + len * 0.58 : x + len * 0.12;
    ctx.fillRect(wx, y + 3, len * 0.3, wid - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + len * 0.3, y + 3, len * 0.3, wid - 6);
    if (v.kind === 'cab') {
      ctx.fillStyle = '#f5c518';
      ctx.fillRect(x + len / 2 - 4, y + wid / 2 - 3, 8, 6);
    }
    if (v.kind === 'van') {
      ctx.fillStyle = '#333';
      ctx.font = `700 6px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(v.dir > 0 ? 'MAN W/ VAN' : 'MAN W/ VAN', x + len * (v.dir > 0 ? 0.3 : 0.7), y + wid / 2 + 2);
    }
  }
  ctx.fillStyle = '#fff6c2';
  ctx.fillRect(front - (v.dir > 0 ? 3 : 0), y + 2, 3, 4);
  ctx.fillRect(front - (v.dir > 0 ? 3 : 0), y + wid - 6, 3, 4);
}

export function drawTrain(ctx: CanvasRenderingContext2D, x: number, row = 0) {
  // Overground train, orange stripe
  const y = (row + 0.25) * TILE;
  const carLen = 4 * TILE;
  for (let i = 0; i < 4; i++) {
    const cx = x + i * (carLen + 4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(cx + 3, y + 5, carLen, 1.5 * TILE);
    ctx.fillStyle = '#e9edf0';
    ctx.beginPath();
    ctx.roundRect(cx, y, carLen, 1.5 * TILE, 6);
    ctx.fill();
    ctx.fillStyle = '#e8732a';
    ctx.fillRect(cx, y + 0.55 * TILE, carLen, 0.4 * TILE);
    ctx.fillStyle = '#c4ccd3';
    for (let k = 0; k < 4; k++) ctx.fillRect(cx + 10 + k * 30, y + 6, 18, 6);
  }
}

export function drawPigeon(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, flying: boolean, flip: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (!flying) {
    ctx.beginPath();
    ctx.ellipse(0, 1, 5, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const peck = flying ? 0 : Math.max(0, Math.sin(t * 5)) * 2;
  ctx.fillStyle = '#8a8f99';
  ctx.beginPath();
  ctx.ellipse(0, flying ? -14 : -4, 5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c6270';
  ctx.beginPath();
  ctx.arc(4, (flying ? -16 : -6) + peck, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5aa37a';
  ctx.fillRect(2.4, (flying ? -15 : -5) + peck, 2, 1.2);
  if (flying) {
    const f = Math.sin(t * 30) * 6;
    ctx.fillStyle = '#7a808a';
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.lineTo(-6, -14 - f);
    ctx.lineTo(2, -14);
    ctx.fill();
  }
  ctx.restore();
}

/** soft glow sprite for lamps */
export function makeGlow(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,214,120,0.75)');
  grd.addColorStop(0.4, 'rgba(255,190,90,0.28)');
  grd.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return c;
}

/** Tap target padding around a billboard, in tiles. The board itself is
 *  ~5 x 1.9 tiles; at phone zoom that was easy to miss and taps fell through
 *  to the building behind, walking you to its door instead of opening the
 *  booking dialog. ~0.8 tile ≈ 24px+ of forgiveness on every side (more
 *  below, where the legs and the "slot £25/wk · tap" line sit). Nearest
 *  board wins if padded targets ever overlap. */
export const BILLBOARD_TAP_PAD = { x: 0.8, top: 0.7, bottom: 1.1 } as const;

export function billboardAt(wx: number, wy: number, city: CityDef = ACTIVE_CITY): Billboard | undefined {
  let best: Billboard | undefined;
  let bestDist = Infinity;
  for (const b of city.billboards) {
    if (wx < b.x - BILLBOARD_TAP_PAD.x || wx > b.x + b.w + BILLBOARD_TAP_PAD.x) continue;
    if (wy < b.y - BILLBOARD_TAP_PAD.top || wy > b.y + b.h + BILLBOARD_TAP_PAD.bottom) continue;
    const d = Math.hypot(wx - (b.x + b.w / 2), wy - (b.y + b.h / 2));
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}
