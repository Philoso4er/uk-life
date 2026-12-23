// Middlesbrough — city #2, and the first real place. A stylised slice:
// River Tees + Transporter Bridge + Riverside backdrop, station, Captain
// Cook Square, Albert Road, Linthorpe Road, Tees Uni campus, Southfield
// Road student houses, Albert Park, and (appended south of the park)
// Linthorpe Village & Acklam-ish. Business names are parodies
// (a letter changed, a word added); real streets/landmarks keep their names.
// This is a fictional, virtual Middlesbrough for players — not affiliated
// with any real business or institution named or parodied here.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60; // 48 original rows + 12 appended southern rows (Linthorpe Village & Acklam-ish); existing coordinates never move

const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Station row (south-facing, doors onto the forecourt pavement) ----
  B({ id: 'boro-station', name: 'Middlesbrough Station', sign: 'MIDDLESBROUGH STATION', kind: 'tube', tube: 'boro-station', x: 2, y: 5, w: 8, h: 5, door: 4, facade: '#a8382f', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#a8382f', blurb: 'Trains to Darlington, York and (eventually) everywhere. The clock is right twice a day and proud of it.' }),
  B({ id: 'bus-station', name: 'Boro Bus Station', sign: 'BORO BUS STATION', kind: 'tube', venue: 'busgarage', tube: 'bus-station', x: 11, y: 5, w: 7, h: 5, door: 3, facade: '#8b2222', roof: '#3c3f44', signBg: '#0e7c86', signFg: '#ffffff', blurb: 'Home of the 36. Drivers wanted. Must tolerate “does this go to town?” on a bus that says BORO.' }),
  B({ id: 'cleveland', name: 'Cleveland-ish Centre', sign: 'CLEVELAND-ISH CENTRE', kind: 'cornershop', x: 20, y: 5, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffffff', blurb: 'Shops, a food court, and a man selling phone cases since 2009. It’s warm. That counts.' }),
  B({ id: 'crumbs-boro', name: 'Crumbs & Co. (Boro branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 34, y: 5, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Boro branch. Queue of students at 8:05am, all asking for warm ones.' }),
  B({ id: 'kwik-boro', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 40, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Meal deals, chargers, single onions, lottery dreams.' }),
  B({ id: 'fleecems-boro', name: 'Fleecems Lettings (Boro)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 46, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: 'Student houses “deceptively spacious”. Every agent is called Josh. This one too.' }),
  B({ id: 'jobcentre-boro', name: 'Jobcentre Minus (Boro)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 52, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. Some things are national.' }),

  // ---- Albert Road south side (north-facing onto Albert Road) ----
  B({ id: 'mima', face: 'N', name: 'mima-ish Gallery', sign: 'MIMA-ISH', kind: 'gallery', x: 2, y: 14, w: 7, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#111111', signFg: '#ffffff', blurb: 'Modern art by the fountains. Free entry, free heating, televisions showing static (it’s about the Tees).' }),
  B({ id: 'town-hall', face: 'N', name: 'Town Hall', sign: 'TOWN HALL', kind: 'office', x: 10, y: 14, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#5d2a1a', signFg: '#f2e6d0', blurb: 'Clock tower, council meetings, and a noticeboard about bins that nobody reads until bin day changes.' }),
  B({ id: 'central-library', face: 'N', name: 'Central Library', sign: 'CENTRAL LIBRARY', kind: 'decor', venue: 'library', x: 18, y: 14, w: 7, h: 5, door: 3, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Free Wi-Fi, warm radiators, and students revising like their degree depends on it. It does.' }),
  B({ id: 'pret-boro', face: 'N', name: 'Prêt-à-Pricey (Boro)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 34, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything, student discount envy. Baristas wanted: spell names wrong, with confidence.' }),
  B({ id: 'ladbroke-boro', face: 'N', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 41, y: 14, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Matchday accas, virtual greyhounds, and a cashier who will cut you off for your own good.' }),
  B({ id: 'fade-boro', face: 'N', name: 'Fade to Grey Barbers (Boro)', sign: 'FADE TO GREY', kind: 'barber', x: 47, y: 14, w: 5, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades and strong opinions about the Boro back four. New look: £12.' }),
  B({ id: 'second-chances-boro', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 53, y: 14, w: 6, h: 5, door: 3, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Seventeen copies of The Da Vinci Code, a wedding dress, and student fancy-dress gold.' }),

  // ---- Linthorpe Road shops (south-facing onto Borough Road pavement) ----
  B({ id: 'parmo-palace', name: 'Parmo Palace', sign: 'PARMO PALACE', kind: 'takeaway', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#8c1d18', roof: '#55555c', signBg: '#8c1d18', signFg: '#ffb703', awning: '#ffb703', blurb: 'Home of the parmo. Béchamel from scratch, garlic sauce mandatory, mayo is a sackable offence. Rider HQ.' }),
  B({ id: 'pablo', name: 'Pablo-ish Pizza & Grill', sign: 'PABLO-ISH', kind: 'takeaway', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#1e5a3c', roof: '#4b4b52', signBg: '#1e5a3c', signFg: '#ffffff', awning: '#e63946', blurb: 'Pizzas, grills and a hotshot parmo that has ended friendships. Open till very late.' }),
  B({ id: 'swatters', name: 'The Swatters-ish Arms', sign: 'SWATTERS-ISH ARMS', kind: 'pub', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Big pub, small prices, quiz Tuesdays. The carpet has seen things. So has the dog.' }),
  B({ id: 'synergy-tees', name: 'Synergy House Tees', sign: 'SYNERGY HOUSE TEES', kind: 'office', x: 34, y: 21, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Call centre / uni admin temps. Somebody is microwaving fish. Headsets provided, dignity optional.' }),
  B({ id: 'puregrind-boro', name: 'PureGrind 24/7 (Boro)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 42, y: 21, w: 6, h: 5, door: 3, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'Student gym. The squat rack is occupied. It is always occupied. Join anyway.' }),
  B({ id: 'pawn-boro', name: 'Pawnderful (Boro)', sign: 'PAWNDERFUL · CASH 4 GOLD', kind: 'decor', venue: 'pawn', x: 49, y: 21, w: 5, h: 5, door: 2, facade: '#e2b33b', roof: '#5b5555', signBg: '#111111', signFg: '#ffd23f', blurb: 'Cash for gold, phones and last term’s textbooks. Sign says “Back in 5 mins” (since 2019).' }),
  B({ id: 'pfc-boro', name: 'PFC · Parmo Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 55, y: 21, w: 6, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a bus fare. Gravy on everything, as is local law.' }),

  // ---- Tees Uni campus + halls (north-facing) ----
  B({ id: 'uni-library', face: 'N', name: 'Tees Uni Library', sign: 'TEES UNI LIBRARY', kind: 'uni', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#e63946', signFg: '#ffffff', blurb: 'Open all hours in deadline week. Plug sockets are a blood sport. Shhh.' }),
  B({ id: 'su-terrace', face: 'N', name: 'The SU Terrace-ish', sign: 'SU TERRACE-ISH', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Student union bar. £3.50 pints, quiz Tuesdays, and a dog called Parmo who runs the place.' }),
  B({ id: 'campus-heart', face: 'N', name: 'Campus Heart', sign: 'CAMPUS HEART', kind: 'tube', venue: 'uni', tube: 'campus-heart', x: 19, y: 30, w: 7, h: 5, door: 3, facade: '#e8e4d8', roof: '#3d5a80', signBg: '#e63946', signFg: '#ffffff', blurb: 'Steps, society stalls, free pens. The social centre of Tees Uni and a fast-travel stop.' }),
  B({ id: 'lecture-block', face: 'N', name: 'Lecture Block', sign: 'LECTURE BLOCK', kind: 'uni', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#3d5a80', signFg: '#ffffff', blurb: 'Lectures, seminars and a jobs board full of flyering. Nobody checks the register.' }),
  B({ id: 'halls-studio', face: 'N', name: 'Tees Halls-ish (en-suite)', sign: 'TEES HALLS-ISH', kind: 'home', homeId: 'studio', x: 42, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'En-suite halls. Your own shower, a shared kitchen, and someone’s passive-aggressive fridge note.' }),
  B({ id: 'halls-onebed', face: 'N', name: 'Premium Halls-ish', sign: 'PREMIUM HALLS-ISH', kind: 'home', homeId: 'onebed', x: 50, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'Premium halls: studio flat, gym nobody uses, concierge who judges takeaway orders.' }),

  // ---- Southfield Road student houses (south-facing) ----
  B({ id: 'southfield-house', name: "Dan's sofa · Southfield Road", sign: 'SOUTHFIELD ROAD', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Dan's student house. The sofa has a dent shaped like you and smells faintly of parmo." }),
  B({ id: 'southfield-share', name: 'Southfield Road house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Five bedrooms, one bathroom, a rota nobody follows. Larry the landlord “lives locally” (he does not).' }),
  B({ id: 'spin-boro', name: 'Spin City Launderette (Boro)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Students wash everything they own in one go, monthly.' }),
  B({ id: 'kwik-south', name: 'Kwik Mart (Southfield)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the student streets. Milk, bread, emergency garlic sauce.' }),
  B({ id: 'dorman', name: 'Dorman-ish Museum', sign: 'DORMAN-ISH MUSEUM', kind: 'gallery', x: 34, y: 36, w: 7, h: 5, door: 3, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'Local history, stuffed animals, and the story of iron and steel. Free, warm, quietly brilliant.' }),
  B({ id: 'terrace-boro1', name: 'Southfield Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 42, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Student terrace. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-boro2', name: 'Southfield Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front garden. It has been there since freshers’ week. It lives there now.' }),

  // ---- Linthorpe Village & Acklam-ish (appended district, south of Albert Park; north-facing) ----
  B({ id: 'linthorpe-cafe', face: 'N', name: 'Linthorpe Village Café', sign: 'LINTHORPE VILLAGE CAFÉ', kind: 'cafe', x: 2, y: 50, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Village café by the park gates. Flat whites, prams in formation, and a noticeboard that runs the whole village.' }),
  B({ id: 'linthorpe-deli', face: 'N', name: 'Linthorpe-ish Deli & Grocer', sign: 'LINTHORPE-ISH DELI', kind: 'cornershop', x: 9, y: 50, w: 6, h: 5, door: 3, facade: '#2f8f4e', roof: '#55585e', signBg: '#14532d', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Sourdough, olives, emergency oat milk and a cheese counter with strong opinions about Wensleydale.' }),
  B({ id: 'linthorpe-books', face: 'N', name: 'Linthorpe-ish Books & Charity', sign: 'BOOKS & CHARITY', kind: 'decor', venue: 'charity', x: 16, y: 50, w: 6, h: 5, door: 3, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Charity-shop gold: first editions, a wedding dress, and seventeen copies of The Da Vinci Code (Boro branch office).' }),
  B({ id: 'linthorpe-arms', face: 'N', name: 'The Linthorpe-ish Arms', sign: 'LINTHORPE-ISH ARMS', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Leafy village local past the park gates. Sunday roasts, quiz Tuesdays, and a dog called Albert who runs the beer garden.' }),
  B({ id: 'fade-linthorpe', face: 'N', name: 'Fade to Grey Barbers (Linthorpe)', sign: 'FADE TO GREY', kind: 'barber', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades and strong opinions about the Boro back four. Village branch, same opinions. New look: £12.' }),
  B({ id: 'terrace-linth1', face: 'N', name: 'Linthorpe Village Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and a house price that makes Southfield students go quiet.' }),
  B({ id: 'terrace-linth2', face: 'N', name: 'Acklam-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bikes in the hall, herbs on the step, bins out on the correct day. Show-offs.' }),
  B({ id: 'kwik-linthorpe', face: 'N', name: 'Kwik Mart (Linthorpe Village)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the leafy streets. Milk, bread, emergency garlic sauce.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('captain-cook', 'plaza', 'Captain Cook Square', 25.5, 19.6, '⛲', 'Fountains, market stalls and seagulls with main-character energy. Cook was born in Marton, just down the road.'),
  spot('bottle-of-notes', 'landmark', 'Bottle of Notes', 27.8, 20.4, '🍾', 'A giant bottle made of words, outside the gallery. Every Boro photo album has this shot.'),
  spot('transporter', 'landmark', 'Transporter Bridge (view)', 52, 4.5, '🌉', 'The Transporter Bridge over the Tees. Still closed. Still iconic. The gondola hangs there, judging.'),
  spot('riverside', 'landmark', 'Riverside (view)', 8, 4.5, '🏟️', 'The Riverside across the water. Matchday noise carries. Up the Boro.'),
  spot('busstop', 'busstop', '36 Bus Stop', 33.4, 26.3, '🚌', 'Route 36: station, Albert Road, Linthorpe, Southfield, Albert Park. Every 8 minutes, allegedly.'),
  spot('pond', 'pond', 'Albert Park Lake', 11.5, 44.6, '🦆', 'Ducks, rowing boats in summer, and a swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Albert Park Bandstand', 51.5, 46.8, '🎸', 'Victorian bandstand by the lake. Five-a-side on the grass, jumpers for goalposts.'),
  spot('busstop-linthorpe', 'busstop', '36 Bus Stop (Linthorpe Village)', 32.5, 49.4, '🚌', 'End of the line south. Leafy, calm, and the board still says 2 minutes. The board is an optimist.'),
  spot('linthorpe-green', 'landmark', 'Linthorpe-ish Village Green', 10.5, 58.6, '🌳', 'Village green energy inside the town: cricket-ish, picnics, and one very confident squirrel.'),
  spot('acklam-green', 'landmark', 'Acklam-ish Green', 46.5, 58.6, '🌿', 'Quiet green past the terraces: dog walkers, five-a-side, and the park gates in the distance.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-boro-station', name: 'Station Forecourt Panel', x: 3, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~11,000 commuters & students / week', blurb: 'Everyone arriving in Boro stares at it while the train doors think about opening.' },
  { id: 'bb-captain-cook', name: 'Captain Cook Square 48-Sheet', x: 23.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~14,000 shoppers & fountain-watchers / week', blurb: 'Freestanding by the fountains. Seagull-proof, unlike your chips.' },
  { id: 'bb-linthorpe', name: 'Linthorpe Road Gable', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~9,000 takeaway queuers / week', blurb: 'Above the parmo queue. Peak dwell time: 11pm–2am.' },
  { id: 'bb-uni', name: 'Campus Heart Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~8,000 students / week', blurb: 'Society stalls below, your brand above. Free pens not included.' },
  { id: 'bb-halls', name: 'Halls Rooftop', x: 50.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~6,000 residents / week', blurb: 'Visible from every en-suite window. They will see it. They will remember it.' },
  { id: 'bb-park', name: 'Albert Park Gate Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~10,000 dog walkers & joggers / week', blurb: 'At the park gate. Rain-proof, unlike everyone walking past it.' },
  { id: 'bb-linthorpe-village', name: 'Linthorpe Village Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~7,000 café-goers & dog walkers / week', blurb: 'Over the village high street. Pram traffic alone justifies it.' },
];

export const stations: Station[] = [
  { id: 'boro-station', name: 'Middlesbrough Station', line: 'Tees Valley line', color: '#a8382f' },
  { id: 'bus-station', name: 'Boro Bus Station', line: 'Route 36', color: '#0e7c86' },
  { id: 'campus-heart', name: 'Campus Heart', line: 'Tees Uni shuttle', color: '#e63946' },
];
export const BORO_FARE = 1.6;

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
  // River Tees + railway + riverside walk
  fill(0, 0, W - 1, 2, T.Water);
  fill(0, 3, W - 1, 3, T.Rail);
  fill(0, 4, W - 1, 4, T.Pave);
  // Albert Road
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road);
  fill(0, 13, W - 1, 13, T.Pave);
  // Centre Square / civic plaza (incl. the open square east of the library)
  fill(0, 19, W - 1, 20, T.Plaza);
  fill(24, 14, 28, 25, T.Plaza);
  // Borough Road
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road);
  fill(0, 29, W - 1, 29, T.Pave);
  // Southfield Road
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // Linthorpe Road: the north–south spine (no through traffic)
  fill(29, 4, 29, 41, T.Pave);
  fill(32, 4, 32, 41, T.Pave);
  fill(30, 4, 31, 41, T.Road);
  fill(29, 11, 32, 12, T.Road);
  fill(29, 27, 32, 28, T.Road);
  // Albert Park: hedge with gates, paths, lake, bandstand
  fill(0, 42, W - 1, 42, T.Hedge);
  fill(10, 42, 11, 42, T.Path);
  fill(30, 42, 32, 42, T.Path);
  fill(50, 42, 51, 42, T.Path);
  fill(30, 43, 32, H - 1, T.Path);
  fill(17, 43, 18, H - 1, T.Path);
  fill(0, 47, W - 1, 47, T.Path);
  fill(34, 45, 58, 45, T.Path);
  for (let y = pond.y; y < pond.y + pond.h; y++)
    for (let x = pond.x; x < pond.x + pond.w; x++) {
      const dx = (x + 0.5 - (pond.x + pond.w / 2)) / (pond.w / 2);
      const dy = (y + 0.5 - (pond.y + pond.h / 2)) / (pond.h / 2);
      if (dx * dx + dy * dy <= 1.05) tiles[idx(x, y)] = T.Water;
    }
  fill(bandstand.x, bandstand.y, bandstand.x + bandstand.w - 1, bandstand.y + bandstand.h - 1, T.Solid);
  // ---- Linthorpe Village & Acklam-ish (appended rows 48–59; nothing above row 48 moves) ----
  // The park's south path (row 47) is the gate: the village hangs off it, and
  // Linthorpe Road's spine carries on south through the new district.
  fill(0, 48, W - 1, 48, T.Path); // park south path / village green edge
  fill(0, 49, W - 1, 49, T.Pave); // village high-street pavement (doors face north onto it)
  fill(0, 55, W - 1, 55, T.Pave);
  fill(0, 56, W - 1, 57, T.Road); // Acklam Road-ish
  fill(0, 58, W - 1, 58, T.Pave);
  fill(0, 59, W - 1, 59, T.Grass); // village green / Acklam-ish green edge
  fill(29, 48, 29, 58, T.Pave); // Linthorpe Road spine continues south
  fill(32, 48, 32, 58, T.Pave);
  fill(30, 49, 31, 58, T.Road);
  fill(29, 56, 32, 57, T.Road);
  fill(23, 50, 28, 54, T.Plaza); // village market square west of the spine
  fill(0, 50, 1, 54, T.Pave);
  fill(63, 50, 63, 54, T.Pave);
  // Buildings
  for (const b of buildings) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, T.Building);
  // Billboard legs at Captain Cook Square
  tiles[idx(20, 20)] = T.Solid;
  tiles[idx(23, 20)] = T.Solid;

  const addTree = (x: number, y: number, r = 0.75) => {
    if (tiles[idx(x, y)] === T.Grass) {
      tiles[idx(x, y)] = T.Tree;
      trees.push({ x: x + 0.5, y: y + 0.5, r });
    }
  };
  [60, 61, 62, 63].forEach((x) => addTree(x, 6));
  [0, 1, 60, 63].forEach((x) => addTree(x, 22, 0.65));
  const parkTrees = [
    [2, 43], [4, 45], [2, 46], [20, 43], [24, 44], [22, 46], [36, 43], [40, 44], [44, 43], [58, 43],
    [60, 45], [56, 46], [38, 46], [26, 43], [46, 46], [6, 43], [34, 43], [62, 46],
  ];
  parkTrees.forEach(([x, y]) => addTree(x, y, 0.8 + ((x * 7 + y) % 3) * 0.1));
  [56, 59, 62].forEach((x) => addTree(x, 38, 0.7));
  [2, 6, 14, 20, 26, 38, 44, 52, 58, 62].forEach((x) => addTree(x, 59, 0.85));
  addTree(22, 52, 0.7);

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
  [[25.5, 19.2], [31, 24], [31, 33], [14, 44], [51, 44]].forEach(([x, y]) => lamps.push({ x, y }));
  benches.push({ x: 23, y: 19.4 }, { x: 14, y: 20.4 }, { x: 20, y: 44 }, { x: 44, y: 45.6 }, { x: 56, y: 44 }, { x: 31, y: 38 }, { x: 12, y: 58.4 }, { x: 46, y: 58.4 }, { x: 20, y: 48.4 });
})();

const doorFront = (b: Building) => (b.kind === 'spot' ? { x: b.x, y: b.y } : { x: b.x + b.door + 0.5, y: b.face === 'N' ? b.y - 0.55 : b.y + b.h + 0.55 });
export const SPAWN = doorFront(buildings[0]); // outside Middlesbrough Station
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace') || b.kind === 'uni').map((b) => ({ name: b.name.replace("Dan's sofa · ", ''), ...doorFront(b) })),
  { name: 'Albert Park bench', x: 44, y: 45.4 },
  { name: 'The library steps', ...doorFront(buildingById('central-library')) },
  { name: 'Linthorpe Village green bench', x: 10, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 25, y: 20 }, { x: 14, y: 20 }, { x: 31, y: 24 }, { x: 20, y: 44 }, { x: 44, y: 45 },
];

// ------------------------------------------------------------------ homes
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Dan's sofa", building: 'southfield-house', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Dan', pitch: 'Free, if you count your dignity as free. Dan pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Room, Southfield house share', building: 'southfield-share', rent: 95, councilTax: 14, sleepEnergy: 100, sleepMood: 0, landlord: 'Larry (Landlord)', pitch: 'Student house share on Southfield Road. Bills not included. Prepayment meter. Window faces a wall.', dampRate: 9 },
  studio: { id: 'studio', name: 'En-suite, Tees Halls-ish', building: 'halls-studio', rent: 130, councilTax: 18, sleepEnergy: 100, sleepMood: 8, landlord: 'Tees Halls-ish', pitch: 'Your own shower! Bills included. Shared kitchen with a fridge-note war in progress.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Studio, Premium Halls-ish', building: 'halls-onebed', rent: 175, councilTax: 24, sleepEnergy: 100, sleepMood: 20, landlord: 'Premium Halls-ish', pitch: 'Premium studio halls. Gym, concierge, floor-to-ceiling windows over Linthorpe Road.', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs (Boro pay scale ~0.8 of Peckwell)
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (Boro)', building: 'pret-boro', pay: 42, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for students who are “literally dying”. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Parmo Rider', titles: ['Parmo Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Garlic Logistics'], employer: 'Parmo Palace', building: 'parmo-palace', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle parmos to doors around Boro. Paid per drop, plus tips if the cheese is still molten.' },
  temp: { id: 'temp', title: 'Uni Admin Temp', titles: ['Admin Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy Tees'], employer: 'Synergy House Tees', building: 'synergy-tees', pay: 54, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Bus Driver', titles: ['Bus Driver', 'Senior Driver', 'Route Specialist', 'Garage Supervisor', 'Controller of the 36'], employer: 'Boro Bus Station', building: 'bus-station', pay: 69, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the 36. Stop at the stops. Answer “does this go to town?” with saintly patience.' },
};

// ------------------------------------------------------------------ traffic layout
export const ROADS = [
  { y0: 11, y1: 13, lanes: [{ y: 11.5, dir: 1 as const }, { y: 12.5, dir: -1 as const }] },
  { y0: 27, y1: 29, lanes: [{ y: 27.5, dir: 1 as const }, { y: 28.5, dir: -1 as const }] },
  { y0: 56, y1: 58, lanes: [{ y: 56.5, dir: 1 as const }, { y: 57.5, dir: -1 as const }] },
];
export const ZEBRAS = [
  { x0: 14, x1: 16, road: 0 },
  { x0: 44, x1: 46, road: 0 },
  { x0: 14, x1: 16, road: 1 },
  { x0: 44, x1: 46, road: 1 },
  { x0: 14, x1: 16, road: 2 },
  { x0: 44, x1: 46, road: 2 },
];

// ------------------------------------------------------------------ the cast
const P = (name: string, colour: string, bio: string, posts: string[], replies: string[], openers: string[], dm: string[]) => ({ name, colour, bio, posts, replies, openers, dm });

const personas = [
  P('Big Tel of Teesside', '#a8382f', 'Boro through and through. Season ticket since before you were born. Seagull victim.',
    ['Fountains are on. Boro looking class today, not that anyone’ll write about it.', 'Transporter still shut. I’ve written to everyone. EVERYONE.', 'Parmo rankings update: still elite. That is the update.'],
    ['Up the Boro. That’s the comment.', 'Seen worse. 2009. We don’t talk about it.', 'Cheers drive.'],
    ['Season ticket holder, me. Through and through.', 'You want parmo recommendations or football opinions? I do both, loudly.'],
    ['Matchday Saturday. Riverside. You coming or what?', 'Seagull took my chips by the fountains again. Twice this week.']),
  P('Auntie Bev (Boro)', '#7a1fa2', 'Centre Square’s unofficial mayor. Knows everyone, feeds everyone, judges no one (out loud).',
    ['Fountains day, loves. Sun’s out, brollies away, see you by the Bottle of Notes ☀️', 'If you’re new to Boro: parmo first, questions later. Garlic sauce. Always.', 'Albert Park looking gorgeous. Ducks fed (peas!), soul fed.'],
    ['That’s the spirit, love xx', 'Kettle’s on if you need it.', 'Boro looks after its own.'],
    ['You look new, love. Or hungry. Both fixable here.', 'I’m Bev. I know where everything is and who everyone is.'],
    ['Welcome to Boro, love! Station, square, parmo — that’s your first day sorted.', 'Fountains at lunch if the sun behaves. Bring chips, guard them.']),
  P('Parmo Pete', '#ffb703', 'Head chef, Parmo Palace. Béchamel is a food group. Garlic sauce is a personality.',
    ['Cheese pull measured at 40cm today. A personal best.', 'Half parmo is a snack. Full parmo is a decision. Hotshot is a lifestyle.', 'NO MAYO. That is all. That is the post.'],
    ['Garlic sauce on that?', 'Half or full? Choose wisely.', 'Respect the béchamel.'],
    ['You smell that? That’s béchamel, love. That’s home.', 'First parmo? On the house of my heart. Not the till. The till is strict.'],
    ['Hotshot Tuesday. Jalapeños are in. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Dissertation Dan', '#3d5a80', 'Final year. Your sofa landlord. Dissertation: 4,000 words done, 6,000 to go, vibes immaculate.',
    ['Library at 3am hits different. Send snacks.', 'My sofa tenant pays rent in washing up and emotional support. Fair trade.', 'Deadline week. I have become one with the uni library plug socket.'],
    ['Cite it or it didn’t happen.', 'Sofa’s free, mate. Always.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Dissertation update: still not done. How’s your life?'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled cheese.', 'Library all-nighter? I’ll bring the charger.']),
  P('Society Sarah', '#e63946', 'Runs three societies, attends five, sleeps never. Campus Heart is her office.',
    ['Societies fair today! Free pens, free tote, free friends (terms apply).', 'SU quiz team needs one more. Must know capital cities and 00s bangers.', 'Campus Heart steps, golden hour. Boro really said “main character”.'],
    ['Join us. We have snacks.', 'That’s going in the society group chat.', 'Iconic behaviour honestly.'],
    ['Which societies are you in? Wrong answers only, I’ll fix it.', 'I have a clipboard and I’m not afraid to recruit you.'],
    ['Quiz Tuesday at the SU. You’re on the team. No appeals.', 'Society social Friday — first round’s £3.50, you’re welcome.']),
  P('Smoggie Sue', '#0e7c86', 'Born here, proud here. Steel in the family, Boro in the blood. Yes, Smoggie, and proud.',
    ['Our steel built the Sydney Harbour Bridge. Just saying. Again.', 'Yorkshire or Durham? Boro is Boro. End of debate, start of parmo.', 'Rain over the Tees again. Character building.'],
    ['Proud Smoggie. Next question.', 'That’s Boro, that is.', 'Cheers, love.'],
    ['Smoggie and proud. You’ll get used to us.', 'Steel town, warm people. That’s the deal.'],
    ['Dorman Museum Sunday? Learn where you live, love.', 'Transporter might open this year. I choose hope.']),
  P('Gym Kev (Boro)', '#ff6a00', 'PureGrind regular. Leg day is a religion. Parmo is the cheat meal of champions.',
    ['Squat rack free. I repeat: SQUAT RACK FREE.', 'Full parmo after leg day. Protein is protein, don’t @ me.', '5am club. Albert Park run. Who’s in? (Nobody. It’s fine.)'],
    ['Gains, mate. Gains.', 'Hydrate. Then we talk.', 'Light weight, baby.'],
    ['You train? You look like you could train. Everyone could train.', 'Leg day today. Pray for me.'],
    ['Park run Saturday, 9am, lake gate. Bring water.', 'I’ll spot you. You spot me. That’s the social contract.']),
  P('Nurse Siobhan', '#2f8f4e', 'Nights at the hospital, days in Albert Park. Powered by tea and spite (affectionate).',
    ['Night shift done. Albert Park, bench, tea, silence. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Parmo after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Park walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('Josh (Fleecems Boro)', '#7a1fa2', 'Lettings agent. “Deceptively spacious” is a term of art. All the Joshes know each other.',
    ['JUST LISTED: Southfield Road. Deceptively spacious. Viewing slots going fast!!', 'Landlords: Boro student demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “character”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Character. That’s what we call it.'],
    ['Looking for a house? I have houses. I have so many houses.', 'Southfield Road, mate. Student heartland. I’ll get you in.'],
    ['That Southfield share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Mei', '#4aa3c7', 'International student, Tees Uni. Collecting Boro firsts: parmo, fountains, snow on the Transporter.',
    ['First full parmo today. I understand everything now. 🧀', 'The fountains at Centre Square make the whole town feel like a film set.', 'Library plug socket secured. Deadline week, I am ready.'],
    ['New here too? We learn together.', 'Garlic sauce changed my life, no exaggeration.', 'Boro is small and kind. I like it here.'],
    ['Hi! Are you new to Boro too? I’m Mei.', 'Have you tried a parmo yet? This is important data.'],
    ['Society social Friday? Sarah recruited me. Twice.', 'Albert Park ducks: I bring peas now. We are friends.']),
  P('Bus Driver Brenda', '#0e7c86', 'Drives the 36. Has seen everything twice. Cheers drive is her love language.',
    ['36 running on time today. Frame this post.', '“Does this go to town?” — the bus says BORO, love. BORO.', 'Pensioner gave me a Werther’s at Southfield. Day made.'],
    ['Cheers drive. (It’s me. I’m drive.)', 'Exact change, angels.', 'Mind the doors, loves.'],
    ['36 to town, love? Hop on, mind the step.', 'I’ve driven this route 11 years. I know where everyone lives.'],
    ['Shift swap Saturday? Matchday traffic is a war zone.', 'You’re a regular now. I’d stop for you even off-stop. Don’t tell.']),
  P('Posh Rupert (placement)', '#274b73', 'On placement in Boro. Came for the CV, stayed for the £3.50 pint and the people.',
    ['Placement week 6: I have a parmo order now. “The usual.” I belong here.', 'A pint is £3.50. THREE POUNDS FIFTY. I tell everyone back home.', 'Albert Park > any park near my parents’ house. I said it.'],
    ['Splendid. Genuinely splendid.', 'One does love Boro.', 'Garlic sauce, obviously.'],
    ['Rupert. Placement. Slowly becoming a Smoggie, apparently.', 'You must try the SU pint. £3.50. I’m still not over it.'],
    ['Quiz team Tuesday? Sarah conscripted me. Save me a seat.', 'My parents visit Saturday. Taking them for parmos. Pray.']),
];

// Pub interiors: Peckwell layout, Boro staff/sign/dog.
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

export const MIDDLESBROUGH: CityDef = {
  id: 'middlesbrough',
  name: 'Middlesbrough',
  shortName: 'Boro',
  tagline: 'Parmos, the Transporter, Linthorpe Road. £3.50 pints.',
  size: { w: W, h: H },
  travelFare: BORO_FARE,
  park: { x0: 0, y0: 42, x1: W - 1, y1: 48 }, // Albert Park only; the village south of row 48 is not park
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
  economy: { pint: 3.5, fare: BORO_FARE, currencyLabel: 'bus pass', rentScale: 0.55 },
  strings: {
    moveIn: 'Move to Middlesbrough',
    bank: 'Tees Bank-ish',
    busRoute: '36',
    busBlind: '36 BORO',
    feedPlaceholders: ['What’s happening in Boro?', 'Parmo verdicts only…', 'Fountains on or off?', 'Tell the 36 how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'ALBERT PARK', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'ALBERT PARK', sub: 'Bandstand · lake · five-a-side' },
    ],
  },
  channel: 'uklife:middlesbrough',
  backdrop: {
    river: { y0: 0, y1: 3, label: 'RIVER TEES' },
    bridge: { x: 52, label: 'TRANSPORTER BRIDGE' },
    stadium: { x: 1, y: 0, w: 15, h: 3, label: 'RIVERSIDE' },
    labels: [
      { x: 14, y: 10.75, text: 'ALBERT ROAD' },
      { x: 30.5, y: 17, text: 'LINTHORPE RD' },
      { x: 14, y: 20.7, text: 'CENTRE SQUARE' },
      { x: 14, y: 26.75, text: 'BOROUGH ROAD' },
      { x: 14, y: 29.7, text: 'TEES UNI' },
      { x: 16, y: 35.7, text: 'SOUTHFIELD ROAD' },
      { x: 44, y: 44.2, text: 'ALBERT PARK' },
      { x: 14, y: 49.7, text: 'LINTHORPE VILLAGE' },
      { x: 46, y: 58.7, text: 'ACKLAM-ISH', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'PARMO PALACE', sub: 'Full parmo £9.50 · garlic sauce mandatory', bg: ['#8c1d18', '#5d130f'], fg: '#ffb703' },
    { head: 'RIDE THE 36', sub: 'Every 8 minutes* (*allegedly)', bg: ['#0e7c86', '#0a5a62'], fg: '#ffffff' },
    { head: 'FLEECEMS BORO', sub: 'Deceptively spacious · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'SU TERRACE-ISH', sub: 'Pints £3.50 · quiz Tuesdays', bg: ['#12304f', '#0b1f33'], fg: '#ffd23f' },
    { head: 'PUREGRIND 24/7', sub: 'Student deal · squat rack not included', bg: ['#ff6a00', '#cc5500'], fg: '#111111' },
    { head: 'BORO COUNCIL-ISH', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'LINTHORPE VILLAGE CAFÉ', sub: 'Flat whites by the park gates', bg: ['#7b1730', '#551021'], fg: '#f6e7c1' },
  ],
  guide: { bakery: 'crumbs-boro', jobcentre: 'jobcentre-boro', pub: 'su-terrace', bakeryName: 'Crumbs & Co.', pubName: 'The SU Terrace-ish' },
  busStops: [
    { id: 'boro-station', name: 'Middlesbrough Station', note: 'Trains, taxis, seagulls' },
    { id: 'captain-cook', name: 'Captain Cook Square', note: 'Fountains & the Bottle of Notes' },
    { id: 'su-terrace', name: 'SU Terrace-ish', note: '£3.50 pints, quiz Tuesdays' },
    { id: 'southfield-house', name: 'Southfield Road', note: 'Student houses, Dan’s sofa' },
    { id: 'pond', name: 'Albert Park', note: 'Lake, bandstand, ducks' },
    { id: 'bus-station', name: 'Boro Bus Station', note: 'End of the line. Cheers drive.' },
    { id: 'busstop-linthorpe', name: 'Linthorpe Village', note: 'Leafy south, past Albert Park' },
    { id: 'linthorpe-arms', name: 'Linthorpe Village high street', note: 'Café, deli, the Arms' },
  ],
  stories: [
    { id: 'matchday', emoji: '🏟️', title: 'Matchday Week', blurb: 'Boro at home on Saturday. The Riverside will be loud, the pubs fuller, and Big Tel unbearable. Social plans pay extra this week.', bonusCat: 'social', bonus: 3 },
    { id: 'transporter', emoji: '🌉', title: 'Transporter Still Closed', blurb: 'The Transporter Bridge remains closed for repairs, as is tradition. Everyone has an opinion. Nobody has a date. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
    { id: 'parmo-champs', emoji: '🧀', title: 'Parmo Championships', blurb: 'The annual parmo championships hit Linthorpe Road. Judges, garlic sauce flights, strong feelings. Eating pays extra.', bonusCat: 'life', bonus: 3 },
    { id: 'loan-drop', emoji: '💷', title: 'Student Loan Drop', blurb: 'Loans have landed. Southfield Road is briefly rich, the SU is full, and Josh from Fleecems is circling. Earning pays extra (spend it slower).', bonusCat: 'earn', bonus: 3 },
    { id: 'deadline', emoji: '📚', title: 'Deadline Week', blurb: 'Every deadline in Boro is this week, somehow. The uni library is a war zone of plug sockets. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
    { id: 'orange-pip', emoji: '🍊', title: 'Centre Square Market', blurb: 'Market day in Centre Square: street food, local makers, fountains on. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
  ],
  divergence: {
    priceMods: { food: 0.85, drink: 0.9, essentials: 0.9, leisure: 0.95 },
    eventWeights: { parcel: 1.4, birthday: 1.3, fox: 0.5 },
    signature: { emoji: '🧀', label: 'Parmo country', blurb: 'Food is cheaper, garlic sauce is law, and the Transporter Bridge is still “closed for maintenance”.' },
    npcLines: ['Half parmo or full? There is no wrong answer, only garlic sauce.', 'Transporter still closed. We nod. We move on. We have parmo.', 'Centre Square fountains in the sun. Boro is basically the Med.'],
    casinoName: 'the Boro slots corner',
  },
  actionFlavour: {
    pint: { cost: 3.5, note: '£3.50. In this economy. Boro stays winning.', lines: ['£3.50 a pint. You mention it to everyone back home. Twice.', 'Crisp, cold, £3.50. The SU terrace at golden hour is unbeatable.', 'You do the maths on London prices and laugh out loud.'] },
    justone: { cost: 10.5, lines: ['“Just one” becomes three. At £3.50 each, your wallet barely notices. Your head will.', 'Three pints, one quiz argument, zero regrets. Classic Boro evening.'] },
    roast: { cost: 12.5, lines: ['Sunday roast, Yorkshire pudding the size of a hat. Correct side of the Tees for it, too.', 'Gravy boat refilled without asking. This is civilisation.'] },
    oystertop: { label: '🚌 Bus pass top-up £10' },
    waitbus: { label: '🚏 Wait for the 36', lines: ['The 36 arrives in 4 minutes. Brenda waves. Cheers drive.', 'Two 36s arrive at once. Boro buses travel in pairs for safety.', 'It says BORO on the front. Someone still asks if it goes to town.'] },
    escalator: { label: '🧍 Stand on the left at the station', lines: ['Station steps. You stand on the left like a person with standards.', 'Someone runs for the Darlington train. You let them. Growth.'] },
    clive: { label: '🐶 Stroke the pub dog', lines: ['The pub dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole pub nods. You belong here now.'] },
    fire: { lines: ['Real fire, real warmth. Deadline week cannot hurt you here.', 'You thaw out by the fire while rain hammers Linthorpe Road.'] },
    round: { lines: ['You buy a round. At Boro prices, you feel like a monarch.', 'Big Tel of Teesside declares you “sound”. Highest honour available.'] },
    paper: { lines: ['Headline: “TRANSPORTER STILL CLOSED”. Sub: “Everyone shocked, nobody surprised.”', 'Headline: “PARMO RANKED BRITAIN’S BEST”. Boro nods. Obviously.'] },
    pensioner: { note: 'She tells you about the steelworks, the bridge, and her grandson (single).' },
    busk: { label: '🎸 Busk by the bandstand', lines: ['You play by the Albert Park bandstand. A dog walker tips you £2 and requests Oasis.', 'Students on the grass applaud. Someone films it. Boro famous, briefly.'] },
  },
  interiorFlavour: {
    'su-terrace': pubInterior('The SU Terrace-ish', 'Sarah', 'SU bar lead', 'female', 'Runs the SU bar and three societies. Quiz Tuesday is her Super Bowl.', 'PINTS £3.50 · QUIZ TUE', 'Parmo'),
    swatters: pubInterior('The Swatters-ish Arms', 'Tel', 'Landlord', 'male', 'Big Tel of Teesside. Season ticket, strong opinions, soft spot for regulars.', 'UP THE BORO', 'Pat'),
    'linthorpe-arms': pubInterior('The Linthorpe-ish Arms', 'Marj', 'Landlady', 'female', 'Leafy village local, Sunday roasts, and Albert the dog in the beer garden.', 'ROASTS · QUIZ TUE', 'Albert'),
    'boro-station': { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Knows every delay before the board does.' }] },
    'bus-station': { staff: [{ name: 'Brenda', role: 'Depot lead', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Drives the 36. Cheers drive is her love language.' }] },
    'fleecems-boro': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [5.5, 3.45], face: 'down', bio: 'Deceptively spacious is a term of art.' }] },
    'town-hall': { staff: [{ name: 'Reception', role: 'Council front desk', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Bins, badges and being very patient.' }] },
    'central-library': { staff: [{ name: 'Mrs Adeyemi', role: 'Librarian', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Guardian of the plug sockets and the quiet floor.' }] },
    cleveland: { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [5.5, 3.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    dorman: { title: 'Dorman-ish Museum', staff: [{ name: 'Guide', role: 'Museum guide', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Iron, steel and stuffed animals. Ask about the bridge.' }] },
    mima: { title: 'mima-ish Gallery', staff: [{ name: 'Imogen', role: 'Gallery assistant', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'It is about the Tees. Probably.' }] },
    'uni-library': { title: 'Tees Uni Library', staff: [{ name: 'Dr. Adeyemi', role: 'Librarian', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Deadline week general. Shhh.' }] },
    'lecture-block': { title: 'Lecture Block', staff: [{ name: 'Dr. Adeyemi', role: 'Lecturer', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Register? Never met her.' }] },
    'campus-heart': { title: 'Campus Heart', staff: [{ name: 'Society Sarah', role: 'Societies officer', gender: 'female', at: [5.5, 3.45], face: 'down', bio: 'Three societies, one clipboard.' }] },
  },
  npcs: {
    personas,
    gender: {
      'Big Tel of Teesside': 'male', 'Auntie Bev (Boro)': 'female', 'Parmo Pete': 'male', 'Dissertation Dan': 'male',
      'Society Sarah': 'female', 'Smoggie Sue': 'female', 'Gym Kev (Boro)': 'male', 'Nurse Siobhan': 'female',
      'Josh (Fleecems Boro)': 'male', Mei: 'female', 'Bus Driver Brenda': 'female', 'Posh Rupert (placement)': 'male',
    },
    lines: [
      'Cheers drive.', 'Up the Boro.', 'Garlic sauce on that?', 'Fountains are on today.',
      'Transporter’s still shut, mind.', 'Half or full parmo?', 'Rain’s coming over the Tees.',
      '£3.50 a pint. Tell everyone.', 'Deadline week, isn’t it.', 'Mind the seagulls by the square.',
    ],
    welcome: { from: 'Auntie Bev (Boro)', text: 'Welcome to Boro, love! Start at the station, see the fountains at Captain Cook Square, get a parmo on Linthorpe Road. Garlic sauce, always. You’ll fit right in. — Bev x' },
    complainer: 'Big Tel of Teesside',
    complaints: [
      'Seagull took my chips by the fountains. AGAIN. Council doing nothing.',
      'Transporter shut another month. I’ve written letters. Plural.',
      '36 was late. Brenda’s usually spot on, so something’s up.',
      'Someone put mayo on a parmo in front of me. I need a minute.',
      'Matchday traffic round the Riverside. Worth it. Still moaning.',
    ],
    schedule: {
      'Big Tel of Teesside': [{ from: 9, to: 12, place: 'captain-cook' }, { from: 15, to: 17, place: 'linthorpe-arms' }, { from: 12, to: 17, place: 'swatters' }, { from: 17, to: 23, place: 'swatters' }],
      'Auntie Bev (Boro)': [{ from: 9, to: 13, place: 'captain-cook' }, { from: 13, to: 17, place: 'crumbs-boro' }, { from: 17, to: 20, place: 'pond' }],
      'Parmo Pete': [{ from: 11, to: 23, place: 'parmo-palace' }],
      'Dissertation Dan': [{ from: 10, to: 18, place: 'uni-library' }, { from: 18, to: 22, place: 'southfield-house' }],
      'Society Sarah': [{ from: 10, to: 17, place: 'campus-heart' }, { from: 17, to: 23, place: 'su-terrace' }],
      'Smoggie Sue': [{ from: 10, to: 14, place: 'dorman' }, { from: 14, to: 18, place: 'captain-cook' }, { from: 18, to: 20, place: 'linthorpe-green' }],
      'Gym Kev (Boro)': [{ from: 6, to: 10, place: 'puregrind-boro' }, { from: 17, to: 21, place: 'puregrind-boro' }],
      'Nurse Siobhan': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-boro' }, { from: 16, to: 18, place: 'linthorpe-cafe' }],
      'Josh (Fleecems Boro)': [{ from: 9, to: 17, place: 'fleecems-boro' }, { from: 17, to: 19, place: 'southfield-share' }],
      Mei: [{ from: 10, to: 16, place: 'uni-library' }, { from: 16, to: 19, place: 'campus-heart' }],
      'Bus Driver Brenda': [{ from: 7, to: 15, place: 'bus-station' }, { from: 15, to: 17, place: 'busstop' }],
      'Posh Rupert (placement)': [{ from: 9, to: 17, place: 'synergy-tees' }, { from: 17, to: 22, place: 'su-terrace' }],
    },
    invitePlaces: ['su-terrace', 'crumbs-boro', 'pret-boro', 'puregrind-boro', 'uni-library', 'linthorpe-arms', 'linthorpe-cafe'],
    about: {
      'Big Tel of Teesside': ['Season ticket since I was nine. Riverside, home and away. Seagulls owe me chips.'],
      'Auntie Bev (Boro)': ['I know Boro like the back of my hand, love. Square, park, parmo — that’s the holy trinity.'],
      'Parmo Pete': ['Parmo Palace, Linthorpe Road. Béchamel from scratch. Garlic sauce or go home.'],
      'Dissertation Dan': ['Final year, Tees Uni. Dissertation’s nearly there. Sofa’s yours, cheese is labelled.'],
      'Society Sarah': ['Three societies, one clipboard, zero free evenings. Campus Heart is home.'],
      'Smoggie Sue': ['Born and bred. Our steel built bridges round the world. Proud doesn’t cover it.'],
      'Gym Kev (Boro)': ['PureGrind, leg day, parmo cheat meal. Balance, mate.'],
      'Nurse Siobhan': ['Nights at the hospital, mornings in Albert Park. Tea is a clinical intervention.'],
      'Josh (Fleecems Boro)': ['Fleecems Boro. Student houses, deceptively spacious, going fast.'],
      Mei: ['International student at Tees Uni. Boro is small, kind, and garlic-sauce flavoured.'],
      'Bus Driver Brenda': ['The 36, eleven years. I know every stop and most passengers’ life stories.'],
      'Posh Rupert (placement)': ['Placement year. Came for the CV, stayed for the £3.50 pint.'],
    },
    favours: {
      'Big Tel of Teesside': { label: '🎟️ Spare match ticket?', reply: '“Spare ticket, Riverside, Saturday. Face value, because I’m not a tout. Up the Boro.”', money: -15, social: 12, text: 'Matchday at the Riverside. Loud, proud, perfect.' },
      'Auntie Bev (Boro)': { label: '🍲 Sunday dinner invite?', reply: '“Sunday dinner at mine, love. Yorkshire puddings the size of hats. Bring nothing.”', hunger: 60, social: 10, text: 'Bev’s Sunday dinner. You need a lie-down and a bigger belt.' },
      'Parmo Pete': { label: '🧀 Chef’s secret?', reply: '“Secret’s the béchamel, love. And garlic sauce. Always garlic sauce. Here — staff parmo.”', hunger: 55, social: 8, text: 'Staff parmo, straight from Pete. Cheese pull: elite.' },
      'Dissertation Dan': { label: '📚 Proofread swap?', reply: '“You proofread my chapter, I’ll proofread your life choices. Deal.”', skill: 'study', social: 8, text: 'Two hours of proofreading. Dan’s dissertation lives another day.' },
      'Society Sarah': { label: '🎉 Society social?', reply: '“Social Friday, SU terrace. First round’s £3.50. You’re on the list.”', social: 14, text: 'Society social. You now belong to three societies. Somehow.' },
      'Smoggie Sue': { label: '🌉 Bridge history?', reply: '“Transporter, steel, Sydney Harbour Bridge — our iron built the world, love.”', social: 8, text: 'Sue’s Boro history tour. You leave prouder than most locals.' },
      'Gym Kev (Boro)': { label: '🏋️ Spot me?', reply: '“Course, mate. Then you spot me. That’s the contract.”', energy: -10, skill: 'fitness', social: 8, text: 'Leg day with Kev. Stairs are cancelled tomorrow.' },
      'Nurse Siobhan': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Siobhan’s prescription: rest. You actually take it.' },
      'Josh (Fleecems Boro)': { label: '🏠 Any houses going?', reply: '“Southfield share, deceptively spacious, viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three houses and a dream. The dream has damp.' },
      Mei: { label: '🦆 Feed the ducks?', reply: '“Peas, not bread! The swan respects us now. Mostly.”', social: 10, text: 'Albert Park ducks, fed properly. Mei has them trained.' },
      'Bus Driver Brenda': { label: '🚌 Route secrets?', reply: '“36 at 7:40 is empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Brenda’s bus wisdom. Your commute just got civilised.' },
      'Posh Rupert (placement)': { label: '🍺 £3.50 pint tour?', reply: '“SU terrace, Swatters, then parmos. A cultural education.”', social: 12, text: 'Rupert’s Boro tour. He’s more local than the locals now.' },
    },
    chatter: {
      'parmo-palace': ['“Half or full?”', '“Garlic sauce on that?”', '“Cheese pull on table two was elite.”'],
      'su-terrace': ['“Quiz team needs a fourth.”', '“£3.50. Still can’t believe it.”', '“Deadline’s Thursday, right? RIGHT?”'],
      swatters: ['“Up the Boro.”', '“Same again, Tel?”', '“Quiz Tuesday, don’t forget.”'],
      'uni-library': ['“Is that plug socket free?”', '“Shhh.”', '“4,000 words to go. Send help.”'],
      'campus-heart': ['“Free pens at the society stall!”', '“Join us. We have snacks.”'],
      mima: ['“It’s about the Tees, apparently.”', '“Free heating though.”'],
      'boro-station': ['“Darlington train’s delayed. Obviously.”', '“Mind the seagulls.”'],
      'bus-station': ['“Does this go to town?”', '“Cheers drive.”'],
      'linthorpe-arms': ['“Roast on Sunday?”', '“Albert is in the beer garden again.”'],
      'linthorpe-cafe': ['“Flat white, love?”', '“Noticeboard says the fete’s Saturday.”'],
      'linthorpe-books': ['“Seventeen copies. Seventeen.”', '“That wedding dress is £8, you know.”'],
    },
    ladderWorth: {
      'Big Tel of Teesside': 850, 'Auntie Bev (Boro)': 2400, 'Parmo Pete': 5200, 'Dissertation Dan': 180,
      'Society Sarah': 640, 'Smoggie Sue': 3100, 'Gym Kev (Boro)': 950, 'Nurse Siobhan': 2800,
      'Josh (Fleecems Boro)': 7600, Mei: 420, 'Bus Driver Brenda': 1900, 'Posh Rupert (placement)': 12500,
    },
    council: 'Middlesbrough Council-ish',
    gossip: {
      parmo: ['“Parmo debate? Garlic sauce, obviously. Anyone saying mayo is doing it for attention.”'],
      photo: ['“Bottle of Notes photo? Classic. Everyone’s got one. Yours is a good one though.”'],
    },
    context: {
      rain: ['“Rain over the Tees again. Brolly up, chin up.”'],
      sun: ['“Fountains day. Boro in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Station coffee or Crumbs queue?”'],
      night: ['“Linthorpe Road at night. Parmo o’clock.”'],
      monday: ['“Rent day. Dan mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. SU or Swatters — choose your fighter.”'],
      friday: ['“Payday / loan day. Southfield Road is briefly rich.”'],
      weekend: ['“Matchday or Albert Park. Boro weekends done right.”'],
      strike: ['“Buses are chaos this week. Brenda’s doing her best.”'],
      heatwave: ['“Heatwave in Boro. Fountains are basically a beach now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Student house party last night. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front garden since freshers’.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Up the Boro.', 'Garlic sauce on that?', 'Fountains day, isn’t it.',
      'That’s Boro, that is.', 'Mind the seagulls.', 'Half or full?', 'See you at the SU.',
    ],
    replyKeywords: [
      { re: /parmo|garlic/i, lines: ['“Garlic sauce. Always. Half if you’re sensible, full if you’re honest.”'] },
      { re: /boro|football|match/i, lines: ['“Up the Boro! Riverside Saturday, no excuses.”'] },
      { re: /rain|weather/i, lines: ['“Tees weather. Brolly, layers, optimism.”'] },
      { re: /rent|house|landlord/i, lines: ['“Southfield shares go fast. Josh will sort you. Read the damp clause.”'] },
      { re: /uni|deadline|library/i, lines: ['“Library plug sockets are a blood sport in deadline week.”'] },
    ],
    dmKeywords: [
      { re: /parmo/i, lines: ['Parmo Palace, Linthorpe Road. Full, garlic sauce. Thank me later.'] },
      { re: /quiz/i, lines: ['Quiz Tuesday — SU terrace or Swatters. I’m in if you are.'] },
      { re: /match|boro/i, lines: ['Riverside Saturday. Up the Boro. Bring your voice.'] },
    ],
  },
};
