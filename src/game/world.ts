// Compatibility shim: Peckwell's data now lives in cities/peckwell.ts as a
// CityDef (see city.ts). Existing imports keep working unchanged and read the
// active city; new code should take a CityDef (cities/index.ts) instead.
import { buildingIn, doorFrontOf, inParkOf, isSolidIn, tileIndex, TILE, T, type Building } from './city';
import { ACTIVE_CITY } from './cities';

export { TILE, T };
export type { Billboard, Building, BuildingKind, Station } from './city';
export { ACTIVE_CITY as city };

const c = ACTIVE_CITY;
export const W = c.size.w;
export const H = c.size.h;
export const buildings = c.buildings;
export const spots = c.spots;
export const places = c.places;
export const billboards = c.billboards;
export const stations = c.stations;
export const TUBE_FARE = c.travelFare;
export const tiles = c.tiles;
export const idx = (x: number, y: number) => tileIndex(c, x, y);
export const trees = c.trees;
export const lamps = c.lamps;
export const benches = c.benches;
export const pond = c.pond!;
export const bandstand = c.bandstand!;
export const isSolid = (tx: number, ty: number) => isSolidIn(c, tx, ty);
export const doorFront = (b: Building) => doorFrontOf(b);
export const PARK = c.park!;
export const inPark = (x: number, y: number) => inParkOf(c, x, y);
export const SPAWN = c.spawn;
export const buildingById = (id: string) => buildingIn(c, id);
export const deliveryDoors = c.deliveryDoors;
export const NPC_SPOTS = c.npcSpots;
