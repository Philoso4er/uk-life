// City registry. One character per user, free to travel between cities.
// CITIES are playable CityDefs; COMING_SOON_CITIES are announced places with
// no def yet (shown disabled in city select / station travel). Adding a city
// = adding its def to CITIES and removing it from COMING_SOON_CITIES.
import type { CityDef } from '../city';
import { PECKWELL } from './peckwell';
import { MIDDLESBROUGH } from './middlesbrough';
import { MANCHESTER } from './manchester';

export { PECKWELL, MIDDLESBROUGH, MANCHESTER };
export const CITIES: CityDef[] = [PECKWELL, MIDDLESBROUGH, MANCHESTER];
/** Default/fallback city (title screen, legacy saves, unknown ids). */
export const ACTIVE_CITY: CityDef = PECKWELL;
export const isKnownCity = (id: unknown): id is string => typeof id === 'string' && CITIES.some((c) => c.id === id);
export const cityById = (id: string): CityDef => CITIES.find((c) => c.id === id) ?? PECKWELL;

/** A place shown in city select / intercity travel, playable or not. */
export interface CityOption {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  available: boolean;
}

export const COMING_SOON_CITIES: CityOption[] = [
  { id: 'hartlepool', name: 'Hartlepool', shortName: 'Hartlepool', tagline: 'Marina, monkey legend, sea air. Engineering works, obviously.', available: false },
  { id: 'sunderland', name: 'Sunderland', shortName: 'Sunderland', tagline: 'Wearside: beaches, bridges and strong opinions.', available: false },
  { id: 'london', name: 'London', shortName: 'London', tagline: 'The big one. Peckwell was just the beginning.', available: false },
];

export const CITY_OPTIONS: CityOption[] = [
  ...CITIES.map((c) => ({ id: c.id, name: c.name, shortName: c.shortName, tagline: c.tagline, available: true })),
  ...COMING_SOON_CITIES.filter((c) => !isKnownCity(c.id)),
];

/** Supabase Realtime channel for cross-city DMs (Natter/presence stay per-city). */
export const GLOBAL_CHANNEL = 'uklife:global';
