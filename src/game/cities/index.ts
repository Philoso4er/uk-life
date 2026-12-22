// City registry. One character per user, free to travel between cities.
// CITIES are playable CityDefs; COMING_SOON_CITIES are announced places with
// no def yet (shown disabled in city select / station travel). Adding a city
// = adding its def to CITIES and removing it from COMING_SOON_CITIES.
import type { CityDef } from '../city';
import { PECKWELL as PECKWELL_RAW } from './peckwell';
import { MIDDLESBROUGH as MIDDLESBROUGH_RAW } from './middlesbrough';
import { MANCHESTER as MANCHESTER_RAW } from './manchester';
import { HARTLEPOOL as HARTLEPOOL_RAW } from './hartlepool';
import { SUNDERLAND as SUNDERLAND_RAW } from './sunderland';
import { LONDON as LONDON_RAW } from './london';
import { LAGOS as LAGOS_RAW } from './lagos';
import { withCareers } from '../careers';

// Tier 3: each def hand-writes four jobs; template careers (nurse, teacher,
// DJ, mechanic, council, trainer) resolve against local venues to make ten.
export const PECKWELL = withCareers(PECKWELL_RAW);
export const MIDDLESBROUGH = withCareers(MIDDLESBROUGH_RAW);
export const MANCHESTER = withCareers(MANCHESTER_RAW);
export const HARTLEPOOL = withCareers(HARTLEPOOL_RAW);
export const SUNDERLAND = withCareers(SUNDERLAND_RAW);
export const LONDON = withCareers(LONDON_RAW);
export const LAGOS = withCareers(LAGOS_RAW);
export const CITIES: CityDef[] = [PECKWELL, MIDDLESBROUGH, MANCHESTER, HARTLEPOOL, SUNDERLAND, LONDON, LAGOS];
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

export const COMING_SOON_CITIES: CityOption[] = [];

export const CITY_OPTIONS: CityOption[] = [
  ...CITIES.map((c) => ({ id: c.id, name: c.name, shortName: c.shortName, tagline: c.tagline, available: true })),
  ...COMING_SOON_CITIES.filter((c) => !isKnownCity(c.id)),
];

/** Supabase Realtime channel for cross-city DMs (Natter/presence stay per-city). */
export const GLOBAL_CHANNEL = 'uklife:global';
