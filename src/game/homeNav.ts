// Find-my-home: one source of truth for where the player's home is, in
// every city, rented or owned (sofa included). The save mirrors the
// current city's life at top level (s.home / s.ownsHome) and keeps the
// rest in cityLife — this module reads both so the marker, minimap,
// phone buttons and buy/rent messages all agree.
import { buildingIn, doorFrontOf, type Building, type CityDef, type Point } from './city';
import { CITIES, cityById } from './cities';
import type { HomeId, SaveState } from './types';

export interface HomeInfo {
  city: CityDef;
  homeId: HomeId;
  /** e.g. "Victoria Terrace" (building) */
  buildingName: string;
  /** e.g. "Studio flat" (tier name in this city) */
  homeName: string;
  building: Building;
  /** pavement point in front of the door, tile units */
  door: Point;
  owns: boolean;
  /** true when this is the city the player is standing in */
  here: boolean;
  /** "YOUR HOME · Victoria Terrace" / "Your rented home · …" / "Your sofa · …" */
  label: string;
  /** short status: "Owned" | "Rented" | "Sofa (free)" */
  status: string;
}

function infoFor(s: SaveState, city: CityDef): HomeInfo {
  const life = city.id === s.city ? null : s.cityLife?.[city.id];
  const homeId: HomeId = life ? life.home : s.home;
  const owns = homeId !== 'sofa' && (life ? life.ownsHome : s.ownsHome);
  const def = city.homes[homeId];
  const building = buildingIn(city, def.building);
  const status = homeId === 'sofa' ? 'Sofa (free)' : owns ? 'Owned' : 'Rented';
  const label =
    homeId === 'sofa'
      ? `YOUR SOFA · ${building.name}`
      : owns
        ? `YOUR HOME · ${building.name}`
        : `YOUR RENTED HOME · ${building.name}`;
  return {
    city, homeId, buildingName: building.name, homeName: def.name, building,
    door: doorFrontOf(building), owns, here: city.id === s.city, label, status,
  };
}

/** The home in the city you're standing in. Always exists (sofa at worst). */
export const currentHome = (s: SaveState): HomeInfo => infoFor(s, cityById(s.city));

/** Every home you have anywhere: current city first, then any other city
 *  where you rent/own (a sofa in a city you merely visited doesn't count). */
export function allHomes(s: SaveState): HomeInfo[] {
  const out = [currentHome(s)];
  for (const city of CITIES) {
    if (city.id === s.city) continue;
    const life = s.cityLife?.[city.id];
    if (life && life.home !== 'sofa') out.push(infoFor(s, city));
  }
  return out;
}

/** Homes in other cities (for the travel hint). */
export const otherCityHomes = (s: SaveState): HomeInfo[] => allHomes(s).filter((h) => !h.here);

/** Straight-line distance in tiles from a point to the home door. */
export const homeDistance = (from: Point, home: HomeInfo): number =>
  Math.hypot(home.door.x - from.x, home.door.y - from.y);

/** Compass-ish direction from a point to home: "north-east", "west"… */
export function homeDirection(from: Point, home: HomeInfo): string {
  const dx = home.door.x - from.x;
  const dy = home.door.y - from.y;
  if (Math.hypot(dx, dy) < 1.5) return 'right here';
  const ns = dy < -1 ? 'north' : dy > 1 ? 'south' : '';
  const ew = dx < -1 ? 'west' : dx > 1 ? 'east' : '';
  return ns && ew ? `${ns}-${ew}` : ns || ew || 'right here';
}

/** One-line "where is it" for toasts/phone: name, city, distance + direction. */
export function homeWhereText(s: SaveState, from?: Point): string {
  const h = currentHome(s);
  const base = `🏠 ${h.label} — ${h.homeName}, ${h.city.shortName} (${h.status.toLowerCase()})`;
  if (!from) return base;
  const d = homeDistance(from, h);
  return d < 1.5 ? `${base}. You're at the door.` : `${base}. ${Math.round(d)} tiles ${homeDirection(from, h)} — follow the 🏠 marker.`;
}

/** Where the off-screen home arrow sits on screen (pure, for tests).
 *  Returns null when the door is on screen (the pin itself shows). */
export function edgeArrow(
  doorScreen: Point, vw: number, vh: number, margin = 44,
): { x: number; y: number; angle: number } | null {
  if (doorScreen.x >= 0 && doorScreen.y >= 0 && doorScreen.x <= vw && doorScreen.y <= vh) return null;
  const cx = vw / 2;
  const cy = vh / 2;
  const angle = Math.atan2(doorScreen.y - cy, doorScreen.x - cx);
  // clamp onto the viewport edge box (leaving room for HUD top / bar bottom)
  const x = Math.max(margin, Math.min(vw - margin, cx + Math.cos(angle) * vw));
  const y = Math.max(margin + 96, Math.min(vh - margin - 72, cy + Math.sin(angle) * vh));
  return { x, y, angle };
}
