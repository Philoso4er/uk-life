// Lagos — city #7, 64×60, the first global city. UK Life goes worldwide:
// a stylised Lagos slice inspired by the real layout — the lagoon and a
// Third Mainland-ish bridge across the north, Lekki-ish waterfront, the
// Yaba-ish tech hub, Balogun-ish market, danfo buses, suya and jollof
// where they belong, Surulere-ish terraces, then south to Ikeja-ish.
// Business names are parodies (a letter changed, a word added); real
// districts/landmarks keep their names. This is a fictional, virtual
// Lagos for players — not affiliated with any real business, venue or
// transport operator here. Game money stays £ (one wallet, every city);
// local flavour lives in prices, the Cowry card and the danfo fare.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60;
const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Lagoon / Lekki-ish waterfront row (south-facing) ----
  B({ id: 'council-lag', name: 'Lagos-ish Secretariat', sign: 'SECRETARIAT-ISH', kind: 'office', x: 2, y: 5, w: 7, h: 5, door: 3, facade: '#c9a86a', roof: '#47525e', signBg: '#14532d', signFg: '#ffffff', blurb: 'Permits, levies and a queue that has seen every Lagosian twice. Come early, bring copies of everything.' }),
  B({ id: 'library-lag', name: 'Eko-ish Library', sign: 'EKO-ISH LIBRARY', kind: 'decor', venue: 'library', x: 10, y: 5, w: 7, h: 5, door: 3, facade: '#3d8b8b', roof: '#2b3a4a', signBg: '#14532d', signFg: '#ffffff', blurb: 'Generator hums, AC blesses, plug sockets defended like territory. Exam season is a contact sport.' }),
  B({ id: 'gallery-lag', name: 'Nike-ish Art Gallery', sign: 'NIKE-ISH ART GALLERY', kind: 'gallery', x: 18, y: 5, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#111111', signFg: '#ffffff', blurb: 'Five floors of Nigerian art by the lagoon. Free, cool, and one room is just beadwork that stops you in your tracks.' }),
  B({ id: 'oshodi-station', name: 'Oshodi-ish Interchange', sign: 'OSHODI-ISH', kind: 'tube', tube: 'oshodi-station', x: 34, y: 5, w: 8, h: 5, door: 4, facade: '#e0a100', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#14532d', blurb: 'Danfo, BRT-ish, trains and ten thousand opinions. Shine your eye, hold your bag, know your bus stop.' }),
  B({ id: 'kwik-lag', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 43, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Plantain, chargers, pure water, and Cowry card top-ups at the till.' }),
  B({ id: 'fleecems-lag', name: 'Fleecems Lettings (Lagos)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 49, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: '“Serviced” Lekki flats at “competitive” prices. Every agent is called Josh. This one has two phones and a generator.' }),
  B({ id: 'jobcentre-lag', name: 'Jobcentre Minus (Lagos)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 55, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. Lagos edition — bring your CV and your patience.' }),

  // ---- Yaba-ish tech hub row (north-facing) ----
  B({ id: 'pret-lag', face: 'N', name: 'Prêt-à-Pricey (Yaba-ish)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 2, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything, two doors from a mama put doing jollof for a third of the price. Lagos contains multitudes.' }),
  B({ id: 'synergy-lag', face: 'N', name: 'Synergy Hub Yaba-ish', sign: 'SYNERGY HUB YABA-ISH', kind: 'office', x: 9, y: 14, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Startups, stand-ups, pitch decks and somebody microwaving jollof in the shared kitchen. Bold. The generator is the real CEO.' }),
  B({ id: 'crumbs-lag', face: 'N', name: 'Crumbs & Co. (Yaba-ish branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 17, y: 14, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Yaba-ish branch. Agege-ish bread queue at 8:05am, all asking for warm ones, all pretending not to be late.' }),
  B({ id: 'computer-village-ish', face: 'N', name: 'Computer Village-ish', sign: 'COMPUTER VILLAGE-ISH', kind: 'cornershop', x: 34, y: 14, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#14532d', signFg: '#ffffff', blurb: 'Phones, laptops, chargers, repairs while you wait, and a man who can fix anything with a screen. Shine your eye.' }),
  B({ id: 'ladbroke-lag', face: 'N', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 43, y: 14, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Accas, virtual racing, and a cashier who will cut you off for your own good.' }),
  B({ id: 'puregrind-lag', face: 'N', name: 'PureGrind 24/7 (Lagos)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 49, y: 14, w: 5, h: 5, door: 2, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'The squat rack is occupied. It is always occupied. The lagoon breeze is free cardio, though.' }),
  B({ id: 'fade-lag', face: 'N', name: 'Fade to Grey Barbers (Yaba-ish)', sign: 'FADE TO GREY', kind: 'barber', x: 55, y: 14, w: 4, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades, shape-ups and strong opinions about everything. Walk-ins welcome, patience required.' }),
  B({ id: 'second-chances-lag', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 60, y: 14, w: 3, h: 5, door: 1, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Okrika gold: vintage jackets, vinyl, and seventeen copies of the same novel.' }),

  // ---- Market / suya / chicken row (south-facing) ----
  B({ id: 'eko-parlour', name: 'Eko Beer Parlour-ish', sign: 'EKO BEER PARLOUR-ISH', kind: 'pub', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Beer parlour local. Quiz Tuesdays, cold stout, suya outside, and a dog called Eko who runs the place.' }),
  B({ id: 'freedom-gig', name: 'Freedom Park-ish Arena', sign: 'FREEDOM PARK-ISH', kind: 'pub', venue: 'gig', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#5a1c4d', roof: '#3d2b1f', signBg: '#2d0a26', signFg: '#ffd23f', blurb: 'Afrobeats-ish nights, owambe after-parties, and a queue that starts as a rumour. Lagos nights start here.' }),
  B({ id: 'balogun-market', name: 'Balogun-ish Market', sign: 'BALOGUN-ISH MARKET', kind: 'decor', venue: 'market', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#33506a', roof: '#4b4b52', signBg: '#22384c', signFg: '#f6e7c1', awning: '#e05fa8', blurb: 'Fabrics, lace, plantain, street food and a trader who has sold socks here since forever. Price is a conversation.' }),
  B({ id: 'chickeez', name: 'Chickeez Fried Chicken', sign: 'CHICKEEZ FRIED CHICKEN', kind: 'chicken', x: 34, y: 21, w: 7, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Chicken and chips for less than a danfo fare across town. Rider HQ for the whole of Lagos-ish.' }),
  B({ id: 'mama-put', name: 'Mama Put-ish Kitchen', sign: 'MAMA PUT-ISH', kind: 'cafe', x: 42, y: 21, w: 6, h: 5, door: 3, facade: '#14532d', roof: '#55555c', signBg: '#14532d', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Smoky party jollof, suya at night, plantain and juices the colour of a good decision. No menu, just vibes and a big pot.' }),
  B({ id: 'gallery-yaba', name: 'Yaba-ish Art Space', sign: 'YABA-ISH ART SPACE', kind: 'gallery', x: 49, y: 21, w: 7, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#28334a', signFg: '#ffffff', blurb: 'Quiet rooms, loud opinions, free AC courtesy of the arts.' }),
  B({ id: 'records-lag', name: 'Afrobeats Wax-ish Records', sign: 'AFROBEATS WAX-ISH', kind: 'decor', venue: 'records', x: 57, y: 21, w: 6, h: 5, door: 3, facade: '#20232a', roof: '#2b2d33', signBg: '#111111', signFg: '#ffd23f', blurb: 'Crate digging: highlife, afrobeat, amapiano-ish. Someone is always finding the one you wanted.' }),

  // ---- homes / cafés (north-facing) ----
  B({ id: 'lekki-cafe', face: 'N', name: 'Admiralty-ish Corner Café', sign: 'ADMIRALTY-ISH CAFÉ', kind: 'cafe', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', awning: '#a9785a', blurb: 'Tea, toasties and Lekki-ish gossip. The window seat watches the go-slow do its thing.' }),
  B({ id: 'surulere-pub', face: 'N', name: 'Bode Thomas-ish Parlour', sign: 'BODE THOMAS-ISH', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Surulere-ish local. Big screen, strong opinions, and a dog called Suru asleep by the counter.' }),
  B({ id: 'market-cafe-lag', face: 'N', name: 'Market Café-ish (Lagos)', sign: 'MARKET CAFÉ-ISH', kind: 'cafe', x: 19, y: 30, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Akara, pap, strong tea, traders’ gossip. Cash only energy, transfer accepted.' }),
  B({ id: 'studio-lag', face: 'N', name: 'Lekki-ish studio', sign: 'LEKKI-ISH STUDIO', kind: 'home', homeId: 'studio', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'Your own front door! Kitchen is also bedroom is also lounge. Prepaid meter by the door, generator downstairs.' }),
  B({ id: 'onebed-lag', face: 'N', name: 'Lagoon-view one-bed', sign: 'LAGOON-VIEW ONE-BED', kind: 'home', homeId: 'onebed', x: 42, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'One-bed overlooking the lagoon. Floor-to-ceiling windows, estate gate, Lekki-ish price.' }),
  B({ id: 'terrace-sur1', face: 'N', name: 'Surulere-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 51, y: 30, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Terrace house. Generator by the gate, bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-sur2', face: 'N', name: 'Surulere-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 57, y: 30, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A bike locked to the railings with three locks. Lagos trust levels.' }),

  // ---- homes / depot / uni (south-facing) ----
  B({ id: 'kunle-sofa', name: "Kunle's sofa · Surulere-ish", sign: 'SURULERE-ISH', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your cousin Kunle's place. The sofa has a dent shaped like you and a charger that fits nothing you own." }),
  B({ id: 'share-lag', name: 'Yaba-ish house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Six bedrooms, one bathroom, a rota nobody follows. The danfo stops outside, eventually, in traffic.' }),
  B({ id: 'spin-lag', name: 'Spin City Launderette (Lagos)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Everyone washes everything they own in one go, monthly.' }),
  B({ id: 'kwik-surulere', name: 'Kwik Mart (Surulere-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the terraces. Milk, bread, emergency plantain, pure water by the bag.' }),
  B({ id: 'danfo-depot', name: 'Oshodi-ish Danfo Depot', sign: 'DANFO DEPOT', kind: 'tube', venue: 'busgarage', tube: 'danfo-depot', x: 34, y: 36, w: 8, h: 5, door: 4, facade: '#e0a100', roof: '#3c3f44', signBg: '#14532d', signFg: '#ffffff', blurb: 'Home of the danfo. Drivers wanted. Must tolerate “Oshodi! Oshodi!” shouted at a bus that says OSHODI.' }),
  B({ id: 'terrace-sur3', name: 'Surulere-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 43, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Terrace house. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-sur4', name: 'Surulere-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 49, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front yard. It has been there since the last owambe. It lives there now.' }),
  B({ id: 'uni-lag', name: 'Unilag-ish', sign: 'UNILAG-ISH', kind: 'uni', x: 55, y: 36, w: 7, h: 5, door: 3, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#14532d', signFg: '#ffffff', blurb: 'Lectures, societies, lagoon-front selfies and a jobs board full of flyering. Plug sockets are a blood sport.' }),

  // ---- Ikeja-ish south row (north-facing) ----
  B({ id: 'pfc-lag', face: 'N', name: 'PFC · Lagos Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 2, y: 50, w: 7, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Chicken and chips after the park. Pepper sauce on everything, as is law.' }),
  B({ id: 'park-cafe-lag', face: 'N', name: 'Ikeja-ish Park Café', sign: 'IKEJA-ISH PARK CAFÉ', kind: 'cafe', x: 10, y: 50, w: 6, h: 5, door: 3, facade: '#f2a7c3', roof: '#4b4b52', signBg: '#fff0f6', signFg: '#8a2a4d', awning: '#f2a7c3', blurb: 'Tea, toasties and a park view. Goats supervise from a respectful distance.' }),
  B({ id: 'barber-ikeja', face: 'N', name: 'Bladez-ish Barbers (Ikeja-ish)', sign: 'BLADEZ-ISH BARBERS', kind: 'barber', x: 17, y: 50, w: 6, h: 5, door: 3, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Fades, shape-ups, and the chair where all Lagos-ish news is broken first.' }),
  B({ id: 'ikeja-hotel-ish', face: 'N', name: 'The Ikeja-ish Hotel Parlour', sign: 'IKEJA-ISH HOTEL', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Park-side local. Sunday jollof, quiz Tuesdays, and a dog called Ikeja in the beer garden.' }),
  B({ id: 'spin-ikeja', face: 'N', name: 'Spin City Launderette (Ikeja-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Owambe outfits make the pilgrimage.' }),
  B({ id: 'terrace-ikeja1', face: 'N', name: 'Ikeja-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a water tank, and a goat with a regular route.' }),
  B({ id: 'terrace-ikeja2', face: 'N', name: 'Ikeja-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bikes, canopies and a windbreak by the door. Ready for Saturday owambe.' }),
  B({ id: 'kwik-ikeja', face: 'N', name: 'Kwik Mart (Ikeja-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the park. Milk, bread, emergency sun cream.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('admiralty-ish', 'plaza', 'Admiralty-ish Way', 26.5, 19.6, '🛍️', 'Lekki-ish high street: boutiques, suya smoke, and everyone you know within four minutes.'),
  spot('oshodi-ish', 'plaza', 'Oshodi-ish Underbridge', 46.5, 19.6, '🌉', 'Under the bridge: danfo conductors, hawkers, and pigeons running the whole operation.'),
  spot('third-mainland-view', 'landmark', 'Third Mainland-ish Bridge (view)', 54.5, 4.5, '🌉', 'The great bridge over the lagoon. Go-slow with a view. Best sunset in town, allegedly.'),
  spot('lagoon-view', 'landmark', 'Lagoon Waterfront-ish (view)', 8.5, 4.5, '🌊', 'Boats, bridges and commuter choreography. The lagoon does its thing.'),
  spot('river-lagoon', 'landmark', 'Lagoon Riverside', 37.5, 26.4, '🌊', 'Riverside walk energy: boats, gulls, and suya never far away.'),
  spot('freedom-common', 'landmark', 'Freedom Park-ish Common', 58.5, 48.6, '🌳', 'Big sky, bigger common, chicken shops within sprinting distance.'),
  spot('busstop', 'busstop', 'Danfo Stop (Surulere-ish)', 32.5, 35.4, '🚌', 'Danfo to Oshodi-ish, Yaba-ish, everywhere. Enter with your change, conductor has no change. Allegedly.'),
  spot('pond', 'pond', 'Freedom Park-ish Pond Ducks', 11.5, 44.6, '🦆', 'Park ducks and one swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Freedom Park-ish Bandstand', 51.5, 46.8, '🎺', 'Park bandstand. Highlife in summer, five-a-side the rest of the year, jumpers for goalposts.'),
  spot('ikeja-park', 'landmark', 'Ikeja-ish Park', 26.5, 58.6, '🌳', 'Green calm: paths, benches, and one very confident goat.'),
  spot('surulere-green', 'landmark', 'Surulere-ish Green', 10.5, 58.6, '🌿', 'Village-green energy inside the big city. Everyone’s auntie knows everyone here.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-station-lag', name: 'Oshodi-ish Forecourt Panel', x: 35, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~40,000 commuters / week', blurb: 'Everyone arriving stares at it while the danfo conductor thinks about change.' },
  { id: 'bb-admiralty', name: 'Admiralty-ish 48-Sheet', x: 19.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~30,000 shoppers / week', blurb: 'Freestanding on Admiralty-ish Way. Goat-proof, unlike your plantain.' },
  { id: 'bb-lagoon', name: 'Lagoon Waterfront Panel', x: 44, y: 4.1, w: 5, h: 1.9, price: 25, footfall: '~35,000 bridge-crossers / week', blurb: 'Above the lagoon. Peak dwell time: go-slow, everyone moving one way slowly.' },
  { id: 'bb-market-lag', name: 'Balogun-ish Market Panel', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~38,000 shoppers / week', blurb: 'On the shuffle route. They cannot avoid it. They have tried.' },
  { id: 'bb-freedom', name: 'Freedom Park-ish Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~20,000 gig-goers / week', blurb: 'Owambe season alone justifies it.' },
  { id: 'bb-park-lag', name: 'Freedom Park-ish Gate Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~22,000 park walkers / week', blurb: 'At the park gate. Chicken-shop traffic alone justifies it.' },
  { id: 'bb-chicken-lag', name: 'Chicken Shop Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~26,000 wing-seekers / week', blurb: 'Over the Ikeja-ish row. Suya traffic is real traffic.' },
];

export const stations: Station[] = [
  { id: 'oshodi-station', name: 'Oshodi-ish Interchange', line: 'Danfo & BRT-ish', color: '#e0a100' },
  { id: 'admiralty-ish', name: 'Admiralty-ish Way', line: 'Danfo', color: '#14532d' },
  { id: 'danfo-depot', name: 'Oshodi-ish Danfo Depot', line: 'Danfo', color: '#e0a100' },
  { id: 'ikeja-park', name: 'Ikeja-ish Park', line: 'Danfo', color: '#2f8f4e' },
];
export const LAG_FARE = 1.2;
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
  fill(0, 0, W - 1, 2, T.Water); // Lagos Lagoon
  fill(0, 3, W - 1, 4, T.Plaza); // waterfront walk
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road); // Admiralty-ish Way
  fill(0, 13, W - 1, 13, T.Pave);
  fill(0, 19, W - 1, 20, T.Plaza); // market walk
  fill(24, 14, 28, 25, T.Plaza);
  fill(24, 14, 25, 17, T.Grass);
  fill(27, 14, 28, 17, T.Grass);
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road); // Bode Thomas-ish road
  fill(0, 29, W - 1, 29, T.Pave);
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // North–south spine (no through traffic)
  fill(29, 4, 29, 41, T.Pave);
  fill(32, 4, 32, 41, T.Pave);
  fill(30, 4, 31, 41, T.Road);
  fill(29, 11, 32, 12, T.Road);
  fill(29, 27, 32, 28, T.Road);
  // Park: hedge with gates, paths, pond, bandstand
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
  // Ikeja-ish south row (rows 48–59)
  fill(50, 47, 51, 47, T.Path);
  fill(0, 48, W - 1, 48, T.Path);
  fill(0, 49, W - 1, 49, T.Pave);
  fill(0, 55, W - 1, 55, T.Pave);
  fill(0, 56, W - 1, 57, T.Road); // Ikeja-ish road
  fill(0, 58, W - 1, 58, T.Pave);
  fill(0, 59, W - 1, 59, T.Plaza);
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
export const SPAWN = doorFront(buildings.find((b) => b.id === 'oshodi-station')!);
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace')).map((b) => ({ name: b.name.replace("Kunle's sofa · ", ''), ...doorFront(b) })),
  { name: 'Admiralty-ish bench', x: 46.5, y: 20.4 },
  { name: 'The library steps', ...doorFront(buildingById('library-lag')) },
  { name: 'Ikeja-ish park bench', x: 26.5, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 26, y: 20 }, { x: 46, y: 19.6 }, { x: 20, y: 44 }, { x: 26.5, y: 58.4 },
];

// ------------------------------------------------------------------ homes
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Kunle's sofa", building: 'kunle-sofa', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Kunle', pitch: 'Free, if you count your dignity as free. Kunle pays the levy and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Room, Yaba-ish house share', building: 'share-lag', rent: 140, councilTax: 18, sleepEnergy: 100, sleepMood: 0, landlord: 'Josh (Fleecems Lagos)', pitch: '“Cosy” room in a 6-bed Yaba-ish share. Bills not included. Prepaid meter. Window faces a wall. Lagos, baby.', dampRate: 9 },
  studio: { id: 'studio', name: 'Lekki-ish studio', building: 'studio-lag', rent: 320, councilTax: 30, sleepEnergy: 100, sleepMood: 8, landlord: 'PropertyHub-ish Solutions Ltd', pitch: 'Your own front door! Kitchen is also bedroom is also lounge. Prepaid meter by the door, generator downstairs.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Lagoon-view one-bed', building: 'onebed-lag', rent: 520, councilTax: 44, sleepEnergy: 100, sleepMood: 20, landlord: 'Marcus (Estate Gate)', pitch: 'Floor-to-ceiling windows over the lagoon, estate gate, a gym. Smart meter (it is not smart).', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (Yaba-ish)', building: 'pret-lag', pay: 46, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for tech founders who are “literally dying”. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Dispatch Rider', titles: ['Dispatch Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Wing Logistics'], employer: 'Chickeez Fried Chicken', building: 'chickeez', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Ride chicken and chips to doors around Lagos-ish. Paid per drop, plus tips if it’s still hot and you beat the go-slow.' },
  temp: { id: 'temp', title: 'Tech Hub Temp', titles: ['Admin Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy Yaba-ish'], employer: 'Synergy Hub Yaba-ish', building: 'synergy-lag', pay: 68, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the founder, archive the pitch decks, report the phishing.' },
  bus: { id: 'bus', title: 'Danfo Driver', titles: ['Danfo Driver', 'Senior Driver', 'Route Specialist', 'Depot Supervisor', 'Controller of Oshodi-ish'], employer: 'Oshodi-ish Danfo Depot', building: 'danfo-depot', pay: 72, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the danfo. Stop at the stops. Answer “Oshodi?” with saintly patience while the conductor collects fares.' },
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
  P('Auntie Funke', '#e05fa8', 'Admiralty-ish’s unofficial mayor. Knows everyone, feeds everyone, owns three aso-ebi for three kinds of owambe.',
    ['Lagoon looking gorgeous today, loves. Boats, bridges, pigeons behaving (briefly) ☀️', 'New to Lagos? Suya first, market after, questions later.', 'Freedom Park-ish at sunrise. Worth the early alarm. Nearly.'],
    ['That’s the spirit, love xx', 'Pot is on if you need it.', 'Lagos looks after its own.'],
    ['You look new, love. Or stuck in go-slow. Both fixable here.', 'I’m Funke. I know every danfo, market and suya spot worth knowing.'],
    ['Welcome to Lagos, love! Oshodi-ish, Admiralty-ish, suya, then the park — that’s day one sorted.', 'Market at lunch if the rain behaves. Guard your plantain from goats.']),
  P('Baba Tunde', '#0e4d64', 'Oshodi-ish regular, danfo-stop oracle. Complains about Lagos like it owes him money. It does.',
    ['Go-slow on Third Mainland-ish again. I have written to everyone. EVERYONE.', 'Fuel queue since dawn. The generator is now a member of the family.', 'Chips at the park, goat took one. ONE. We have an understanding now.'],
    ['Lagos prices, that is.', 'Seen worse. We don’t talk about it.', 'Enter with your change.'],
    ['Mind the goats, they’ve got form.', 'Rent’s up, rain’s down, suya is hot. Perfect day, really.'],
    ['Park Saturday? Funke is bringing jollof, goats are bringing attitude.', 'Rain’s clearing by lunch. Allegedly. Bring a coat anyway.']),
  P('Market Mama Nkechi', '#7fa3b8', 'Runs the Balogun-ish market queue and a one-woman goat-watch. The goats respect her. Mostly.',
    ['Plantain update: ripe ones are in. This is not a drill. 🍌', 'Market day: lace, fabrics, street food, gossip free.', 'Admiralty-ish walk done. Rain 1, hair 0.'],
    ['Guard your plantain, love.', 'That’s the market, that is.', 'Cheers, love.'],
    ['Nkechi. I name the goats so I can shout at them personally.', 'You want market recommendations or goat defence tactics? I do both.'],
    ['Market Saturday? Plantain, lace, suya after. Bring coins and opinions.', 'Kevin the goat has a new spot by the chicken shop. Stay vigilant.']),
  P('Suya King Ibrahim', '#14532d', 'Mama Put-ish suya legend. Judges your pepper level, then nods. The nod is everything.',
    ['Suya, onions, pepper, newspaper wrap. That’s the order. I don’t make the rules. (I make the rules.)', 'Extra pepper? You were not consulted. You will thank me.', 'Friday queue out the door. Lagos knows.'],
    ['Pepper, yeah?', 'Onions on that? Obviously onions.', 'Respect the plantain.'],
    ['You smell that? That’s the good stuff. That’s home.', 'First suya? On the house of my heart. Not the till. The till is strict.'],
    ['Fresh suya Friday. Extra pepper if you’re quick. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Barber Femi', '#2d6cdf', 'Fade to Grey chair royalty. All Lagos-ish news is broken in his chair first.',
    ['Fresh fade Friday. Queue out the door, opinions at full volume.', 'Shape-up so clean the mirror applauded. I have seen things.', 'Barber chair debate today: best jollof. No survivors.'],
    ['Trust me, bro.', 'Clean. Obviously.', 'Cheers, love.'],
    ['Welcome to the chair. Everyone’s welcome, everyone has an opinion.', 'Best fade in Lagos-ish? You’re looking at him. Choose your fighter.'],
    ['Quiz Tuesday at the Eko Parlour-ish. You’re on my team. No appeals.', 'Park walk Sunday? Slow pace, good gossip, ducks.']),
  P('Trader Chidi', '#a9785a', 'Market trader since forever. Socks, fabrics and strong opinions, all at bargain prices.',
    ['Market day: socks three for a fiver, plantain ripe, gossip free.', 'That’s not a bargain, that’s a robbery — and I’m the one selling it.', 'Rain on the market roof. Traders’ symphony.'],
    ['Three for a fiver, love.', 'Market rules, that is.', 'Cheers, love.'],
    ['Chidi. Market. I’ll sort you socks and plantain in one transaction.', 'Bargains first, then suya. That’s the order.'],
    ['Market Saturday? I’ve put the good socks aside. Don’t tell Funke.', 'Suya run Friday. Ibrahim knows our order.']),
  P('Danfo Driver Segun', '#2f8f4e', 'Drives danfo through Lagos-ish. Has seen everything twice. Enter with your change is his love language.',
    ['Danfo on time today. Frame this post.', '“Oshodi?” — the bus says OSHODI, love. OSHODI.', 'Pensioner gave me a mint at Admiralty-ish. Day made.'],
    ['Enter with your change, angels.', 'Tap your Cowry, loves.', 'Mind the doors, loves.'],
    ['Danfo to the park, love? Hop on, mind the go-slow.', 'I’ve driven this route 12 years. I know where everyone lives.'],
    ['Shift swap Saturday? Market traffic is a war zone.', 'You’re a regular now. I’d wait if I saw you running. Don’t tell.']),
  P('Josh (Fleecems Lagos)', '#7a1fa2', 'Lettings agent. “Serviced” means generator, “competitive” means expensive. All the Joshes know each other.',
    ['JUST LISTED: Lekki-ish studio. Kitchen-bedroom-lounge in one!! Viewing slots going fast!!', 'Landlords: Lagos demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “character”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Character. That’s what we call it.'],
    ['Looking for a flat? I have flats. I have so many flats.', 'Lekki-ish living, mate. Lagoon below, pigeons at eye level. I’ll get you in.'],
    ['That Yaba-ish share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Nurse Adaeze', '#0e7c86', 'Nights at the hospital, mornings at the park. Powered by tea and spite (affectionate).',
    ['Night shift done. Park, bench, tea, ducks. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Suya after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Park walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('Student Temi', '#3d5a80', 'Unilag-ish student. Rich for 48 hours a term. The danfo knows her by name.',
    ['ALLOWANCE DAY. Chicken shop, new trainers, and I am briefly a functioning adult.', 'Danfo was two buses at once today. Both full. Both mine, emotionally.', 'Quiz team needs one more. Must know capital cities and 00s bangers.'],
    ['Allowance day, mate. Allowance day.', 'That’s going in the group chat.', 'We move. Eventually.'],
    ['You uni too? The danfo solidarity is real.', 'Allowance dropped. I am rich until Thursday. Choose your fighter.'],
    ['Quiz Tuesday at the Eko Parlour-ish. You’re on the team. No appeals.', 'Park Saturday? Market, suya, owambe. Bring coins.']),
  P('Promoter Bola', '#e05fa8', 'Freedom Park-ish nights legend. Afrobeats-ish, owambe after-parties, and a guest list she guards like treasure.',
    ['Freedom Park-ish tonight: three DJs, zero chill. Perfection.', 'Guest list is closed. The queue is a rumour that became real.', 'Standing ovation under the lights. Lagos really said “main character”.'],
    ['Darling. Obviously.', 'Guest list, maybe.', 'Cheers, love.'],
    ['Bola. I put on nights. You want in, you talk to me nicely.', 'Best nights? I know an arena. Choose your fighter.'],
    ['Gig Saturday? I’ve saved you a spot. Don’t tell Funke.', 'Suya after. Ibrahim knows our order.']),
  P('Kunle', '#b5654a', 'Your Surulere-ish sofa landlord. Runs the house group chat like a benevolent dictator.',
    ['Sofa tenant pays rent in washing up and emotional support. Fair trade.', 'Lagos solidarity: can’t see the bridge, can hear the generators.', 'House meeting tonight. Bins, bathroom rota, and who ate my labelled jollof.'],
    ['Sofa’s free, mate. Always.', 'Bins are Tuesday. Probably.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Surulere-ish rules: label your jollof, respect the rota, fear the goats.'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled jollof.', 'Suya run Friday? Ibrahim knows our order.']),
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

export const LAGOS: CityDef = {
  id: 'lagos',
  name: 'Lagos',
  shortName: 'Lagos',
  tagline: 'Global expansion: lagoon, danfo, suya and owambe. Eko o ni baje.',
  size: { w: W, h: H },
  travelFare: LAG_FARE,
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
  economy: { pint: 2.6, fare: LAG_FARE, currencyLabel: 'Cowry card', rentScale: 0.85 },
  strings: {
    moveIn: 'Move to Lagos',
    bank: 'Eko Bank-ish',
    busRoute: 'Danfo',
    busBlind: 'DANFO · OSHODI-ISH',
    feedPlaceholders: ['What’s happening in Lagos?', 'Suya verdicts only…', 'Guard your plantain…', 'Tell the goats how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'FREEDOM PARK-ISH', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'THE PARK', sub: 'Bandstand · park · suya nearby' },
    ],
    ducksGoal: 'Feed the Freedom Park-ish pond ducks (peas, not bread)',
  },
  channel: 'uklife:lagos',
  backdrop: {
    river: { y0: 0, y1: 3, label: 'LAGOS LAGOON' },
    bridge: { x: 44, label: 'THIRD MAINLAND-ISH BRIDGE', style: 'arch' },
    tower: { x: 54, label: 'LEKKI TOWER-ISH' },
    labels: [
      { x: 14, y: 10.75, text: 'LEKKI-ISH' },
      { x: 48, y: 10.75, text: 'OSHODI-ISH INTERCHANGE' },
      { x: 26.5, y: 18.6, text: 'ADMIRALTY-ISH WAY' },
      { x: 46.5, y: 18.6, text: 'OSHODI-ISH UNDERBRIDGE' },
      { x: 37.5, y: 26.75, text: 'LAGOS LAGOON' },
      { x: 14, y: 35.7, text: 'SURULERE-ISH' },
      { x: 46, y: 35.7, text: 'YABA-ISH' },
      { x: 44, y: 44.2, text: 'FREEDOM PARK-ISH' },
      { x: 14, y: 49.7, text: 'THE PARK' },
      { x: 46, y: 58.7, text: 'IKEJA-ISH PARK', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'CHICKEEZ FRIED CHICKEN', sub: 'Chicken & chips · pepper sauce', bg: ['#c9221f', '#8f1512'], fg: '#ffe066' },
    { head: 'RIDE THE DANFO', sub: 'Oshodi-ish to everywhere · tap your Cowry', bg: ['#e0a100', '#a87400'], fg: '#111111' },
    { head: 'FLEECEMS LAGOS', sub: 'Serviced Lekki flats · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'FREEDOM PARK-ISH NIGHTS', sub: 'Afrobeats-ish · owambe · guest list', bg: ['#55156f', '#3a0f4d'], fg: '#ffd23f' },
    { head: 'MAMA PUT-ISH', sub: 'Jollof, suya, plantain', bg: ['#14532d', '#0c3520'], fg: '#ffd23f' },
    { head: 'LAGOS-ISH SECRETARIAT', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'BALOGUN-ISH MARKET', sub: 'Plantain ripe · socks three for a fiver', bg: ['#5d2a1a', '#40200f'], fg: '#ffffff' },
  ],
  guide: { bakery: 'crumbs-lag', jobcentre: 'jobcentre-lag', pub: 'eko-parlour', bakeryName: 'Crumbs & Co.', pubName: 'Eko Beer Parlour-ish' },
  busStops: [
    { id: 'oshodi-station', name: 'Oshodi-ish Interchange', note: 'Danfo, BRT-ish, shine your eye' },
    { id: 'admiralty-ish', name: 'Admiralty-ish Way', note: 'Boutiques, suya, gold' },
    { id: 'oshodi-ish', name: 'Oshodi-ish Underbridge', note: 'Conductors and crowds under the bridge' },
    { id: 'chickeez', name: 'Chickeez Fried Chicken', note: 'Chicken HQ' },
    { id: 'balogun-market', name: 'Balogun-ish Market', note: 'Lace, fabrics, plantain' },
    { id: 'danfo-depot', name: 'Oshodi-ish Danfo Depot', note: 'End of the line. Enter with your change.' },
    { id: 'ikeja-park', name: 'Ikeja-ish Park', note: 'Ducks, bandstand, five-a-side' },
    { id: 'freedom-gig', name: 'Freedom Park-ish Arena', note: 'Afrobeats-ish nights and owambe' },
  ],
  stories: [
    { id: 'go-slow-week', emoji: '🚌', title: 'Go-Slow Week', blurb: 'Third Mainland-ish is a car park with a view. Segun is doing his best. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
    { id: 'market-week-lag', emoji: '🍌', title: 'Market Week', blurb: 'Balogun-ish market in full flow: plantain ripe, lace bright, socks three for a fiver. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
    { id: 'owambe-week', emoji: '🎉', title: 'Owambe Week', blurb: 'Aso-ebi, small chops and dancing in the road. Social plans pay extra. Pace yourself.', bonusCat: 'social', bonus: 3 },
    { id: 'suya-champs-lag', emoji: '🍢', title: 'Suya Championships', blurb: 'Ibrahim vs the park suya spot: pepper, onions and newspaper wrap judged at dawn. Earning pays extra (spend it on suya).', bonusCat: 'earn', bonus: 3 },
    { id: 'rainy-season-lag', emoji: '🌧️', title: 'Rainy Season', blurb: 'The lagoon is basically the Med, the danfo is a sauna. Getting out pays extra for bravery.', bonusCat: 'life', bonus: 3 },
    { id: 'tech-week-yaba', emoji: '💻', title: 'Tech Week Yaba-ish', blurb: 'Pitch decks, demo days and founders everywhere. Social plans pay extra — network like you mean it.', bonusCat: 'social', bonus: 3 },
  ],
  rhythm: [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Josh is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Beer parlour quiz', hint: 'Tuesday at the Eko Parlour-ish. £50 prize.' },
    { dayIdx: 4, emoji: '🍢', label: 'Suya Friday', hint: 'Friday at Mama Put-ish. Queue early, guard your plantain.' },
    { dayIdx: 5, emoji: '🎉', label: 'Owambe Saturday', hint: 'Saturday parties and market crowds. Choose your aso-ebi carefully.' },
    { dayIdx: 6, emoji: '🍛', label: 'Jollof Sunday', hint: 'Smoky jollof, then a walk in the park. Ducks optional (not optional).' },
  ],
  divergence: {
    priceMods: { food: 0.7, drink: 0.75, essentials: 0.8, leisure: 0.9 },
    eventWeights: { party: 1.8, heatwave: 1.6, birthday: 1.5, fox: 0.2, bins: 0.3 },
    signature: { emoji: '🎉', label: 'Owambe, suya & go-slow', blurb: 'Food and drink are the cheapest anywhere; the traffic charges you in time instead.' },
    npcLines: ['Owambe Saturday: aso-ebi ready, small chops strategy set.', 'Enter with your change. The danfo waits for nobody.', 'Suya Friday queue. Ibrahim nodded at someone. History.'],
    casinoName: 'the LadBroke slots corner (Lagos flavour, same caps)',
  },
  actionFlavour: {
    pint: { cost: 2.6, note: '£2.60 game money for a cold one. Lagos stays winning.', lines: ['Cold stout, suya smoke in the air. The Eko Parlour-ish at golden hour is unbeatable.', 'You do the maths on London prices and laugh until it hurts.'] },
    justone: { cost: 7.8, lines: ['“Just one” becomes three. Your wallet notices. Your head will too.', 'Three drinks, one market argument, zero regrets. Classic Lagos-ish evening.'] },
    roast: { cost: 12.5, lines: ['Sunday jollof, plantain caramelised at the edges. Worth it.', 'Extra pepper without asking. This is civilisation.'] },
    oystertop: { label: '💳 Cowry card top-up £10', note: 'For the danfo and BRT-ish.', lines: ['Cowry topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: '🚏 Wait for danfo', lines: ['The danfo arrives in 4 minutes. Segun waves. Enter with your change.', 'Two danfos arrive at once. Lagos buses travel in packs for safety.', 'It says OSHODI on the front. Someone still asks if it goes to Oshodi.'] },
    escalator: { label: '🌉 Cross the pedestrian bridge', note: 'A crime against Lagos otherwise to dash across.', lines: ['You used the bridge like a person with standards. Nobody tutted. Growth.', 'Someone ran across the expressway. You let them. They have somewhere to be, allegedly.'] },
    clive: { label: '🐶 Stroke the parlour dog', lines: ['The parlour dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole parlour nods. You belong here now.'] },
    fire: { lines: ['Suya fire, real warmth. The Lagos rain cannot hurt you here.', 'You thaw out by the grill while rain hammers Admiralty-ish.'] },
    round: { lines: ['You buy a round. At Lagos prices, you feel like a monarch with a mortgage.', 'Baba Tunde and Funke both declare you “sound”. Admiralty-ish peace, briefly.'] },
    pensioner: { note: 'She tells you about old Lagos, the market, and her grandson (single).' },
    busk: { label: '🎺 Busk at the park bandstand', lines: ['You play in the park. A dog walker tips you £2 and requests something with brass.', 'Kids on the common applaud. Someone films it. Lagos-ish famous, briefly.'] },
    fountain: { note: 'Admiralty-ish. Best seat in town.', lines: ['Kids are running about. A goat is supervising.', 'You watched the world and did absolutely nothing. Elite behaviour.'] },
    'plaza-photo': { note: 'Admiralty-ish, lagoon behind you. Goat optional (it is not optional).', lines: ['Posted. Three likes already. One is Auntie Funke. One is a bot. One might be real.'] },
    'busk-plaza': { label: '🎸 Busk on Admiralty-ish', lines: ['You did three songs and a request you pretended to know. The goats kept time.'] },
    'landmark-photo': { lines: ['Posted. The comments are already arguing about the best jollof.'] },
    'landmark-sit': { lines: ['You sat. You watched. The lagoon did its thing. You feel 4% more human.'] },
    ducks: { label: 'Feed the Freedom Park-ish pond ducks (peas, not bread)', note: 'The sign is very clear about bread. So is the swan.' },
    bench: { lines: ['A goat stole a whole plantain in the park. Best thing you’ve seen all week.', 'You watched a boat come in for 20 minutes. Riveting.'] },
    trolley: { label: 'Fish the trolley out of the lagoon', lines: ['You got the trolley out of the lagoon. A duck was living in it. You put the duck back.'] },
    browse: { lines: ['A room of beadwork that stops you in your tracks. You nodded like you understood. You nearly did.', 'One painting made you feel something. You are not telling anyone.'] },
    'gig-set@freedom-gig': { label: '🎬 Afrobeats-ish night', note: 'Doors 7pm. Queue rumours included.', lines: ['Three DJs, one arena, zero chill. Lagos-ish culture at its peak.', 'Owambe after-party under the lights, someone’s small chops everywhere. Best night in ages.'] },
    wings: { lines: ['A national treasure. Should be on the £5 note.', 'Extra pepper sauce. You were not consulted. Ibrahim has spoken.'] },
    'market-bargain': { note: 'Socks three for a fiver. Nkechi is watching.', lines: ['Socks three for a fiver and a plantain so ripe it should be illegal.', 'Nkechi nodded at your choices. You have been accepted.'] },
    'market-plantain': { note: 'Yellow with black spots. Nkechi approved.', lines: ['Sweet, soft, perfect. Nkechi nodded at your choices. You have been accepted.', 'Plantain so ripe it should be illegal. Worth every penny.'] },
    'market-help': { label: '📦 Help Nkechi pack up the stall', lines: ['You folded 200 pairs of socks and heard every market story since 1998. Worth it.'] },
    'market-chat': { lines: ['Opinions were exchanged at volume. Then someone ordered suya. Diplomacy.'] },
    'football@fade-lag': { lines: ['“Don’t talk to me about the match.” He talked to you about the match for 15 minutes.'] },
    'football@barber-ikeja': { lines: ['“Best jollof, go.” The whole shop answered at once. No consensus.'] },
  },
  interiorFlavour: {
    'eko-parlour': pubInterior('Eko Beer Parlour-ish', 'Funke', 'Landlady', 'female', 'Runs the Eko Parlour-ish and half of Admiralty-ish, socially. Quiz Tuesday is her Super Bowl.', 'STOUT · QUIZ TUE', 'Eko'),
    'surulere-pub': pubInterior('Bode Thomas-ish Parlour', 'Tunde', 'Landlord', 'male', 'Surulere-ish local, big screen, strong opinions. Suru sleeps by the counter.', 'GIGS · QUIZ TUE', 'Suru'),
    'ikeja-hotel-ish': pubInterior('The Ikeja-ish Hotel Parlour', 'Ruth', 'Landlady', 'female', 'Park-side local, Sunday jollof, and Ikeja the dog in the beer garden.', 'JOLLOF · QUIZ TUE', 'Ikeja'),
    'oshodi-station': { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [8.5, 3.5], face: 'down', bio: 'Knows every go-slow before the board does.' }] },
    'danfo-depot': { staff: [{ name: 'Segun', role: 'Depot lead', gender: 'male', at: [3.5, 2.55], face: 'down', bio: 'Drives danfo through Lagos-ish. Enter with your change is his love language.' }] },
    'fleecems-lag': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [6.5, 2.55], face: 'down', bio: 'Serviced is a term of art.' }] },
    'council-lag': { title: 'Lagos-ish Secretariat', staff: [{ name: 'Reception', role: 'Secretariat front desk', gender: 'female', at: [7, 2.55], face: 'down', bio: 'Permits, levies and being very patient.' }] },
    'library-lag': { staff: [{ name: 'Mrs Okafor', role: 'Librarian', gender: 'female', at: [7.5, 2.55], face: 'down', bio: 'Guardian of the plug sockets and the local history shelves.' }] },
    'computer-village-ish': { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [9.5, 4.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    'gallery-lag': { title: 'Nike-ish Art Gallery', staff: [{ name: 'Guide', role: 'Gallery guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Art, beadwork and five floors. Ask about the lagoon view.' }] },
    'gallery-yaba': { title: 'Yaba-ish Art Space', staff: [{ name: 'Curator', role: 'Gallery guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Quiet rooms, loud opinions.' }] },
    'uni-lag': { title: 'Unilag-ish', staff: [{ name: 'Dr. Adeyemi', role: 'Lecturer', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Register? Never met her.' }] },
    'freedom-gig': { title: 'Freedom Park-ish Arena', staff: [{ name: 'Bola', role: 'Promoter', gender: 'female', at: [13, 2.55], face: 'down', bio: 'Arena royalty. Guest list is a contact sport and she is the referee.' }] },
    'balogun-market': { title: 'Balogun-ish Market', staff: [{ name: 'Nkechi', role: 'Market trader', gender: 'female', at: [6.5, 3.45], face: 'down', bio: 'Plantain ripe, socks three for a fiver, gossip free.' }] },
    'mama-put': { staff: [{ name: 'Ibrahim', role: 'Suya king', gender: 'male', at: [6.5, 3.45], face: 'down', bio: 'Suya, onions, pepper. The nod is everything.' }] },
    'fade-lag': { staff: [{ name: 'Femi', role: 'Barber', gender: 'male', at: [6.5, 3.45], face: 'down', bio: 'Fades, shape-ups, and all the news first.' }] },
  },
  npcs: {
    personas,
    gender: {
      'Auntie Funke': 'female', 'Baba Tunde': 'male', 'Market Mama Nkechi': 'female', 'Suya King Ibrahim': 'male',
      'Barber Femi': 'male', 'Trader Chidi': 'male', 'Danfo Driver Segun': 'male', 'Josh (Fleecems Lagos)': 'male',
      'Nurse Adaeze': 'female', 'Student Temi': 'female', 'Promoter Bola': 'female', 'Kunle': 'male',
    },
    lines: [
      'Enter with your change.', 'Guard your plantain.', 'Rain’s in.', 'Lagoon looking gorgeous today.',
      'Danfo’s delayed, mind.', 'Suya Friday?', 'Plantain weather at the market.',
      'Go-slow again. Tell everyone.', 'Mind Kevin the goat.', 'Fuel queue, obviously.',
    ],
    welcome: { from: 'Auntie Funke', text: 'Welcome to Lagos, love! Start at Oshodi-ish, walk Admiralty-ish, get suya, then the park. Guard your plantain from goats. Bring your Cowry card. Eko o ni baje — you’ll fit right in. — Funke x' },
    complainer: 'Baba Tunde',
    complaints: [
      'Goat took my plantain in the park. AGAIN. Council doing nothing.',
      'Go-slow another weekend. I’ve written letters. Plural.',
      'Danfo was two buses at once. Segun’s usually spot on, so something’s up.',
      'Someone put mayo on suya in front of me. I need a minute.',
      'Rent went up again. The room now costs a studio. I’ve written to Josh. Josh is the problem.',
    ],
    schedule: {
      'Auntie Funke': [{ from: 9, to: 13, place: 'admiralty-ish' }, { from: 13, to: 17, place: 'crumbs-lag' }, { from: 17, to: 20, place: 'oshodi-ish' }],
      'Baba Tunde': [{ from: 9, to: 12, place: 'river-lagoon' }, { from: 12, to: 17, place: 'eko-parlour' }, { from: 17, to: 23, place: 'eko-parlour' }],
      'Market Mama Nkechi': [{ from: 9, to: 15, place: 'balogun-market' }, { from: 15, to: 18, place: 'ikeja-park' }, { from: 18, to: 22, place: 'ikeja-hotel-ish' }],
      'Suya King Ibrahim': [{ from: 11, to: 23, place: 'mama-put' }],
      'Barber Femi': [{ from: 10, to: 19, place: 'fade-lag' }, { from: 19, to: 22, place: 'eko-parlour' }],
      'Trader Chidi': [{ from: 9, to: 16, place: 'balogun-market' }, { from: 16, to: 20, place: 'surulere-pub' }],
      'Danfo Driver Segun': [{ from: 7, to: 15, place: 'danfo-depot' }, { from: 15, to: 17, place: 'busstop' }],
      'Josh (Fleecems Lagos)': [{ from: 9, to: 17, place: 'fleecems-lag' }, { from: 17, to: 19, place: 'share-lag' }],
      'Nurse Adaeze': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-lag' }, { from: 16, to: 18, place: 'ikeja-park' }],
      'Student Temi': [{ from: 10, to: 17, place: 'uni-lag' }, { from: 17, to: 22, place: 'eko-parlour' }],
      'Promoter Bola': [{ from: 12, to: 17, place: 'admiralty-ish' }, { from: 17, to: 23, place: 'freedom-gig' }],
      'Kunle': [{ from: 10, to: 16, place: 'river-lagoon' }, { from: 16, to: 22, place: 'kunle-sofa' }],
    },
    invitePlaces: ['eko-parlour', 'crumbs-lag', 'market-cafe-lag', 'chickeez', 'balogun-market', 'mama-put', 'ikeja-hotel-ish'],
    about: {
      'Auntie Funke': ['I know Lagos-ish like the back of my hand, love. Admiralty-ish, market, suya — that’s the holy trinity.'],
      'Baba Tunde': ['Oshodi-ish regular. Danfo times, Lagos prices, and Kevin the goat owes me a plantain.'],
      'Market Mama Nkechi': ['I name the goats so I can shout at them personally. Kevin is winning.'],
      'Suya King Ibrahim': ['Mama Put-ish suya. Pepper or go home. The nod is everything.'],
      'Barber Femi': ['Chair royalty. All news is broken in my chair first.'],
      'Trader Chidi': ['Market trader. Socks three for a fiver, plantain ripe, gossip free.'],
      'Danfo Driver Segun': ['Danfo through Lagos-ish, twelve years. I know every stop and most passengers’ life stories.'],
      'Josh (Fleecems Lagos)': ['Fleecems Lagos. Serviced Lekki flats, going fast.'],
      'Nurse Adaeze': ['Nights at the hospital, mornings at the park. Tea is a clinical intervention.'],
      'Student Temi': ['Unilag-ish student. Rich for 48 hours a term. The danfo knows me by name.'],
      'Promoter Bola': ['Freedom Park-ish nights. Afrobeats-ish, owambe, and a guest list I guard like treasure.'],
      'Kunle': ['Sofa landlord. Sofa’s yours, jollof is labelled, bins are Tuesday.'],
    },
    favours: {
      'Auntie Funke': { label: '🍲 Sunday jollof invite?', reply: '“Sunday jollof at mine, love. Smoky, plantain, the works. Bring nothing.”', hunger: 60, social: 10, text: 'Funke’s Sunday jollof. You need a lie-down and a bigger belt.' },
      'Baba Tunde': { label: '🌉 Lagoon tour?', reply: '“Bridge, waterfront, lagoon view. Tide’s right at four. Bring a coat, mind Kevin.”', social: 10, text: 'Tunde’s lagoon tour. Bridges, boats, and goat diplomacy.' },
      'Market Mama Nkechi': { label: '🐐 Goat defence lesson?', reply: '“Back to the wall, plantain close, eye contact with Kevin. You’ll be fine.”', social: 8, text: 'Nkechi’s goat defence masterclass. Kevin respects you now. Slightly.' },
      'Suya King Ibrahim': { label: '🍢 Secret order?', reply: '“Secret’s the pepper, love. And the onions. Here — staff suya.”', hunger: 55, social: 8, text: 'Staff suya, straight from Ibrahim. The nod: elite.' },
      'Barber Femi': { label: '💈 Fresh fade?', reply: '“Chair’s yours Saturday. Shape-up so clean the mirror applauds. No appeals.”', social: 14, text: 'Best fade in Lagos-ish. The mirror did applaud.' },
      'Trader Chidi': { label: '🧦 Market bargains?', reply: '“Market Saturday. Good socks put aside, plantain ripe. Don’t tell Funke.”', social: 10, text: 'Chidi’s market masterclass. Socks, plantain, gossip — all bargains.' },
      'Danfo Driver Segun': { label: '🚌 Danfo secrets?', reply: '“First danfo’s empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Segun’s Lagos-ish wisdom. Your commute just got civilised.' },
      'Josh (Fleecems Lagos)': { label: '🏠 Any flats going?', reply: '“Lekki-ish studio, kitchen-bedroom-lounge, viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three flats and a dream. The dream has character.' },
      'Nurse Adaeze': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Adaeze’s prescription: rest. You actually take it.' },
      'Student Temi': { label: '💷 Allowance-day tour?', reply: '“Allowance dropped. Chicken shop, Eko Parlour-ish, then we pretend Thursday isn’t coming.”', hunger: 40, social: 10, text: 'Allowance-day tour of Admiralty-ish. Rich until Thursday, both of you.' },
      'Promoter Bola': { label: '🎬 Guest list?', reply: '“Freedom Park-ish Saturday. I’ve saved you a spot. Afrobeats-ish first. Don’t tell Funke.”', social: 10, text: 'Guest list at Freedom Park-ish. Arena lights, elite.' },
      'Kunle': { label: '🛋️ Sofa upgrade?', reply: '“Spare duvet’s yours, mate. And the good cushion. Don’t tell the house.”', energy: 15, social: 8, text: 'The good cushion. Sofa life, upgraded.' },
    },
    chatter: {
      'chickeez': ['“Pepper sauce, yeah?”', '“Wings on that?”', '“Queue’s out the door, must be Friday.”'],
      'eko-parlour': ['“Quiz team needs a fourth.”', '“Go-slow again. Still can’t believe it.”', '“Market Saturday, isn’t it.”'],
      'freedom-gig': ['“Afrobeats-ish tonight!”', '“Guest list? Talk to Bola.”'],
      'balogun-market': ['“Three for a fiver, love.”', '“Plantain’s ripe, mind.”'],
      'surulere-pub': ['“Rain’s up on the lagoon.”', '“Same again?”', '“Quiz Tuesday, don’t forget.”'],
      'fade-lag': ['“Fresh fade Friday.”', '“Best jollof, go.”'],
      'mama-put': ['“Jollof, obviously.”', '“Mind the goats with that plantain.”'],
      'uni-lag': ['“Is that plug socket free?”', '“Deadline’s Thursday, right? RIGHT?”'],
      'oshodi-station': ['“Go-slow again. Obviously.”', '“Shine your eye.”'],
      'danfo-depot': ['“Oshodi?”', '“Enter with your change.”'],
      'ikeja-hotel-ish': ['“Jollof on Sunday?”', '“Ikeja is in the beer garden again.”'],
    },
    ladderWorth: {
      'Auntie Funke': 5200, 'Baba Tunde': 2100, 'Market Mama Nkechi': 4300, 'Suya King Ibrahim': 9800,
      'Barber Femi': 6100, 'Trader Chidi': 7200, 'Danfo Driver Segun': 3600, 'Josh (Fleecems Lagos)': 18400,
      'Nurse Adaeze': 5400, 'Student Temi': 340, 'Promoter Bola': 8900, 'Kunle': 1200,
    },
    council: 'Lagos-ish Secretariat',
    gossip: {
      chicken: ['“Suya Friday queue? Ibrahim nodded at someone’s order. History was made.”'],
      market: ['“Market bargain? Nkechi put the good plantain aside for someone. Scandal.”'],
      photo: ['“Lagoon photo? Classic. Everyone’s got one. Yours is a good one though.”'],
      gig: ['“Freedom Park-ish last night? Bola got you on the guest list, didn’t she.”'],
    },
    context: {
      rain: ['“Rain over Lagos again. Coat up, chin up.”'],
      sun: ['“Sun on the lagoon. Lagos in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Station coffee or Crumbs queue?”'],
      night: ['“Freedom Park-ish at night. Show o’clock.”'],
      monday: ['“Rent day. Kunle mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. Eko Parlour-ish — choose your team.”'],
      friday: ['“Suya Friday. Queue early, guard your plantain.”'],
      weekend: ['“Owambe Saturday: aso-ebi, small chops, dancing.”'],
      strike: ['“Go-slow this week. Segun’s doing his best.”'],
      heatwave: ['“Heatwave in Lagos. The park is basically the Med now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Generator at 5am. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front yard since the last owambe.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Guard your plantain.', 'Rain’s in.', 'Admiralty-ish day, isn’t it.',
      'That’s Lagos, that is.', 'Mind Kevin the goat.', 'Suya Friday?', 'See you at the park.',
    ],
    replyKeywords: [
      { re: /suya|chicken|wings|chickeez/i, lines: ['“Mama Put-ish for suya, market for plantain. Thank me later.”'] },
      { re: /gig|freedom|owambe|afrobeats/i, lines: ['“Bola at Freedom Park-ish knows a guest list. Talk to her nicely.”'] },
      { re: /rain|weather/i, lines: ['“Lagos rain. Coat, layers, optimism.”'] },
      { re: /bus|danfo|traffic|go-slow|cowry/i, lines: ['“Danfo board says 4 minutes. The board is an optimist. Tap your Cowry.”'] },
      { re: /market|plantain|balogun/i, lines: ['“Market Saturday: plantain, lace, suya.”'] },
      { re: /rent|flat|landlord/i, lines: ['“Lekki-ish flats go fast. Josh will sort you. Read the character clause.”'] },
      { re: /goat/i, lines: ['“Kevin. Back to the wall, plantain close. Nkechi taught us all.”'] },
      { re: /pint|pub|parlour/i, lines: ['“Cold one at the Eko Parlour-ish. Quiz Tuesday softens the blow.”'] },
    ],
    dmKeywords: [
      { re: /suya|chicken|wings/i, lines: ['Mama Put-ish, Friday queue. Suya, onions, pepper. Thank me later.'] },
      { re: /market|plantain/i, lines: ['Market Saturday. Nkechi’s saved the ripe plantain. I’m in if you are.'] },
      { re: /gig|freedom|owambe/i, lines: ['Freedom Park-ish Saturday. Bola knows a guest list. Afrobeats-ish first.'] },
      { re: /bus|danfo|cowry/i, lines: ['Surulere-ish stop. Board says 4 minutes. Bring your Cowry card.'] },
    ],
  },
};
