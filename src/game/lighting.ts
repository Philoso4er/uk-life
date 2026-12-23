// 2.5D lighting model (pure, tested): sun position by hour/season drives
// shadow direction/length, day/dusk/night grading and window glow.
// Rendering-only — logical coordinates, tap targets and multiplayer
// positions never pass through here.

export interface SunState {
  /** 0 = full day, 1 = full night */
  dark: number;
  /** golden-hour warmth 0..1 (dawn + dusk) */
  warmth: number;
  /** shadow offset in world px for a 1-tile-tall object */
  shadowX: number;
  shadowY: number;
  /** shadow opacity 0..1 */
  shadowAlpha: number;
  /** how lit windows/lamps should glow 0..1 */
  glow: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Sun state for a London-ish hour (0..24) and month (1..12). */
export function sunState(hour: number, month: number): SunState {
  const summer = month >= 4 && month <= 9;
  const dawn = summer ? 5 : 6.5;
  const dusk = summer ? 20.5 : 17;
  const h = ((hour % 24) + 24) % 24;
  // darkness ramps over the hour either side of dawn/dusk
  const dark = h < dawn - 1 || h >= dusk + 1.5 ? 1
    : h < dawn + 1 ? 1 - smooth(dawn - 1, dawn + 1, h)
    : h >= dusk - 0.5 ? smooth(dusk - 0.5, dusk + 1.5, h)
    : 0;
  // warmth peaks right at dawn/dusk, gone by mid-morning / full dark
  const warmth = Math.max(
    1 - Math.min(1, Math.abs(h - dawn) / 1.6),
    1 - Math.min(1, Math.abs(h - dusk) / 1.6),
  ) * (1 - dark * 0.55);
  // sun azimuth: east (morning, shadows point west/-x) to west (evening, +x);
  // elevation peaks at solar noon ~13:00 BST-ish, shadows shortest then.
  const dayFrac = clamp01((h - dawn) / Math.max(1, dusk - dawn));
  const elevation = Math.sin(dayFrac * Math.PI); // 0 at dawn/dusk, 1 noon
  const length = (1 - elevation) * 26 + 5; // px per tile of height
  const azimuth = (dayFrac - 0.5) * 2; // -1 morning .. +1 evening
  return {
    dark,
    warmth: clamp01(warmth),
    shadowX: azimuth * length,
    shadowY: length * 0.42,
    shadowAlpha: (1 - dark) * (0.10 + elevation * 0.13),
    glow: smooth(0.15, 0.85, dark),
  };
}

/** Screen-space grade colour for the current sun + rain gloom. */
export function gradeFor(sun: SunState, rainLevel = 0): { color: string; alpha: number } {
  const night = sun.dark * 0.42; // readable night, never Lagos-dark
  const rain = rainLevel * 0.14;
  if (night >= rain && night > 0.01)
    return { color: sun.warmth > 0.35 ? '38,30,72' : '12,18,52', alpha: night };
  if (rain > 0.01) return { color: '40,55,80', alpha: rain };
  if (sun.warmth > 0.25) return { color: '255,150,60', alpha: (sun.warmth - 0.25) * 0.10 };
  return { color: '0,0,0', alpha: 0 };
}

/** Oblique-projection helpers for dollhouse depth cues. A point at height
 *  `z` px above the floor shifts up-left; inverse recovers the floor point.
 *  Used for wall tops / furniture extrusion so tap mapping stays exact. */
export const OBLIQUE = { x: -0.32, y: -1 } as const;
export function raisePoint(x: number, y: number, z: number) {
  return { x: x + OBLIQUE.x * z, y: y + OBLIQUE.y * z };
}
export function lowerPoint(x: number, y: number, z: number) {
  return { x: x - OBLIQUE.x * z, y: y - OBLIQUE.y * z };
}

/** Camera mapping (pure): screen px <-> world tiles. Rendering transform
 *  only; round-trip must be exact so taps land where they look. */
export function worldFromScreen(sx: number, sy: number, camX: number, camY: number, vw: number, vh: number, zoom: number, tile = 32) {
  const left = camX - vw / 2 / zoom;
  const top = camY - vh / 2 / zoom;
  return { x: (left + sx / zoom) / tile, y: (top + sy / zoom) / tile };
}
export function screenFromWorld(wx: number, wy: number, camX: number, camY: number, vw: number, vh: number, zoom: number, tile = 32) {
  const left = camX - vw / 2 / zoom;
  const top = camY - vh / 2 / zoom;
  return { x: (wx * tile - left) * zoom, y: (wy * tile - top) * zoom };
}

/** Zoom smoothing step: exponential approach, frame-rate independent. */
export function smoothZoom(cur: number, target: number, dt: number): number {
  if (Math.abs(target - cur) < 0.0005) return target;
  return cur + (target - cur) * (1 - Math.exp(-dt * 9));
}

export type GraphicsQuality = 'light' | 'classic' | 'hd';
export const GRAPHICS_QUALITIES: { id: GraphicsQuality; label: string; blurb: string }[] = [
  { id: 'light', label: 'Light', blurb: 'Fastest. Flat shading, no long shadows or glow pools.' },
  { id: 'classic', label: 'Classic', blurb: 'The 2.5D look: sun shadows, warm light pools, vignette.' },
  { id: 'hd', label: 'HD', blurb: 'Classic turned up: deeper shadows, stronger glow.' },
];
const QUALITY_KEY = 'uklife.graphicsQuality';
export function loadGraphicsQuality(): GraphicsQuality {
  try {
    const v = localStorage.getItem(QUALITY_KEY);
    return v === 'light' || v === 'hd' ? v : 'classic';
  } catch { return 'classic'; }
}
export function saveGraphicsQuality(q: GraphicsQuality) {
  try { localStorage.setItem(QUALITY_KEY, q); } catch { /* private mode */ }
}
/** Effect strength multiplier per tier (0 = skip the effect). */
export const qualityScale = (q: GraphicsQuality) => (q === 'light' ? 0 : q === 'hd' ? 1.35 : 1);
