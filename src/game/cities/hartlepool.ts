// Hartlepool — city #4, built 64×60 from day one. A stylised slice inspired
// by the real layout: station and Church Street, Middleton Grange-ish, the
// Marina and Fish Quay, the Headland old town, then south to Seaton
// Carew-ish beach, arcades and lemon tops. Business names are parodies (a
// letter changed, a word added); real streets/landmarks keep their names.
// The monkey legend is treated the way locals treat it now: with affection,
// a mascot, and a statue everyone photographs. This is a fictional, virtual
// Hartlepool for players — not affiliated with any real business here.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60;
const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Church Street / station row (south-facing) ----
  B({ id: 'town-hall-pool', name: 'Town Hall-ish (Church Street)', sign: 'TOWN HALL-ISH', kind: 'office', x: 2, y: 5, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#5d2a1a', signFg: '#f2e6d0', blurb: 'Civic pride, sea air, and a clock that has seen every weather the North Sea can invent.' }),
  B({ id: 'central-library-pool', name: 'Central Library-ish', sign: 'CENTRAL LIBRARY-ISH', kind: 'decor', venue: 'library', x: 10, y: 5, w: 7, h: 5, door: 3, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Warm radiators, free Wi-Fi, local history shelves thick enough to stop a sea fret.' }),
  B({ id: 'museum-pool', name: 'Museum of Hartlepool-ish', sign: 'MUSEUM-ISH', kind: 'gallery', x: 18, y: 5, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#0e4d64', signFg: '#ffffff', blurb: 'Ships, ropes, old photographs and the monkey legend told properly — with affection.' }),
  B({ id: 'hartlepool-station', name: 'Hartlepool Station', sign: 'HARTLEPOOL STATION', kind: 'tube', tube: 'hartlepool-station', x: 34, y: 5, w: 8, h: 5, door: 4, facade: '#8c5a3c', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#0e4d64', blurb: 'Trains up and down the coast. Engineering works, obviously — the sign says so before you ask.' }),
  B({ id: 'kwik-pool', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 43, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Meal deals, chargers, single onions, and emergency sun cream for the one hot day.' }),
  B({ id: 'fleecems-pool', name: 'Fleecems Lettings (Pool)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 49, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: 'Sea-view flats “deceptively spacious”. Every agent is called Josh. This one too.' }),
  B({ id: 'jobcentre-pool', name: 'Jobcentre Minus (Pool)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 55, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. Some things are national.' }),

  // ---- Middleton Grange-ish / Church Street south (north-facing) ----
  B({ id: 'pret-pool', face: 'N', name: 'Prêt-à-Pricey (Pool)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 2, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything by the sea. Baristas wanted: spell names wrong, with confidence.' }),
  B({ id: 'synergy-pool', face: 'N', name: 'Synergy House Pool', sign: 'SYNERGY HOUSE POOL', kind: 'office', x: 9, y: 14, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Call centre / harbour admin temps. Somebody is microwaving fish. In Hartlepool. Bold.' }),
  B({ id: 'crumbs-pool', face: 'N', name: 'Crumbs & Co. (Pool branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 17, y: 14, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Church Street branch. Queue at 8:05am, all asking for warm ones, all slightly windswept.' }),
  B({ id: 'middleton-grange', face: 'N', name: 'Middleton Grange-ish Centre', sign: 'MIDDLETON GRANGE-ISH', kind: 'cornershop', x: 34, y: 14, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#0e4d64', signFg: '#ffffff', blurb: 'Shops, a food court, and a man selling phone cases since 2009. Warm and dry when the sea fret rolls in.' }),
  B({ id: 'ladbroke-pool', face: 'N', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 43, y: 14, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Matchday accas, virtual greyhounds, and a cashier who will cut you off for your own good.' }),
  B({ id: 'puregrind-pool', face: 'N', name: 'PureGrind 24/7 (Pool)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 49, y: 14, w: 5, h: 5, door: 2, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'The squat rack is occupied. It is always occupied. Sea air is free cardio, though.' }),
  B({ id: 'fade-pool', face: 'N', name: 'Fade to Grey Barbers (Pool)', sign: 'FADE TO GREY', kind: 'barber', x: 55, y: 14, w: 4, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades and strong opinions about the match. New look: £12.' }),
  B({ id: 'second-chances-pool', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 60, y: 14, w: 3, h: 5, door: 1, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Fishing jumpers, model ships, and seventeen copies of the same novel.' }),

  // ---- Marina / Fish Quay (south-facing) ----
  B({ id: 'marina-arms', name: 'The Marina Arms', sign: 'THE MARINA ARMS', kind: 'pub', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Harbour-side local. Quiz Tuesdays, £3.20 pints, and a dog called Skipper who runs the place.' }),
  B({ id: 'harbour-lights', name: 'Harbour Lights', sign: 'HARBOUR LIGHTS', kind: 'pub', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#5a1c4d', roof: '#3d2b1f', signBg: '#2d0a26', signFg: '#ffd23f', blurb: 'Cocktails with a marina view, karaoke energy, and fairy lights in every weather.' }),
  B({ id: 'sail-loft-cafe', name: 'Sail Loft Café', sign: 'SAIL LOFT CAFÉ', kind: 'cafe', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#33506a', roof: '#4b4b52', signBg: '#22384c', signFg: '#f6e7c1', awning: '#33506a', blurb: 'Coffee, cake and a window seat for watching boats bob and seagulls scheme.' }),
  B({ id: 'fish-quay-chippy', name: 'Fish Quay Chippy', sign: 'FISH QUAY CHIPPY', kind: 'takeaway', venue: 'chippy', x: 34, y: 21, w: 7, h: 5, door: 3, facade: '#0e4d64', roof: '#55555c', signBg: '#0e4d64', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Cod, chips, scraps, mushy peas. Salt and vinegar is not a question. Rider HQ for the coast road.' }),
  B({ id: 'pfc-pool', name: 'PFC · Pool Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 42, y: 21, w: 6, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a bus fare. Gravy on everything, as is northern law.' }),
  B({ id: 'harbour-office', name: 'Harbour Office-ish', sign: 'HARBOUR OFFICE-ISH', kind: 'office', x: 49, y: 21, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#0e4d64', signFg: '#ffffff', blurb: 'Tide tables, boat paperwork, and a kettle that has seen things. Engineering works, obviously.' }),
  B({ id: 'monkey-museum', name: 'Monkey Legend Rooms', sign: 'MONKEY LEGEND ROOMS', kind: 'gallery', x: 57, y: 21, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#5d2a1a', signFg: '#ffffff', blurb: 'The legend, the mascot, the statue selfies. Hartlepool tells it best — and tells it with love.' }),

  // ---- Headland old town (north-facing) ----
  B({ id: 'st-hilda-ish', face: 'N', name: 'St Hilda-ish Church', sign: 'ST HILDA-ISH', kind: 'gallery', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Old town landmark above the sea. Quiet, stone-cool, and older than every joke told about this town.' }),
  B({ id: 'fishermans-arms', face: 'N', name: 'The Fisherman’s Arms-ish', sign: 'FISHERMAN’S ARMS-ISH', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Headland local. Real fire, tide talk, and a dog called Bosun asleep by the hearth.' }),
  B({ id: 'headland-cafe', face: 'N', name: 'Headland Corner Café', sign: 'HEADLAND CAFÉ', kind: 'cafe', x: 19, y: 30, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Tea, toasties and old-town gossip. The window seat watches the North Sea do its thing.' }),
  B({ id: 'marina-flat', face: 'N', name: 'Marina flat', sign: 'MARINA FLAT', kind: 'home', homeId: 'studio', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'Your own front door over the marina. Boats below, seagulls at eye level, key meter by the door.' }),
  B({ id: 'headland-house', face: 'N', name: 'Headland sea-view house', sign: 'HEADLAND HOUSE', kind: 'home', homeId: 'onebed', x: 42, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'Sea-view house on the Headland. Sunrise over the North Sea, wind included at no extra cost.' }),
  B({ id: 'terrace-head1', face: 'N', name: 'Headland Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 51, y: 30, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Old-town terrace. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-head2', face: 'N', name: 'Headland Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 57, y: 30, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Nets, buoys and a boat-shaped planter. The front garden is basically a harbour.' }),

  // ---- homes / depot (south-facing) ----
  B({ id: 'sam-sofa', name: "Sam's sofa · Church Street", sign: 'CHURCH STREET', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Sam's place. The sofa has a dent shaped like you and smells faintly of chips." }),
  B({ id: 'church-share', name: 'Church Street house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Four bedrooms, one bathroom, a rota nobody follows. The number 1 stops outside, eventually.' }),
  B({ id: 'spin-pool', name: 'Spin City Launderette (Pool)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Everyone washes everything they own in one go, monthly.' }),
  B({ id: 'kwik-church', name: 'Kwik Mart (Church Street)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the terraces. Milk, bread, emergency purple pop.' }),
  B({ id: 'bus-depot-pool', name: 'Coast Road Bus Depot', sign: 'BUS DEPOT', kind: 'tube', venue: 'busgarage', tube: 'bus-depot-pool', x: 34, y: 36, w: 8, h: 5, door: 4, facade: '#8b2222', roof: '#3c3f44', signBg: '#0e4d64', signFg: '#ffffff', blurb: 'Home of the number 1 down the coast. Drivers wanted. Must tolerate “does this go to Seaton?” on a bus that says SEATON.' }),
  B({ id: 'terrace-pool1', name: 'Church Street Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 43, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Terrace house. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-pool2', name: 'Church Street Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 49, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front garden. It has been there since the tall ships. It lives there now.' }),
  B({ id: 'college-pool', name: 'Hartlepool College-ish', sign: 'COLLEGE-ISH', kind: 'uni', x: 55, y: 36, w: 7, h: 5, door: 3, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#e63946', signFg: '#ffffff', blurb: 'Courses, societies and a jobs board full of flyering. Plug sockets are a blood sport.' }),

  // ---- Seaton Carew-ish coast (north-facing) ----
  B({ id: 'seaton-arcade', face: 'N', name: 'Seaton Amusements-ish', sign: 'SEATON AMUSEMENTS-ISH', kind: 'decor', venue: 'arcade', x: 2, y: 50, w: 7, h: 5, door: 3, facade: '#e05fa8', roof: '#4b4b52', signBg: '#55156f', signFg: '#ffd23f', awning: '#e05fa8', blurb: 'Penny falls, grabbers, air hockey and the smell of candyfloss. Seaside law applies.' }),
  B({ id: 'lemon-top-cafe', face: 'N', name: 'Lemon Top Café', sign: 'LEMON TOP CAFÉ', kind: 'cafe', x: 10, y: 50, w: 6, h: 5, door: 3, facade: '#f2b705', roof: '#4b4b52', signBg: '#fff7d6', signFg: '#7a4d00', awning: '#f2b705', blurb: 'Ice cream with a lemon top, obviously. A Teesside-coast institution in a cone.' }),
  B({ id: 'seaton-chippy', face: 'N', name: 'Seaton Seafront Chippy', sign: 'SEAFRONT CHIPPY', kind: 'takeaway', venue: 'chippy', x: 17, y: 50, w: 6, h: 5, door: 3, facade: '#0e4d64', roof: '#55555c', signBg: '#0e4d64', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Fish and chips on the prom, guarded from seagulls with your whole body.' }),
  B({ id: 'seaton-arms', face: 'N', name: 'The Seaton Arms-ish', sign: 'SEATON ARMS-ISH', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Seafront local. Sunday roasts, quiz Tuesdays, and a dog called Pebble in the beer garden.' }),
  B({ id: 'spin-seaton', face: 'N', name: 'Spin City Launderette (Seaton-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Beach towels make the pilgrimage.' }),
  B({ id: 'terrace-seaton1', face: 'N', name: 'Seaton Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and sand in every hallway since forever.' }),
  B({ id: 'terrace-seaton2', face: 'N', name: 'Seaton Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Buckets, spades and a windbreak by the door. Ready for the one hot day.' }),
  B({ id: 'kwik-seaton', face: 'N', name: 'Kwik Mart (Seaton-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the seafront. Milk, bread, emergency sun cream.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('church-street', 'plaza', 'Church Street', 26.5, 19.6, '⛪', 'Town-centre heart: shops, buskers, and everyone you know within four minutes.'),
  spot('marina', 'plaza', 'Hartlepool Marina', 46.5, 19.6, '⛵', 'Boats bobbing, harbour lights, and seagulls running the whole operation.'),
  spot('fish-quay', 'landmark', 'The Fish Quay', 37.5, 26.4, '🐟', 'Working quay energy: crates, ropes, gulls, and chips never far away.'),
  spot('monkey-statue', 'landmark', 'Monkey Statue (selfie spot)', 54.5, 26.4, '🐒', 'The famous statue. Locals photograph visitors here with enormous pride. Mascot energy, zero malice.'),
  spot('headland', 'landmark', 'The Headland', 14.5, 35.4, '🌊', 'Old town streets above the North Sea. Wind strong enough to style your hair for free.'),
  spot('heugh-lighthouse', 'landmark', 'Heugh Lighthouse-ish (view)', 58.5, 4.5, '🗼', 'The little lighthouse-ish on the pier. Best sunrise view in town, allegedly. It definitely looms.'),
  spot('busstop', 'busstop', 'Number 1 Bus Stop (Church Street)', 32.5, 35.4, '🚌', 'Route 1: Church Street, Marina, Seaton Carew-ish, down the coast. Every 20 minutes, allegedly.'),
  spot('pond', 'pond', 'Marina Basin Ducks', 11.5, 44.6, '🦆', 'Marina ducks and one swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Seaton Prom Bandstand', 51.5, 46.8, '🎺', 'Prom bandstand. Brass in summer, five-a-side the rest of the year, jumpers for goalposts.'),
  spot('seaton-beach', 'landmark', 'Seaton Carew-ish Beach', 26.5, 58.6, '🏖️', 'Big sky, bigger beach, lemon tops within sprinting distance. Paddle at your own risk — it is the North Sea.'),
  spot('ward-jackson', 'landmark', 'Ward Jackson-ish Park', 10.5, 58.6, '🌳', 'Green calm: paths, benches, and one very confident squirrel.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-station-pool', name: 'Station Forecourt Panel', x: 35, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~9,000 commuters / week', blurb: 'Everyone arriving stares at it while the doors think about opening.' },
  { id: 'bb-church', name: 'Church Street 48-Sheet', x: 19.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~12,000 shoppers / week', blurb: 'Freestanding by the square. Seagull-proof, unlike your chips.' },
  { id: 'bb-marina', name: 'Marina Gable', x: 44, y: 4.1, w: 5, h: 1.9, price: 25, footfall: '~10,000 boat-watchers / week', blurb: 'Above the harbour. Peak dwell time: sunny Saturday, 11am–4pm.' },
  { id: 'bb-grange', name: 'Middleton Grange-ish Panel', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~11,000 shoppers / week', blurb: 'On the shuffle route. They cannot avoid it. They have tried.' },
  { id: 'bb-headland', name: 'Headland Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~7,000 dog walkers / week', blurb: 'Old-town route. Wind-proof, unlike everyone walking past it.' },
  { id: 'bb-prom', name: 'Seaton Prom Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~8,000 prom walkers / week', blurb: 'At the prom gate. Lemon-top traffic alone justifies it.' },
  { id: 'bb-seaton', name: 'Seaton Seafront Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~9,000 beach-goers / week', blurb: 'Over the arcades. Candyfloss traffic is real traffic.' },
];

export const stations: Station[] = [
  { id: 'hartlepool-station', name: 'Hartlepool Station', line: 'Coast line', color: '#0e4d64' },
  { id: 'marina', name: 'Hartlepool Marina', line: 'Number 1 bus', color: '#2f8f4e' },
  { id: 'bus-depot-pool', name: 'Coast Road Bus Depot', line: 'Number 1', color: '#14532d' },
  { id: 'seaton-beach', name: 'Seaton Carew-ish', line: 'Number 1 bus', color: '#f2b705' },
];
export const POOL_FARE = 1.5;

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
  fill(0, 0, W - 1, 2, T.Water); // North Sea
  fill(0, 3, W - 1, 4, T.Plaza); // headland promenade
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road); // Church Street
  fill(0, 13, W - 1, 13, T.Pave);
  fill(0, 19, W - 1, 20, T.Plaza); // Church St square / marina walk
  fill(24, 14, 28, 25, T.Plaza);
  fill(24, 14, 25, 17, T.Grass);
  fill(27, 14, 28, 17, T.Grass);
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road); // marina / headland road
  fill(0, 29, W - 1, 29, T.Pave);
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // Church Street → Marina → Seaton spine (no through traffic)
  fill(29, 4, 29, 41, T.Pave);
  fill(32, 4, 32, 41, T.Pave);
  fill(30, 4, 31, 41, T.Road);
  fill(29, 11, 32, 12, T.Road);
  fill(29, 27, 32, 28, T.Road);
  // Prom / park: hedge with gates, paths, marina basin, bandstand, harbour water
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
  // Seaton Carew-ish (rows 48–59)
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
export const SPAWN = doorFront(buildings.find((b) => b.id === 'hartlepool-station')!);
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace')).map((b) => ({ name: b.name.replace("Sam's sofa · ", ''), ...doorFront(b) })),
  { name: 'Marina bench', x: 46.5, y: 20.4 },
  { name: 'The library steps', ...doorFront(buildingById('central-library-pool')) },
  { name: 'Seaton prom bench', x: 26.5, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 26, y: 20 }, { x: 46, y: 19.6 }, { x: 20, y: 44 }, { x: 26.5, y: 58.4 },
];

// ------------------------------------------------------------------ homes (cheapest coast yet)
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Sam's sofa", building: 'sam-sofa', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Sam', pitch: 'Free, if you count your dignity as free. Sam pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Room, Church Street house share', building: 'church-share', rent: 85, councilTax: 13, sleepEnergy: 100, sleepMood: 0, landlord: 'Josh (Fleecems Pool)', pitch: 'House share off Church Street. Bills not included. Prepayment meter. Window faces a wall.', dampRate: 9 },
  studio: { id: 'studio', name: 'Marina flat', building: 'marina-flat', rent: 115, councilTax: 17, sleepEnergy: 100, sleepMood: 8, landlord: 'MarinaLets-ish', pitch: 'Your own front door over the marina! Boats below, gulls at eye level, key meter by the door.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Headland sea-view house', building: 'headland-house', rent: 155, councilTax: 22, sleepEnergy: 100, sleepMood: 20, landlord: 'Mrs Headland', pitch: 'Sea-view house on the Headland. Sunrise over the North Sea, wind included.', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (Pool)', building: 'pret-pool', pay: 40, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for shoppers dodging the sea fret. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Chippy Rider', titles: ['Chippy Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Vinegar Logistics'], employer: 'Fish Quay Chippy', building: 'fish-quay-chippy', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle fish and chips to doors around Hartlepool. Paid per drop, plus tips if it’s still hot through the sea fret.' },
  temp: { id: 'temp', title: 'Harbour Admin Temp', titles: ['Admin Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy Pool'], employer: 'Synergy House Pool', building: 'synergy-pool', pay: 50, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Bus Driver', titles: ['Bus Driver', 'Senior Driver', 'Route Specialist', 'Depot Supervisor', 'Controller of the 1'], employer: 'Coast Road Bus Depot', building: 'bus-depot-pool', pay: 65, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the number 1 down the coast. Stop at the stops. Answer “does this go to Seaton?” with saintly patience.' },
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
  P('Auntie Pearl', '#e05fa8', 'Church Street’s unofficial mayor. Knows everyone, feeds everyone, owns three coats for three kinds of sea fret.',
    ['Marina looking gorgeous today, loves. Boats bobbing, gulls behaving (briefly) ☀️', 'New to Hartlepool? Fish and chips first, lemon top after, questions later.', 'Headland sunrise this morning. Worth the wind. Nearly.'],
    ['That’s the spirit, love xx', 'Kettle’s on if you need it.', 'Hartlepool looks after its own.'],
    ['You look new, love. Or windswept. Both fixable here.', 'I’m Pearl. I know every bus, boat and chippy worth knowing.'],
    ['Welcome to Hartlepool, love! Station, Church Street, fish and chips at the quay — that’s day one sorted.', 'Marina at lunch if the fret behaves. Guard your chips from gulls.']),
  P('Harbour Harry', '#0e4d64', 'Marina regular, tide-table oracle. Complains about the weather like it owes him money.',
    ['Sea fret again. Can’t see the boats. Can hear the gulls laughing.', 'Engineering works on the coast line AGAIN. I’ve written to everyone. EVERYONE.', 'Chips at the quay, gull took one. ONE. We have an understanding now.'],
    ['Sea fret, that is.', 'Seen worse. We don’t talk about it.', 'Cheers drive.'],
    ['Mind the gulls, they’ve got form.', 'Tide’s in, wind’s up, chips are hot. Perfect day, really.'],
    ['Marina Saturday? Pearl’s bringing cake, gulls are bringing attitude.', 'Fret’s lifting by lunch. Allegedly. Bring a coat anyway.']),
  P('Seagull Sue', '#7fa3b8', 'Runs the marina café queue and a one-woman gull-watch. The gulls respect her. Mostly.',
    ['Gull update: Kevin is back. Kevin has a chip. Kevin is winning.', 'Lemon top weather at Seaton. This is not a drill. 🍋', 'Prom walk done. Wind 1, hair 0.'],
    ['Guard your chips, love.', 'That’s the coast, that is.', 'Cheers, love.'],
    ['Sue. I name the gulls so I can shout at them personally.', 'You want café recommendations or gull defence tactics? I do both.'],
    ['Seaton Sunday? Lemon tops, arcade, prom. Bring coins for the penny falls.', 'Kevin the gull has a new spot by the chippy. Stay vigilant.']),
  P('Codfather Carl', '#14532d', 'Fish Quay chippy counter legend. Judges your salt and vinegar, then nods. The nod is everything.',
    ['Cod, chips, scraps, mushy peas. That’s the order. I don’t make the rules. (I make the rules.)', 'Salt AND vinegar. Always both. This is the post.', 'Friday queue out the door. Hartlepool knows.'],
    ['Salt and vinegar on that?', 'Scraps? Obviously scraps.', 'Respect the mushy peas.'],
    ['You smell that? That’s the good stuff, love. That’s home.', 'First Fish Quay chips? On the house of my heart. Not the till. The till is strict.'],
    ['Fresh cod Friday. Extra scraps if you’re quick. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Marina Mae', '#2d6cdf', 'Boat owner, harbour lights regular, karaoke royalty. Sings sea shanties and power ballads with equal commitment.',
    ['Harbour Lights Friday: karaoke, fairy lights, Skipper the dog in a bow tie. Perfection.', 'Boat’s polished, tide’s right, gulls are jealous.', 'Sunset over the marina. Hartlepool really said “main character”.'],
    ['Darling. Obviously.', 'That’s the marina, that is.', 'Cheers, love.'],
    ['Welcome to the marina, darling. Everyone’s welcome, everyone sings.', 'Karaoke list is open. Choose your fighter.'],
    ['Quiz Tuesday at the Marina Arms. You’re on my team. No appeals.', 'Marina walk Sunday? Slow pace, good gossip, ducks.']),
  P('Headland Hazel', '#a9785a', 'Old-town born and bred. Local history oracle; tells the monkey legend better than anyone, with love.',
    ['Headland sunrise, St Hilda-ish in the mist. Older than every joke, prouder than all of them.', 'Monkey statue selfies today: fourteen visitors, all delighted. As it should be.', 'Wind on the Headland could style hair for the whole town.'],
    ['Headland born, love.', 'We tell our own stories here.', 'Cheers, love.'],
    ['Hazel. Headland. I’ll tell you the legend properly — it’s a good one.', 'Old town first, then chips. That’s the order.'],
    ['Headland walk Saturday? History, sea air, then the Fisherman’s Arms.', 'Statue selfie Sunday. I’ll take the photo. I know the angle.']),
  P('Driver Dave', '#2f8f4e', 'Drives the number 1 down the coast. Has seen everything twice. Cheers drive is his love language.',
    ['Number 1 on time today. Frame this post.', '“Does this go to Seaton?” — the bus says SEATON, love. SEATON.', 'Pensioner gave me a mint at Church Street. Day made.'],
    ['Cheers drive. (It’s me. I’m drive.)', 'Tap in, angels.', 'Mind the doors, loves.'],
    ['Bus to Seaton, love? Hop on, mind the fret.', 'I’ve driven this coast road 12 years. I know where everyone lives.'],
    ['Shift swap Saturday? Matchday traffic is a war zone.', 'You’re a regular now. I’d wait if I saw you running. Don’t tell.']),
  P('Josh (Fleecems Pool)', '#7a1fa2', 'Lettings agent. “Sea view” means you can see the sea if you lean. All the Joshes know each other.',
    ['JUST LISTED: Marina flat. Sea view (lean). Viewing slots going fast!!', 'Landlords: coastal demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “sea air”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Sea air. That’s what we call it.'],
    ['Looking for a flat? I have flats. I have so many flats.', 'Marina living, mate. Boats below, gulls at eye level. I’ll get you in.'],
    ['That Church Street share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Nurse Nel', '#0e7c86', 'Nights at the hospital, mornings on the prom. Powered by tea and spite (affectionate).',
    ['Night shift done. Prom, bench, tea, sea. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Fish and chips after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Prom walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('College Chloe', '#3d5a80', 'College-ish student. Rich for 48 hours a term. The number 1 knows her by name.',
    ['LOAN DAY. Chips, new trainers, and I am briefly a functioning adult.', 'Number 1 was two buses at once today. Both full. Both mine, emotionally.', 'Quiz team needs one more. Must know capital cities and 00s bangers.'],
    ['Loan day, mate. Loan day.', 'That’s going in the group chat.', 'We move. Eventually.'],
    ['You college too? The number 1 solidarity is real.', 'Loan dropped. I am rich until Thursday. Choose your fighter.'],
    ['Quiz Tuesday at the Marina Arms. You’re on the team. No appeals.', 'Seaton Saturday? Arcade, lemon tops, prom. Bring coins.']),
  P('Arcade Alfie', '#e05fa8', 'Seaton amusements legend. Penny-falls strategist, grabber whisperer, keeper of the 2p hoard.',
    ['Penny falls jackpot today. The machine fears me now.', 'Grabber update: plush monkey acquired. He lives at the arcade now. Mascot duties.', 'Seaton prom in the sun for four minutes. We take what we’re given.'],
    ['2p at a time, love.', 'That’s Seaton, that is.', 'Cheers, love.'],
    ['Alfie. Arcade. I’ll teach you the penny-falls lean.', 'Grabber or air hockey? Choose your fighter.'],
    ['Arcade Saturday? I’ve saved you the good machine.', 'Lemon tops after. My shout if the grabber behaves.']),
  P('Salty Sam', '#b5654a', 'Your Church Street sofa landlord. Ex-fisherman-ish, runs the house group chat like a benevolent dictator.',
    ['Sofa tenant pays rent in washing up and emotional support. Fair trade.', 'Sea fret solidarity: can’t see the marina, can hear the gulls.', 'House meeting tonight. Bins, bathroom rota, and who ate my labelled cheese.'],
    ['Sofa’s free, mate. Always.', 'Bins are Tuesday. Probably.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Church Street rules: label your cheese, respect the rota, fear the gulls.'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled cheese.', 'Fish Quay run Friday? Carl knows our order.']),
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

export const HARTLEPOOL: CityDef = {
  id: 'hartlepool',
  name: 'Hartlepool',
  shortName: 'Hartlepool',
  tagline: 'Marina, monkey legend, sea air. £3.20 pints.',
  size: { w: W, h: H },
  travelFare: POOL_FARE,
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
  economy: { pint: 3.2, fare: POOL_FARE, currencyLabel: 'bus pass', rentScale: 0.5 },
  strings: {
    moveIn: 'Move to Hartlepool',
    bank: 'Pool Bank-ish',
    busRoute: '1',
    busBlind: '1 SEATON',
    feedPlaceholders: ['What’s happening in Hartlepool?', 'Sea fret verdicts only…', 'Guard your chips…', 'Tell the gulls how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'THE MARINA', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'SEATON PROM', sub: 'Bandstand · beach · lemon tops' },
    ],
    ducksGoal: 'Feed the marina ducks (peas, not bread)',
  },
  channel: 'uklife:hartlepool',
  backdrop: {
    river: { y0: 0, y1: 3, label: 'THE NORTH SEA' },
    labels: [
      { x: 14, y: 10.75, text: 'CHURCH STREET' },
      { x: 48, y: 10.75, text: 'MIDDLETON GRANGE-ISH' },
      { x: 26.5, y: 18.6, text: 'CHURCH STREET' },
      { x: 46.5, y: 18.6, text: 'THE MARINA' },
      { x: 37.5, y: 26.75, text: 'FISH QUAY' },
      { x: 14, y: 35.7, text: 'THE HEADLAND' },
      { x: 46, y: 35.7, text: 'COAST ROAD' },
      { x: 44, y: 44.2, text: 'THE PROM' },
      { x: 14, y: 49.7, text: 'SEATON CAREW-ISH' },
      { x: 46, y: 58.7, text: 'SEATON BEACH', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'FISH QUAY CHIPPY', sub: 'Cod · chips · scraps, obviously', bg: ['#0e4d64', '#083242'], fg: '#ffd23f' },
    { head: 'RIDE THE NUMBER 1', sub: 'Down the coast · every 20 mins* (*allegedly)', bg: ['#2f8f4e', '#1f6b39'], fg: '#ffffff' },
    { head: 'FLEECEMS POOL', sub: 'Sea view (lean) · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'SEATON AMUSEMENTS-ISH', sub: 'Penny falls · grabbers · candyfloss', bg: ['#55156f', '#3a0f4d'], fg: '#ffd23f' },
    { head: 'LEMON TOP CAFÉ', sub: 'Ice cream, lemon top, obviously', bg: ['#f2b705', '#c99300'], fg: '#111111' },
    { head: 'HARTLEPOOL COUNCIL-ISH', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'MONKEY LEGEND ROOMS', sub: 'Statue selfies · told with love', bg: ['#5d2a1a', '#40200f'], fg: '#ffffff' },
  ],
  guide: { bakery: 'crumbs-pool', jobcentre: 'jobcentre-pool', pub: 'marina-arms', bakeryName: 'Crumbs & Co.', pubName: 'The Marina Arms' },
  busStops: [
    { id: 'hartlepool-station', name: 'Hartlepool Station', note: 'Coast line, engineering works' },
    { id: 'church-street', name: 'Church Street', note: 'Town centre heart' },
    { id: 'marina', name: 'Hartlepool Marina', note: 'Boats, gulls, harbour lights' },
    { id: 'fish-quay-chippy', name: 'Fish Quay', note: 'Cod, chips, scraps' },
    { id: 'headland', name: 'The Headland', note: 'Old town, sea wind' },
    { id: 'bus-depot-pool', name: 'Coast Road Bus Depot', note: 'End of the line. Cheers drive.' },
    { id: 'seaton-beach', name: 'Seaton Carew-ish Beach', note: 'Arcades and lemon tops' },
    { id: 'seaton-arcade', name: 'Seaton Amusements-ish', note: 'Penny falls HQ' },
  ],
  stories: [
    { id: 'sea-fret', emoji: '🌫️', title: 'Sea Fret Week', blurb: 'The fret has rolled in off the North Sea. You cannot see the marina. You can hear the gulls. Getting out and about pays extra for bravery.', bonusCat: 'life', bonus: 3 },
    { id: 'monkey-festival', emoji: '🐒', title: 'Monkey Mascot Week', blurb: 'The mascot is everywhere: statue selfies, plush monkeys in the arcade, Hazel telling the legend properly. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
    { id: 'tall-ships-ish', emoji: '⛵', title: 'Tall Ships-ish Week', blurb: 'Big sails in the marina, crowds on the quay, Pearl in her element. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
    { id: 'chippy-champs', emoji: '🐟', title: 'Chippy Championships', blurb: 'Fish Quay vs Seafront: cod, scraps and mushy peas judged at dawn. Earning pays extra (spend it on chips).', bonusCat: 'earn', bonus: 3 },
    { id: 'engineering-works', emoji: '🚧', title: 'Engineering Works Week', blurb: 'The coast line is buses, the buses are late, Dave is doing his best. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
    { id: 'gull-season', emoji: '🕊️', title: 'Seagull Season', blurb: 'Kevin and the gang are bold this week. Guard your chips, hold your lemon top with both hands. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
  ],
  rhythm: [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Josh is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: 'Tuesday at the Marina Arms. £50 prize.' },
    { dayIdx: 4, emoji: '🐟', label: 'Fish Friday', hint: 'Friday at the Fish Quay Chippy. Queue early, guard your chips.' },
    { dayIdx: 5, emoji: '⚽', label: 'Matchday & market', hint: 'Saturday crowds on Church Street. Choose your scarf carefully.' },
    { dayIdx: 6, emoji: '🍖', label: 'Sunday roast & prom', hint: 'Roast, then a prom walk at Seaton. Lemon top for pudding.' },
  ],
  divergence: {
    priceMods: { food: 0.8, drink: 0.85, essentials: 0.85, leisure: 0.8 },
    eventWeights: { pigeon: 2, heatwave: 1.5, fox: 0.4 },
    signature: { emoji: '🍋', label: 'Lemon tops & sea fret', blurb: 'The cheapest leisure on the coast: arcades, lemon tops, and gulls with a chip-based agenda.' },
    npcLines: ['Sea fret’s in. Lemon top weather anyway. Obviously.', 'Kevin the gull has a new spot by the chippy. Stay vigilant.', 'Penny falls jackpot at Seaton? Alfie is insufferable today.'],
    casinoName: 'the Seaton amusements floor',
  },
  actionFlavour: {
    pint: { cost: 3.2, note: '£3.20. In this economy. Hartlepool stays winning.', lines: ['£3.20 a pint. You mention it to everyone back home. Twice.', 'Crisp, cold, £3.20. The Marina Arms at golden hour is unbeatable.', 'You do the maths on London prices and laugh out loud.'] },
    justone: { cost: 9.6, lines: ['“Just one” becomes three. At £3.20 each, your wallet barely notices. Your head will.', 'Three pints, one tide argument, zero regrets. Classic Hartlepool evening.'] },
    roast: { cost: 14.5, lines: ['Sunday roast, Yorkshire pudding the size of a hat. Correct side of the country for it.', 'Gravy boat refilled without asking. This is civilisation.'] },
    oystertop: { label: '🚌 Bus pass top-up £10', note: 'For the number 1 down the coast.', lines: ['Bus pass topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: '🚏 Wait for the number 1', lines: ['The number 1 arrives in 4 minutes. Dave waves. Cheers drive.', 'Two number 1s arrive at once. Coast buses travel in packs for safety.', 'It says SEATON on the front. Someone still asks if it goes to Seaton.'] },
    escalator: { label: '🧍 Stand on the left at the station', lines: ['Station steps. You stand on the left like a person with standards.', 'Someone runs for the coast train. You let them. Growth.'] },
    clive: { label: '🐶 Stroke the pub dog', lines: ['The pub dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole pub nods. You belong here now.'] },
    fire: { lines: ['Real fire, real warmth. The sea fret cannot hurt you here.', 'You thaw out by the fire while wind hammers the Headland.'] },
    round: { lines: ['You buy a round. At Hartlepool prices, you feel like a monarch.', 'Harry and Hazel both declare you “sound”. Coast peace, briefly.'] },
    pensioner: { note: 'She tells you about the tides, the fret, and her grandson (single).' },
    busk: { label: '🎺 Busk at the Seaton bandstand', lines: ['You play on the prom. A dog walker tips you £2 and requests something with brass.', 'Kids on the prom applaud. Someone films it. Hartlepool famous, briefly.'] },
    fountain: { note: 'Church Street. Best seat in town.', lines: ['Kids are running about. A seagull is supervising.', 'You watched the world and did absolutely nothing. Elite behaviour.'] },
    'plaza-photo': { note: 'Marina, boats, you. Gull optional (it is not optional).', lines: ['Posted. Three likes already. One is Auntie Pearl. One is a bot. One might be real.'] },
    'busk-plaza': { label: '🎸 Busk on Church Street', lines: ['You did three songs and a request you pretended to know. The gulls kept time.'] },
    'landmark-photo': { lines: ['Posted. The comments are already asking about the monkey statue.'] },
    'landmark-sit': { lines: ['You sat. You watched. The North Sea did its thing. You feel 4% more human.'] },
    ducks: { label: 'Feed the marina ducks (peas, not bread)', note: 'The sign is very clear about bread. So is the swan.' },
    bench: { lines: ['A gull stole a whole chip by the marina. Best thing you’ve seen all week.', 'You watched a boat come in for 20 minutes. Riveting.'] },
    trolley: { label: 'Fish the trolley out of the marina', lines: ['You got the trolley out of the marina. A duck was living in it. You put the duck back.'] },
    browse: { lines: ['Old photographs of the quay. You nodded like you understood. You nearly did.', 'One exhibit made you feel something. You are not telling anyone.'] },
    'football@fade-pool': { lines: ['“Don’t talk to me about the match.” He talked to you about the match for 15 minutes.'] },
  },
  interiorFlavour: {
    'marina-arms': pubInterior('The Marina Arms', 'Pearl', 'Landlady', 'female', 'Runs the Marina Arms and half of Church Street, socially. Quiz Tuesday is her Super Bowl.', 'PINTS £3.20 · QUIZ TUE', 'Skipper'),
    'harbour-lights': pubInterior('Harbour Lights', 'Mae', 'Host', 'female', 'Karaoke royalty and the marina’s unofficial mayor.', 'KARAOKE · QUIZ · LIGHTS', 'Harbour'),
    'fishermans-arms': pubInterior('The Fisherman’s Arms-ish', 'Hazel', 'Landlady', 'female', 'Headland local, real fire, tide talk. Bosun sleeps by the hearth.', 'TIDES · QUIZ TUE', 'Bosun'),
    'seaton-arms': pubInterior('The Seaton Arms-ish', 'Ruth', 'Landlady', 'female', 'Seafront local, Sunday roasts, and Pebble the dog in the beer garden.', 'ROASTS · QUIZ TUE', 'Pebble'),
    'hartlepool-station': { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [8.5, 3.5], face: 'down', bio: 'Knows every engineering work before the board does.' }] },
    'bus-depot-pool': { staff: [{ name: 'Dave', role: 'Depot lead', gender: 'male', at: [3.5, 2.55], face: 'down', bio: 'Drives the number 1 down the coast. Cheers drive is his love language.' }] },
    'fleecems-pool': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [6.5, 2.55], face: 'down', bio: 'Sea view (lean) is a term of art.' }] },
    'town-hall-pool': { title: 'Town Hall-ish (Church Street)', staff: [{ name: 'Reception', role: 'Council front desk', gender: 'female', at: [7, 2.55], face: 'down', bio: 'Bins, badges and being very patient.' }] },
    'central-library-pool': { staff: [{ name: 'Mrs Okafor', role: 'Librarian', gender: 'female', at: [7.5, 2.55], face: 'down', bio: 'Guardian of the plug sockets and the local history shelves.' }] },
    'middleton-grange': { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [9.5, 4.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    'museum-pool': { title: 'Museum of Hartlepool-ish', staff: [{ name: 'Hazel', role: 'Museum guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Tells the legend properly, with love.' }] },
    'monkey-museum': { title: 'Monkey Legend Rooms', staff: [{ name: 'Hazel', role: 'Legend keeper', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Statue selfies, mascot history, zero malice.' }] },
    'st-hilda-ish': { title: 'St Hilda-ish Church', staff: [{ name: 'Verger', role: 'Church guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Quiet stone, sea light, eight centuries of weather.' }] },
    'college-pool': { title: 'Hartlepool College-ish', staff: [{ name: 'Dr. Adeyemi', role: 'Lecturer', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Register? Never met her.' }] },
  },
  npcs: {
    personas,
    gender: {
      'Auntie Pearl': 'female', 'Harbour Harry': 'male', 'Seagull Sue': 'female', 'Codfather Carl': 'male',
      'Marina Mae': 'female', 'Headland Hazel': 'female', 'Driver Dave': 'male', 'Josh (Fleecems Pool)': 'male',
      'Nurse Nel': 'female', 'College Chloe': 'female', 'Arcade Alfie': 'male', 'Salty Sam': 'male',
    },
    lines: [
      'Cheers drive.', 'Guard your chips.', 'Sea fret’s in.', 'Marina’s looking gorgeous today.',
      'Number 1’s delayed, mind.', 'Fish Friday?', 'Lemon top weather at Seaton.',
      '£3.20 a pint. Tell everyone.', 'Mind Kevin the gull.', 'Engineering works, obviously.',
    ],
    welcome: { from: 'Auntie Pearl', text: 'Welcome to Hartlepool, love! Start at the station, walk Church Street, get fish and chips at the Fish Quay, then a lemon top at Seaton. Guard your chips from gulls. Bring a coat. You’ll fit right in. — Pearl x' },
    complainer: 'Harbour Harry',
    complaints: [
      'Gull took my chip at the marina. AGAIN. Council doing nothing.',
      'Engineering works another weekend. I’ve written letters. Plural.',
      'Number 1 was two buses at once. Dave’s usually spot on, so something’s up.',
      'Someone put mayo on fish and chips in front of me. I need a minute.',
      'Sea fret so thick I waved at a lamppost. It waved back, I swear.',
    ],
    schedule: {
      'Auntie Pearl': [{ from: 9, to: 13, place: 'church-street' }, { from: 13, to: 17, place: 'crumbs-pool' }, { from: 17, to: 20, place: 'marina' }],
      'Harbour Harry': [{ from: 9, to: 12, place: 'marina' }, { from: 12, to: 17, place: 'marina-arms' }, { from: 17, to: 23, place: 'marina-arms' }],
      'Seagull Sue': [{ from: 9, to: 15, place: 'sail-loft-cafe' }, { from: 15, to: 18, place: 'marina' }, { from: 18, to: 22, place: 'harbour-lights' }],
      'Codfather Carl': [{ from: 11, to: 23, place: 'fish-quay-chippy' }],
      'Marina Mae': [{ from: 12, to: 17, place: 'marina' }, { from: 17, to: 23, place: 'harbour-lights' }],
      'Headland Hazel': [{ from: 10, to: 16, place: 'monkey-museum' }, { from: 16, to: 20, place: 'fishermans-arms' }],
      'Driver Dave': [{ from: 7, to: 15, place: 'bus-depot-pool' }, { from: 15, to: 17, place: 'busstop' }],
      'Josh (Fleecems Pool)': [{ from: 9, to: 17, place: 'fleecems-pool' }, { from: 17, to: 19, place: 'church-share' }],
      'Nurse Nel': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-pool' }, { from: 16, to: 18, place: 'seaton-beach' }],
      'College Chloe': [{ from: 10, to: 17, place: 'college-pool' }, { from: 17, to: 22, place: 'marina-arms' }],
      'Arcade Alfie': [{ from: 10, to: 18, place: 'seaton-arcade' }, { from: 18, to: 21, place: 'lemon-top-cafe' }],
      'Salty Sam': [{ from: 10, to: 16, place: 'fish-quay' }, { from: 16, to: 22, place: 'sam-sofa' }],
    },
    invitePlaces: ['marina-arms', 'crumbs-pool', 'sail-loft-cafe', 'fish-quay-chippy', 'seaton-arcade', 'lemon-top-cafe', 'seaton-arms'],
    about: {
      'Auntie Pearl': ['I know Hartlepool like the back of my hand, love. Church Street, marina, fish and chips — that’s the holy trinity.'],
      'Harbour Harry': ['Marina regular. Tide tables, sea fret, and Kevin the gull owes me a chip.'],
      'Seagull Sue': ['I name the gulls so I can shout at them personally. Kevin is winning.'],
      'Codfather Carl': ['Fish Quay counter. Salt and vinegar or go home. The nod is everything.'],
      'Marina Mae': ['Boat owner, karaoke royalty. Harbour Lights Friday, no appeals.'],
      'Headland Hazel': ['Headland born. I tell the legend properly — it’s ours, and it’s a good one.'],
      'Driver Dave': ['Number 1 down the coast, twelve years. I know every stop and most passengers’ life stories.'],
      'Josh (Fleecems Pool)': ['Fleecems Pool. Sea-view flats (lean), going fast.'],
      'Nurse Nel': ['Nights at the hospital, mornings on the prom. Tea is a clinical intervention.'],
      'College Chloe': ['College-ish student. Rich for 48 hours a term. The number 1 knows me by name.'],
      'Arcade Alfie': ['Seaton amusements. Penny falls, grabbers, and a plush monkey on mascot duty.'],
      'Salty Sam': ['Ex-fisherman-ish, sofa landlord. Sofa’s yours, cheese is labelled, bins are Tuesday.'],
    },
    favours: {
      'Auntie Pearl': { label: '🍲 Sunday dinner invite?', reply: '“Sunday dinner at mine, love. Yorkshire puddings the size of hats. Bring nothing.”', hunger: 60, social: 10, text: 'Pearl’s Sunday dinner. You need a lie-down and a bigger belt.' },
      'Harbour Harry': { label: '⛵ Marina tour?', reply: '“Marina, quay, Headland. Tide’s right at four. Bring a coat, mind Kevin.”', social: 10, text: 'Harry’s harbour tour. Tides, boats, and gull diplomacy.' },
      'Seagull Sue': { label: '🕊️ Gull defence lesson?', reply: '“Back to the wall, chips close, eye contact with Kevin. You’ll be fine.”', social: 8, text: 'Sue’s gull defence masterclass. Kevin respects you now. Slightly.' },
      'Codfather Carl': { label: '🐟 Chef’s secret?', reply: '“Secret’s the batter, love. And scraps. Always scraps. Here — staff fish and chips.”', hunger: 55, social: 8, text: 'Staff fish and chips, straight from Carl. The nod: elite.' },
      'Marina Mae': { label: '🎤 Karaoke duet?', reply: '“Harbour Lights, Friday. You’re doing the high part. No appeals, darling.”', social: 14, text: 'Karaoke duet at Harbour Lights. The marina applauds. Skipper approves.' },
      'Headland Hazel': { label: '🐒 Legend, properly?', reply: '“Headland walk, statue selfie, and I’ll tell it how it should be told. With love.”', social: 12, text: 'Hazel tells the legend properly. You get it now. It’s Hartlepool’s, and it’s proud.' },
      'Driver Dave': { label: '🚌 Bus secrets?', reply: '“First number 1’s empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Dave’s coast-road wisdom. Your commute just got civilised.' },
      'Josh (Fleecems Pool)': { label: '🏠 Any flats going?', reply: '“Marina flat, sea view (lean), viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three flats and a dream. The dream has sea air.' },
      'Nurse Nel': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Nel’s prescription: rest. You actually take it.' },
      'College Chloe': { label: '💷 Loan-day tour?', reply: '“Loan dropped. Chips, Marina Arms, then we pretend Thursday isn’t coming.”', hunger: 40, social: 10, text: 'Loan-day tour of Church Street. Rich until Thursday, both of you.' },
      'Arcade Alfie': { label: '🕹️ Penny-falls lesson?', reply: '“Seaton Saturday. I’ve saved you the good machine. 2p at a time, love.”', social: 10, text: 'Alfie’s penny-falls masterclass. The machine fears you now.' },
      'Salty Sam': { label: '🛋️ Sofa upgrade?', reply: '“Spare duvet’s yours, mate. And the good cushion. Don’t tell the house.”', energy: 15, social: 8, text: 'The good cushion. Sofa life, upgraded.' },
    },
    chatter: {
      'fish-quay-chippy': ['“Salt and vinegar?”', '“Scraps on that?”', '“Queue’s out the door, must be Friday.”'],
      'marina-arms': ['“Quiz team needs a fourth.”', '“£3.20. Still can’t believe it.”', '“Tide’s in, isn’t it.”'],
      'harbour-lights': ['“Karaoke list is open, darling.”', '“Skipper’s in a bow tie again.”'],
      'fishermans-arms': ['“Wind’s up on the Headland.”', '“Same again?”', '“Quiz Tuesday, don’t forget.”'],
      'seaton-arcade': ['“Penny falls jackpot, watch this.”', '“Grabber’s rigged. Allegedly.”'],
      'lemon-top-cafe': ['“Lemon top, obviously.”', '“Mind the gulls with that cone.”'],
      'college-pool': ['“Is that plug socket free?”', '“Deadline’s Thursday, right? RIGHT?”'],
      'hartlepool-station': ['“Engineering works again. Obviously.”', '“Mind the fret.”'],
      'bus-depot-pool': ['“Does this go to Seaton?”', '“Cheers drive.”'],
      'seaton-arms': ['“Roast on Sunday?”', '“Pebble is in the beer garden again.”'],
      'monkey-museum': ['“Statue selfie? Hazel knows the angle.”', '“Told with love, that story.”'],
    },
    ladderWorth: {
      'Auntie Pearl': 3000, 'Harbour Harry': 1000, 'Seagull Sue': 2200, 'Codfather Carl': 6400,
      'Marina Mae': 3700, 'Headland Hazel': 2600, 'Driver Dave': 2000, 'Josh (Fleecems Pool)': 8800,
      'Nurse Nel': 3200, 'College Chloe': 220, 'Arcade Alfie': 1700, 'Salty Sam': 720,
    },
    council: 'Hartlepool Council-ish',
    gossip: {
      chippy: ['“Fish Friday queue? Carl nodded at someone’s order. History was made.”'],
      arcade: ['“Penny falls jackpot at Seaton? Alfie is insufferable today.”'],
      photo: ['“Marina photo? Classic. Everyone’s got one. Yours is a good one though.”'],
      monkey: ['“Statue selfie? Hazel took the photo, didn’t she. She knows the angle.”'],
    },
    context: {
      rain: ['“Sea fret over Hartlepool again. Coat up, chin up.”'],
      sun: ['“Sun on the marina. Hartlepool in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Station coffee or Crumbs queue?”'],
      night: ['“Harbour Lights at night. Karaoke o’clock.”'],
      monday: ['“Rent day. Sam mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. Marina Arms — choose your team.”'],
      friday: ['“Fish Friday. Queue early, guard your chips.”'],
      weekend: ['“Seaton Saturday: arcade, lemon tops, prom.”'],
      strike: ['“Engineering works this week. Dave’s doing his best.”'],
      heatwave: ['“Heatwave in Hartlepool. Seaton beach is basically the Med now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Gulls on the roof at 5am. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front garden since the tall ships.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Guard your chips.', 'Sea fret’s in.', 'Marina day, isn’t it.',
      'That’s Hartlepool, that is.', 'Mind Kevin the gull.', 'Fish Friday?', 'See you at Seaton.',
    ],
    replyKeywords: [
      { re: /chip|fish|lemon/i, lines: ['“Fish Quay for chips, Seaton for a lemon top. Thank me later.”'] },
      { re: /monkey|legend|statue/i, lines: ['“Hazel tells it properly. Statue selfie after — she knows the angle.”'] },
      { re: /rain|fret|weather/i, lines: ['“Sea fret. Coat, layers, optimism.”'] },
      { re: /bus|train|engineering/i, lines: ['“Number 1 board says 4 minutes. The board is an optimist.”'] },
      { re: /arcade|seaton|beach/i, lines: ['“Seaton Saturday: penny falls, lemon tops, prom.”'] },
      { re: /rent|flat|landlord/i, lines: ['“Marina flats go fast. Josh will sort you. Read the sea-air clause.”'] },
      { re: /gull|seagull/i, lines: ['“Kevin. Back to the wall, chips close. Sue taught us all.”'] },
    ],
    dmKeywords: [
      { re: /chip|fish/i, lines: ['Fish Quay Chippy, Friday queue. Salt and vinegar, scraps. Thank me later.'] },
      { re: /arcade|seaton/i, lines: ['Seaton Saturday. Alfie’s saved the good machine. I’m in if you are.'] },
      { re: /monkey|statue/i, lines: ['Statue selfie Sunday. Hazel takes the photo. She knows the angle.'] },
      { re: /bus/i, lines: ['Church Street stop. Board says 4 minutes. Bring a coat and patience.'] },
    ],
  },
};
