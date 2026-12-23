// Sunderland — city #5, 64×60. A stylised slice inspired by the real
// layout: the River Wear and Wearmouth Bridge across the north with the
// Stadium of Light-ish beyond it (no crest, just a bowl), station and
// Fawcett Street, the Bridges-ish centre and market, Keel Square-ish, the
// Empire-ish theatre and uni, then south to the Roker/Seaburn-ish coast —
// pier, arcades, pink slices. Business names are parodies (a letter
// changed, a word added); real streets/landmarks keep their names. This is
// a fictional, virtual Sunderland for players — not affiliated with any
// real business or club here.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60;
const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- station / Fawcett Street row (south-facing) ----
  B({ id: 'city-hall-sun', name: 'City Hall-ish', sign: 'CITY HALL-ISH', kind: 'office', x: 2, y: 5, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#5d2a1a', signFg: '#f2e6d0', blurb: 'Civic pride by the Wear. Bins, badges, and a clock that has seen every matchday.' }),
  B({ id: 'central-library-sun', name: 'City Library-ish', sign: 'CITY LIBRARY-ISH', kind: 'decor', venue: 'library', x: 10, y: 5, w: 7, h: 5, door: 3, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Warm radiators, free Wi-Fi, and Wearside history shelves thick enough to stop sea fret.' }),
  B({ id: 'museum-sun', name: 'Museum & Winter Gardens-ish', sign: 'MUSEUM-ISH', kind: 'gallery', x: 18, y: 5, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#14532d', signFg: '#ffffff', blurb: 'Ships, glass, old photographs and a winter garden that is basically a holiday indoors.' }),
  B({ id: 'sunderland-station', name: 'Sunderland Station', sign: 'SUNDERLAND STATION', kind: 'tube', tube: 'sunderland-station', x: 34, y: 5, w: 8, h: 5, door: 4, facade: '#8c5a3c', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#c8102e', blurb: 'Trains and Metro-ish services under the town. Engineering works, obviously — the board says so before you ask.' }),
  B({ id: 'kwik-sun', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 43, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Meal deals, chargers, single onions, and emergency sun cream for the one hot day at Roker.' }),
  B({ id: 'fleecems-sun', name: 'Fleecems Lettings (Sun)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 49, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: '“Sea-view” flats (lean). Every agent is called Josh. This one too. He has a scarf for matchdays.' }),
  B({ id: 'jobcentre-sun', name: 'Jobcentre Minus (Sun)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 55, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. Some things are national.' }),

  // ---- Bridges-ish / Fawcett Street south (north-facing) ----
  B({ id: 'pret-sun', face: 'N', name: 'Prêt-à-Pricey (Sun)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 2, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything on Fawcett Street. Baristas wanted: spell names wrong, with confidence.' }),
  B({ id: 'synergy-sun', face: 'N', name: 'Synergy House Sun', sign: 'SYNERGY HOUSE SUN', kind: 'office', x: 9, y: 14, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Call centre / riverside admin temps. Somebody is microwaving a saveloy dip. Bold. Wearside bold.' }),
  B({ id: 'crumbs-sun', face: 'N', name: 'Crumbs & Co. (Sun branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 17, y: 14, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Fawcett Street branch. Queue at 8:05am, all asking for warm ones, all slightly windswept.' }),
  B({ id: 'bridges-ish', face: 'N', name: 'The Bridges-ish Centre', sign: 'THE BRIDGES-ISH', kind: 'cornershop', x: 34, y: 14, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Shops, a food court, and a man selling phone cases since 2009. Warm and dry when the sea fret rolls in off Roker.' }),
  B({ id: 'ladbroke-sun', face: 'N', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 43, y: 14, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Matchday accas, virtual greyhounds, and a cashier who will cut you off for your own good.' }),
  B({ id: 'puregrind-sun', face: 'N', name: 'PureGrind 24/7 (Sun)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 49, y: 14, w: 5, h: 5, door: 2, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'The squat rack is occupied. It is always occupied. Sea air at Roker is free cardio, though.' }),
  B({ id: 'fade-sun', face: 'N', name: 'Fade to Grey Barbers (Sun)', sign: 'FADE TO GREY', kind: 'barber', x: 55, y: 14, w: 4, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades and strong opinions about the match. New look: £12.' }),
  B({ id: 'second-chances-sun', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 60, y: 14, w: 3, h: 5, door: 1, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Old scarves, model ships, and seventeen copies of the same novel.' }),

  // ---- Keel Square-ish / Empire / market (south-facing) ----
  B({ id: 'keel-arms', name: 'The Keel Arms', sign: 'THE KEEL ARMS', kind: 'pub', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Keel Square-ish local. Quiz Tuesdays, £3.40 pints, and a dog called Keel who runs the place.' }),
  B({ id: 'empire-ish', name: 'Empire-ish Theatre', sign: 'EMPIRE-ISH THEATRE', kind: 'pub', venue: 'gig', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#5a1c4d', roof: '#3d2b1f', signBg: '#2d0a26', signFg: '#ffd23f', blurb: 'Panto, musicals and one-night-only legends. “He’s behind you!” is a way of life here.' }),
  B({ id: 'market-sun', name: 'Sunderland Market-ish', sign: 'MARKET-ISH', kind: 'decor', venue: 'market', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#33506a', roof: '#4b4b52', signBg: '#22384c', signFg: '#f6e7c1', awning: '#e05fa8', blurb: 'Stalls, bargains, stotties and a trader who has sold socks here since the dawn of time.' }),
  B({ id: 'wear-chippy', name: 'Wearmouth Chippy', sign: 'WEARMOUTH CHIPPY', kind: 'takeaway', venue: 'chippy', x: 34, y: 21, w: 7, h: 5, door: 3, facade: '#0e4d64', roof: '#55555c', signBg: '#0e4d64', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Cod, chips, scraps — and the saveloy dip, Wearside royalty. Rider HQ for the coast road.' }),
  B({ id: 'pfc-sun', name: 'PFC · Sun Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 42, y: 21, w: 6, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a bus fare. Gravy on everything, as is northern law.' }),
  B({ id: 'glasshouse-ish', name: 'Glasshouse-ish Centre', sign: 'GLASSHOUSE-ISH', kind: 'gallery', x: 49, y: 21, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#0e7c86', signFg: '#ffffff', blurb: 'Glassblowing demos by the Wear. Sunderland made glass for the world; the gift shop knows it.' }),
  B({ id: 'minster-ish', name: 'Minster-ish', sign: 'MINSTER-ISH', kind: 'gallery', x: 57, y: 21, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#28334a', signFg: '#ffffff', blurb: 'Quiet stone in the middle of town. Older than every opinion shouted outside it.' }),

  // ---- Sunniside-ish / homes (north-facing) ----
  B({ id: 'sunniside-cafe', face: 'N', name: 'Sunniside Corner Café', sign: 'SUNNISIDE CAFÉ', kind: 'cafe', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', awning: '#a9785a', blurb: 'Tea, toasties and old-town gossip. The window seat watches the Wear do its thing.' }),
  B({ id: 'vaults-arms', face: 'N', name: 'The Vaults-ish Arms', sign: 'VAULTS-ISH ARMS', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Matchday local. Real fire, strong opinions, and a dog called Bosun asleep by the hearth.' }),
  B({ id: 'market-cafe', face: 'N', name: 'Market Café-ish', sign: 'MARKET CAFÉ-ISH', kind: 'cafe', x: 19, y: 30, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Full English, strong tea, traders’ gossip. Cash only energy, card accepted.' }),
  B({ id: 'roker-flat', face: 'N', name: 'Roker-ish flat', sign: 'ROKER-ISH FLAT', kind: 'home', homeId: 'studio', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'Your own front door near the coast. Sea air below, seagulls at eye level, key meter by the door.' }),
  B({ id: 'seaburn-house', face: 'N', name: 'Seaburn-ish sea-view house', sign: 'SEABURN-ISH HOUSE', kind: 'home', homeId: 'onebed', x: 42, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'Sea-view house towards Seaburn. Sunrise over the North Sea, wind included at no extra cost.' }),
  B({ id: 'terrace-sun1', face: 'N', name: 'Sunniside Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 51, y: 30, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Old-town terrace. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-sun2', face: 'N', name: 'Sunniside Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 57, y: 30, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A scarf in the window all year round. Commitment is not in doubt here.' }),

  // ---- homes / depot / uni (south-facing) ----
  B({ id: 'mick-sofa', name: "Mick's sofa · Chester Road-ish", sign: 'CHESTER ROAD-ISH', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Mick's place. The sofa has a dent shaped like you and smells faintly of saveloy dip." }),
  B({ id: 'chester-share', name: 'Chester Road-ish house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Four bedrooms, one bathroom, a rota nobody follows. The E1 stops outside, eventually.' }),
  B({ id: 'spin-sun', name: 'Spin City Launderette (Sun)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Everyone washes everything they own in one go, monthly.' }),
  B({ id: 'kwik-chester', name: 'Kwik Mart (Chester Road-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the terraces. Milk, bread, emergency purple pop.' }),
  B({ id: 'bus-depot-sun', name: 'Wearside Bus Depot', sign: 'BUS DEPOT', kind: 'tube', venue: 'busgarage', tube: 'bus-depot-sun', x: 34, y: 36, w: 8, h: 5, door: 4, facade: '#8b2222', roof: '#3c3f44', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Home of the E1 to the coast. Drivers wanted. Must tolerate “does this go to Roker?” on a bus that says ROKER.' }),
  B({ id: 'terrace-chester1', name: 'Chester Road-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 43, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Terrace house. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-chester2', name: 'Chester Road-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 49, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front garden. It has been there since the last promotion push. It lives there now.' }),
  B({ id: 'uni-sun', name: 'Wearside Uni-ish', sign: 'WEARSIDE UNI-ISH', kind: 'uni', x: 55, y: 36, w: 7, h: 5, door: 3, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#c8102e', signFg: '#ffffff', blurb: 'Courses, societies and a jobs board full of flyering. Plug sockets are a blood sport.' }),

  // ---- Roker / Seaburn-ish coast (north-facing) ----
  B({ id: 'roker-arcade', face: 'N', name: 'Roker Amusements-ish', sign: 'ROKER AMUSEMENTS-ISH', kind: 'decor', venue: 'arcade', x: 2, y: 50, w: 7, h: 5, door: 3, facade: '#e05fa8', roof: '#4b4b52', signBg: '#55156f', signFg: '#ffd23f', awning: '#e05fa8', blurb: 'Penny falls, grabbers, air hockey and the smell of candyfloss. Seaside law applies.' }),
  B({ id: 'seaburn-cafe', face: 'N', name: 'Pink Slice Café', sign: 'PINK SLICE CAFÉ', kind: 'cafe', x: 10, y: 50, w: 6, h: 5, door: 3, facade: '#f2a7c3', roof: '#4b4b52', signBg: '#fff0f6', signFg: '#8a2a4d', awning: '#f2a7c3', blurb: 'Pink slices, tea and a prom view. A Wearside-coast institution in cake form.' }),
  B({ id: 'roker-chippy', face: 'N', name: 'Roker Seafront Chippy', sign: 'SEAFRONT CHIPPY', kind: 'takeaway', venue: 'chippy', x: 17, y: 50, w: 6, h: 5, door: 3, facade: '#0e4d64', roof: '#55555c', signBg: '#0e4d64', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'Fish and chips on the prom, guarded from seagulls with your whole body. Saveloy dips too, obviously.' }),
  B({ id: 'seaburn-arms', face: 'N', name: 'The Seaburn-ish Arms', sign: 'SEABURN-ISH ARMS', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Seafront local. Sunday roasts, quiz Tuesdays, and a dog called Pebble in the beer garden.' }),
  B({ id: 'spin-roker', face: 'N', name: 'Spin City Launderette (Roker-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Beach towels make the pilgrimage.' }),
  B({ id: 'terrace-roker1', face: 'N', name: 'Roker Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and sand in every hallway since forever.' }),
  B({ id: 'terrace-roker2', face: 'N', name: 'Roker Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Buckets, spades and a windbreak by the door. Ready for the one hot day.' }),
  B({ id: 'kwik-roker', face: 'N', name: 'Kwik Mart (Roker-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the seafront. Milk, bread, emergency sun cream.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('keel-square', 'plaza', 'Keel Square-ish', 26.5, 19.6, '⚓', 'Town-centre heart: the Keel Line, buskers, and everyone you know within four minutes.'),
  spot('fawcett-street', 'plaza', 'Fawcett Street', 46.5, 19.6, '🛍️', 'Shops, station crowds, and seagulls running the whole operation.'),
  spot('wearmouth-bridge', 'landmark', 'Wearmouth Bridge (view)', 54.5, 4.5, '🌉', 'The great arch over the Wear. Best view in town, allegedly. It definitely looms.'),
  spot('stadium-view', 'landmark', 'Stadium of Light-ish (view)', 8.5, 4.5, '🏟️', 'The bowl across the river. No crest, no colours — just matchday gravity. You can feel it from here.'),
  spot('river-wear', 'landmark', 'River Wear Riverside', 37.5, 26.4, '🌊', 'Riverside walk energy: bridges, boats, gulls, and chips never far away.'),
  spot('roker-pier', 'landmark', 'Roker Pier-ish (view)', 58.5, 48.6, '🗼', 'The pier and its little lighthouse-ish at the end. Best sunrise view in town, allegedly.'),
  spot('busstop', 'busstop', 'E1 Bus Stop (Chester Road-ish)', 32.5, 35.4, '🚌', 'Route E1: town, uni, Roker, Seaburn-ish, down the coast. Every 20 minutes, allegedly.'),
  spot('pond', 'pond', 'Mowbray Park-ish Ducks', 11.5, 44.6, '🦆', 'Park ducks and one swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Roker Prom Bandstand', 51.5, 46.8, '🎺', 'Prom bandstand. Brass in summer, five-a-side the rest of the year, jumpers for goalposts.'),
  spot('roker-beach', 'landmark', 'Roker Beach-ish', 26.5, 58.6, '🏖️', 'Big sky, bigger beach, pink slices within sprinting distance. Paddle at your own risk — it is the North Sea.'),
  spot('mowbray-park', 'landmark', 'Mowbray Park-ish', 10.5, 58.6, '🌳', 'Green calm: paths, benches, and one very confident squirrel.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-station-sun', name: 'Station Forecourt Panel', x: 35, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~10,000 commuters / week', blurb: 'Everyone arriving stares at it while the doors think about opening.' },
  { id: 'bb-fawcett', name: 'Fawcett Street 48-Sheet', x: 19.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~13,000 shoppers / week', blurb: 'Freestanding by Keel Square-ish. Seagull-proof, unlike your chips.' },
  { id: 'bb-bridge', name: 'Wearmouth Bridge Panel', x: 44, y: 4.1, w: 5, h: 1.9, price: 25, footfall: '~11,000 bridge-crossers / week', blurb: 'Above the Wear. Peak dwell time: matchday, everyone walking one way.' },
  { id: 'bb-bridges', name: 'Bridges-ish Panel', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~12,000 shoppers / week', blurb: 'On the shuffle route. They cannot avoid it. They have tried.' },
  { id: 'bb-empire', name: 'Empire-ish Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~8,000 theatre-goers / week', blurb: 'Panto season alone justifies it. Oh yes it does.' },
  { id: 'bb-prom-sun', name: 'Roker Prom Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~9,000 prom walkers / week', blurb: 'At the prom gate. Pink-slice traffic alone justifies it.' },
  { id: 'bb-roker', name: 'Roker Seafront Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~10,000 beach-goers / week', blurb: 'Over the arcades. Candyfloss traffic is real traffic.' },
];

export const stations: Station[] = [
  { id: 'sunderland-station', name: 'Sunderland Station', line: 'Metro-ish / coast line', color: '#c8102e' },
  { id: 'keel-square', name: 'Keel Square-ish', line: 'E1 bus', color: '#2f8f4e' },
  { id: 'bus-depot-sun', name: 'Wearside Bus Depot', line: 'E1', color: '#14532d' },
  { id: 'roker-beach', name: 'Roker Beach-ish', line: 'E1 bus', color: '#f2a7c3' },
];
export const SUN_FARE = 1.6;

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
  fill(0, 0, W - 1, 2, T.Water); // River Wear
  fill(0, 3, W - 1, 4, T.Plaza); // riverside walk
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road); // Fawcett Street
  fill(0, 13, W - 1, 13, T.Pave);
  fill(0, 19, W - 1, 20, T.Plaza); // Keel Square-ish / Fawcett walk
  fill(24, 14, 28, 25, T.Plaza);
  fill(24, 14, 25, 17, T.Grass);
  fill(27, 14, 28, 17, T.Grass);
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road); // Empire / Sunniside road
  fill(0, 29, W - 1, 29, T.Pave);
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // Fawcett Street → Keel Square → coast spine (no through traffic)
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
  // Roker / Seaburn-ish coast (rows 48–59)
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
export const SPAWN = doorFront(buildings.find((b) => b.id === 'sunderland-station')!);
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace')).map((b) => ({ name: b.name.replace("Mick's sofa · ", ''), ...doorFront(b) })),
  { name: 'Keel Square bench', x: 46.5, y: 20.4 },
  { name: 'The library steps', ...doorFront(buildingById('central-library-sun')) },
  { name: 'Roker prom bench', x: 26.5, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 26, y: 20 }, { x: 46, y: 19.6 }, { x: 20, y: 44 }, { x: 26.5, y: 58.4 },
];

// ------------------------------------------------------------------ homes
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Mick's sofa", building: 'mick-sofa', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Mick', pitch: 'Free, if you count your dignity as free. Mick pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Room, Chester Road-ish house share', building: 'chester-share', rent: 92, councilTax: 14, sleepEnergy: 100, sleepMood: 0, landlord: 'Josh (Fleecems Sun)', pitch: 'House share off Chester Road-ish. Bills not included. Prepayment meter. Window faces a wall.', dampRate: 9 },
  studio: { id: 'studio', name: 'Roker-ish flat', building: 'roker-flat', rent: 125, councilTax: 18, sleepEnergy: 100, sleepMood: 8, landlord: 'RokerLets-ish', pitch: 'Your own front door near the coast! Sea air, gulls at eye level, key meter by the door.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Seaburn-ish sea-view house', building: 'seaburn-house', rent: 168, councilTax: 24, sleepEnergy: 100, sleepMood: 20, landlord: 'Mrs Seaburn', pitch: 'Sea-view house towards Seaburn. Sunrise over the North Sea, wind included.', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (Sun)', building: 'pret-sun', pay: 43, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for shoppers dodging the sea fret. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Chippy Rider', titles: ['Chippy Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Dip Logistics'], employer: 'Wearmouth Chippy', building: 'wear-chippy', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle fish, chips and saveloy dips to doors around Sunderland. Paid per drop, plus tips if it’s still hot through the sea fret.' },
  temp: { id: 'temp', title: 'Riverside Admin Temp', titles: ['Admin Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy Sun'], employer: 'Synergy House Sun', building: 'synergy-sun', pay: 54, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Bus Driver', titles: ['Bus Driver', 'Senior Driver', 'Route Specialist', 'Depot Supervisor', 'Controller of the E1'], employer: 'Wearside Bus Depot', building: 'bus-depot-sun', pay: 70, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the E1 down the coast. Stop at the stops. Answer “does this go to Roker?” with saintly patience.' },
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
  P('Auntie Jean', '#e05fa8', 'Keel Square-ish’s unofficial mayor. Knows everyone, feeds everyone, owns three coats for three kinds of sea fret.',
    ['Wear looking gorgeous today, loves. Bridge, boats, gulls behaving (briefly) ☀️', 'New to Sunderland? Saveloy dip first, pink slice after, questions later.', 'Roker sunrise this morning. Worth the wind. Nearly.'],
    ['That’s the spirit, love xx', 'Kettle’s on if you need it.', 'Wearside looks after its own.'],
    ['You look new, love. Or windswept. Both fixable here.', 'I’m Jean. I know every bus, bridge and chippy worth knowing.'],
    ['Welcome to Sunderland, love! Station, Fawcett Street, saveloy dip, then Roker — that’s day one sorted.', 'Keel Square at lunch if the fret behaves. Guard your chips from gulls.']),
  P('Wearmouth Walt', '#0e4d64', 'Riverside regular, tide-table oracle. Complains about the weather like it owes him money.',
    ['Sea fret again. Can’t see the bridge. Can hear the gulls laughing.', 'Engineering works AGAIN. I’ve written to everyone. EVERYONE.', 'Chips at Roker, gull took one. ONE. We have an understanding now.'],
    ['Sea fret, that is.', 'Seen worse. We don’t talk about it.', 'Cheers drive.'],
    ['Mind the gulls, they’ve got form.', 'Tide’s in, wind’s up, chips are hot. Perfect day, really.'],
    ['Riverside Saturday? Jean’s bringing cake, gulls are bringing attitude.', 'Fret’s lifting by lunch. Allegedly. Bring a coat anyway.']),
  P('Roker Rita', '#7fa3b8', 'Runs the prom café queue and a one-woman gull-watch. The gulls respect her. Mostly.',
    ['Gull update: Kevin is back. Kevin has a chip. Kevin is winning.', 'Pink slice weather at Seaburn. This is not a drill. 🍰', 'Prom walk done. Wind 1, hair 0.'],
    ['Guard your chips, love.', 'That’s the coast, that is.', 'Cheers, love.'],
    ['Rita. I name the gulls so I can shout at them personally.', 'You want café recommendations or gull defence tactics? I do both.'],
    ['Seaburn Sunday? Pink slices, arcade, prom. Bring coins for the penny falls.', 'Kevin the gull has a new spot by the chippy. Stay vigilant.']),
  P('Saveloy Steve', '#14532d', 'Wearmouth Chippy counter legend. Judges your dip technique, then nods. The nod is everything.',
    ['Saveloy, chips, stuffing, peas, dipped. That’s the order. I don’t make the rules. (I make the rules.)', 'Dip it properly. Half measures are for elsewhere.', 'Friday queue out the door. Wearside knows.'],
    ['Dipped, yeah?', 'Scraps on that? Obviously scraps.', 'Respect the mushy peas.'],
    ['You smell that? That’s the good stuff, love. That’s home.', 'First saveloy dip? On the house of my heart. Not the till. The till is strict.'],
    ['Fresh cod Friday. Extra scraps if you’re quick. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Empire Emma', '#2d6cdf', 'Empire-ish front-of-house royalty. Panto season is her Super Bowl. Oh yes it is.',
    ['Panto tonight: three costume changes, one flying cow, zero chill. Perfection.', 'Interval ice creams are a contact sport. I have seen things.', 'Standing ovation at the Empire-ish. Sunderland really said “main character”.'],
    ['Darling. Obviously.', 'Oh yes it is.', 'Cheers, love.'],
    ['Welcome to the Empire-ish, darling. Everyone’s welcome, everyone boos the villain.', 'Best seats? I know a row. Choose your fighter.'],
    ['Quiz Tuesday at the Keel Arms. You’re on my team. No appeals.', 'Roker walk Sunday? Slow pace, good gossip, ducks.']),
  P('Market Mo', '#a9785a', 'Market-ish trader since forever. Socks, stotties and strong opinions, all at bargain prices.',
    ['Market day: socks three for a fiver, stotties warm, gossip free.', 'That’s not a bargain, that’s a robbery — and I’m the one selling it.', 'Rain on the market roof. Traders’ symphony.'],
    ['Three for a fiver, love.', 'Market rules, that is.', 'Cheers, love.'],
    ['Mo. Market. I’ll sort you socks and a stottie in one transaction.', 'Bargains first, then chips. That’s the order.'],
    ['Market Saturday? I’ve put the good socks aside. Don’t tell Jean.', 'Stottie run Friday. Steve knows our order.']),
  P('Driver Dawn', '#2f8f4e', 'Drives the E1 down the coast. Has seen everything twice. Cheers drive is her love language.',
    ['E1 on time today. Frame this post.', '“Does this go to Roker?” — the bus says ROKER, love. ROKER.', 'Pensioner gave me a mint at Fawcett Street. Day made.'],
    ['Cheers drive. (It’s me. I’m drive.)', 'Tap in, angels.', 'Mind the doors, loves.'],
    ['Bus to Roker, love? Hop on, mind the fret.', 'I’ve driven this coast road 12 years. I know where everyone lives.'],
    ['Shift swap Saturday? Matchday traffic is a war zone.', 'You’re a regular now. I’d wait if I saw you running. Don’t tell.']),
  P('Josh (Fleecems Sun)', '#7a1fa2', 'Lettings agent. “Sea view” means you can see the sea if you lean. All the Joshes know each other.',
    ['JUST LISTED: Roker-ish flat. Sea view (lean). Viewing slots going fast!!', 'Landlords: coastal demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “sea air”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Sea air. That’s what we call it.'],
    ['Looking for a flat? I have flats. I have so many flats.', 'Roker living, mate. Sea below, gulls at eye level. I’ll get you in.'],
    ['That Chester Road-ish share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Nurse Nina', '#0e7c86', 'Nights at the hospital, mornings on the prom. Powered by tea and spite (affectionate).',
    ['Night shift done. Prom, bench, tea, sea. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Saveloy dip after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Prom walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('Uni Umar', '#3d5a80', 'Wearside Uni-ish student. Rich for 48 hours a term. The E1 knows him by name.',
    ['LOAN DAY. Saveloy dip, new trainers, and I am briefly a functioning adult.', 'E1 was two buses at once today. Both full. Both mine, emotionally.', 'Quiz team needs one more. Must know capital cities and 00s bangers.'],
    ['Loan day, mate. Loan day.', 'That’s going in the group chat.', 'We move. Eventually.'],
    ['You uni too? The E1 solidarity is real.', 'Loan dropped. I am rich until Thursday. Choose your fighter.'],
    ['Quiz Tuesday at the Keel Arms. You’re on the team. No appeals.', 'Roker Saturday? Arcade, pink slices, prom. Bring coins.']),
  P('Arcade Archie', '#e05fa8', 'Roker amusements legend. Penny-falls strategist, grabber whisperer, keeper of the 2p hoard.',
    ['Penny falls jackpot today. The machine fears me now.', 'Grabber update: plush seagull acquired. He lives at the arcade now. Mascot duties.', 'Roker prom in the sun for four minutes. We take what we’re given.'],
    ['2p at a time, love.', 'That’s Roker, that is.', 'Cheers, love.'],
    ['Archie. Arcade. I’ll teach you the penny-falls lean.', 'Grabber or air hockey? Choose your fighter.'],
    ['Arcade Saturday? I’ve saved you the good machine.', 'Pink slices after. My shout if the grabber behaves.']),
  P('Mick', '#b5654a', 'Your Chester Road-ish sofa landlord. Ex-shipyard-ish, runs the house group chat like a benevolent dictator.',
    ['Sofa tenant pays rent in washing up and emotional support. Fair trade.', 'Sea fret solidarity: can’t see the bridge, can hear the gulls.', 'House meeting tonight. Bins, bathroom rota, and who ate my labelled cheese.'],
    ['Sofa’s free, mate. Always.', 'Bins are Tuesday. Probably.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Chester Road rules: label your cheese, respect the rota, fear the gulls.'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled cheese.', 'Wearmouth Chippy run Friday? Steve knows our order.']),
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

export const SUNDERLAND: CityDef = {
  id: 'sunderland',
  name: 'Sunderland',
  shortName: 'Sunderland',
  tagline: 'Wearside: bridges, beaches, saveloy dips. £3.40 pints.',
  size: { w: W, h: H },
  travelFare: SUN_FARE,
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
  economy: { pint: 3.4, fare: SUN_FARE, currencyLabel: 'bus pass', rentScale: 0.55 },
  strings: {
    moveIn: 'Move to Sunderland',
    bank: 'Wear Bank-ish',
    busRoute: 'E1',
    busBlind: 'E1 ROKER',
    feedPlaceholders: ['What’s happening in Sunderland?', 'Sea fret verdicts only…', 'Guard your chips…', 'Tell the gulls how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'MOWBRAY PARK-ISH', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'ROKER PROM', sub: 'Bandstand · beach · pink slices' },
    ],
    ducksGoal: 'Feed the Mowbray Park-ish ducks (peas, not bread)',
  },
  channel: 'uklife:sunderland',
  backdrop: {
    river: { y0: 0, y1: 3, label: 'RIVER WEAR' },
    bridge: { x: 52, label: 'WEARMOUTH BRIDGE', style: 'arch' },
    stadium: { x: 1, y: 0, w: 15, h: 3, label: 'STADIUM OF LIGHT-ISH' },
    labels: [
      { x: 14, y: 10.75, text: 'FAWCETT STREET' },
      { x: 48, y: 10.75, text: 'THE BRIDGES-ISH' },
      { x: 26.5, y: 18.6, text: 'KEEL SQUARE-ISH' },
      { x: 46.5, y: 18.6, text: 'FAWCETT STREET' },
      { x: 37.5, y: 26.75, text: 'RIVER WEAR' },
      { x: 14, y: 35.7, text: 'SUNNISIDE-ISH' },
      { x: 46, y: 35.7, text: 'CHESTER ROAD-ISH' },
      { x: 44, y: 44.2, text: 'THE PROM' },
      { x: 14, y: 49.7, text: 'ROKER-ISH' },
      { x: 46, y: 58.7, text: 'ROKER BEACH-ISH', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'WEARMOUTH CHIPPY', sub: 'Saveloy dip · dipped properly', bg: ['#0e4d64', '#083242'], fg: '#ffd23f' },
    { head: 'RIDE THE E1', sub: 'Down the coast · every 20 mins* (*allegedly)', bg: ['#c8102e', '#8f0b21'], fg: '#ffffff' },
    { head: 'FLEECEMS SUN', sub: 'Sea view (lean) · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'EMPIRE-ISH PANTO', sub: 'He’s behind you! Oh yes he is', bg: ['#55156f', '#3a0f4d'], fg: '#ffd23f' },
    { head: 'PINK SLICE CAFÉ', sub: 'Pink slice, tea, prom view', bg: ['#f2a7c3', '#d97ba1'], fg: '#111111' },
    { head: 'SUNDERLAND COUNCIL-ISH', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'MARKET-ISH', sub: 'Socks three for a fiver · stotties warm', bg: ['#5d2a1a', '#40200f'], fg: '#ffffff' },
  ],
  guide: { bakery: 'crumbs-sun', jobcentre: 'jobcentre-sun', pub: 'keel-arms', bakeryName: 'Crumbs & Co.', pubName: 'The Keel Arms' },
  busStops: [
    { id: 'sunderland-station', name: 'Sunderland Station', note: 'Metro-ish, engineering works' },
    { id: 'keel-square', name: 'Keel Square-ish', note: 'Town centre heart' },
    { id: 'fawcett-street', name: 'Fawcett Street', note: 'Shops and station crowds' },
    { id: 'wear-chippy', name: 'Wearmouth Chippy', note: 'Saveloy dip HQ' },
    { id: 'empire-ish', name: 'Empire-ish Theatre', note: 'Panto, musicals, legends' },
    { id: 'bus-depot-sun', name: 'Wearside Bus Depot', note: 'End of the line. Cheers drive.' },
    { id: 'roker-beach', name: 'Roker Beach-ish', note: 'Arcades and pink slices' },
    { id: 'roker-arcade', name: 'Roker Amusements-ish', note: 'Penny falls HQ' },
  ],
  stories: [
    { id: 'sea-fret-sun', emoji: '🌫️', title: 'Sea Fret Week', blurb: 'The fret has rolled in off the North Sea. You cannot see the bridge. You can hear the gulls. Getting out and about pays extra for bravery.', bonusCat: 'life', bonus: 3 },
    { id: 'panto-week', emoji: '🎭', title: 'Panto Week', blurb: 'The Empire-ish is in full panto mode: flying cows, interval ice creams, “he’s behind you”. Social plans pay extra. Oh yes they do.', bonusCat: 'social', bonus: 3 },
    { id: 'matchday-week', emoji: '🏟️', title: 'Matchday Week', blurb: 'The bowl across the river is pulling everyone one way over the bridge. Life plans pay extra; opinions are free and plentiful.', bonusCat: 'life', bonus: 3 },
    { id: 'dip-champs', emoji: '🌭', title: 'Saveloy Dip Championships', blurb: 'Wearmouth vs Roker: stuffing, peas and dip technique judged at dawn. Earning pays extra (spend it on dips).', bonusCat: 'earn', bonus: 3 },
    { id: 'engineering-works-sun', emoji: '🚧', title: 'Engineering Works Week', blurb: 'The Metro-ish is buses, the buses are late, Dawn is doing her best. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
    { id: 'gull-season-sun', emoji: '🕊️', title: 'Seagull Season', blurb: 'Kevin and the gang are bold this week. Guard your chips, hold your pink slice with both hands. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
  ],
  rhythm: [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Josh is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: 'Tuesday at the Keel Arms. £50 prize.' },
    { dayIdx: 4, emoji: '🐟', label: 'Fish Friday', hint: 'Friday at the Wearmouth Chippy. Queue early, guard your chips.' },
    { dayIdx: 5, emoji: '🏟️', label: 'Matchday & market', hint: 'Saturday crowds over the bridge and at the market. Choose your scarf carefully.' },
    { dayIdx: 6, emoji: '🍖', label: 'Sunday roast & prom', hint: 'Roast, then a prom walk at Roker. Pink slice for pudding.' },
  ],
  divergence: {
    priceMods: { food: 0.82, drink: 0.88, essentials: 0.88, leisure: 0.85 },
    eventWeights: { pigeon: 1.8, heatwave: 1.3, party: 1.2 },
    signature: { emoji: '🌭', label: 'Saveloy dips & pink slices', blurb: 'Wearside value: dipped saveloys, pink slices on the prom, and Roker lights when the fret lifts.' },
    npcLines: ['Saveloy dip, dipped properly. Gravy to the elbows or it doesn’t count.', 'Pink slice on the prom. Kevin the gull got nothing. Victory.', 'Roker lights in the fret. Basically a film set.'],
    casinoName: 'the Roker amusements floor',
  },
  actionFlavour: {
    pint: { cost: 3.4, note: '£3.40. In this economy. Wearside stays winning.', lines: ['£3.40 a pint. You mention it to everyone back home. Twice.', 'Crisp, cold, £3.40. The Keel Arms at golden hour is unbeatable.', 'You do the maths on London prices and laugh out loud.'] },
    justone: { cost: 10.2, lines: ['“Just one” becomes three. At £3.40 each, your wallet barely notices. Your head will.', 'Three pints, one match argument, zero regrets. Classic Wearside evening.'] },
    roast: { cost: 14.5, lines: ['Sunday roast, Yorkshire pudding the size of a hat. Correct side of the country for it.', 'Gravy boat refilled without asking. This is civilisation.'] },
    oystertop: { label: '🚌 Bus pass top-up £10', note: 'For the E1 down the coast.', lines: ['Bus pass topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: '🚏 Wait for the E1', lines: ['The E1 arrives in 4 minutes. Dawn waves. Cheers drive.', 'Two E1s arrive at once. Coast buses travel in packs for safety.', 'It says ROKER on the front. Someone still asks if it goes to Roker.'] },
    escalator: { label: '🧍 Stand on the left at the station', lines: ['Station steps. You stand on the left like a person with standards.', 'Someone runs for the Metro-ish. You let them. Growth.'] },
    clive: { label: '🐶 Stroke the pub dog', lines: ['The pub dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole pub nods. You belong here now.'] },
    fire: { lines: ['Real fire, real warmth. The sea fret cannot hurt you here.', 'You thaw out by the fire while wind hammers the prom.'] },
    round: { lines: ['You buy a round. At Wearside prices, you feel like a monarch.', 'Walt and Emma both declare you “sound”. Coast peace, briefly.'] },
    pensioner: { note: 'She tells you about the shipyards, the fret, and her grandson (single).' },
    busk: { label: '🎺 Busk at the Roker bandstand', lines: ['You play on the prom. A dog walker tips you £2 and requests something with brass.', 'Kids on the prom applaud. Someone films it. Wearside famous, briefly.'] },
    fountain: { note: 'Keel Square-ish. Best seat in town.', lines: ['Kids are running about. A seagull is supervising.', 'You watched the world and did absolutely nothing. Elite behaviour.'] },
    'plaza-photo': { note: 'Keel Square-ish, bridge behind you. Gull optional (it is not optional).', lines: ['Posted. Three likes already. One is Auntie Jean. One is a bot. One might be real.'] },
    'busk-plaza': { label: '🎸 Busk on Fawcett Street', lines: ['You did three songs and a request you pretended to know. The gulls kept time.'] },
    'landmark-photo': { lines: ['Posted. The comments are already arguing about the match.'] },
    'landmark-sit': { lines: ['You sat. You watched. The Wear did its thing. You feel 4% more human.'] },
    ducks: { label: 'Feed the Mowbray Park-ish ducks (peas, not bread)', note: 'The sign is very clear about bread. So is the swan.' },
    bench: { lines: ['A gull stole a whole chip at Roker. Best thing you’ve seen all week.', 'You watched a boat come in for 20 minutes. Riveting.'] },
    trolley: { label: 'Fish the trolley out of the Wear', lines: ['You got the trolley out of the Wear. A duck was living in it. You put the duck back.'] },
    browse: { lines: ['Old photographs of the shipyards. You nodded like you understood. You nearly did.', 'One exhibit made you feel something. You are not telling anyone.'] },
    'gig-set@empire-ish': { label: '🎭 Catch the show (panto rules apply)', note: 'Doors 7pm. Villain booing included.', lines: ['He was behind them. The whole theatre shouted it. Ears ringing, voice gone, best night in ages.', 'Interval ice cream, standing ovation, a flying cow. Wearside culture at its peak.'] },
    'fish-chips': { lines: ['Crisp batter, fluffy chips, vinegar sting. You guarded it from gulls with your whole body.', 'Steve nodded at your order. You have been accepted.'] },
    'chips-scraps': { lines: ['Scraps on everything. Including, somehow, your sleeve.', 'Warm hands, warm heart, sea fret on your hood. Wearside, that.'] },
    'penny-falls': { lines: ['A cascade of 2ps. You are rich in copper and joy.', 'The shelf teetered, held, teetered… Archie nodded. Nearly.'] },
    'grabber': { lines: ['The claw grabbed, lifted, dropped. The plush seagull remains on duty. Respect.', 'So close. The whole arcade gasped. Archie applauded anyway.'] },
    'football@fade-sun': { lines: ['“Don’t talk to me about the match.” He talked to you about the match for 15 minutes.'] },
  },
  interiorFlavour: {
    'keel-arms': pubInterior('The Keel Arms', 'Jean', 'Landlady', 'female', 'Runs the Keel Arms and half of Keel Square-ish, socially. Quiz Tuesday is her Super Bowl.', 'PINTS £3.40 · QUIZ TUE', 'Keel'),
    'vaults-arms': pubInterior('The Vaults-ish Arms', 'Walt', 'Landlord', 'male', 'Matchday local, real fire, strong opinions. Bosun sleeps by the hearth.', 'MATCHDAY · QUIZ TUE', 'Bosun'),
    'seaburn-arms': pubInterior('The Seaburn-ish Arms', 'Ruth', 'Landlady', 'female', 'Seafront local, Sunday roasts, and Pebble the dog in the beer garden.', 'ROASTS · QUIZ TUE', 'Pebble'),
    'sunderland-station': { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [8.5, 3.5], face: 'down', bio: 'Knows every engineering work before the board does.' }] },
    'bus-depot-sun': { staff: [{ name: 'Dawn', role: 'Depot lead', gender: 'female', at: [3.5, 2.55], face: 'down', bio: 'Drives the E1 down the coast. Cheers drive is her love language.' }] },
    'fleecems-sun': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [6.5, 2.55], face: 'down', bio: 'Sea view (lean) is a term of art.' }] },
    'city-hall-sun': { title: 'City Hall-ish', staff: [{ name: 'Reception', role: 'Council front desk', gender: 'female', at: [7, 2.55], face: 'down', bio: 'Bins, badges and being very patient.' }] },
    'central-library-sun': { staff: [{ name: 'Mrs Okafor', role: 'Librarian', gender: 'female', at: [7.5, 2.55], face: 'down', bio: 'Guardian of the plug sockets and the Wearside history shelves.' }] },
    'bridges-ish': { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [9.5, 4.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    'museum-sun': { title: 'Museum & Winter Gardens-ish', staff: [{ name: 'Guide', role: 'Museum guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Ships, glass and a winter garden. Ask about the bridge.' }] },
    'glasshouse-ish': { title: 'Glasshouse-ish Centre', staff: [{ name: 'Glassblower', role: 'Glass artist', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Sunderland made glass for the world. She makes it look easy.' }] },
    'minster-ish': { title: 'Minster-ish', staff: [{ name: 'Verger', role: 'Church guide', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'Quiet stone, Wear light, centuries of weather.' }] },
    'uni-sun': { title: 'Wearside Uni-ish', staff: [{ name: 'Dr. Adeyemi', role: 'Lecturer', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Register? Never met her.' }] },
    'empire-ish': { title: 'Empire-ish Theatre', staff: [{ name: 'Emma', role: 'Front of house', gender: 'female', at: [13, 2.55], face: 'down', bio: 'Panto royalty. Interval ice creams are a contact sport and she is the referee.' }] },
    'market-sun': { title: 'Sunderland Market-ish', staff: [{ name: 'Mo', role: 'Market trader', gender: 'male', at: [6.5, 3.45], face: 'down', bio: 'Socks three for a fiver, stotties warm, gossip free.' }] },
  },
  npcs: {
    personas,
    gender: {
      'Auntie Jean': 'female', 'Wearmouth Walt': 'male', 'Roker Rita': 'female', 'Saveloy Steve': 'male',
      'Empire Emma': 'female', 'Market Mo': 'male', 'Driver Dawn': 'female', 'Josh (Fleecems Sun)': 'male',
      'Nurse Nina': 'female', 'Uni Umar': 'male', 'Arcade Archie': 'male', 'Mick': 'male',
    },
    lines: [
      'Cheers drive.', 'Guard your chips.', 'Sea fret’s in.', 'Bridge looking gorgeous today.',
      'E1’s delayed, mind.', 'Fish Friday?', 'Pink slice weather at Seaburn.',
      '£3.40 a pint. Tell everyone.', 'Mind Kevin the gull.', 'Engineering works, obviously.',
    ],
    welcome: { from: 'Auntie Jean', text: 'Welcome to Sunderland, love! Start at the station, walk Fawcett Street, get a saveloy dip, then a pink slice at Roker. Guard your chips from gulls. Bring a coat. You’ll fit right in. — Jean x' },
    complainer: 'Wearmouth Walt',
    complaints: [
      'Gull took my chip at Roker. AGAIN. Council doing nothing.',
      'Engineering works another weekend. I’ve written letters. Plural.',
      'E1 was two buses at once. Dawn’s usually spot on, so something’s up.',
      'Someone put mayo on a saveloy dip in front of me. I need a minute.',
      'Sea fret so thick I waved at a lamppost. It waved back, I swear.',
    ],
    schedule: {
      'Auntie Jean': [{ from: 9, to: 13, place: 'keel-square' }, { from: 13, to: 17, place: 'crumbs-sun' }, { from: 17, to: 20, place: 'fawcett-street' }],
      'Wearmouth Walt': [{ from: 9, to: 12, place: 'river-wear' }, { from: 12, to: 17, place: 'keel-arms' }, { from: 17, to: 23, place: 'keel-arms' }],
      'Roker Rita': [{ from: 9, to: 15, place: 'seaburn-cafe' }, { from: 15, to: 18, place: 'roker-beach' }, { from: 18, to: 22, place: 'seaburn-arms' }],
      'Saveloy Steve': [{ from: 11, to: 23, place: 'wear-chippy' }],
      'Empire Emma': [{ from: 12, to: 17, place: 'keel-square' }, { from: 17, to: 23, place: 'empire-ish' }],
      'Market Mo': [{ from: 9, to: 16, place: 'market-sun' }, { from: 16, to: 20, place: 'vaults-arms' }],
      'Driver Dawn': [{ from: 7, to: 15, place: 'bus-depot-sun' }, { from: 15, to: 17, place: 'busstop' }],
      'Josh (Fleecems Sun)': [{ from: 9, to: 17, place: 'fleecems-sun' }, { from: 17, to: 19, place: 'chester-share' }],
      'Nurse Nina': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-sun' }, { from: 16, to: 18, place: 'roker-beach' }],
      'Uni Umar': [{ from: 10, to: 17, place: 'uni-sun' }, { from: 17, to: 22, place: 'keel-arms' }],
      'Arcade Archie': [{ from: 10, to: 18, place: 'roker-arcade' }, { from: 18, to: 21, place: 'seaburn-cafe' }],
      'Mick': [{ from: 10, to: 16, place: 'river-wear' }, { from: 16, to: 22, place: 'mick-sofa' }],
    },
    invitePlaces: ['keel-arms', 'crumbs-sun', 'market-cafe', 'wear-chippy', 'roker-arcade', 'seaburn-cafe', 'seaburn-arms'],
    about: {
      'Auntie Jean': ['I know Sunderland like the back of my hand, love. Fawcett Street, Keel Square, saveloy dip — that’s the holy trinity.'],
      'Wearmouth Walt': ['Riverside regular. Tide tables, sea fret, and Kevin the gull owes me a chip.'],
      'Roker Rita': ['I name the gulls so I can shout at them personally. Kevin is winning.'],
      'Saveloy Steve': ['Wearmouth counter. Dip it properly or go home. The nod is everything.'],
      'Empire Emma': ['Front-of-house royalty. Panto season is my Super Bowl. Oh yes it is.'],
      'Market Mo': ['Market trader. Socks three for a fiver, stotties warm, gossip free.'],
      'Driver Dawn': ['E1 down the coast, twelve years. I know every stop and most passengers’ life stories.'],
      'Josh (Fleecems Sun)': ['Fleecems Sun. Sea-view flats (lean), going fast.'],
      'Nurse Nina': ['Nights at the hospital, mornings on the prom. Tea is a clinical intervention.'],
      'Uni Umar': ['Uni-ish student. Rich for 48 hours a term. The E1 knows me by name.'],
      'Arcade Archie': ['Roker amusements. Penny falls, grabbers, and a plush seagull on mascot duty.'],
      'Mick': ['Ex-shipyard-ish, sofa landlord. Sofa’s yours, cheese is labelled, bins are Tuesday.'],
    },
    favours: {
      'Auntie Jean': { label: '🍲 Sunday dinner invite?', reply: '“Sunday dinner at mine, love. Yorkshire puddings the size of hats. Bring nothing.”', hunger: 60, social: 10, text: 'Jean’s Sunday dinner. You need a lie-down and a bigger belt.' },
      'Wearmouth Walt': { label: '🌉 Bridge tour?', reply: '“Bridge, riverside, stadium view. Tide’s right at four. Bring a coat, mind Kevin.”', social: 10, text: 'Walt’s Wear tour. Bridges, boats, and gull diplomacy.' },
      'Roker Rita': { label: '🕊️ Gull defence lesson?', reply: '“Back to the wall, chips close, eye contact with Kevin. You’ll be fine.”', social: 8, text: 'Rita’s gull defence masterclass. Kevin respects you now. Slightly.' },
      'Saveloy Steve': { label: '🌭 Dip technique?', reply: '“Secret’s the stuffing, love. And the dip. Always the dip. Here — staff saveloy dip.”', hunger: 55, social: 8, text: 'Staff saveloy dip, straight from Steve. The nod: elite.' },
      'Empire Emma': { label: '🎭 Best seats?', reply: '“Empire-ish, Saturday. I know a row. Interval ice cream on me. No appeals, darling.”', social: 14, text: 'Best seats at the Empire-ish. The villain was booed. You booed loudest.' },
      'Market Mo': { label: '🧦 Market bargains?', reply: '“Market Saturday. Good socks put aside, stottie warm. Don’t tell Jean.”', social: 10, text: 'Mo’s market masterclass. Socks, stottie, gossip — all bargains.' },
      'Driver Dawn': { label: '🚌 Bus secrets?', reply: '“First E1’s empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Dawn’s coast-road wisdom. Your commute just got civilised.' },
      'Josh (Fleecems Sun)': { label: '🏠 Any flats going?', reply: '“Roker-ish flat, sea view (lean), viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three flats and a dream. The dream has sea air.' },
      'Nurse Nina': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Nina’s prescription: rest. You actually take it.' },
      'Uni Umar': { label: '💷 Loan-day tour?', reply: '“Loan dropped. Saveloy dip, Keel Arms, then we pretend Thursday isn’t coming.”', hunger: 40, social: 10, text: 'Loan-day tour of Fawcett Street. Rich until Thursday, both of you.' },
      'Arcade Archie': { label: '🕹️ Penny-falls lesson?', reply: '“Roker Saturday. I’ve saved you the good machine. 2p at a time, love.”', social: 10, text: 'Archie’s penny-falls masterclass. The machine fears you now.' },
      'Mick': { label: '🛋️ Sofa upgrade?', reply: '“Spare duvet’s yours, mate. And the good cushion. Don’t tell the house.”', energy: 15, social: 8, text: 'The good cushion. Sofa life, upgraded.' },
    },
    chatter: {
      'wear-chippy': ['“Dipped, yeah?”', '“Scraps on that?”', '“Queue’s out the door, must be Friday.”'],
      'keel-arms': ['“Quiz team needs a fourth.”', '“£3.40. Still can’t believe it.”', '“Matchday Saturday, isn’t it.”'],
      'empire-ish': ['“He’s behind you!”', '“Interval ice creams, quickly!”'],
      'market-sun': ['“Three for a fiver, love.”', '“Stotties are warm, mind.”'],
      'vaults-arms': ['“Wind’s up on the prom.”', '“Same again?”', '“Quiz Tuesday, don’t forget.”'],
      'roker-arcade': ['“Penny falls jackpot, watch this.”', '“Grabber’s rigged. Allegedly.”'],
      'seaburn-cafe': ['“Pink slice, obviously.”', '“Mind the gulls with that cake.”'],
      'uni-sun': ['“Is that plug socket free?”', '“Deadline’s Thursday, right? RIGHT?”'],
      'sunderland-station': ['“Engineering works again. Obviously.”', '“Mind the fret.”'],
      'bus-depot-sun': ['“Does this go to Roker?”', '“Cheers drive.”'],
      'seaburn-arms': ['“Roast on Sunday?”', '“Pebble is in the beer garden again.”'],
    },
    ladderWorth: {
      'Auntie Jean': 3200, 'Wearmouth Walt': 1100, 'Roker Rita': 2300, 'Saveloy Steve': 6800,
      'Empire Emma': 3900, 'Market Mo': 4100, 'Driver Dawn': 2100, 'Josh (Fleecems Sun)': 9200,
      'Nurse Nina': 3400, 'Uni Umar': 240, 'Arcade Archie': 1800, 'Mick': 780,
    },
    council: 'Sunderland Council-ish',
    gossip: {
      chippy: ['“Fish Friday queue? Steve nodded at someone’s dip. History was made.”'],
      arcade: ['“Penny falls jackpot at Roker? Archie is insufferable today.”'],
      photo: ['“Bridge photo? Classic. Everyone’s got one. Yours is a good one though.”'],
      gig: ['“Empire-ish last night? Emma got you the good row, didn’t she.”'],
    },
    context: {
      rain: ['“Sea fret over Sunderland again. Coat up, chin up.”'],
      sun: ['“Sun on the Wear. Sunderland in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Station coffee or Crumbs queue?”'],
      night: ['“Empire-ish at night. Show o’clock.”'],
      monday: ['“Rent day. Mick mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. Keel Arms — choose your team.”'],
      friday: ['“Fish Friday. Queue early, guard your chips.”'],
      weekend: ['“Roker Saturday: arcade, pink slices, prom.”'],
      strike: ['“Engineering works this week. Dawn’s doing her best.”'],
      heatwave: ['“Heatwave in Sunderland. Roker beach is basically the Med now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Gulls on the roof at 5am. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front garden since the last promotion push.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Guard your chips.', 'Sea fret’s in.', 'Bridge day, isn’t it.',
      'That’s Wearside, that is.', 'Mind Kevin the gull.', 'Fish Friday?', 'See you at Roker.',
    ],
    replyKeywords: [
      { re: /chip|fish|saveloy|dip/i, lines: ['“Wearmouth for a saveloy dip, Roker for a pink slice. Thank me later.”'] },
      { re: /panto|empire|theatre|show/i, lines: ['“Emma at the Empire-ish knows a row. Oh yes she does.”'] },
      { re: /rain|fret|weather/i, lines: ['“Sea fret. Coat, layers, optimism.”'] },
      { re: /bus|train|metro|engineering/i, lines: ['“E1 board says 4 minutes. The board is an optimist.”'] },
      { re: /arcade|roker|beach|seaburn/i, lines: ['“Roker Saturday: penny falls, pink slices, prom.”'] },
      { re: /rent|flat|landlord/i, lines: ['“Roker flats go fast. Josh will sort you. Read the sea-air clause.”'] },
      { re: /gull|seagull/i, lines: ['“Kevin. Back to the wall, chips close. Rita taught us all.”'] },
      { re: /match|stadium|football/i, lines: ['“Matchday: bridge, crowds, opinions. Choose your scarf carefully.”'] },
    ],
    dmKeywords: [
      { re: /chip|fish|saveloy/i, lines: ['Wearmouth Chippy, Friday queue. Saveloy dip, scraps. Thank me later.'] },
      { re: /arcade|roker/i, lines: ['Roker Saturday. Archie’s saved the good machine. I’m in if you are.'] },
      { re: /panto|empire|show/i, lines: ['Empire-ish Saturday. Emma knows a row. Interval ice cream on her.'] },
      { re: /bus/i, lines: ['Chester Road-ish stop. Board says 4 minutes. Bring a coat and patience.'] },
    ],
  },
};
