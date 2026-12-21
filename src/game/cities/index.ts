// City registry. One character per user, free to travel between cities —
// stage 3 adds city select/travel and per-city channels; until then Peckwell
// is the only (and therefore active) city.
import type { CityDef } from '../city';
import { PECKWELL } from './peckwell';

export { PECKWELL };
export const CITIES: CityDef[] = [PECKWELL];
export const ACTIVE_CITY: CityDef = PECKWELL;
export const cityById = (id: string): CityDef => CITIES.find((c) => c.id === id) ?? PECKWELL;
