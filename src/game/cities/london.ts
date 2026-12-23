// London — city #6, 64×60, the real slice. Peckwell stays fictional and
// separate (its own neighbourhood, its own £7.20 pint); this is a stylised
// south-London slice inspired by the real layout: the Thames and a
// Shard-ish silhouette across the north (no logos, just a spike), Borough-
// ish embankment, Peckham Rye-ish station, Rye Lane, a Brixton-ish market,
// chicken shops and barbers where they belong, then south to Peckham
// Rye-ish park — pond, bandstand, pigeons. Business names are parodies (a
// letter changed, a word added); real streets/landmarks keep their names.
// This is a fictional, virtual London for players — not affiliated with
// any real business, venue or transport operator here.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60;
const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Thames / Borough-ish embankment row (south-facing) ----
  B({ id: 'council-ldn', name: 'Southwark-ish Council', sign: 'COUNCIL-ISH', kind: 'office', x: 2, y: 5, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#28334a', signFg: '#ffffff', blurb: 'Bins, badges, council tax and a queue that has seen every Londoner twice.' }),
  B({ id: 'library-ldn', name: 'Peckham-ish Library', sign: 'PECKHAM-ISH LIBRARY', kind: 'decor', venue: 'library', x: 10, y: 5, w: 7, h: 5, door: 3, facade: '#3d8b8b', roof: '#2b3a4a', signBg: '#14532d', signFg: '#ffffff', blurb: 'Warm radiators, free Wi-Fi, and plug sockets defended like territory.' }),
  B({ id: 'tate-ish', name: 'Tate-ish Modern', sign: 'TATE-ISH MODERN', kind: 'gallery', x: 18, y: 5, w: 6, h: 5, door: 3, facade: '#a9785a', roof: '#2b2d33', signBg: '#111111', signFg: '#ffffff', blurb: 'A power station full of art by the Thames. Free, warm, and one room is just televisions.' }),
  B({ id: 'peckham-station', name: 'Peckham Rye-ish Station', sign: 'PECKHAM RYE-ISH', kind: 'tube', tube: 'peckham-station', x: 34, y: 5, w: 8, h: 5, door: 4, facade: '#b5654a', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#c8102e', blurb: 'Overground-ish, Thameslink-ish, and delays announced with real feeling. Mind the gap in your finances.' }),
  B({ id: 'kwik-ldn', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 43, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Plantain, chargers, single onions, and Oyster top-ups at the till.' }),
  B({ id: 'fleecems-ldn', name: 'Fleecems Lettings (LDN)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 49, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: '“Cosy” box rooms at “competitive” prices. Every agent is called Josh. This one wears a suit in summer.' }),
  B({ id: 'jobcentre-ldn', name: 'Jobcentre Minus (LDN)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 55, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. London edition.' }),

  // ---- Rye Lane north side (north-facing) ----
  B({ id: 'pret-ldn', face: 'N', name: 'Prêt-à-Pricey (LDN)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 2, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything, two doors from a chicken shop doing two wings for £2.99. London contains multitudes.' }),
  B({ id: 'synergy-ldn', face: 'N', name: 'Synergy House LDN', sign: 'SYNERGY HOUSE LDN', kind: 'office', x: 9, y: 14, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Hot desks, stand-ups, and somebody microwaving fish in the shared kitchen. Bold.' }),
  B({ id: 'crumbs-ldn', face: 'N', name: 'Crumbs & Co. (Rye Lane branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 17, y: 14, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Rye Lane branch. Queue at 8:05am, all asking for warm ones, all pretending not to be late.' }),
  B({ id: 'rye-arcade', face: 'N', name: 'Rye Lane-ish Arcade', sign: 'RYE LANE-ISH ARCADE', kind: 'cornershop', x: 34, y: 14, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Hair shops, fabric, phone cases, gold, and a man who can fix anything with a screen.' }),
  B({ id: 'ladbroke-ldn', face: 'N', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 43, y: 14, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Accas, virtual racing, and a cashier who will cut you off for your own good.' }),
  B({ id: 'puregrind-ldn', face: 'N', name: 'PureGrind 24/7 (LDN)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 49, y: 14, w: 5, h: 5, door: 2, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'The squat rack is occupied. It is always occupied. The Rye is free cardio, though.' }),
  B({ id: 'fade-ldn', face: 'N', name: 'Fade to Grey Barbers (LDN)', sign: 'FADE TO GREY', kind: 'barber', x: 55, y: 14, w: 4, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades, shape-ups and strong opinions about everything. Walk-ins welcome, patience required.' }),
  B({ id: 'second-chances-ldn', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 60, y: 14, w: 3, h: 5, door: 1, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Vintage jackets, vinyl, and seventeen copies of the same novel.' }),

  // ---- Rye Lane south / market / chicken shop (south-facing) ----
  B({ id: 'rye-arms', name: 'The Rye Arms-ish', sign: 'THE RYE ARMS-ISH', kind: 'pub', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Rye Lane local. Quiz Tuesdays, £7.20 pints, and a dog called Rye who runs the place.' }),
  B({ id: 'bussey-ish', name: 'Bussey-ish Building', sign: 'BUSSEY-ISH', kind: 'pub', venue: 'gig', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#5a1c4d', roof: '#3d2b1f', signBg: '#2d0a26', signFg: '#ffd23f', blurb: 'Rooftop film, gigs, and a queue that starts as a rumour. Peckham-ish nights start here.' }),
  B({ id: 'brixton-market', name: 'Brixton-ish Market', sign: 'BRIXTON-ISH MARKET', kind: 'decor', venue: 'market', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#33506a', roof: '#4b4b52', signBg: '#22384c', signFg: '#f6e7c1', awning: '#e05fa8', blurb: 'Plantain, fabrics, records, street food and a trader who has sold socks here since forever.' }),
  B({ id: 'morleez', name: 'Morleez Fried Chicken', sign: 'MORLEEZ FRIED CHICKEN', kind: 'chicken', x: 34, y: 21, w: 7, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a tube fare. Rider HQ for the whole of south London-ish.' }),
  B({ id: 'jerk-cafe', name: 'Jerk & Juice-ish Café', sign: 'JERK & JUICE-ISH', kind: 'cafe', x: 42, y: 21, w: 6, h: 5, door: 3, facade: '#14532d', roof: '#55555c', signBg: '#14532d', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Jollof, jerk, plantain and juices the colour of a good decision.' }),
  B({ id: 'gallery-ldn', name: 'South London-ish Gallery', sign: 'SOUTH LONDON-ISH GALLERY', kind: 'gallery', x: 49, y: 21, w: 7, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#28334a', signFg: '#ffffff', blurb: 'Quiet rooms, loud opinions, free heating courtesy of the arts.' }),
  B({ id: 'records-ldn', name: 'Rye Wax-ish Records', sign: 'RYE WAX-ISH', kind: 'decor', venue: 'records', x: 57, y: 21, w: 6, h: 5, door: 3, facade: '#20232a', roof: '#2b2d33', signBg: '#111111', signFg: '#ffd23f', blurb: 'Crate digging under the arches. Someone is always finding the one you wanted.' }),

  // ---- homes / cafés (north-facing) ----
  B({ id: 'rye-cafe', face: 'N', name: 'Rye Lane Corner Café', sign: 'RYE LANE CAFÉ', kind: 'cafe', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', awning: '#a9785a', blurb: 'Tea, toasties and market gossip. The window seat watches Rye Lane do its thing.' }),
  B({ id: 'windmill-ish', face: 'N', name: 'The Windmill-ish', sign: 'WINDMILL-ISH', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Gig pub local. Real fire, strong opinions, and a dog called Brixton asleep by the hearth.' }),
  B({ id: 'market-cafe-ldn', face: 'N', name: 'Market Café-ish (LDN)', sign: 'MARKET CAFÉ-ISH', kind: 'cafe', x: 19, y: 30, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Full English, strong tea, traders’ gossip. Cash only energy, card accepted.' }),
  B({ id: 'studio-ldn', face: 'N', name: 'Peckham-ish studio', sign: 'PECKHAM-ISH STUDIO', kind: 'home', homeId: 'studio', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'Your own front door! Kitchen is also bedroom is also lounge. Key meter by the door.' }),
  B({ id: 'onebed-ldn', face: 'N', name: 'Rye-view one-bed', sign: 'RYE-VIEW ONE-BED', kind: 'home', homeId: 'onebed', x: 42, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'One-bed overlooking the Rye. Floor-to-ceiling windows, concierge energy, London price.' }),
  B({ id: 'terrace-ldn1', face: 'N', name: 'Bellenden-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 51, y: 30, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Victorian terrace. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-ldn2', face: 'N', name: 'Bellenden-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 57, y: 30, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A bike locked to the railings with three locks. London trust levels.' }),

  // ---- homes / depot / uni (south-facing) ----
  B({ id: 'tayo-sofa', name: "Tayo's sofa · Nunhead-ish", sign: 'NUNHEAD-ISH', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Tayo's place. The sofa has a dent shaped like you and a charger that fits nothing you own." }),
  B({ id: 'share-ldn', name: 'Nunhead-ish house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Six bedrooms, one bathroom, a rota nobody follows. The 12 stops outside, eventually.' }),
  B({ id: 'spin-ldn', name: 'Spin City Launderette (LDN)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Everyone washes everything they own in one go, monthly.' }),
  B({ id: 'kwik-nunhead', name: 'Kwik Mart (Nunhead-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the terraces. Milk, bread, emergency plantain.' }),
  B({ id: 'bus-garage-ldn', name: 'Peckham-ish Bus Garage', sign: 'BUS GARAGE', kind: 'tube', venue: 'busgarage', tube: 'bus-garage-ldn', x: 34, y: 36, w: 8, h: 5, door: 4, facade: '#8b2222', roof: '#3c3f44', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Home of the 12. Drivers wanted. Must tolerate “does this go to Peckham?” on a bus that says PECKHAM.' }),
  B({ id: 'terrace-nun1', name: 'Nunhead-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 43, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Terrace house. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-nun2', name: 'Nunhead-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 49, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front garden. It has been there since the last house party. It lives there now.' }),
  B({ id: 'uni-ldn', name: 'Goldsmiffs-ish Uni', sign: 'GOLDSMIFFS-ISH', kind: 'uni', x: 55, y: 36, w: 7, h: 5, door: 3, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Art, media, societies and a jobs board full of flyering. Plug sockets are a blood sport.' }),

  // ---- Peckham Rye-ish park south row (north-facing) ----
  B({ id: 'pfc-ldn', face: 'N', name: 'PFC · LDN Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 2, y: 50, w: 7, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips after the park. Gravy on everything, as is law.' }),
  B({ id: 'rye-park-cafe', face: 'N', name: 'Rye Park Café-ish', sign: 'RYE PARK CAFÉ-ISH', kind: 'cafe', x: 10, y: 50, w: 6, h: 5, door: 3, facade: '#f2a7c3', roof: '#4b4b52', signBg: '#fff0f6', signFg: '#8a2a4d', awning: '#f2a7c3', blurb: 'Tea, toasties and a park view. Pigeons supervise from a respectful distance.' }),
  B({ id: 'barber-rye', face: 'N', name: 'Bladez-ish Barbers', sign: 'BLADEZ-ISH BARBERS', kind: 'barber', x: 17, y: 50, w: 6, h: 5, door: 3, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Fades, shape-ups, and the chair where all south London-ish news is broken first.' }),
  B({ id: 'rye-hotel-ish', face: 'N', name: 'The Rye Hotel-ish', sign: 'RYE HOTEL-ISH', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Park-side local. Sunday roasts, quiz Tuesdays, and a dog called Peckham in the beer garden.' }),
  B({ id: 'spin-rye', face: 'N', name: 'Spin City Launderette (Rye-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Park-day kits make the pilgrimage.' }),
  B({ id: 'terrace-rye1', face: 'N', name: 'Rye Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and a fox with a regular route.' }),
  B({ id: 'terrace-rye2', face: 'N', name: 'Rye Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bikes, buggies and a windbreak by the door. Ready for the one hot day.' }),
  B({ id: 'kwik-rye', face: 'N', name: 'Kwik Mart (Rye-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the park. Milk, bread, emergency sun cream.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('rye-lane', 'plaza', 'Rye Lane', 26.5, 19.6, '🛍️', 'Hair shops, fabric, chicken, gold — and everyone you know within four minutes.'),
  spot('brixton-arch', 'plaza', 'Brixton-ish Arch', 46.5, 19.6, '🌉', 'Under the arches: market crowds, buskers, and pigeons running the whole operation.'),
  spot('shard-view', 'landmark', 'Shard-ish (view)', 54.5, 4.5, '🔺', 'The great glass spike over the Thames. No logo, just looming. Best view in town, allegedly.'),
  spot('thames-view', 'landmark', 'Thames Embankment-ish (view)', 8.5, 4.5, '🌉', 'Bridges, boats and commuter choreography. The river does its thing.'),
  spot('river-thames', 'landmark', 'River Thames Riverside', 37.5, 26.4, '🌊', 'Riverside walk energy: bridges, boats, gulls, and chips never far away.'),
  spot('rye-common', 'landmark', 'Peckham Rye-ish Common', 58.5, 48.6, '🌳', 'Big sky, bigger common, chicken shops within sprinting distance.'),
  spot('busstop', 'busstop', '12 Bus Stop (Nunhead-ish)', 32.5, 35.4, '🚌', 'Route 12: Peckham-ish, Brixton-ish, river, everywhere. Every 8 minutes, allegedly.'),
  spot('pond', 'pond', 'Peckham Rye-ish Pond Ducks', 11.5, 44.6, '🦆', 'Park ducks and one swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Peckham Rye-ish Bandstand', 51.5, 46.8, '🎺', 'Park bandstand. Brass in summer, five-a-side the rest of the year, jumpers for goalposts.'),
  spot('peckham-rye', 'landmark', 'Peckham Rye-ish Park', 26.5, 58.6, '🌳', 'Green calm: paths, benches, and one very confident squirrel.'),
  spot('nunhead-green', 'landmark', 'Nunhead-ish Green', 10.5, 58.6, '🌿', 'Village-green energy inside the big city. Everyone’s nan knows everyone here.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-station-ldn', name: 'Station Forecourt Panel', x: 35, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~22,000 commuters / week', blurb: 'Everyone arriving stares at it while the barriers think about opening.' },
  { id: 'bb-rye-lane', name: 'Rye Lane 48-Sheet', x: 19.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~28,000 shoppers / week', blurb: 'Freestanding on Rye Lane. Pigeon-proof, unlike your chips.' },
  { id: 'bb-thames', name: 'Thames Embankment Panel', x: 44, y: 4.1, w: 5, h: 1.9, price: 25, footfall: '~25,000 bridge-crossers / week', blurb: 'Above the Thames. Peak dwell time: rush hour, everyone walking one way.' },
  { id: 'bb-market-ldn', name: 'Brixton-ish Market Panel', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~24,000 shoppers / week', blurb: 'On the shuffle route. They cannot avoid it. They have tried.' },
  { id: 'bb-bussey', name: 'Bussey-ish Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~16,000 gig-goers / week', blurb: 'Rooftop season alone justifies it.' },
  { id: 'bb-rye-park', name: 'Peckham Rye-ish Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~18,000 park walkers / week', blurb: 'At the park gate. Chicken-shop traffic alone justifies it.' },
  { id: 'bb-chicken-ldn', name: 'Chicken Shop Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~20,000 wing-seekers / week', blurb: 'Over the park row. Two-wings traffic is real traffic.' },
];

export const stations: Station[] = [
  { id: 'peckham-station', name: 'Peckham Rye-ish Station', line: 'Overground-ish', color: '#e87722' },
  { id: 'rye-lane', name: 'Rye Lane', line: '12 bus', color: '#c8102e' },
  { id: 'bus-garage-ldn', name: 'Peckham-ish Bus Garage', line: '12', color: '#8b2222' },
  { id: 'peckham-rye', name: 'Peckham Rye-ish Park', line: '12 bus', color: '#2f8f4e' },
];
export const LDN_FARE = 2.8;
export const tiles = new Uint8Array(W * H);
const idx = (x: number, y: number) => y * W + x;
function fill(x0: number, y0: number, x1: number, y1: number, t: T) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) tiles[idx(x, y)] = t;
}

export const trees: { x: number; y: number; r: number }[] = [];
export const lamps: { x: number; y: number }[] = [];
export const benches: { x: number; y: number }[] = [];
export const pond = { x: 8, y: 43, w: 8, h: 4 };
export const bandstand = { x: 50, y: 43, w: 4, h: 4 };

(function build() {
  fill(0, 0, W - 1, H - 1, T.Grass);
  fill(0, 0, W - 1, 2, T.Water); // River Thames
  fill(0, 3, W - 1, 4, T.Plaza); // riverside walk
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road); // Fawcett Street
  fill(0, 13, W - 1, 13, T.Pave);
  fill(0, 19, W - 1, 20, T.Plaza); // Rye Lane walk
  fill(24, 14, 28, 25, T.Plaza);
  fill(24, 14, 25, 17, T.Grass);
  fill(27, 14, 28, 17, T.Grass);
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road); // Empire / Sunniside road
  fill(0, 29, W - 1, 29, T.Pave);
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // Rye Lane → park spine (no through traffic)
  fill(29, 4, 29, 41, T.Pave);
  fill(32, 4, 32, 41, T.Pave);
  fill(30, 4, 31, 41, T.Road);
  fill(29, 11, 32, 12, T.Road);
  fill(29, 27, 32, 28, T.Road);
  // Park / prom: hedge with gates, paths, pond, bandstand, harbour water
  fill(0, 42, W - 1, 42, T.Hedge);
  fill(10, 42, 11, 42, T.Path);
  fill(30, 42, 32, 42, T.Path);
  fill(50, 42, 51, 42, T.Path);
  fill(30, 43, 32, H - 1, T.Path);
  fill(17, 43, 18, H - 1, T.Path);
  fill(0, 47, 33, 47, T.Path);
  fill(34, 46, W - 1, 46, T.Path);
  fill(34, 47, W - 1, 47, T.Water);
  for (let y = pond.y; y < pond.y + pond.h; y++)
    for (let x = pond.x; x < pond.x + pond.w; x++) {
      const dx = (x + 0.5 - (pond.x + pond.w / 2)) / (pond.w / 2);
      const dy = (y + 0.5 - (pond.y + pond.h / 2)) / (pond.h / 2);
      if (dx * dx + dy * dy <= 1.05) tiles[idx(x, y)] = T.Water;
    }
  fill(bandstand.x, bandstand.y, bandstand.x + bandstand.w - 1, bandstand.y + bandstand.h - 1, T.Solid);
  // Peckham Rye-ish park south row (rows 48–59)
  fill(50, 47, 51, 47, T.Path);
  fill(0, 48, W - 1, 48, T.Path); // prom
  fill(0, 49, W - 1, 49, T.Pave);
  fill(0, 55, W - 1, 55, T.Pave);
  fill(0, 56, W - 1, 57, T.Road); // coast road
  fill(0, 58, W - 1, 58, T.Pave);
  fill(0, 59, W - 1, 59, T.Plaza); // beach / prom edge
  fill(29, 48, 29, 58, T.Pave);
  fill(32, 48, 32, 58, T.Pave);
  fill(30, 49, 31, 58, T.Road);
  fill(29, 56, 32, 57, T.Road);
  fill(23, 50, 28, 54, T.Plaza);
  fill(0, 50, 1, 54, T.Pave);
  fill(63, 50, 63, 54, T.Pave);
  for (const b of buildings) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, T.Building);
  tiles[idx(24, 20)] = T.Solid;
  tiles[idx(28, 20)] = T.Solid;

  const addTree = (x: number, y: number, r = 0.75) => {
    if (tiles[idx(x, y)] === T.Grass) {
      tiles[idx(x, y)] = T.Tree;
      trees.push({ x: x + 0.5, y: y + 0.5, r });
    }
  };
  [60, 61, 62, 63].forEach((x) => addTree(x, 31));
  [0, 1, 62, 63].forEach((x) => addTree(x, 22, 0.65));
  [[2, 43], [4, 45], [2, 46], [20, 43], [24, 44], [22, 46], [36, 43], [40, 44], [44, 43], [58, 43], [60, 45], [56, 44], [38, 45], [26, 43], [46, 45], [6, 43], [34, 43], [62, 44]].forEach(([x, y]) => addTree(x, y, 0.8 + ((x * 7 + y) % 3) * 0.1));
  addTree(24, 15, 0.7); addTree(28, 16, 0.7); addTree(25, 17, 0.6); addTree(27, 14, 0.6);
  [4, 24, 40, 56].forEach((x) => addTree(x, 48, 0.65));

  for (let x = 3; x < W; x += 7) {
    if (x < 29 || x > 32) {
      lamps.push({ x: x + 0.5, y: 10.3 });
      lamps.push({ x: x + 3.5, y: 13.7 });
      lamps.push({ x: x + 0.5, y: 26.3 });
      lamps.push({ x: x + 3.5, y: 35.3 });
      lamps.push({ x: x + 0.5, y: 49.3 });
      lamps.push({ x: x + 3.5, y: 58.3 });
    }
  }
  [[26.5, 19.2], [46.5, 19.2], [14, 44], [51, 44], [8, 4.4], [56, 4.4]].forEach(([x, y]) => lamps.push({ x, y }));
  benches.push({ x: 25, y: 18.4 }, { x: 46.5, y: 20.4 }, { x: 14, y: 20.4 }, { x: 20, y: 44 }, { x: 44, y: 45.6 }, { x: 26.5, y: 58.4 }, { x: 12, y: 58.4 });
})();

const doorFront = (b: Building) => (b.kind === 'spot' ? { x: b.x, y: b.y } : { x: b.x + b.door + 0.5, y: b.face === 'N' ? b.y - 0.55 : b.y + b.h + 0.55 });
export const SPAWN = doorFront(buildings.find((b) => b.id === 'peckham-station')!);
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace')).map((b) => ({ name: b.name.replace("Tayo's sofa · ", ''), ...doorFront(b) })),
  { name: 'Rye Lane bench', x: 46.5, y: 20.4 },
  { name: 'The library steps', ...doorFront(buildingById('library-ldn')) },
  { name: 'Peckham Rye-ish bench', x: 26.5, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 26, y: 20 }, { x: 46, y: 19.6 }, { x: 20, y: 44 }, { x: 26.5, y: 58.4 },
];

// ------------------------------------------------------------------ homes
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Tayo's sofa", building: 'tayo-sofa', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Tayo', pitch: 'Free, if you count your dignity as free. Tayo pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Box room, Nunhead-ish house share', building: 'share-ldn', rent: 210, councilTax: 26, sleepEnergy: 100, sleepMood: 0, landlord: 'Josh (Fleecems LDN)', pitch: '“Cosy” box room in a 6-bed share. Bills not included. Prepayment meter. Window faces a wall. London, baby.', dampRate: 9 },
  studio: { id: 'studio', name: 'Peckham-ish studio', building: 'studio-ldn', rent: 380, councilTax: 36, sleepEnergy: 100, sleepMood: 8, landlord: 'PropertyHub-ish Solutions Ltd', pitch: 'Your own front door! Kitchen is also bedroom is also lounge. Key meter by the door.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Rye-view one-bed', building: 'onebed-ldn', rent: 650, councilTax: 52, sleepEnergy: 100, sleepMood: 20, landlord: 'Marcus (Concierge)', pitch: 'Floor-to-ceiling windows over the Rye, a gym, a concierge called Marcus. Smart meter (it is not smart).', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (LDN)', building: 'pret-ldn', pay: 58, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for people who are “literally dying”. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Chicken Shop Rider', titles: ['Chicken Shop Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Wing Logistics'], employer: 'Morleez Fried Chicken', building: 'morleez', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle wings and chips to doors around south London-ish. Paid per drop, plus tips if it’s still hot.' },
  temp: { id: 'temp', title: 'Office Temp', titles: ['Admin Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy LDN'], employer: 'Synergy House LDN', building: 'synergy-ldn', pay: 76, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Bus Driver', titles: ['Bus Driver', 'Senior Driver', 'Route Specialist', 'Garage Supervisor', 'Controller of the 12'], employer: 'Peckham-ish Bus Garage', building: 'bus-garage-ldn', pay: 94, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the 12. Stop at the stops. Answer “does this go to Peckham?” with saintly patience.' },
};

export const ROADS = [
  { y0: 11, y1: 13, lanes: [{ y: 11.5, dir: 1 as const }, { y: 12.5, dir: -1 as const }] },
  { y0: 27, y1: 29, lanes: [{ y: 27.5, dir: 1 as const }, { y: 28.5, dir: -1 as const }] },
  { y0: 56, y1: 58, lanes: [{ y: 56.5, dir: 1 as const }, { y: 57.5, dir: -1 as const }] },
];
export const ZEBRAS = [
  { x0: 14, x1: 16, road: 0 }, { x0: 44, x1: 46, road: 0 },
  { x0: 14, x1: 16, road: 1 }, { x0: 44, x1: 46, road: 1 },
  { x0: 14, x1: 16, road: 2 }, { x0: 44, x1: 46, road: 2 },
];

// ------------------------------------------------------------------ the cast
const P = (name: string, colour: string, bio: string, posts: string[], replies: string[], openers: string[], dm: string[]) => ({ name, colour, bio, posts, replies, openers, dm });

const personas = [
  P('Auntie Grace', '#e05fa8', 'Rye Lane’s unofficial mayor. Knows everyone, feeds everyone, owns three coats for three kinds of London rain.',
    ['Thames looking gorgeous today, loves. Bridges, boats, pigeons behaving (briefly) ☀️', 'New to London? Chicken shop first, Rye Lane after, questions later.', 'Peckham Rye-ish at sunrise. Worth the early alarm. Nearly.'],
    ['That’s the spirit, love xx', 'Kettle’s on if you need it.', 'South London looks after its own.'],
    ['You look new, love. Or rained on. Both fixable here.', 'I’m Grace. I know every bus, market and chicken shop worth knowing.'],
    ['Welcome to London, love! Station, Rye Lane, two wings, then the Rye — that’s day one sorted.', 'Market at lunch if the rain behaves. Guard your chips from pigeons.']),
  P('Rye Lane Ron', '#0e4d64', 'Rye Lane regular, bus-stop oracle. Complains about London like it owes him money. It does.',
    ['£7.20 a pint. SEVEN TWENTY. I remember when this was all chicken shops. It still is. Good.', 'Engineering works AGAIN. I’ve written to everyone. EVERYONE.', 'Chips on the Rye, pigeon took one. ONE. We have an understanding now.'],
    ['London prices, that is.', 'Seen worse. We don’t talk about it.', 'Cheers drive.'],
    ['Mind the pigeons, they’ve got form.', 'Rent’s up, rain’s down, chips are hot. Perfect day, really.'],
    ['Rye Saturday? Grace is bringing cake, pigeons are bringing attitude.', 'Rain’s clearing by lunch. Allegedly. Bring a coat anyway.']),
  P('Market Marcia', '#7fa3b8', 'Runs the Brixton-ish market queue and a one-woman pigeon-watch. The pigeons respect her. Mostly.',
    ['Plantain update: ripe ones are in. This is not a drill. 🍌', 'Market day: fabrics, records, street food, gossip free.', 'Rye Lane walk done. Rain 1, hair 0.'],
    ['Guard your chips, love.', 'That’s the market, that is.', 'Cheers, love.'],
    ['Marcia. I name the pigeons so I can shout at them personally.', 'You want market recommendations or pigeon defence tactics? I do both.'],
    ['Market Saturday? Plantain, records, chicken after. Bring coins and opinions.', 'Kevin the pigeon has a new spot by the chicken shop. Stay vigilant.']),
  P('Chicken Shop Chuks', '#14532d', 'Morleez counter legend. Judges your order, then nods. The nod is everything.',
    ['Two wings, chips, burger sauce. That’s the order. I don’t make the rules. (I make the rules.)', 'Extra hot sauce? You were not consulted. You will thank me.', 'Friday queue out the door. South London knows.'],
    ['Burger sauce, yeah?', 'Wings on that? Obviously wings.', 'Respect the plantain.'],
    ['You smell that? That’s the good stuff. That’s home.', 'First Morleez? On the house of my heart. Not the till. The till is strict.'],
    ['Fresh wings Friday. Extra sauce if you’re quick. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Barber Bladez', '#2d6cdf', 'Fade to Grey chair royalty. All south London-ish news is broken in his chair first.',
    ['Fresh fade Friday. Queue out the door, opinions at full volume.', 'Shape-up so clean the mirror applauded. I have seen things.', 'Barber chair debate today: best chicken shop. No survivors.'],
    ['Trust me, bro.', 'Clean. Obviously.', 'Cheers, love.'],
    ['Welcome to the chair. Everyone’s welcome, everyone has an opinion.', 'Best fade in south London-ish? You’re looking at him. Choose your fighter.'],
    ['Quiz Tuesday at the Rye Arms-ish. You’re on my team. No appeals.', 'Rye walk Sunday? Slow pace, good gossip, ducks.']),
  P('Market Mo LDN', '#a9785a', 'Market trader since forever. Socks, fabrics and strong opinions, all at bargain prices.',
    ['Market day: socks three for a fiver, plantain ripe, gossip free.', 'That’s not a bargain, that’s a robbery — and I’m the one selling it.', 'Rain on the market roof. Traders’ symphony.'],
    ['Three for a fiver, love.', 'Market rules, that is.', 'Cheers, love.'],
    ['Mo. Market. I’ll sort you socks and plantain in one transaction.', 'Bargains first, then chicken. That’s the order.'],
    ['Market Saturday? I’ve put the good socks aside. Don’t tell Grace.', 'Chicken run Friday. Chuks knows our order.']),
  P('Driver Desmond', '#2f8f4e', 'Drives the 12 through south London-ish. Has seen everything twice. Cheers drive is his love language.',
    ['12 on time today. Frame this post.', '“Does this go to Peckham?” — the bus says PECKHAM, love. PECKHAM.', 'Pensioner gave me a mint at Rye Lane. Day made.'],
    ['Cheers drive. (It’s me. I’m drive.)', 'Tap in, angels.', 'Mind the doors, loves.'],
    ['Bus to the Rye, love? Hop on, mind the rain.', 'I’ve driven this route 12 years. I know where everyone lives.'],
    ['Shift swap Saturday? Market traffic is a war zone.', 'You’re a regular now. I’d wait if I saw you running. Don’t tell.']),
  P('Josh (Fleecems LDN)', '#7a1fa2', 'Lettings agent. “Cosy” means box room, “competitive” means expensive. All the Joshes know each other.',
    ['JUST LISTED: Peckham-ish studio. Kitchen-bedroom-lounge in one!! Viewing slots going fast!!', 'Landlords: London demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “character”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Character. That’s what we call it.'],
    ['Looking for a flat? I have flats. I have so many flats.', 'Peckham-ish living, mate. Rye Lane below, pigeons at eye level. I’ll get you in.'],
    ['That Nunhead-ish share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Nurse Ngozi', '#0e7c86', 'Nights at the hospital, mornings on the Rye. Powered by tea and spite (affectionate).',
    ['Night shift done. Rye, bench, tea, ducks. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Chicken shop after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Rye walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('Student Seyi', '#3d5a80', 'Goldsmiffs-ish student. Rich for 48 hours a term. The 12 knows him by name.',
    ['LOAN DAY. Chicken shop, new trainers, and I am briefly a functioning adult.', '12 was two buses at once today. Both full. Both mine, emotionally.', 'Quiz team needs one more. Must know capital cities and 00s bangers.'],
    ['Loan day, mate. Loan day.', 'That’s going in the group chat.', 'We move. Eventually.'],
    ['You uni too? The 12 solidarity is real.', 'Loan dropped. I am rich until Thursday. Choose your fighter.'],
    ['Quiz Tuesday at the Rye Arms-ish. You’re on the team. No appeals.', 'Rye Saturday? Market, chicken, park. Bring coins.']),
  P('Gig Promoter Gigi', '#e05fa8', 'Bussey-ish nights legend. Rooftop film, gig queues, and a guest list she guards like treasure.',
    ['Bussey-ish tonight: rooftop film, three DJs, zero chill. Perfection.', 'Guest list is closed. The queue is a rumour that became real.', 'Standing ovation under the arches. South London really said “main character”.'],
    ['Darling. Obviously.', 'Guest list, maybe.', 'Cheers, love.'],
    ['Gigi. I put on nights. You want in, you talk to me nicely.', 'Best nights? I know a rooftop. Choose your fighter.'],
    ['Gig Saturday? I’ve saved you a spot. Don’t tell Grace.', 'Chicken after. Chuks knows our order.']),
  P('Tayo', '#b5654a', 'Your Nunhead-ish sofa landlord. Runs the house group chat like a benevolent dictator.',
    ['Sofa tenant pays rent in washing up and emotional support. Fair trade.', 'London solidarity: can’t see the Shard-ish, can hear the pigeons.', 'House meeting tonight. Bins, bathroom rota, and who ate my labelled jollof.'],
    ['Sofa’s free, mate. Always.', 'Bins are Tuesday. Probably.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Nunhead-ish rules: label your jollof, respect the rota, fear the pigeons.'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled jollof.', 'Morleez run Friday? Chuks knows our order.']),
];

const F = (k: Furn['k'], x: number, y: number, w = 1, h = 1, o: Partial<Furn> = {}): Furn => ({ k, x, y, w, h, ...o });
const pubInterior = (title: string, staffName: string, role: string, gender: 'male' | 'female', bio: string, sign: string, dog: string) => ({
  title,
  furn: [
    F('shelf', 2, 2, 6, 1, { c: '#8fbf6a' }),
    F('bar', 2, 4, 7, 1, { c: '#5a3a22', use: 'bar' }),
    F('taps', 4, 4, 2, 1), F('till', 7, 4, 1, 1),
    F('stool', 3, 5), F('stool', 5, 5), F('stool', 7, 5),
    F('fire', 11, 2, 2, 1, { use: 'fire' }),
    F('armchair', 10, 3), F('armchair', 13, 3),
    F('sign', 3, 0, 4, 1, { label: sign, c: '#e4c46a' }),
    F('window', 14, 0), F('window', 9, 0),
    F('quizmachine', 14, 2, 1, 1, { use: 'quizmachine' }),
    F('pool', 10, 6, 3, 2, { use: 'pool' }),
    F('table', 2, 7, 2, 1, { use: 'quiz' }), F('chair', 1, 7), F('chair', 4, 7),
    F('table', 6, 8), F('chair', 5, 8), F('chair', 7, 8),
    F('table', 14, 8), F('chair', 13, 8),
    F('dog', 9, 4, 1, 1, { use: 'clive', label: dog }),
    F('board', 1, 0, 2, 1, { label: 'QUIZ TUE', c: '#1e3a2b', use: 'quiz' }),
  ],
  uses: [
    { id: 'bar', label: `The bar (${staffName})`, emoji: '🍺', at: [6, 5.5] as [number, number], face: 'up' as const, rest: true, actions: ['pint', 'round', 'justone', 'roast', 'glasses'] },
    { id: 'fire', label: 'Fireplace', emoji: '🔥', at: [12, 3.6] as [number, number], face: 'up' as const, actions: ['fire'] },
    { id: 'pool', label: 'Pool table', emoji: '🎱', at: [11.5, 8.6] as [number, number], face: 'up' as const, actions: ['pool'] },
    { id: 'quizmachine', label: 'Quiz machine', emoji: '🕹️', at: [14.5, 3.6] as [number, number], face: 'up' as const, actions: ['quizmachine'] },
    { id: 'quiz', label: 'Quiz table', emoji: '🧠', at: [3, 8.4] as [number, number], face: 'up' as const, actions: ['quiz'] },
    { id: 'clive', label: `${dog} the dog`, emoji: '🐕', at: [9.5, 5.6] as [number, number], face: 'up' as const, actions: ['clive'] },
  ],
  staff: [{ name: staffName, role, gender, at: [5.5, 3.45] as [number, number], face: 'down' as const, bio }],
});

export const LONDON: CityDef = {
  id: 'london',
  name: 'London',
  shortName: 'London',
  tagline: 'The big one: Rye Lane, markets, chicken shops. £7.20 pints.',
  size: { w: W, h: H },
  travelFare: LDN_FARE,
  park: { x0: 0, y0: 42, x1: W - 1, y1: 48 },
  tiles,
  buildings,
  spots,
  places,
  billboards,
  stations,
  trees,
  lamps,
  benches,
  pond,
  bandstand,
  spawn: SPAWN,
  deliveryDoors,
  npcSpots: NPC_SPOTS,
  homes: HOMES,
  jobs: JOBS as Record<JobId, Job>, // completed by withCareers() in the registry
  traffic: {
    roads: ROADS,
    zebras: ZEBRAS,
    crossStreet: { x0: 29, x1: 32, kerbRows: [10, 13, 19, 20, 26, 29, 35, 41, 49, 55, 58], minY: 4 },
    pavementRows: [4, 10, 13, 19, 20, 26, 29, 35, 41, 49, 55, 58],
  },
  economy: { pint: 7.2, fare: LDN_FARE, currencyLabel: 'Oyster', rentScale: 1.2 },
  strings: {
    moveIn: 'Move to London',
    bank: 'Thames Bank-ish',
    busRoute: '12',
    busBlind: '12 PECKHAM RYE-ISH',
    feedPlaceholders: ['What’s happening in London?', 'Rye Lane verdicts only…', 'Guard your chips…', 'Tell the pigeons how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'PECKHAM RYE-ISH', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'THE RYE', sub: 'Bandstand · park · chicken nearby' },
    ],
    ducksGoal: 'Feed the Peckham Rye-ish pond ducks (peas, not bread)',
  },
  channel: 'uklife:london',
  backdrop: {
    river: { y0: 0, y1: 3, label: 'RIVER THAMES' },
    bridge: { x: 44, label: 'LONDON BRIDGE-ISH', style: 'arch' },
    tower: { x: 54, label: 'SHARD-ISH' },
    labels: [
      { x: 14, y: 10.75, text: 'BOROUGH-ISH' },
      { x: 48, y: 10.75, text: 'PECKHAM RYE-ISH STATION' },
      { x: 26.5, y: 18.6, text: 'RYE LANE' },
      { x: 46.5, y: 18.6, text: 'BRIXTON-ISH ARCH' },
      { x: 37.5, y: 26.75, text: 'RIVER THAMES' },
      { x: 14, y: 35.7, text: 'NUNHEAD-ISH' },
      { x: 46, y: 35.7, text: 'BELLENDEN-ISH' },
      { x: 44, y: 44.2, text: 'PECKHAM RYE-ISH' },
      { x: 14, y: 49.7, text: 'THE RYE' },
      { x: 46, y: 58.7, text: 'PECKHAM RYE-ISH PARK', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'MORLEEZ FRIED CHICKEN', sub: 'Two wings & chips · burger sauce', bg: ['#c9221f', '#8f1512'], fg: '#ffe066' },
    { head: 'RIDE THE 12', sub: 'Peckham-ish to everywhere · tap your Oyster', bg: ['#c8102e', '#8f0b21'], fg: '#ffffff' },
    { head: 'FLEECEMS LDN', sub: 'Cosy box rooms · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'BUSSEY-ISH NIGHTS', sub: 'Rooftop film · gigs · guest list', bg: ['#55156f', '#3a0f4d'], fg: '#ffd23f' },
    { head: 'JERK & JUICE-ISH', sub: 'Jollof, jerk, plantain', bg: ['#14532d', '#0c3520'], fg: '#ffd23f' },
    { head: 'SOUTHWARK-ISH COUNCIL', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'BRIXTON-ISH MARKET', sub: 'Plantain ripe · socks three for a fiver', bg: ['#5d2a1a', '#40200f'], fg: '#ffffff' },
  ],
  guide: { bakery: 'crumbs-ldn', jobcentre: 'jobcentre-ldn', pub: 'rye-arms', bakeryName: 'Crumbs & Co.', pubName: 'The Rye Arms-ish' },
  busStops: [
    { id: 'peckham-station', name: 'Peckham Rye-ish Station', note: 'Overground-ish, engineering works' },
    { id: 'rye-lane', name: 'Rye Lane', note: 'Shops, hair, chicken, gold' },
    { id: 'brixton-arch', name: 'Brixton-ish Arch', note: 'Market crowds under the arches' },
    { id: 'morleez', name: 'Morleez Fried Chicken', note: 'Two wings HQ' },
    { id: 'brixton-market', name: 'Brixton-ish Market', note: 'Plantain, fabrics, records' },
    { id: 'bus-garage-ldn', name: 'Peckham-ish Bus Garage', note: 'End of the line. Cheers drive.' },
    { id: 'peckham-rye', name: 'Peckham Rye-ish Park', note: 'Ducks, bandstand, five-a-side' },
    { id: 'bussey-ish', name: 'Bussey-ish Building', note: 'Rooftop film and gigs' },
  ],
  stories: [
    { id: 'tube-strike-ldn', emoji: '🚇', title: 'Tube Strike Week', blurb: 'The trains are buses, the buses are packed, Desmond is doing his best. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
    { id: 'market-week-ldn', emoji: '🍌', title: 'Market Week', blurb: 'Brixton-ish market in full flow: plantain ripe, fabrics bright, socks three for a fiver. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
    { id: 'carnival-ish-week', emoji: '🎉', title: 'Carnival-ish Week', blurb: 'Sound systems, street food and dancing in the road. Social plans pay extra. Pace yourself.', bonusCat: 'social', bonus: 3 },
    { id: 'chicken-champs-ldn', emoji: '🍗', title: 'Chicken Shop Championships', blurb: 'Morleez vs PFC: wings, chips and burger sauce judged at dawn. Earning pays extra (spend it on wings).', bonusCat: 'earn', bonus: 3 },
    { id: 'heatwave-ldn', emoji: '☀️', title: 'London Heatwave', blurb: 'The Rye is basically the Med, the tube-ish is a sauna. Getting out pays extra for bravery.', bonusCat: 'life', bonus: 3 },
    { id: 'pigeon-season-ldn', emoji: '🕊️', title: 'Pigeon Season', blurb: 'Kevin and the gang are bold this week. Guard your chips, hold your plantain with both hands. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
  ],
  rhythm: [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Josh is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: 'Tuesday at the Rye Arms-ish. £50 prize.' },
    { dayIdx: 4, emoji: '🍗', label: 'Chicken Friday', hint: 'Friday at Morleez. Queue early, guard your chips.' },
    { dayIdx: 5, emoji: '🍌', label: 'Market Saturday', hint: 'Saturday crowds on Rye Lane and at the market. Choose your plantain carefully.' },
    { dayIdx: 6, emoji: '🍖', label: 'Sunday roast & Rye', hint: 'Roast, then a walk on Peckham Rye-ish. Ducks optional (not optional).' },
  ],
  divergence: {
    priceMods: { food: 1.15, drink: 1.1, essentials: 1.1, leisure: 1.15 },
    eventWeights: { strike: 1.6, scamtext: 1.5, party: 1.3 },
    signature: { emoji: '🍗', label: 'Rye Lane prices', blurb: 'Everything costs more and the market still feeds you best. £7.20 pints are just the start.' },
    npcLines: ['Rye Lane on a Saturday. Elbows out, plantain secured.', 'Night bus home or walk it? The eternal south London question.', 'Chicken shop queue at midnight is a community event.'],
    casinoName: 'the LadBroke slots corner (London prices, same caps)',
  },
  actionFlavour: {
    pint: { cost: 7.2, note: '£7.20. In this economy. London stays winning (your wallet does not).', lines: ['£7.20 a pint. You mention it to everyone back home. Twice.', 'Crisp, cold, £7.20. The Rye Arms-ish at golden hour is unbeatable.', 'You do the maths on Hartlepool prices and laugh until it hurts.'] },
    justone: { cost: 21.6, lines: ['“Just one” becomes three. At £7.20 each, your wallet notices. Your head will too.', 'Three pints, one market argument, zero regrets. Classic south London-ish evening.'] },
    roast: { cost: 21.5, lines: ['Sunday roast, Yorkshire pudding the size of a hat. London price, worth it.', 'Gravy boat refilled without asking. This is civilisation.'] },
    oystertop: { label: '💳 Oyster top-up £10', note: 'For the 12 and the Overground-ish.', lines: ['Oyster topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: '🚏 Wait for the 12', lines: ['The 12 arrives in 4 minutes. Desmond waves. Cheers drive.', 'Two 12s arrive at once. London buses travel in packs for safety.', 'It says PECKHAM on the front. Someone still asks if it goes to Peckham.'] },
    escalator: { label: '🧍 Stand on the right', note: 'A crime against London otherwise.', lines: ['You stood on the right like a person with standards. Nobody tutted. Growth.', 'Someone ran up the left. You let them. They have somewhere to be, allegedly.'] },
    clive: { label: '🐶 Stroke the pub dog', lines: ['The pub dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole pub nods. You belong here now.'] },
    fire: { lines: ['Real fire, real warmth. The London rain cannot hurt you here.', 'You thaw out by the fire while rain hammers Rye Lane.'] },
    round: { lines: ['You buy a round. At London prices, you feel like a monarch with a mortgage.', 'Ron and Grace both declare you “sound”. Rye Lane peace, briefly.'] },
    pensioner: { note: 'She tells you about old Rye Lane, the market, and her grandson (single).' },
    busk: { label: '🎺 Busk at the Rye bandstand', lines: ['You play on the Rye. A dog walker tips you £2 and requests something with brass.', 'Kids on the common applaud. Someone films it. South London-ish famous, briefly.'] },
    fountain: { note: 'Rye Lane. Best seat in town.', lines: ['Kids are running about. A pigeon is supervising.', 'You watched the world and did absolutely nothing. Elite behaviour.'] },
    'plaza-photo': { note: 'Rye Lane, Shard-ish behind you. Pigeon optional (it is not optional).', lines: ['Posted. Three likes already. One is Auntie Grace. One is a bot. One might be real.'] },
    'busk-plaza': { label: '🎸 Busk on Rye Lane', lines: ['You did three songs and a request you pretended to know. The pigeons kept time.'] },
    'landmark-photo': { lines: ['Posted. The comments are already arguing about the best chicken shop.'] },
    'landmark-sit': { lines: ['You sat. You watched. The Thames did its thing. You feel 4% more human.'] },
    ducks: { label: 'Feed the Peckham Rye-ish pond ducks (peas, not bread)', note: 'The sign is very clear about bread. So is the swan.' },
    bench: { lines: ['A pigeon stole a whole chip on the Rye. Best thing you’ve seen all week.', 'You watched a boat come in for 20 minutes. Riveting.'] },
    trolley: { label: 'Fish the trolley out of the Thames', lines: ['You got the trolley out of the Thames. A duck was living in it. You put the duck back.'] },
    browse: { lines: ['A room of televisions showing static. You nodded like you understood. You nearly did.', 'One painting made you feel something. You are not telling anyone.'] },
    'gig-set@bussey-ish': { label: '🎬 Rooftop film & gig night', note: 'Doors 7pm. Queue rumours included.', lines: ['Film on the roof, city lights below, someone’s popcorn everywhere. Best night in ages.', 'Three DJs, one rooftop, zero chill. South London-ish culture at its peak.'] },
    wings: { lines: ['A national treasure. Should be on the £5 note.', 'Extra hot sauce. You were not consulted. Chuks has spoken.'] },
    'market-bargain': { lines: ['Socks three for a fiver and a plantain so ripe it should be illegal.', 'Marcia nodded at your choices. You have been accepted.'] },
    'football@fade-ldn': { lines: ['“Don’t talk to me about the match.” He talked to you about the match for 15 minutes.'] },
    'football@barber-rye': { lines: ['“Best chicken shop, go.” The whole shop answered at once. No consensus.'] },
  },
  interiorFlavour: {
    'rye-arms': pubInterior('The Rye Arms-ish', 'Grace', 'Landlady', 'female', 'Runs the Rye Arms-ish and half of Rye Lane, socially. Quiz Tuesday is her Super Bowl.', 'PINTS £7.20 · QUIZ TUE', 'Rye'),
    'windmill-ish': pubInterior('The Windmill-ish', 'Ron', 'Landlord', 'male', 'Gig pub local, real fire, strong opinions. Brixton sleeps by the hearth.', 'GIGS · QUIZ TUE', 'Brixton'),
    'rye-hotel-ish': pubInterior('The Rye Hotel-ish', 'Ruth', 'Landlady', 'female', 'Park-side local, Sunday roasts, and Peckham the dog in the beer garden.', 'ROASTS · QUIZ TUE', 'Peckham'),
    'peckham-station': { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [8.5, 3.5], face: 'down', bio: 'Knows every engineering work before the board does.' }] },
    'bus-garage-ldn': { staff: [{ name: 'Desmond', role: 'Garage lead', gender: 'male', at: [3.5, 2.55], face: 'down', bio: 'Drives the 12 through south London-ish. Cheers drive is his love language.' }] },
    'fleecems-ldn': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [6.5, 2.55], face: 'down', bio: 'Cosy is a term of art.' }] },
    'council-ldn': { title: 'Southwark-ish Council', staff: [{ name: 'Reception', role: 'Council front desk', gender: 'female', at: [7, 2.55], face: 'down', bio: 'Bins, badges and being very patient.' }] },
    'library-ldn': { staff: [{ name: 'Mrs Okafor', role: 'Librarian', gender: 'female', at: [7.5, 2.55], face: 'down', bio: 'Guardian of the plug sockets and the local history shelves.' }] },
    'rye-arcade': { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [9.5, 4.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    'tate-ish': { title: 'Tate-ish Modern', staff: [{ name: 'Guide', role: 'Gallery guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Art, atriums and a room of televisions. Ask about the view.' }] },
    'gallery-ldn': { title: 'South London-ish Gallery', staff: [{ name: 'Curator', role: 'Gallery guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Quiet rooms, loud opinions.' }] },
    'uni-ldn': { title: 'Goldsmiffs-ish Uni', staff: [{ name: 'Dr. Adeyemi', role: 'Lecturer', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Register? Never met her.' }] },
    'bussey-ish': { title: 'Bussey-ish Building', staff: [{ name: 'Gigi', role: 'Promoter', gender: 'female', at: [13, 2.55], face: 'down', bio: 'Rooftop royalty. Guest list is a contact sport and she is the referee.' }] },
    'brixton-market': { title: 'Brixton-ish Market', staff: [{ name: 'Marcia', role: 'Market trader', gender: 'female', at: [6.5, 3.45], face: 'down', bio: 'Plantain ripe, socks three for a fiver, gossip free.' }] },
    'morleez': { staff: [{ name: 'Chuks', role: 'Counter legend', gender: 'male', at: [6.5, 3.45], face: 'down', bio: 'Two wings, chips, burger sauce. The nod is everything.' }] },
    'fade-ldn': { staff: [{ name: 'Bladez', role: 'Barber', gender: 'male', at: [6.5, 3.45], face: 'down', bio: 'Fades, shape-ups, and all the news first.' }] },
  },
  npcs: {
    personas,
    gender: {
      'Auntie Grace': 'female', 'Rye Lane Ron': 'male', 'Market Marcia': 'female', 'Chicken Shop Chuks': 'male',
      'Barber Bladez': 'male', 'Market Mo LDN': 'male', 'Driver Desmond': 'male', 'Josh (Fleecems LDN)': 'male',
      'Nurse Ngozi': 'female', 'Student Seyi': 'male', 'Gig Promoter Gigi': 'female', 'Tayo': 'male',
    },
    lines: [
      'Cheers drive.', 'Guard your chips.', 'Rain’s in.', 'Shard-ish looking gorgeous today.',
      '12’s delayed, mind.', 'Chicken Friday?', 'Plantain weather at the market.',
      '£7.20 a pint. Tell everyone.', 'Mind Kevin the pigeon.', 'Engineering works, obviously.',
    ],
    welcome: { from: 'Auntie Grace', text: 'Welcome to London, love! Start at Peckham Rye-ish station, walk Rye Lane, get two wings, then the Rye. Guard your chips from pigeons. Bring a coat and your Oyster. You’ll fit right in. — Grace x' },
    complainer: 'Rye Lane Ron',
    complaints: [
      'Pigeon took my chip on the Rye. AGAIN. Council doing nothing.',
      'Engineering works another weekend. I’ve written letters. Plural.',
      '12 was two buses at once. Desmond’s usually spot on, so something’s up.',
      'Someone put mayo on wings in front of me. I need a minute.',
      'Rent went up again. The box room now costs a studio. I’ve written to Josh. Josh is the problem.',
    ],
    schedule: {
      'Auntie Grace': [{ from: 9, to: 13, place: 'rye-lane' }, { from: 13, to: 17, place: 'crumbs-ldn' }, { from: 17, to: 20, place: 'brixton-arch' }],
      'Rye Lane Ron': [{ from: 9, to: 12, place: 'river-thames' }, { from: 12, to: 17, place: 'rye-arms' }, { from: 17, to: 23, place: 'rye-arms' }],
      'Market Marcia': [{ from: 9, to: 15, place: 'brixton-market' }, { from: 15, to: 18, place: 'peckham-rye' }, { from: 18, to: 22, place: 'rye-hotel-ish' }],
      'Chicken Shop Chuks': [{ from: 11, to: 23, place: 'morleez' }],
      'Barber Bladez': [{ from: 10, to: 19, place: 'fade-ldn' }, { from: 19, to: 22, place: 'rye-arms' }],
      'Market Mo LDN': [{ from: 9, to: 16, place: 'brixton-market' }, { from: 16, to: 20, place: 'windmill-ish' }],
      'Driver Desmond': [{ from: 7, to: 15, place: 'bus-garage-ldn' }, { from: 15, to: 17, place: 'busstop' }],
      'Josh (Fleecems LDN)': [{ from: 9, to: 17, place: 'fleecems-ldn' }, { from: 17, to: 19, place: 'share-ldn' }],
      'Nurse Ngozi': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-ldn' }, { from: 16, to: 18, place: 'peckham-rye' }],
      'Student Seyi': [{ from: 10, to: 17, place: 'uni-ldn' }, { from: 17, to: 22, place: 'rye-arms' }],
      'Gig Promoter Gigi': [{ from: 12, to: 17, place: 'rye-lane' }, { from: 17, to: 23, place: 'bussey-ish' }],
      'Tayo': [{ from: 10, to: 16, place: 'river-thames' }, { from: 16, to: 22, place: 'tayo-sofa' }],
    },
    invitePlaces: ['rye-arms', 'crumbs-ldn', 'market-cafe-ldn', 'morleez', 'brixton-market', 'jerk-cafe', 'rye-hotel-ish'],
    about: {
      'Auntie Grace': ['I know south London-ish like the back of my hand, love. Rye Lane, market, chicken shop — that’s the holy trinity.'],
      'Rye Lane Ron': ['Rye Lane regular. Bus times, London prices, and Kevin the pigeon owes me a chip.'],
      'Market Marcia': ['I name the pigeons so I can shout at them personally. Kevin is winning.'],
      'Chicken Shop Chuks': ['Morleez counter. Burger sauce or go home. The nod is everything.'],
      'Barber Bladez': ['Chair royalty. All news is broken in my chair first.'],
      'Market Mo LDN': ['Market trader. Socks three for a fiver, plantain ripe, gossip free.'],
      'Driver Desmond': ['12 through south London-ish, twelve years. I know every stop and most passengers’ life stories.'],
      'Josh (Fleecems LDN)': ['Fleecems LDN. Cosy box rooms, going fast.'],
      'Nurse Ngozi': ['Nights at the hospital, mornings on the Rye. Tea is a clinical intervention.'],
      'Student Seyi': ['Uni-ish student. Rich for 48 hours a term. The 12 knows me by name.'],
      'Gig Promoter Gigi': ['Bussey-ish nights. Rooftop film, gigs, and a guest list I guard like treasure.'],
      'Tayo': ['Sofa landlord. Sofa’s yours, jollof is labelled, bins are Tuesday.'],
    },
    favours: {
      'Auntie Grace': { label: '🍲 Sunday dinner invite?', reply: '“Sunday dinner at mine, love. Jollof, plantain, the works. Bring nothing.”', hunger: 60, social: 10, text: 'Grace’s Sunday dinner. You need a lie-down and a bigger belt.' },
      'Rye Lane Ron': { label: '🌉 Thames tour?', reply: '“Bridges, embankment, Shard-ish view. Tide’s right at four. Bring a coat, mind Kevin.”', social: 10, text: 'Ron’s Thames tour. Bridges, boats, and pigeon diplomacy.' },
      'Market Marcia': { label: '🕊️ Pigeon defence lesson?', reply: '“Back to the wall, chips close, eye contact with Kevin. You’ll be fine.”', social: 8, text: 'Marcia’s pigeon defence masterclass. Kevin respects you now. Slightly.' },
      'Chicken Shop Chuks': { label: '🍗 Secret order?', reply: '“Secret’s the burger sauce, love. And the hot sauce. Here — staff wings.”', hunger: 55, social: 8, text: 'Staff wings, straight from Chuks. The nod: elite.' },
      'Barber Bladez': { label: '💈 Fresh fade?', reply: '“Chair’s yours Saturday. Shape-up so clean the mirror applauds. No appeals.”', social: 14, text: 'Best fade in south London-ish. The mirror did applaud.' },
      'Market Mo LDN': { label: '🧦 Market bargains?', reply: '“Market Saturday. Good socks put aside, plantain ripe. Don’t tell Grace.”', social: 10, text: 'Mo’s market masterclass. Socks, plantain, gossip — all bargains.' },
      'Driver Desmond': { label: '🚌 Bus secrets?', reply: '“First 12’s empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Desmond’s south London-ish wisdom. Your commute just got civilised.' },
      'Josh (Fleecems LDN)': { label: '🏠 Any flats going?', reply: '“Peckham-ish studio, kitchen-bedroom-lounge, viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three flats and a dream. The dream has character.' },
      'Nurse Ngozi': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Ngozi’s prescription: rest. You actually take it.' },
      'Student Seyi': { label: '💷 Loan-day tour?', reply: '“Loan dropped. Chicken shop, Rye Arms-ish, then we pretend Thursday isn’t coming.”', hunger: 40, social: 10, text: 'Loan-day tour of Rye Lane. Rich until Thursday, both of you.' },
      'Gig Promoter Gigi': { label: '🎬 Guest list?', reply: '“Bussey-ish Saturday. I’ve saved you a spot. Rooftop film, then gig. Don’t tell Grace.”', social: 10, text: 'Guest list at the Bussey-ish. Rooftop film, city lights, elite.' },
      'Tayo': { label: '🛋️ Sofa upgrade?', reply: '“Spare duvet’s yours, mate. And the good cushion. Don’t tell the house.”', energy: 15, social: 8, text: 'The good cushion. Sofa life, upgraded.' },
    },
    chatter: {
      'morleez': ['“Burger sauce, yeah?”', '“Wings on that?”', '“Queue’s out the door, must be Friday.”'],
      'rye-arms': ['“Quiz team needs a fourth.”', '“£7.20. Still can’t believe it.”', '“Market Saturday, isn’t it.”'],
      'bussey-ish': ['“Rooftop film tonight!”', '“Guest list? Talk to Gigi.”'],
      'brixton-market': ['“Three for a fiver, love.”', '“Plantain’s ripe, mind.”'],
      'windmill-ish': ['“Rain’s up on the Rye.”', '“Same again?”', '“Quiz Tuesday, don’t forget.”'],
      'fade-ldn': ['“Fresh fade Friday.”', '“Best chicken shop, go.”'],
      'jerk-cafe': ['“Jollof, obviously.”', '“Mind the pigeons with that plantain.”'],
      'uni-ldn': ['“Is that plug socket free?”', '“Deadline’s Thursday, right? RIGHT?”'],
      'peckham-station': ['“Engineering works again. Obviously.”', '“Mind the gap.”'],
      'bus-garage-ldn': ['“Does this go to Peckham?”', '“Cheers drive.”'],
      'rye-hotel-ish': ['“Roast on Sunday?”', '“Peckham is in the beer garden again.”'],
    },
    ladderWorth: {
      'Auntie Grace': 5200, 'Rye Lane Ron': 2100, 'Market Marcia': 4300, 'Chicken Shop Chuks': 9800,
      'Barber Bladez': 6100, 'Market Mo LDN': 7200, 'Driver Desmond': 3600, 'Josh (Fleecems LDN)': 18400,
      'Nurse Ngozi': 5400, 'Student Seyi': 340, 'Gig Promoter Gigi': 8900, 'Tayo': 1200,
    },
    council: 'Southwark-ish Council',
    gossip: {
      chicken: ['“Chicken Friday queue? Chuks nodded at someone’s order. History was made.”'],
      market: ['“Market bargain? Marcia put the good plantain aside for someone. Scandal.”'],
      photo: ['“Shard-ish photo? Classic. Everyone’s got one. Yours is a good one though.”'],
      gig: ['“Bussey-ish last night? Gigi got you on the guest list, didn’t she.”'],
    },
    context: {
      rain: ['“Rain over London again. Coat up, chin up.”'],
      sun: ['“Sun on the Thames. London in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Station coffee or Crumbs queue?”'],
      night: ['“Bussey-ish at night. Show o’clock.”'],
      monday: ['“Rent day. Tayo mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. Rye Arms-ish — choose your team.”'],
      friday: ['“Chicken Friday. Queue early, guard your chips.”'],
      weekend: ['“Market Saturday: plantain, records, chicken.”'],
      strike: ['“Tube strike this week. Desmond’s doing his best.”'],
      heatwave: ['“Heatwave in London. The Rye is basically the Med now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Pigeons on the roof at 5am. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front garden since the last house party.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Guard your chips.', 'Rain’s in.', 'Rye Lane day, isn’t it.',
      'That’s London, that is.', 'Mind Kevin the pigeon.', 'Chicken Friday?', 'See you on the Rye.',
    ],
    replyKeywords: [
      { re: /chicken|wings|morleez/i, lines: ['“Morleez for wings, market for plantain. Thank me later.”'] },
      { re: /gig|bussey|rooftop|film/i, lines: ['“Gigi at the Bussey-ish knows a guest list. Talk to her nicely.”'] },
      { re: /rain|weather/i, lines: ['“London rain. Coat, layers, optimism.”'] },
      { re: /bus|train|tube|strike|oyster/i, lines: ['“12 board says 4 minutes. The board is an optimist. Tap your Oyster.”'] },
      { re: /market|plantain|brixton/i, lines: ['“Market Saturday: plantain, records, chicken.”'] },
      { re: /rent|flat|landlord/i, lines: ['“Peckham-ish flats go fast. Josh will sort you. Read the character clause.”'] },
      { re: /pigeon/i, lines: ['“Kevin. Back to the wall, chips close. Marcia taught us all.”'] },
      { re: /pint|pub/i, lines: ['“£7.20 at the Rye Arms-ish. Quiz Tuesday softens the blow.”'] },
    ],
    dmKeywords: [
      { re: /chicken|wings/i, lines: ['Morleez, Friday queue. Two wings, chips, burger sauce. Thank me later.'] },
      { re: /market|plantain/i, lines: ['Market Saturday. Marcia’s saved the ripe plantain. I’m in if you are.'] },
      { re: /gig|bussey|rooftop/i, lines: ['Bussey-ish Saturday. Gigi knows a guest list. Rooftop film first.'] },
      { re: /bus|oyster/i, lines: ['Nunhead-ish stop. Board says 4 minutes. Bring a coat and your Oyster.'] },
    ],
  },
};
