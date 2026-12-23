// Peckwell, London — city #1. All of Peckwell's map/content data lives here as
// a CityDef (see ../city.ts); the engine still reads it through the world.ts
// compatibility shim. Adding a city = adding a sibling file like this one.
// The fictional London neighbourhood of Peckwell. Any resemblance to real
// high streets is entirely because every high street looks like this.
import { T, type Billboard, type Building, type CityDef, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 60;
const H = 58; // 46 original rows + 12 appended southern rows (Peckwell Rye-ish & the second high street); existing coordinates never move

const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Albion Road (residential, north) ----
  B({ id: 'kestrel', name: "Dave's sofa · Kestrel House", sign: 'KESTREL HOUSE', kind: 'home', homeId: 'sofa', x: 1, y: 3, w: 8, h: 6, door: 4, facade: '#9a6b52', roof: '#5d4a44', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Dave's flat. The sofa has a dent shaped like you. The cat does not respect boundaries." }),
  B({ id: 'grimewood', name: 'Grimewood Court', sign: 'GRIMEWOOD COURT', kind: 'home', homeId: 'flatshare', x: 10, y: 3, w: 9, h: 6, door: 4, facade: '#b0855f', roof: '#4c4f5a', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Six bedrooms, one bathroom, one mysterious smell. Nigel the landlord "lives locally" (Marbella).' }),
  B({ id: 'albion', name: 'Albion Road Overground', sign: 'ALBION ROAD', kind: 'tube', tube: 'albion', x: 26, y: 4, w: 6, h: 5, door: 3, facade: '#e9e2d0', roof: '#e8732a', signBg: '#e8732a', signFg: '#ffffff', blurb: 'Overground. Arrives "every 4 minutes" (philosophically).' }),
  B({ id: 'victoria', name: 'Victoria Terrace', sign: 'VICTORIA TERRACE', kind: 'home', homeId: 'studio', x: 33, y: 3, w: 8, h: 6, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#20304a', signFg: '#ffffff', blurb: 'Converted Victorian studios. The bed folds into the wall. So does your will to live, slightly.' }),
  B({ id: 'vantage', name: 'The Vantage', sign: 'THE VANTAGE', kind: 'home', homeId: 'onebed', x: 42, y: 3, w: 9, h: 6, door: 4, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#111111', signFg: '#d6b25e', blurb: 'Luxury one-beds with a concierge called Marcus and a gym nobody uses.' }),
  B({ id: 'synergy', name: 'Synergy House', sign: 'SYNERGY HOUSE', kind: 'office', x: 52, y: 3, w: 7, h: 6, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: "Open-plan office. Somebody's microwaving fish. Temps report to reception." }),

  // ---- Peckwell High Street, north side ----
  B({ id: 'broadway', name: 'Peckwell Broadway', sign: 'PECKWELL BROADWAY', kind: 'tube', tube: 'broadway', x: 1, y: 13, w: 6, h: 5, door: 3, facade: '#a8382f', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#1d3f9a', blurb: 'Underground station. Mind the gap. Mind the man eating a whole rotisserie chicken.' }),
  B({ id: 'crumbs', name: 'Crumbs & Co.', sign: 'CRUMBS & CO.', kind: 'bakery', x: 7, y: 13, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The nation\u2019s favourite sausage roll dealer. Queue goes out the door at 8:05am.' }),
  B({ id: 'kwik', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 12, y: 13, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Sells everything: milk, phone chargers, single onions, lottery dreams.' }),
  B({ id: 'fleecems', name: 'Fleecems Lettings', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 17, y: 13, w: 4, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: 'Estate agents. Every flat is "deceptively spacious". Every agent is called Josh.' }),
  B({ id: 'pret', name: 'Prêt-à-Pricey', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 27, y: 13, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything. £6.95 for a sandwich that has seen an avocado once.' }),
  B({ id: 'jobcentre', name: 'Jobcentre Minus', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 33, y: 13, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9.' }),
  B({ id: 'pub', name: 'The Leaky Brolly', sign: 'THE LEAKY BROLLY', kind: 'pub', x: 40, y: 13, w: 7, h: 5, door: 3, facade: '#1e3a2b', roof: '#4a3b33', signBg: '#1e3a2b', signFg: '#e4c46a', blurb: 'Proper boozer. Sticky carpet, pub quiz Tuesdays, a dog called Clive.' }),
  B({ id: 'bookies', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 47, y: 13, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Used to be a vape shop. Before that, a bookies. Before that, a different bookies. “When the fun stops, stop.” (It stopped in 2004.)' }),
  B({ id: 'pawn', name: 'Pawnderful', sign: 'PAWNDERFUL · CASH 4 GOLD', kind: 'decor', venue: 'pawn', x: 52, y: 13, w: 7, h: 5, door: 3, facade: '#e2b33b', roof: '#5b5555', signBg: '#111111', signFg: '#ffd23f', blurb: 'Cash for gold, phones, and that bread maker you used once. Sign says "Back in 5 mins" (since 2019).' }),

  // ---- Peckwell High Street, south side ----
  B({ id: 'pfc', face: 'N', name: 'PFC · Peckwell Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 1, y: 24, w: 6, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a bus fare. Also the delivery rider HQ.' }),
  B({ id: 'laundry', face: 'N', name: 'Spin City Launderette', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 7, y: 24, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Nobody knows which one. A man has been folding the same towel since 2011.' }),
  B({ id: 'garage', face: 'N', name: 'Peckwell Bus Garage', sign: 'PECKWELL BUS GARAGE', kind: 'busgarage', x: 12, y: 24, w: 9, h: 5, door: 4, facade: '#8b2222', roof: '#3c3f44', signBg: '#d42020', signFg: '#ffffff', blurb: 'Home of the 436 night bus. Drivers wanted. Must tolerate people asking "does this go to Peckwell?" on a bus that says PECKWELL.' }),
  B({ id: 'barber', face: 'N', name: 'Fade to Grey Barbers', sign: 'FADE TO GREY', kind: 'barber', x: 27, y: 24, w: 5, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades, beard trims, and strong opinions about football. New look: £12.' }),
  B({ id: 'charity', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 32, y: 24, w: 5, h: 5, door: 2, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Seventeen copies of The Da Vinci Code and a wedding dress, £8.' }),
  B({ id: 'library', face: 'N', name: 'Peckwell Library', sign: 'PECKWELL LIBRARY', kind: 'decor', venue: 'library', x: 38, y: 24, w: 8, h: 5, door: 4, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Open Mondays, Thursdays and alternate Saturdays during a full moon. Free Wi-Fi though.' }),

  // ---- South-west: Inkerman Terrace & Peckwell Common station ----
  B({ id: 'terrace1', name: 'Inkerman Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 1, y: 31, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Victorian terrace. Worth £1.2m. Bathroom from 1974.' }),
  B({ id: 'terrace2', name: 'Inkerman Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 6, y: 31, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'There is a Bugaboo pram in the hallway and a passive-aggressive note about bins.' }),
  B({ id: 'terrace3', name: 'Inkerman Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 11, y: 31, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Loft conversion in progress since the last general election.' }),
  B({ id: 'gym', name: 'PureGrind 24/7 Gym', sign: 'PUREGRIND 24/7', kind: 'gym', x: 16, y: 31, w: 5, h: 5, door: 2, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'Converted end-of-terrace. Open 24/7. The squat rack has been occupied by the same man since January.' }),
  B({ id: 'common', name: 'Peckwell Common', sign: 'PECKWELL COMMON', kind: 'tube', tube: 'common', x: 14, y: 38, w: 7, h: 4, door: 3, facade: '#a8382f', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#1d3f9a', blurb: 'Underground station by the park. The escalator has been "under repair" for a generation.' }),

  // ---- Peckwell Rye-ish & the second high street (appended district, south of the Common; north-facing) ----
  B({ id: 'peckrye-cafe', face: 'N', name: 'Rye-ish Corner Café', sign: 'RYE-ISH CAFÉ', kind: 'cafe', x: 1, y: 48, w: 5, h: 5, door: 2, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Second-high-street café. Flat whites, prams in formation, laptops writing the next big thing.' }),
  B({ id: 'peckrye-books', face: 'N', name: 'Rye-ish Books & Charity', sign: 'BOOKS & CHARITY', kind: 'decor', venue: 'charity', x: 7, y: 48, w: 5, h: 5, door: 2, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Charity-shop gold: first editions, a wedding dress, and a jumper that definitely belonged to a lecturer.' }),
  B({ id: 'peckrye-deli', face: 'N', name: 'Rye-ish Deli & Grocer', sign: 'RYE-ISH DELI', kind: 'cornershop', x: 13, y: 48, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#14532d', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Sourdough, olives, emergency oat milk and a cheese counter with strong opinions.' }),
  B({ id: 'spin-peckrye', face: 'N', name: 'Spin City Launderette (Rye-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 48, w: 4, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Inkerman Terrace makes the pilgrimage.' }),
  B({ id: 'peckrye-arms', face: 'N', name: 'The Rye-ish Arms', sign: 'RYE-ISH ARMS', kind: 'pub', x: 34, y: 48, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Leafy local past the Common. Sunday roasts, quiz Tuesdays, and a dog called Rye who runs the beer garden.' }),
  B({ id: 'peckrye-chippy', face: 'N', name: 'Rye-ish Chippy', sign: 'RYE-ISH CHIPPY', kind: 'takeaway', venue: 'chippy', x: 42, y: 48, w: 6, h: 5, door: 3, facade: '#0e4d64', roof: '#55555c', signBg: '#0e4d64', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Cod, chips, scraps if you ask nicely. Friday queue out the door, as is law.' }),
  B({ id: 'terrace-peckrye1', face: 'N', name: 'Rye-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 49, y: 48, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and a house price that makes Inkerman Terrace go quiet.' }),
  B({ id: 'terrace-peckrye2', face: 'N', name: 'Rye-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 48, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bikes in the hall, herbs on the step, bins out on the correct day. Show-offs.' }),
];

/** Things you can use that aren't buildings: park bits and the bus stop. Not drawn by the prerender. */
const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('pond', 'pond', 'The Duck Pond', 42.5, 33.25, '🦆', 'Ducks, a trolley, and a swan with a criminal record. A sign says “Please don’t feed the ducks bread”. Everyone does.'),
  spot('bandstand', 'bandstand', 'The Bandstand', 54, 39.7, '🎸', 'Victorian bandstand. Currently hosting a man called Tez and his acoustic guitar.'),
  spot('allotments', 'allotments', 'Peckwell Allotments', 6.5, 37.35, '🥕', 'Waiting list: 14 years. Marrows the size of toddlers. Nan is in charge, unofficially.'),
  spot('busstop', 'busstop', '436 Bus Stop', 46.2, 19.3, '🚌', 'Route 436. Every 8 minutes, or three at once after 40 minutes. Sometimes both.'),
  spot('busstop-peckrye', 'busstop', '436 Bus Stop (Peckwell Rye-ish)', 28.5, 47.4, '🚌', 'End of the line south. Leafy, calm, and the board still says 2 minutes. The board is an optimist.'),
  spot('peckrye-green', 'landmark', 'Peckwell Rye-ish Green', 10.5, 56.6, '🌳', 'The Rye: cricket-ish, picnics, dog walkers, and one very confident squirrel.'),
  spot('peckrye-common-edge', 'landmark', 'Rye-ish Common Edge', 44.5, 56.6, '🌿', 'Quiet green past the terraces. The Common in the distance, chippy behind you. Sorted.'),
];
export const places: Building[] = [];

export const billboards: Billboard[] = [
  { id: 'bb-bridge', name: 'Railway Bridge Banner', x: 21.6, y: 0.1, w: 4.8, h: 1.7, price: 25, footfall: '~40,000 delayed commuters / week', blurb: 'Hung off the railway bridge. Every train that stops "due to a signal failure" stares right at you.' },
  { id: 'bb-crumbs', name: 'Broadway Rooftop', x: 7.5, y: 12.2, w: 4, h: 1.9, price: 25, footfall: '~9,000 sausage-roll queuers / week', blurb: 'Above the bakery queue. Peak dwell time 8:00\u20139:00am.' },
  { id: 'bb-jobcentre', name: 'Jobcentre Minus Rooftop', x: 34, y: 12.2, w: 5, h: 1.9, price: 25, footfall: '~6,000 people waiting a very long time / week', blurb: 'Captive audience. Perfect for recruiters, courses and ambitious side-hustles.' },
  { id: 'bb-pub', name: 'Leaky Brolly Gable', x: 41.5, y: 12.2, w: 4, h: 1.9, price: 25, footfall: '~7,500 pint-holders / week', blurb: 'Visible from the beer garden and the smoking area, which is the same place.' },
  { id: 'bb-garage', name: 'Bus Garage Mega-Panel', x: 13, y: 26, w: 7, h: 1.9, price: 25, footfall: '~12,000 bus passengers / week', blurb: 'Every bus in Peckwell drives past it. Twice. Slowly.' },
  { id: 'bb-park', name: 'Common Gate 48-Sheet', x: 49.5, y: 25.2, w: 5, h: 2.2, price: 25, footfall: '~10,000 dog walkers & joggers / week', blurb: 'Freestanding at the park gate. Rain-proof, unlike everyone walking past it.' },
  { id: 'bb-peckrye', name: 'Rye-ish High Street Panel', x: 42, y: 47.1, w: 5, h: 1.8, price: 25, footfall: '~9,000 café-goers & dog walkers / week', blurb: 'Over the second high street. Pram traffic alone justifies it.' },
];

export const stations: Station[] = [
  { id: 'broadway', name: 'Peckwell Broadway', line: 'Bakerloo-ish line', color: '#b36305' },
  { id: 'albion', name: 'Albion Road', line: 'Overground', color: '#e8732a' },
  { id: 'common', name: 'Peckwell Common', line: 'Northern-ish line', color: '#222222' },
];
export const TUBE_FARE = 2.8;

export const tiles = new Uint8Array(W * H);
export const idx = (x: number, y: number) => y * W + x;

function fill(x0: number, y0: number, x1: number, y1: number, t: T) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) tiles[idx(x, y)] = t;
}

export const trees: { x: number; y: number; r: number }[] = [];
export const lamps: { x: number; y: number }[] = [];
export const benches: { x: number; y: number }[] = [];
export const pond = { x: 39, y: 34, w: 8, h: 5 };
export const bandstand = { x: 52, y: 35, w: 4, h: 4 };

(function build() {
  fill(0, 0, W - 1, H - 1, T.Grass);
  fill(0, 0, W - 1, 1, T.Rail);
  fill(0, 2, W - 1, 2, T.Fence);
  // Albion Road
  fill(0, 9, W - 1, 9, T.Pave);
  fill(0, 10, W - 1, 11, T.Road);
  fill(0, 12, W - 1, 12, T.Pave);
  // High Street
  fill(0, 18, W - 1, 19, T.Pave);
  fill(0, 20, W - 1, 21, T.Road);
  fill(0, 22, W - 1, 23, T.Pave);
  fill(0, 29, W - 1, 29, T.Pave);
  // Cross street (Station Approach) runs north-south
  fill(22, 3, 22, H - 1, T.Pave);
  fill(25, 3, 25, H - 1, T.Pave);
  fill(23, 3, 24, H - 1, T.Road);
  // the main roads run straight through the junctions
  fill(22, 10, 25, 11, T.Road);
  fill(22, 20, 25, 21, T.Road);
  fill(21, 13, 21, 17, T.Pave);
  fill(26, 13, 26, 17, T.Pave);
  fill(21, 24, 21, 28, T.Pave);
  fill(26, 24, 26, 28, T.Pave);
  // Plaza by the park gate
  fill(46, 24, W - 1, 28, T.Plaza);
  fill(37, 24, 37, 28, T.Pave);
  // Inkerman Terrace pavement + station forecourt
  fill(0, 36, 21, 37, T.Pave);
  fill(0, 42, 21, 43, T.Pave);
  fill(13, 38, 13, 41, T.Pave);
  // Allotments
  fill(1, 38, 11, 40, T.Soil);
  // Park: hedge with gates, then paths
  fill(26, 30, W - 1, 30, T.Hedge);
  fill(32, 30, 33, 30, T.Path);
  fill(48, 30, 55, 30, T.Path);
  fill(26, 32, W - 1, 32, T.Path);
  fill(32, 31, 33, H - 1, T.Path);
  fill(48, 31, 49, H - 1, T.Path);
  fill(34, 40, 58, 41, T.Path);
  for (let y = pond.y; y < pond.y + pond.h; y++)
    for (let x = pond.x; x < pond.x + pond.w; x++) {
      const dx = (x + 0.5 - (pond.x + pond.w / 2)) / (pond.w / 2);
      const dy = (y + 0.5 - (pond.y + pond.h / 2)) / (pond.h / 2);
      if (dx * dx + dy * dy <= 1.05) tiles[idx(x, y)] = T.Water;
    }
  fill(bandstand.x, bandstand.y, bandstand.x + bandstand.w - 1, bandstand.y + bandstand.h - 1, T.Solid);
  // ---- Peckwell Rye-ish (appended rows 46–57; nothing above row 46 moves) ----
  // The Common's south paths and Station Approach carry on into the district.
  fill(0, 46, W - 1, 46, T.Path); // Common south path / Rye green edge
  fill(0, 47, W - 1, 47, T.Pave); // second-high-street pavement (doors face north onto it)
  fill(0, 53, W - 1, 53, T.Pave);
  fill(0, 54, W - 1, 55, T.Road); // Peckwell Rye-ish road
  fill(0, 56, W - 1, 56, T.Pave);
  fill(0, 57, W - 1, 57, T.Grass); // Rye green edge
  fill(22, 46, 22, 56, T.Pave); // Station Approach spine continues south
  fill(25, 46, 25, 56, T.Pave);
  fill(23, 47, 24, 56, T.Road);
  fill(22, 54, 25, 55, T.Road);
  fill(26, 48, 32, 52, T.Plaza); // Rye market square east of the spine
  fill(0, 48, 0, 52, T.Pave);
  fill(59, 48, 59, 52, T.Pave);
  fill(22, 57, 25, 57, T.Path); // spine tails off into the Rye green
  // Buildings
  for (const b of buildings) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, T.Building);
  // Billboard legs at the park gate
  tiles[idx(50, 27)] = T.Solid;
  tiles[idx(53, 27)] = T.Solid;

  // Trees (solid)
  const addTree = (x: number, y: number, r = 0.75) => {
    if (tiles[idx(x, y)] === T.Grass) {
      tiles[idx(x, y)] = T.Tree;
      trees.push({ x: x + 0.5, y: y + 0.5, r });
    }
  };
  [0, 9, 19, 20, 21, 32, 41, 51, 59].forEach((x) => addTree(x, 5));
  [9, 32, 41, 51].forEach((x) => addTree(x, 7, 0.65));
  const parkTrees = [
    [28, 31], [30, 34], [28, 37], [30, 41], [27, 43], [36, 31], [41, 31], [45, 31], [58, 31],
    [30, 44], [41, 45], [54, 44], [58, 45], [36, 36], [36, 38], [51, 33], [56, 34], [58, 37], [57, 42], [52, 42], [44, 42], [39, 43], [29, 39], [46, 37],
  ];
  parkTrees.forEach(([x, y]) => addTree(x, y, 0.8 + ((x * 7 + y) % 3) * 0.1));
  [0, 21].forEach((x) => addTree(x, 30, 0.6));
  [12].forEach((x) => addTree(x, 40, 0.7));
  [2, 7, 11, 17, 21].forEach((x) => addTree(x, 45, 0.7));
  [2, 6, 14, 20, 28, 36, 44, 50, 56].forEach((x) => addTree(x, 57, 0.85));
  addTree(33, 50, 0.7);

  for (let x = 3; x < W; x += 7) {
    if (x < 22 || x > 25) {
      lamps.push({ x: x + 0.5, y: 19.8 });
      lamps.push({ x: x + 3.5, y: 22.8 });
    }
  }
  [4, 16, 30, 45, 56].forEach((x) => lamps.push({ x: x + 0.5, y: 9.3 }));
  [[33.5, 35], [48.5, 36], [33.5, 42]].forEach(([x, y]) => lamps.push({ x, y }));
  for (let x = 3; x < W; x += 7) {
    if (x < 22 || x > 25) {
      lamps.push({ x: x + 0.5, y: 47.3 });
      lamps.push({ x: x + 3.5, y: 56.3 });
    }
  }
  benches.push({ x: 35, y: 33 }, { x: 44, y: 33 }, { x: 50, y: 39 }, { x: 37, y: 41.5 }, { x: 47, y: 26.6 }, { x: 56, y: 26.6 }, { x: 12, y: 56.4 }, { x: 44, y: 56.4 }, { x: 18, y: 46.4 });
})();

export const isSolid = (tx: number, ty: number) => {
  if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
  const t = tiles[idx(tx, ty)];
  return t === T.Building || t === T.Water || t === T.Tree || t === T.Rail || t === T.Fence || t === T.Hedge || t === T.Solid;
};

/** Pavement point in front of a building's door, in tile units. */
export const doorFront = (b: Building) => (b.kind === 'spot' ? { x: b.x, y: b.y } : { x: b.x + b.door + 0.5, y: b.face === 'N' ? b.y - 0.55 : b.y + b.h + 0.55 });

export const PARK = { x0: 26, y0: 31, x1: W, y1: 46 }; // the Common only; the Rye south of row 46 is not park
export const inPark = (x: number, y: number) => x >= PARK.x0 && x < PARK.x1 && y >= PARK.y0 && y < PARK.y1;

export const SPAWN = doorFront(buildings[0]);

places.push(...buildings, ...spots);
export const buildingById = (id: string) => places.find((b) => b.id === id)!;

/** Doors you could plausibly deliver chicken to. */
export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace') || b.kind === 'office').map((b) => ({ name: b.name.replace("Dave's sofa · ", ''), ...doorFront(b) })),
  { name: 'Bandstand (a man called Tez)', x: 54, y: 39.6 },
  { name: 'Park bench by the pond', x: 44, y: 33.4 },
  { name: 'The library steps', ...doorFront(buildingById('library')) },
  { name: 'Peckwell Rye-ish green bench', x: 10, y: 56.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 34, y: 33 }, { x: 46, y: 41 }, { x: 52, y: 27 }, { x: 40, y: 22.6 }, { x: 10, y: 22.6 }, { x: 30, y: 19 }, { x: 5, y: 36.5 },
];

// ------------------------------------------------------------------ homes
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Dave's sofa", building: 'kestrel', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Dave', pitch: 'Free, if you count your dignity as free. Dave pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Box room, Grimewood Court', building: 'grimewood', rent: 165, councilTax: 21, sleepEnergy: 100, sleepMood: 0, landlord: 'Nigel (Landlord)', pitch: '"Cosy" box room in a 6-bed flatshare. Bills not included. Prepayment meter. Window faces a wall.', dampRate: 9 },
  studio: { id: 'studio', name: 'Studio, Victoria Terrace', building: 'victoria', rent: 295, councilTax: 29, sleepEnergy: 100, sleepMood: 8, landlord: 'PropertyHub Solutions Ltd', pitch: 'Your own front door! The kitchen is also the bedroom is also the lounge. Key meter by the door.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'One-bed, The Vantage', building: 'vantage', rent: 520, councilTax: 44, sleepEnergy: 100, sleepMood: 20, landlord: 'Marcus (Concierge)', pitch: 'Floor-to-ceiling windows, a gym, a concierge called Marcus. Smart meter (it is not smart).', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs + career ladders
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey', building: 'pret', pay: 52, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for people who are "literally dying". Spell their names wrong.' },
  rider: { id: 'rider', title: 'Delivery Rider', titles: ['Delivery Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Last-Mile Synergy'], employer: 'PFC Fried Chicken', building: 'pfc', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle chicken to doors around Peckwell. Paid per drop, plus tips if the chips are still warm.' },
  temp: { id: 'temp', title: 'Office Temp', titles: ['Office Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy'], employer: 'Synergy House', building: 'synergy', pay: 68, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Bus Driver', titles: ['Bus Driver', 'Senior Driver', 'Route Specialist', 'Garage Supervisor', 'Controller of the 436'], employer: 'Peckwell Bus Garage', building: 'garage', pay: 86, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the 436. Stop at the stops. Answer "does this go to Peckwell?" with saintly patience.' },
};

// ------------------------------------------------------------------ traffic layout
export const ROADS = [
  { y0: 10, y1: 12, lanes: [{ y: 10.5, dir: 1 as const }, { y: 11.5, dir: -1 as const }] },
  { y0: 20, y1: 22, lanes: [{ y: 20.5, dir: 1 as const }, { y: 21.5, dir: -1 as const }] },
  { y0: 54, y1: 56, lanes: [{ y: 54.5, dir: 1 as const }, { y: 55.5, dir: -1 as const }] },
];
export const ZEBRAS = [
  { x0: 10, x1: 12, road: 1 },
  { x0: 30, x1: 32, road: 1 },
  { x0: 29, x1: 31, road: 0 },
  { x0: 12, x1: 14, road: 2 },
  { x0: 42, x1: 44, road: 2 },
];

// ------------------------------------------------------------------ the city
export const PECKWELL: CityDef = {
  id: 'peckwell',
  name: 'Peckwell, London',
  shortName: 'Peckwell',
  tagline: 'A tiny London life, in real time.',
  size: { w: W, h: H },
  tiles,
  buildings,
  spots,
  places,
  billboards,
  stations,
  travelFare: TUBE_FARE,
  spawn: SPAWN,
  park: PARK,
  pond,
  bandstand,
  trees,
  lamps,
  benches,
  deliveryDoors,
  npcSpots: NPC_SPOTS,
  traffic: {
    roads: ROADS,
    zebras: ZEBRAS,
    // The cross street (Station Approach) has no through traffic; the junction
    // mouths line up with the main roads' pavements.
    crossStreet: { x0: 23, x1: 25, kerbRows: [9, 12, 18, 19, 22, 23, 28, 47, 53, 56], minY: 3 },
    pavementRows: [9, 12, 18, 19, 22, 23, 47, 53, 56],
  },
  homes: HOMES,
  jobs: JOBS as Record<JobId, Job>, // completed by withCareers() in the registry
  economy: { pint: 7.2, rentScale: 1, fare: TUBE_FARE, currencyLabel: 'Oyster' },
  strings: {
    moveIn: 'Move to Peckwell',
    bank: 'Bank of Peckwell',
    busRoute: '436',
    busBlind: '436 PECKWELL',
    feedPlaceholders: ['What’s happening in Peckwell?', 'Moan about the weather…', 'Rate today’s sausage roll…', 'Tell the 436 how you feel…'],
  },
  channel: 'uklife:peckwell',
  backdrop: {
    labels: [
      { x: 14, y: 9.75, text: 'ALBION ROAD' },
      { x: 14, y: 19.7, text: 'PECKWELL HIGH STREET' },
      { x: 44, y: 32.7, text: 'PECKWELL COMMON' },
      { x: 10, y: 36.7, text: 'INKERMAN TERRACE' },
      { x: 12, y: 47.7, text: 'PECKWELL RYE-ISH' },
      { x: 44, y: 56.7, text: 'THE RYE', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'CRUMBS & CO.', sub: 'Warm ones. Every morning. Probably.', bg: ['#26498c', '#1b3568'], fg: '#ffd23f' },
    { head: 'RIDE THE 436', sub: 'It goes to Peckwell. Eventually.', bg: ['#c8102e', '#8f0b21'], fg: '#ffffff' },
    { head: 'FLEECEMS', sub: 'Deceptively spacious. Book a viewing.', bg: ['#7a1fa2', '#55136f'], fg: '#ffffff' },
    { head: 'LEAKY BROLLY', sub: 'Quiz Tuesdays. Clive judges silently.', bg: ['#1e3a2b', '#122619'], fg: '#e4c46a' },
    { head: 'PUREGRIND 24/7', sub: 'Squat rack still occupied. Join anyway.', bg: ['#ff6a00', '#c24e00'], fg: '#141414' },
    { head: 'PECKWELL COUNCIL', sub: 'Bin day is Thursday. This week.', bg: ['#e8e4d8', '#cfc9b8'], fg: '#28334a' },
    { head: 'RYE-ISH CHIPPY', sub: 'Cod, chips, scraps. Friday queue law.', bg: ['#0e4d64', '#093344'], fg: '#ffd23f' },
  ],
  busStops: [
    { id: 'albion', name: 'Albion Road', note: 'Up by the Overground and the posh flats.' },
    { id: 'pond', name: 'Peckwell Common (pond)', note: 'Ducks. Swan. Trolley.' },
    { id: 'allotments', name: 'Inkerman Allotments', note: 'Nan’s turf. Mind the marrows.' },
    { id: 'common', name: 'Peckwell Common station', note: 'The far end of the park.' },
    { id: 'busstop-peckrye', name: 'Peckwell Rye-ish', note: 'Leafy south, past the Common' },
    { id: 'peckrye-arms', name: 'Rye-ish high street', note: 'Café, chippy, the Arms' },
  ],
  guide: { bakery: 'crumbs', jobcentre: 'jobcentre', pub: 'pub', bakeryName: 'Crumbs & Co.', pubName: 'The Leaky Brolly' },
  // Peckwell's local layer over the shared venue templates.
  divergence: {
    priceMods: { food: 1, drink: 1, essentials: 1, leisure: 1 },
    eventWeights: { fox: 2, bins: 1.5, party: 1.2 },
    signature: { emoji: '🦊', label: 'Foxes, bins & the 436', blurb: 'Baseline Peckwell: £7.20 pints, a fox in every bin, and a bus that exists philosophically.' },
    npcLines: ['Fox took a chicken bone again. Iconic behaviour, honestly.', 'Bin day moved. Nobody told Auntie Bev. Pray for the council.', '436 said 2 minutes. It has said 2 minutes since Tuesday.'],
    casinoName: 'the LadBroke slots corner',
  },
  actionFlavour: {
    pint: { note: '£7.20. Nobody knows why.', cost: 7.2, lines: ['Cold, fizzy, slightly overpriced. Perfect.', 'Big Tel nodded at you from across the bar. You’re in.'] },
    justone: { cost: 21.6 },
    oystertop: { label: 'Oyster top-up £10', note: 'For the Tube and the 436.', lines: ['Oyster topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: 'Wait for the 436' },
    escalator: { note: 'A crime against London.', lines: ['You were tutted at by 47 people. A record. Someone wrote to the Evening Standard-ish.'] },
    clive: { label: 'Pat Clive the dog', note: 'Free. Clive is a good boy.', lines: ['Clive leant his whole weight on your leg. An honour.', 'Clive rolled over. Best part of your week.'] },
  },
  interiorFlavour: {
    charity: { title: 'Second Chances' },
    'peckrye-arms': { title: 'The Rye-ish Arms', staff: [{ name: 'Mo', role: 'Landlady', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Leafy local, Sunday roasts, and Rye the dog in the beer garden.' }] },
    gym: { title: 'PureGrind 24/7' },
    albion: { trimC: '#e8732a' },
  },
};
