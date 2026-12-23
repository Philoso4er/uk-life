// Manchester — city #3. A stylised slice: Piccadilly Station and Gardens,
// the Northern Quarter (Stevenson Square, records, bars), Market Street and
// the Arndale-ish, Albert Square/Town Hall, Canal Street, the Oxford Road
// uni corridor down to Fallowfield-ish and the Curry Mile-ish, tram lines,
// a Beetham-ish tower, a wheel-ish and the canal. Business names are
// parodies (a letter changed, a word added); real streets/landmarks keep
// their names. This is a fictional, virtual Manchester for players — not
// affiliated with any real business or institution named or parodied here.
import { T, type Billboard, type Building, type CityDef, type Furn, type Home, type Job, type Station, type VenueKind } from '../city';
import type { HomeId, JobId } from '../types';

const W = 64;
const H = 60; // 48 original rows + 12 appended southern rows (Didsbury & Chorlton); existing coordinates never move

const B = (b: Building) => b;

export const buildings: Building[] = [
  // ---- Albert Square / Piccadilly row (south-facing) ----
  B({ id: 'town-hall-manc', name: 'Town Hall (Albert Square)', sign: 'TOWN HALL', kind: 'office', x: 2, y: 5, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#5d2a1a', signFg: '#f2e6d0', blurb: 'Gothic, gorgeous, and permanently surrounded by a market, a protest, or both. The clock judges the trams.' }),
  B({ id: 'central-library-manc', name: 'Central Library-ish', sign: 'CENTRAL LIBRARY-ISH', kind: 'decor', venue: 'library', x: 10, y: 5, w: 7, h: 5, door: 3, facade: '#a9785a', roof: '#4a4140', signBg: '#28334a', signFg: '#f0e6d2', blurb: 'A round reading room, free Wi-Fi, warm radiators. Students revising like their degree depends on it. It does.' }),
  B({ id: 'gallery-manc', name: 'Art Gallery-ish', sign: 'ART GALLERY-ISH', kind: 'gallery', x: 18, y: 5, w: 6, h: 5, door: 3, facade: '#e8e4d8', roof: '#2b2d33', signBg: '#111111', signFg: '#ffffff', blurb: 'Pre-Raphaelites, free entry, free heating. The gift shop sells tote bags that say MANCHESTER in a font.' }),
  B({ id: 'piccadilly', name: 'Piccadilly Station', sign: 'PICCADILLY STATION', kind: 'tube', tube: 'piccadilly', x: 34, y: 5, w: 8, h: 5, door: 4, facade: '#a8382f', roof: '#3a3a3a', signBg: '#ffffff', signFg: '#a8382f', blurb: 'Trains to everywhere, trams to everywhere else, and a departure board that lies with confidence. Mind the rain.' }),
  B({ id: 'kwik-manc', name: 'Kwik Mart Food & Wine', sign: 'KWIK MART · FOOD & WINE', kind: 'cornershop', x: 43, y: 5, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Open till late. Meal deals, chargers, single onions, purple pop, lottery dreams.' }),
  B({ id: 'fleecems-manc', name: 'Fleecems Lettings (Manc)', sign: 'FLEECEMS LETTINGS', kind: 'lettings', x: 49, y: 5, w: 5, h: 5, door: 2, facade: '#3b3b46', roof: '#5f5f66', signBg: '#7a1fa2', signFg: '#ffffff', blurb: 'Fallowfield house shares “deceptively spacious”. Every agent is called Josh. This one too.' }),
  B({ id: 'jobcentre-manc', name: 'Jobcentre Minus (Manc)', sign: 'JOBCENTRE MINUS', kind: 'jobcentre', x: 55, y: 5, w: 7, h: 5, door: 3, facade: '#d5d2c8', roof: '#6a6a70', signBg: '#00786f', signFg: '#ffffff', blurb: 'Take a ticket. Your number is 412. They are serving number 9. Some things are national.' }),

  // ---- Market Street / Northern Quarter (north-facing) ----
  B({ id: 'pret-manc', face: 'N', name: 'Prêt-à-Pricey (Manc)', sign: 'PRÊT-À-PRICEY', kind: 'cafe', x: 2, y: 14, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Artisanal everything, student discount envy. Baristas wanted: spell names wrong, with confidence.' }),
  B({ id: 'synergy-manc', face: 'N', name: 'Synergy House Manc', sign: 'SYNERGY HOUSE MANC', kind: 'office', x: 9, y: 14, w: 7, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#2d6cdf', signFg: '#ffffff', blurb: 'Call centre / uni admin temps. Somebody is microwaving fish. Headsets provided, dignity optional.' }),
  B({ id: 'crumbs-manc', face: 'N', name: 'Crumbs & Co. (Manc branch)', sign: 'CRUMBS & CO.', kind: 'bakery', x: 17, y: 14, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', awning: '#ffd23f', blurb: 'The Market Street branch. Queue of students at 8:05am, all asking for warm ones, all slightly damp.' }),
  B({ id: 'nq-records', face: 'N', name: 'Northern Quarter Records', sign: 'NQ RECORDS', kind: 'decor', venue: 'records', x: 34, y: 14, w: 6, h: 5, door: 3, facade: '#2b2118', roof: '#3d2b1f', signBg: '#f2b705', signFg: '#111111', blurb: 'Vinyl, tapes, a gig flyer wall and a listening post. Stevenson Square’s front room.' }),
  B({ id: 'nq-arms', face: 'N', name: 'The NQ Arms (Stevenson Square)', sign: 'THE NQ ARMS', kind: 'pub', x: 41, y: 14, w: 6, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Northern Quarter boozer. Quiz Tuesdays, gig posters in the loos, a dog called Vinyl.' }),
  B({ id: 'drizzle-coffee', face: 'N', name: 'Drizzle Coffee Co.', sign: 'DRIZZLE COFFEE', kind: 'cafe', x: 48, y: 14, w: 5, h: 5, door: 2, facade: '#33506a', roof: '#4b4b52', signBg: '#22384c', signFg: '#f6e7c1', awning: '#33506a', blurb: 'Independent coffee, oat everything, laptops as far as the eye can see. It is always raining outside. It is branding.' }),
  B({ id: 'fade-manc', face: 'N', name: 'Fade to Grey Barbers (Manc)', sign: 'FADE TO GREY', kind: 'barber', x: 54, y: 14, w: 5, h: 5, door: 2, facade: '#20232a', roof: '#4e4e55', signBg: '#20232a', signFg: '#ffffff', awning: '#e23b3b', blurb: 'Skin fades and strong opinions about red versus blue. New look: £12.' }),
  B({ id: 'second-chances-manc', face: 'N', name: 'Second Chances (charity shop)', sign: 'SECOND CHANCES', kind: 'decor', venue: 'charity', x: 60, y: 14, w: 3, h: 5, door: 1, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Vintage jackets, band tees from gigs nobody admits missing, and seventeen copies of the same novel.' }),

  // ---- Canal Street / Market Street south (south-facing) ----
  B({ id: 'village-ish', name: 'The Village-ish (Canal Street)', sign: 'THE VILLAGE-ISH', kind: 'pub', x: 2, y: 21, w: 7, h: 5, door: 3, facade: '#5a1c4d', roof: '#3d2b1f', signBg: '#2d0a26', signFg: '#ffd23f', blurb: 'Canal Street institution. Rainbow flags, karaoke energy, and a dog called Glitter who runs the place.' }),
  B({ id: 'glitter-tonic', name: 'Glitter & Tonic', sign: 'GLITTER & TONIC', kind: 'pub', x: 10, y: 21, w: 6, h: 5, door: 3, facade: '#7a1fa2', roof: '#4b4b52', signBg: '#55156f', signFg: '#ffffff', awning: '#e05fa8', blurb: 'Cocktails, quiz nights and a dancefloor the size of a postage stamp. Everyone is welcome. Everyone dances.' }),
  B({ id: 'gig-institute', name: 'The Gig Institute', sign: 'GIG INSTITUTE', kind: 'pub', venue: 'gig', x: 17, y: 21, w: 7, h: 5, door: 3, facade: '#1c1c22', roof: '#2b2b33', signBg: '#111111', signFg: '#e05fa8', blurb: 'Small room, big noise. Every band you love played here first, allegedly. Doors 7pm, rain queue included.' }),
  B({ id: 'arndale', name: 'Arndale-ish Centre', sign: 'ARNDALE-ISH CENTRE', kind: 'cornershop', x: 34, y: 21, w: 8, h: 5, door: 4, facade: '#7a6a55', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffffff', blurb: 'Shops, a food court, and a man selling phone cases since 2009. It’s warm and dry. In Manchester, that counts double.' }),
  B({ id: 'ladbroke-manc', name: 'LadBroke Bookmakers', sign: 'LADBROKE · BETS', kind: 'bookies', x: 43, y: 21, w: 5, h: 5, door: 2, facade: '#123b2a', roof: '#504a5a', signBg: '#0f7a3d', signFg: '#ffffff', blurb: 'Derby accas, virtual greyhounds, and a cashier who will cut you off for your own good.' }),
  B({ id: 'puregrind-manc', name: 'PureGrind 24/7 (Manc)', sign: 'PUREGRIND 24/7', kind: 'gym', x: 49, y: 21, w: 6, h: 5, door: 3, facade: '#2b2d33', roof: '#4f4545', signBg: '#ff6a00', signFg: '#111111', blurb: 'Student gym. The squat rack is occupied. It is always occupied. Join anyway.' }),
  B({ id: 'pfc-manc', name: 'PFC · Piccadilly Fried Chicken', sign: 'PFC FRIED CHICKEN', kind: 'chicken', x: 56, y: 21, w: 6, h: 5, door: 3, facade: '#c9221f', roof: '#55555c', signBg: '#c9221f', signFg: '#ffe066', awning: '#ffe066', blurb: 'Two wings and chips for less than a tram fare. Gravy on everything, as is northern law.' }),

  // ---- Oxford Road uni corridor (north-facing) ----
  B({ id: 'manc-uni-library', face: 'N', name: 'Manc Uni Library', sign: 'MANC UNI LIBRARY', kind: 'uni', x: 2, y: 30, w: 8, h: 5, door: 4, facade: '#3d5a80', roof: '#2b3a4a', signBg: '#e63946', signFg: '#ffffff', blurb: 'Open all hours in deadline week. Plug sockets are a blood sport. Shhh.' }),
  B({ id: 'su-manc', face: 'N', name: 'The SU Bar (Oxford Road)', sign: 'SU BAR', kind: 'pub', x: 11, y: 30, w: 7, h: 5, door: 3, facade: '#274b73', roof: '#3d2b1f', signBg: '#12304f', signFg: '#ffd23f', blurb: 'Student union bar. £4.50 pints, quiz Tuesdays, and a dog called Tram who runs the place.' }),
  B({ id: 'lecture-manc', face: 'N', name: 'Manc Uni Lecture Block', sign: 'LECTURE BLOCK', kind: 'uni', x: 19, y: 30, w: 6, h: 5, door: 3, facade: '#8c99a6', roof: '#47525e', signBg: '#3d5a80', signFg: '#ffffff', blurb: 'Lectures, seminars and a jobs board full of flyering. Nobody checks the register.' }),
  B({ id: 'met-uni', face: 'N', name: 'Met-ish Uni', sign: 'MET-ISH UNI', kind: 'uni', x: 34, y: 30, w: 7, h: 5, door: 3, facade: '#e8e4d8', roof: '#3d5a80', signBg: '#f2b705', signFg: '#111111', blurb: 'The other uni. Society stalls, free pens, and a rivalry with Manc Uni that is mostly about the SU bar.' }),
  B({ id: 'city-flat', face: 'N', name: 'City centre flat', sign: 'CITY CENTRE FLAT', kind: 'home', homeId: 'studio', x: 42, y: 30, w: 7, h: 5, door: 3, facade: '#7fa3b8', roof: '#2e3f4f', signBg: '#20304a', signFg: '#ffffff', blurb: 'Your own front door in the centre. Tram stop outside, takeaway downstairs, rain included.' }),
  B({ id: 'premium-flat', face: 'N', name: 'Premium flat (Deansgate-ish)', sign: 'PREMIUM FLAT', kind: 'home', homeId: 'onebed', x: 50, y: 30, w: 8, h: 5, door: 4, facade: '#c9c0ad', roof: '#3f4652', signBg: '#111111', signFg: '#d6b25e', blurb: 'Premium flat: concierge, gym nobody uses, and a view of the tower-ish through the drizzle.' }),

  // ---- Fallowfield-ish / Curry Mile-ish (south-facing) ----
  B({ id: 'fallowfield-sofa', name: "Mo's sofa · Fallowfield-ish", sign: 'FALLOWFIELD-ISH', kind: 'home', homeId: 'sofa', x: 2, y: 36, w: 7, h: 5, door: 3, facade: '#b5654a', roof: '#4f4545', signBg: '#2b2b2b', signFg: '#f2f2f2', blurb: "Your mate Mo's student house. The sofa has a dent shaped like you and smells faintly of kebab." }),
  B({ id: 'fallowfield-share', name: 'Fallowfield-ish house share', sign: 'HOUSE SHARE', kind: 'home', homeId: 'flatshare', x: 10, y: 36, w: 7, h: 5, door: 3, facade: '#c27a55', roof: '#4f4545', signBg: '#1f3b2c', signFg: '#e9f5e1', blurb: 'Five bedrooms, one bathroom, a rota nobody follows. The 142 stops outside, eventually.' }),
  B({ id: 'spin-manc', name: 'Spin City Launderette (Manc)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 18, y: 36, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. Students wash everything they own in one go, monthly.' }),
  B({ id: 'kwik-fallow', name: 'Kwik Mart (Fallowfield-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 24, y: 36, w: 5, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the student streets. Milk, bread, emergency purple pop.' }),
  B({ id: 'curry-mile', name: 'Curry Mile-ish Kebab House', sign: 'CURRY MILE-ISH', kind: 'takeaway', venue: 'kebab', x: 34, y: 36, w: 7, h: 5, door: 3, facade: '#14532d', roof: '#55555c', signBg: '#14532d', signFg: '#f2b705', awning: '#f2b705', blurb: 'Rice and three, kebabs, pie barms. Both sauces. Rider HQ for the Oxford Road corridor.' }),
  B({ id: 'depot-manc', name: 'Tram & Bus Depot', sign: 'TRAM & BUS DEPOT', kind: 'tube', venue: 'busgarage', tube: 'depot-manc', x: 42, y: 36, w: 8, h: 5, door: 4, facade: '#8b2222', roof: '#3c3f44', signBg: '#f2b705', signFg: '#111111', blurb: 'Home of the 142 and the trams. Drivers wanted. Must tolerate “does this go to town?” on a bus that says MANCHESTER.' }),
  B({ id: 'terrace-manc1', name: 'Fallowfield Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 51, y: 36, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Student terrace. Bins out on the wrong day, every week, with confidence.' }),
  B({ id: 'terrace-manc2', name: 'Fallowfield Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 57, y: 36, w: 5, h: 5, door: 2, facade: '#a85a45', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'A sofa in the front garden. It has been there since freshers’ week. It lives there now.' }),

  // ---- Didsbury & Chorlton (appended district, south of the canal; north-facing) ----
  B({ id: 'didsbury-books', face: 'N', name: 'Didsbury-ish Books & Charity', sign: 'BOOKS & CHARITY', kind: 'decor', venue: 'charity', x: 2, y: 50, w: 6, h: 5, door: 3, facade: '#3f8f6a', roof: '#57575d', signBg: '#ffffff', signFg: '#3f8f6a', blurb: 'Charity-shop gold: first editions, a wedding dress, and a jumper that definitely belonged to a lecturer.' }),
  B({ id: 'burton-cafe', face: 'N', name: 'Burton Road-ish Café', sign: 'BURTON ROAD-ISH CAFÉ', kind: 'cafe', x: 9, y: 50, w: 6, h: 5, door: 3, facade: '#7b1730', roof: '#4b4b52', signBg: '#7b1730', signFg: '#f6e7c1', awning: '#7b1730', blurb: 'Leafy high-street café. Flat whites, prams in formation, laptops writing the next big thing.' }),
  B({ id: 'chorlton-deli', face: 'N', name: 'Chorlton-ish Deli & Grocer', sign: 'CHORLTON-ISH DELI', kind: 'cornershop', x: 16, y: 50, w: 6, h: 5, door: 3, facade: '#2f8f4e', roof: '#55585e', signBg: '#14532d', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Sourdough, olives, emergency oat milk and a cheese counter with strong opinions.' }),
  B({ id: 'didsbury-arms', face: 'N', name: 'The Didsbury-ish Arms', sign: 'DIDSBURY-ISH ARMS', kind: 'pub', x: 34, y: 50, w: 7, h: 5, door: 3, facade: '#4a2c14', roof: '#3d2b1f', signBg: '#2d1a0a', signFg: '#e4c46a', blurb: 'Leafy local. Sunday roasts, quiz Tuesdays, and a dog called Moss who runs the beer garden.' }),
  B({ id: 'spin-didsbury', face: 'N', name: 'Spin City Launderette (Didsbury-ish)', sign: 'SPIN CITY LAUNDERETTE', kind: 'decor', venue: 'launderette', x: 42, y: 50, w: 5, h: 5, door: 2, facade: '#4aa3c7', roof: '#5a5d63', signBg: '#ffffff', signFg: '#1b6d8f', blurb: 'One machine works. The other is “resting”. Students from Fallowfield-ish make the pilgrimage.' }),
  B({ id: 'terrace-dids1', face: 'N', name: 'Didsbury-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 48, y: 50, w: 5, h: 5, door: 2, facade: '#b5654a', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bay windows, a skip, and a house price that makes Fallowfield-ish students go quiet.' }),
  B({ id: 'terrace-dids2', face: 'N', name: 'Chorlton-ish Terrace', sign: '', kind: 'decor', venue: 'terrace', x: 54, y: 50, w: 5, h: 5, door: 2, facade: '#c27a55', roof: '#4f4545', signBg: '#000', signFg: '#fff', blurb: 'Bikes in the hall, herbs on the step, bins out on the correct day. Show-offs.' }),
  B({ id: 'kwik-didsbury', face: 'N', name: 'Kwik Mart (Didsbury-ish)', sign: 'KWIK MART', kind: 'cornershop', x: 59, y: 50, w: 4, h: 5, door: 2, facade: '#2f8f4e', roof: '#55585e', signBg: '#d92b2b', signFg: '#ffffff', awning: '#2f8f4e', blurb: 'Corner shop for the leafy streets. Milk, bread, emergency purple pop.' }),
];

const spot = (id: string, venue: VenueKind, name: string, x: number, y: number, emoji: string, blurb: string): Building => ({ id, name, sign: '', kind: 'spot', venue, x, y, w: 0, h: 0, door: 0, facade: '#000', roof: '#000', signBg: '#000', signFg: '#fff', blurb, emoji });
export const spots: Building[] = [
  spot('piccadilly-gardens', 'plaza', 'Piccadilly Gardens', 26.5, 19.6, '⛲', 'Fountains, market stalls, tram bells and pigeons with main-character energy. The meeting point of Manchester.'),
  spot('stevenson-square', 'plaza', 'Stevenson Square', 46.5, 13.4, '🎨', 'Northern Quarter heart: street art, bar terraces, and someone filming a gig poster for the grid.'),
  spot('albert-square', 'plaza', 'Albert Square', 8.5, 10.4, '🏛️', 'Town Hall, market stalls and a statue judging everyone equally. Christmas markets start here, spiritually, in October.'),
  spot('market-street', 'landmark', 'Market Street', 28.5, 23.5, '🛍️', 'Shops, buskers, tram tracks and the great British shuffle. Mind the tram, mind the rain, mind the queue.'),
  spot('canal-street', 'landmark', 'Canal Street', 13.5, 26.4, '🌈', 'The Village: bars along the canal, flags everywhere, karaoke drifting over the water. Everyone welcome.'),
  spot('tramstop-gardens', 'tramstop', 'Piccadilly Gardens Tram Stop', 32.5, 19.6, '🚊', 'Trams to everywhere, eventually. The board says 2 minutes. The board is an optimist.'),
  spot('tramstop-market', 'tramstop', 'Market Street Tram Stop', 29.5, 13.4, '🚊', 'Yellow trams, wet platform, someone with a Crumbs bag. Manchester in one frame.'),
  spot('busstop', 'busstop', '142 Bus Stop (Oxford Road)', 32.5, 35.4, '🚌', 'Route 142: Piccadilly, Oxford Road, uni, Fallowfield-ish. Every 8 minutes, allegedly. Sometimes three at once.'),
  spot('pond', 'pond', 'Canal Basin Ducks', 11.5, 44.6, '🦆', 'Canal ducks, a narrowboat, and a swan with a criminal record. Peas, not bread.'),
  spot('bandstand', 'bandstand', 'Castlefield-ish Bowl', 51.5, 46.8, '🎸', 'Outdoor bowl by the canal. Gigs in summer, five-a-side the rest of the year, jumpers for goalposts.'),
  spot('beetham-view', 'landmark', 'Beetham-ish Tower (view)', 7.5, 4.5, '🏙️', 'The tower-ish over Deansgate-ish. It hums in high wind, allegedly. It definitely looms.'),
  spot('wheel-view', 'landmark', 'The Wheel-ish (view)', 54.5, 4.5, '🎡', 'The big wheel-ish. Best view of the rain in Manchester, which is saying something.'),
  spot('tramstop-didsbury', 'tramstop', 'Didsbury-ish Tram Stop', 32.5, 49.4, '🚊', 'End of the line south. Leafy, calm, and the board still says 2 minutes. The board is an optimist.'),
  spot('fletcher-moss', 'landmark', 'Fletcher Moss-ish Gardens', 46.5, 58.6, '🌿', 'Botanical calm by the river-ish: rockeries, rare trees, and dog walkers who know every path.'),
  spot('chorlton-green', 'landmark', 'Chorlton-ish Green', 10.5, 58.6, '🌳', 'Village green energy inside the city: cricket-ish, picnics, and one very confident squirrel.'),
];
export const places: Building[] = [...buildings, ...spots];

export const billboards: Billboard[] = [
  { id: 'bb-piccadilly', name: 'Piccadilly Forecourt Panel', x: 35, y: 4.1, w: 5, h: 1.8, price: 25, footfall: '~16,000 commuters & students / week', blurb: 'Everyone arriving in Manchester stares at it while the train doors think about opening.' },
  { id: 'bb-gardens', name: 'Piccadilly Gardens 48-Sheet', x: 19.5, y: 18.9, w: 5, h: 1.9, price: 25, footfall: '~18,000 shoppers & tram-watchers / week', blurb: 'Freestanding by the fountains. Pigeon-proof, unlike your chips.' },
  { id: 'bb-nq', name: 'Stevenson Square Gable', x: 44, y: 4.1, w: 5, h: 1.9, price: 25, footfall: '~11,000 gig-goers & crate-diggers / week', blurb: 'Above the square. Peak dwell time: Friday, 9pm–2am.' },
  { id: 'bb-market', name: 'Market Street Panel', x: 34.5, y: 20.1, w: 5, h: 1.9, price: 25, footfall: '~15,000 shoppers / week', blurb: 'On the shuffle route. They cannot avoid it. They have tried.' },
  { id: 'bb-oxford', name: 'Oxford Road Panel', x: 19.5, y: 29.1, w: 5, h: 1.8, price: 25, footfall: '~12,000 students / week', blurb: 'Society stalls below, your brand above. Free pens not included.' },
  { id: 'bb-canal', name: 'Canal Towpath Panel', x: 54, y: 40.1, w: 5, h: 2, price: 25, footfall: '~9,000 dog walkers & joggers / week', blurb: 'At the canal gate. Rain-proof, unlike everyone walking past it.' },
  { id: 'bb-didsbury', name: 'Burton Road-ish Panel', x: 44, y: 49.1, w: 5, h: 1.8, price: 25, footfall: '~8,000 café-goers & dog walkers / week', blurb: 'Over the leafy high street. Pram traffic alone justifies it.' },
];

export const stations: Station[] = [
  { id: 'piccadilly', name: 'Piccadilly Station', line: 'Trains & trams', color: '#a8382f' },
  { id: 'tramstop-gardens', name: 'Piccadilly Gardens', line: 'Met-ish tram', color: '#f2b705' },
  { id: 'tramstop-market', name: 'Market Street', line: 'Met-ish tram', color: '#f2b705' },
  { id: 'depot-manc', name: 'Tram & Bus Depot', line: '142 & trams', color: '#14532d' },
  { id: 'tramstop-didsbury', name: 'Didsbury-ish', line: 'Met-ish tram', color: '#f2b705' },
];
export const MANC_FARE = 2;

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
  // North apron: skyline backdrop (tower-ish, wheel-ish) over a city square
  fill(0, 3, W - 1, 4, T.Plaza);
  // Piccadilly / Albert Square street
  fill(0, 10, W - 1, 10, T.Pave);
  fill(0, 11, W - 1, 12, T.Road);
  fill(0, 13, W - 1, 13, T.Pave);
  // Piccadilly Gardens / Market Street plaza
  fill(0, 19, W - 1, 20, T.Plaza);
  fill(24, 14, 28, 25, T.Plaza);
  // Gardens lawns either side of the central walkway
  fill(24, 14, 25, 17, T.Grass);
  fill(27, 14, 28, 17, T.Grass);
  // Canal Street / Oxford Road street
  fill(0, 26, W - 1, 26, T.Pave);
  fill(0, 27, W - 1, 28, T.Road);
  fill(0, 29, W - 1, 29, T.Pave);
  // Oxford Road student strip / Fallowfield-ish
  fill(0, 35, W - 1, 35, T.Pave);
  fill(0, 41, W - 1, 41, T.Pave);
  // Market Street → Oxford Road: the north–south spine (tram tracks, no through traffic)
  fill(29, 4, 29, 41, T.Pave);
  fill(32, 4, 32, 41, T.Pave);
  fill(30, 4, 31, 41, T.Road);
  fill(29, 11, 32, 12, T.Road);
  fill(29, 27, 32, 28, T.Road);
  // Canal basin park: hedge with gates, towpaths, basin, bowl, canal strip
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
  // ---- Didsbury & Chorlton (appended rows 48–59; nothing above row 48 moves) ----
  fill(50, 47, 51, 47, T.Path); // east canal bridge
  fill(0, 48, W - 1, 48, T.Path); // towpath
  fill(0, 49, W - 1, 49, T.Pave); // high-street pavement (doors face north onto it)
  fill(0, 55, W - 1, 55, T.Pave);
  fill(0, 56, W - 1, 57, T.Road); // Burton Road-ish
  fill(0, 58, W - 1, 58, T.Pave);
  fill(0, 59, W - 1, 59, T.Grass); // Fletcher Moss-ish / green edge
  fill(29, 48, 29, 58, T.Pave); // tram spine continues south
  fill(32, 48, 32, 58, T.Pave);
  fill(30, 49, 31, 58, T.Road);
  fill(29, 56, 32, 57, T.Road);
  fill(23, 50, 28, 54, T.Plaza); // market square west of the tram spine
  fill(0, 50, 1, 54, T.Pave);
  fill(63, 50, 63, 54, T.Pave);
  // Buildings
  for (const b of buildings) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, T.Building);
  // Billboard legs at Piccadilly Gardens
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
  const parkTrees = [
    [2, 43], [4, 45], [2, 46], [20, 43], [24, 44], [22, 46], [36, 43], [40, 44], [44, 43], [58, 43],
    [60, 45], [56, 44], [38, 45], [26, 43], [46, 45], [6, 43], [34, 43], [62, 44],
  ];
  parkTrees.forEach(([x, y]) => addTree(x, y, 0.8 + ((x * 7 + y) % 3) * 0.1));
  [59, 61].forEach((x) => addTree(x, 38, 0.7));
  addTree(24, 15, 0.7); addTree(28, 16, 0.7); addTree(25, 17, 0.6); addTree(27, 14, 0.6);
  [2, 6, 14, 20, 26, 38, 44, 52, 58, 62].forEach((x) => addTree(x, 59, 0.85));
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
  [[26.5, 19.2], [30.5, 16], [30.5, 33], [14, 44], [51, 44], [8, 4.4], [56, 4.4]].forEach(([x, y]) => lamps.push({ x, y }));
  benches.push({ x: 25, y: 18.4 }, { x: 27.5, y: 21.4 }, { x: 24.5, y: 19.4 }, { x: 14, y: 20.4 }, { x: 20, y: 44 }, { x: 44, y: 45.6 }, { x: 56, y: 45.6 }, { x: 30.5, y: 38 }, { x: 12, y: 58.4 }, { x: 46, y: 58.4 }, { x: 20, y: 48.4 });
})();

const doorFront = (b: Building) => (b.kind === 'spot' ? { x: b.x, y: b.y } : { x: b.x + b.door + 0.5, y: b.face === 'N' ? b.y - 0.55 : b.y + b.h + 0.55 });
export const SPAWN = doorFront(buildings.find((b) => b.id === 'piccadilly')!); // outside Piccadilly Station
const buildingById = (id: string) => places.find((b) => b.id === id)!;

export const deliveryDoors: { name: string; x: number; y: number }[] = [
  ...buildings.filter((b) => b.kind === 'home' || b.id.startsWith('terrace') || b.kind === 'uni').map((b) => ({ name: b.name.replace("Mo's sofa · ", ''), ...doorFront(b) })),
  { name: 'Canal towpath bench', x: 44, y: 45.4 },
  { name: 'The library steps', ...doorFront(buildingById('central-library-manc')) },
  { name: 'Fletcher Moss-ish bench', x: 46, y: 58.4 },
];

export const NPC_SPOTS = [
  ...buildings.filter((b) => b.kind !== 'home').map(doorFront),
  ...spots.map(doorFront),
  { x: 26, y: 20 }, { x: 46, y: 13.4 }, { x: 30.5, y: 24 }, { x: 20, y: 44 }, { x: 44, y: 45.4 },
];

// ------------------------------------------------------------------ homes (rents between Boro and Peckwell)
export const HOMES: Record<HomeId, Home> = {
  sofa: { id: 'sofa', name: "Mo's sofa", building: 'fallowfield-sofa', rent: 0, councilTax: 0, sleepEnergy: 75, sleepMood: -6, landlord: 'Mo', pitch: 'Free, if you count your dignity as free. Mo pays the council tax and mentions it often.', dampRate: 0 },
  flatshare: { id: 'flatshare', name: 'Room, Fallowfield-ish house share', building: 'fallowfield-share', rent: 125, councilTax: 17, sleepEnergy: 100, sleepMood: 0, landlord: 'Josh (Fleecems Manc)', pitch: 'Student house share in Fallowfield-ish. Bills not included. Prepayment meter. Window faces a wall.', dampRate: 9 },
  studio: { id: 'studio', name: 'City centre flat', building: 'city-flat', rent: 210, councilTax: 24, sleepEnergy: 100, sleepMood: 8, landlord: 'CityLets-ish', pitch: 'Your own front door in the centre! Tram outside, takeaway downstairs, key meter by the door.', dampRate: 6 },
  onebed: { id: 'onebed', name: 'Premium flat, Deansgate-ish', building: 'premium-flat', rent: 340, councilTax: 34, sleepEnergy: 100, sleepMood: 20, landlord: 'Marcus-ish (Concierge)', pitch: 'Premium flat with concierge, a gym nobody uses, and tower-ish views through the drizzle.', dampRate: 2 },
};

// ------------------------------------------------------------------ jobs (pay between Boro and Peckwell)
// Four hand-written jobs; Tier 3 template careers fill this out to sixteen in cities/index.ts.
export const JOBS: Partial<Record<JobId, Job>> = {
  barista: { id: 'barista', title: 'Barista', titles: ['Barista', 'Senior Barista', 'Shift Lead', 'Assistant Manager', 'Store Manager'], employer: 'Prêt-à-Pricey (Manc)', building: 'pret-manc', pay: 47, hours: 4, unlockShifts: 0, energy: 22, hunger: 16, desc: 'Make oat flat whites for students who are “literally dying”. Spell their names wrong.' },
  rider: { id: 'rider', title: 'Curry Rider', titles: ['Curry Rider', 'Rider (has a better bike)', 'Top Rider', 'Dispatch Lead', 'Head of Sauce Logistics'], employer: 'Curry Mile-ish Kebab House', building: 'curry-mile', pay: 0, hours: 3, unlockShifts: 0, energy: 26, hunger: 18, desc: 'Cycle rice and three to doors around Manchester. Paid per drop, plus tips if it’s still hot through the rain.' },
  temp: { id: 'temp', title: 'Office Temp', titles: ['Office Temp', 'Admin Assistant', 'Executive Assistant', 'Project Coordinator', 'Head of Synergy Manc'], employer: 'Synergy House Manc', building: 'synergy-manc', pay: 61, hours: 5, unlockShifts: 1, energy: 20, hunger: 18, desc: 'Triage the inbox. Reply to the boss, archive the cake emails, report the phishing.' },
  bus: { id: 'bus', title: 'Tram & Bus Driver', titles: ['Tram & Bus Driver', 'Senior Driver', 'Route Specialist', 'Depot Supervisor', 'Controller of the 142'], employer: 'Tram & Bus Depot', building: 'depot-manc', pay: 78, hours: 6, unlockShifts: 3, energy: 28, hunger: 22, desc: 'Drive the 142 down Oxford Road. Stop at the stops. Answer “does this go to town?” with saintly patience.' },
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
  P('Auntie Maz', '#e05fa8', 'Piccadilly Gardens’ unofficial mayor. Knows everyone, feeds everyone, owns three umbrellas.',
    ['Gardens fountains are on, loves. Sun’s out for ten minutes, get down here ☀️', 'If you’re new to Manchester: rice and three first, questions later. Both sauces.', 'Canal looking gorgeous. Ducks fed (peas!), soul fed.'],
    ['That’s the spirit, love xx', 'Kettle’s on if you need it.', 'Manchester looks after its own.'],
    ['You look new, love. Or wet. Both fixable here.', 'I’m Maz. I know where every tram goes and who everyone is.'],
    ['Welcome to Manchester, love! Station, Gardens, rice and three — that’s your first day sorted.', 'Fountains at lunch if the rain behaves. Bring chips, guard them from pigeons.']),
  P('Red Baz', '#c9221f', 'Red side, through and through. Derby week he is unbearable. Other weeks: also unbearable.',
    ['Derby week. Red side, obviously. Blue Sal owes me a pint and she knows it.', 'Tram delayed AGAIN. I’ve written to everyone. EVERYONE.', 'Rice and three rankings update: still elite. That is the update.'],
    ['Red side. That’s the comment.', 'Seen worse. We don’t talk about it.', 'Cheers drive.'],
    ['Red side, me. Through and through. You?', 'You want derby opinions or kebab recommendations? I do both, loudly.'],
    ['Derby Saturday. NQ Arms. You coming or what? Sal’s buying if we win.', 'Pigeon took my chips in the Gardens again. Twice this week.']),
  P('Blue Sal', '#3a6fd8', 'Blue side, market trader, Baz’s best mate and worst enemy. Sells scarves in both colours, no judgement.',
    ['Market day! Stall’s up, rain’s holding off, derby week nerves are REAL.', 'Blue side, obviously. Baz still owes me a pint from the last one.', 'Stevenson Square in the sun for four minutes. We take what we’re given.'],
    ['Blue side. Next question.', 'That’s Manchester, that is.', 'Cheers, love.'],
    ['Blue side, me. Don’t let Baz tell you otherwise.', 'Market stall, Gardens side. I’ll sort you a scarf. Either colour.'],
    ['Derby Saturday, NQ Arms. Baz is buying when we win. Again.', 'Market day Saturday — come find the stall, I’ll keep you a good spot.']),
  P('Tram Driver Deb', '#f2b705', 'Drives the trams and the 142. Has seen everything twice. Cheers drive is her love language.',
    ['Trams running on time today. Frame this post.', '“Does this go to town?” — the tram says MANCHESTER, love. MANCHESTER.', 'Pensioner gave me a mint at Market Street. Day made.'],
    ['Cheers drive. (It’s me. I’m drive.)', 'Tap in, angels.', 'Mind the doors, loves.'],
    ['Tram to town, love? Hop on, mind the gap and the rain.', 'I’ve driven this route 12 years. I know where everyone lives.'],
    ['Shift swap Saturday? Derby traffic is a war zone.', 'You’re a regular now. I’d wait if I saw you running. Don’t tell.']),
  P('Indie Izzy', '#2b2118', 'NQ records oracle and gig promoter. If it’s loud and in a small room, Izzy booked it.',
    ['Gig tonight at the Institute. Support act is unreal. Doors 7, queue in the rain like everyone else.', 'New vinyl in. Listening post is free. Come hear your new favourite band.', 'Stevenson Square, golden minute. Manchester really said “main character”.'],
    ['Guestlist? Maybe. Be nice.', 'That’s going on the flyer wall.', 'Iconic behaviour honestly.'],
    ['Which gigs are you going to? Wrong answers only, I’ll fix it.', 'I have a clipboard and a guestlist and I’m not afraid to use either.'],
    ['Institute Friday. You’re on the list. No appeals.', 'Records shop Saturday — I’ll put aside that pressing you wanted.']),
  P('Loan-Day Liam', '#2f8f4e', 'Fallowfield-ish student. Rich for 48 hours a term. The 142 knows him by name.',
    ['LOAN DAY. Rice and three, new trainers, and I am briefly a functioning adult.', '142 was three buses at once today. All full. All mine, emotionally.', 'SU quiz team needs one more. Must know capital cities and 00s bangers.'],
    ['Loan day, mate. Loan day.', 'That’s going in the house group chat.', 'We move. Eventually.'],
    ['You Fallowfield too? The 142 solidarity is real.', 'Loan dropped. I am rich until Thursday. Choose your fighter.'],
    ['Quiz Tuesday at the SU. You’re on the team. No appeals.', 'House party Friday, Fallowfield. Bring your own chair.']),
  P('Final-Year Freya', '#3d5a80', 'Final year, Manc Uni. Dissertation: 4,000 words done, 6,000 to go, vibes immaculate.',
    ['Library at 3am hits different. Send snacks.', 'Deadline week. I have become one with the library plug socket.', 'Oxford Road in the rain, headphones on. Main character of a sad indie film.'],
    ['Cite it or it didn’t happen.', 'Plug socket’s mine, mate. Always.', 'We move. Eventually.'],
    ['Final year. Dissertation’s nearly there. How’s your life?', 'You look like you need the library. Warm, quiet, plug sockets.'],
    ['Library all-nighter? I’ll bring the charger.', 'Society social Friday — first round’s £4.50, you’re welcome.']),
  P('Rice-and-Three Ravi', '#14532d', 'Curry Mile-ish counter legend. Judges your three choices, then nods. The nod is everything.',
    ['Lamb, chicken, dhal. That’s the order. I don’t make the rules. (I make the rules.)', 'Both sauces. Always both sauces. This is the post.', 'Rainy night queue out the door. Manchester knows.'],
    ['Both sauces on that?', 'Rice and three? Choose wisely.', 'Respect the dhal.'],
    ['You smell that? That’s the good stuff, love. That’s home.', 'First rice and three? On the house of my heart. Not the till. The till is strict.'],
    ['Hotshot Friday. Extra chilli is in. Tell no one.', 'Rider shift going spare if you fancy the bike.']),
  P('Glitter Gary', '#7a1fa2', 'Canal Street host. Karaoke royalty, quizmaster, and the Village’s unofficial mayor.',
    ['Canal Street Friday: karaoke, glitter, and Glitter the dog in a bow tie. Perfection.', 'Quiz night at the Village-ish. Team names must be filthy or clever. Ideally both.', 'Rain over the canal again. Character building, darling.'],
    ['Darling. Obviously.', 'That’s Canal Street, that is.', 'Cheers, love.'],
    ['Welcome to the Village, darling. Everyone’s welcome, everyone dances.', 'Karaoke list is open. Choose your fighter.'],
    ['Quiz Thursday at the Village-ish. You’re on my team. No appeals.', 'Canal walk Sunday? Slow pace, good gossip, ducks.']),
  P('Josh (Fleecems Manc)', '#7a1fa2', 'Lettings agent. “Deceptively spacious” is a term of art. All the Joshes know each other.',
    ['JUST LISTED: Fallowfield-ish. Deceptively spacious. Viewing slots going fast!!', 'Landlords: Manchester student demand is UP. Call Josh. (Me. I’m Josh.)', 'The damp is “character”. The rent is “competitive”. The viewing is “now”.'],
    ['Viewing Thursday?', 'It’ll go by Friday, honestly.', 'Character. That’s what we call it.'],
    ['Looking for a house? I have houses. I have so many houses.', 'Fallowfield-ish, mate. Student heartland. I’ll get you in.'],
    ['That Fallowfield share? Still free. For now. Tick tock.', 'Deposit’s just a formality. A big one. But a formality.']),
  P('Night-Shift Nadia', '#0e7c86', 'Nights at the hospital, mornings on the canal towpath. Powered by tea and spite (affectionate).',
    ['Night shift done. Canal towpath, bench, tea, silence. Perfect.', 'Wash your hands. Yes, you. Reading this. Now.', 'Rice and three after nights should be prescription-only. I said what I said.'],
    ['Sleep is medicine. Take some.', 'Hydrate, love.', 'That’s above my pay grade and below my patience.'],
    ['You look tired. I’m a nurse, I’m allowed to say that.', 'Tea first. Then we’ll sort your life out.'],
    ['Canal walk after my shift? Slow pace, good gossip.', 'Look after yourself, yeah? Doctor’s orders via me.']),
  P('Mo', '#b5654a', 'Your Fallowfield-ish sofa landlord. Graduated, never left, runs the house group chat like a benevolent dictator.',
    ['Sofa tenant pays rent in washing up and emotional support. Fair trade.', '142 solidarity: three buses, all full, we walk in the rain like heroes.', 'House meeting tonight. Bins, bathroom rota, and who ate my labelled cheese.'],
    ['Sofa’s free, mate. Always.', 'Bins are Tuesday. Probably.', 'We move. Eventually.'],
    ['You’re on my sofa, so we’re basically family now.', 'Fallowfield rules: label your cheese, respect the rota, fear the 142.'],
    ['Sofa’s yours as long as you need, mate. Just don’t eat my labelled cheese.', 'Curry Mile run Friday? Ravi knows our order.']),
];

// Pub interiors: Peckwell layout, Manchester staff/sign/dog.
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

export const MANCHESTER: CityDef = {
  id: 'manchester',
  name: 'Manchester',
  shortName: 'Manchester',
  tagline: 'Rain, trams, rice and three. £4.50 pints.',
  size: { w: W, h: H },
  travelFare: MANC_FARE,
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
  economy: { pint: 4.5, fare: MANC_FARE, currencyLabel: 'tram pass', rentScale: 0.75 },
  strings: {
    moveIn: 'Move to Manchester',
    bank: 'Manc Bank-ish',
    busRoute: '142',
    busBlind: '142 MANCHESTER',
    feedPlaceholders: ['What’s happening in Manchester?', 'Tram verdicts only…', 'Red or blue?', 'Tell the 142 how you feel…'],
    parkSigns: [
      { x: 11, y: 42.6, title: 'THE CANAL', sub: 'Ducks: peas, not bread' },
      { x: 51, y: 42.6, title: 'CASTLEFIELD-ISH', sub: 'Bowl · canal · five-a-side' },
    ],
    ducksGoal: 'Feed the canal ducks (peas, not bread)',
  },
  channel: 'uklife:manchester',
  backdrop: {
    tower: { x: 4, label: 'BEETHAM-ISH TOWER' },
    wheel: { x: 58, label: 'THE WHEEL-ISH' },
    tram: [
      { points: [[30.5, 4], [30.5, 58]] },
      { points: [[63, 19.6], [30.5, 19.6]] },
    ],
    labels: [
      { x: 14, y: 10.75, text: 'ALBERT SQUARE' },
      { x: 48, y: 10.75, text: 'NORTHERN QUARTER' },
      { x: 26.5, y: 18.6, text: 'PICCADILLY GARDENS' },
      { x: 30.5, y: 16.5, text: 'MARKET ST', size: 10 },
      { x: 13, y: 26.75, text: 'CANAL STREET' },
      { x: 30.5, y: 33, text: 'OXFORD RD', size: 10 },
      { x: 16, y: 35.7, text: 'FALLOWFIELD-ISH' },
      { x: 46, y: 35.7, text: 'CURRY MILE-ISH' },
      { x: 44, y: 44.2, text: 'THE CANAL' },
      { x: 14, y: 49.7, text: 'DIDSBURY & CHORLTON' },
      { x: 46, y: 58.7, text: 'FLETCHER MOSS-ISH', size: 10 },
    ],
  },
  fakeAds: [
    { head: 'CURRY MILE-ISH', sub: 'Rice & three · both sauces, obviously', bg: ['#14532d', '#0d3a1f'], fg: '#f2b705' },
    { head: 'RIDE THE TRAM', sub: 'Every 12 minutes* (*allegedly)', bg: ['#f2b705', '#c99300'], fg: '#111111' },
    { head: 'FLEECEMS MANC', sub: 'Deceptively spacious · ask for Josh', bg: ['#7a1fa2', '#55156f'], fg: '#ffffff' },
    { head: 'GIG INSTITUTE', sub: 'Doors 7pm · rain queue included', bg: ['#1c1c22', '#0d0d11'], fg: '#e05fa8' },
    { head: 'PUREGRIND 24/7', sub: 'Student deal · squat rack not included', bg: ['#ff6a00', '#cc5500'], fg: '#111111' },
    { head: 'MANCHESTER COUNCIL-ISH', sub: 'Bin day is Tuesday. Probably.', bg: ['#1f3b2c', '#14271c'], fg: '#e9f5e1' },
    { head: 'DIDSBURY-ISH BOOKS', sub: 'Charity-shop gold · wedding dress £8', bg: ['#3f8f6a', '#2c6b4f'], fg: '#ffffff' },
  ],
  guide: { bakery: 'crumbs-manc', jobcentre: 'jobcentre-manc', pub: 'su-manc', bakeryName: 'Crumbs & Co.', pubName: 'The SU Bar' },
  busStops: [
    { id: 'piccadilly', name: 'Piccadilly Station', note: 'Trains, trams, rain' },
    { id: 'piccadilly-gardens', name: 'Piccadilly Gardens', note: 'Fountains & the meeting point' },
    { id: 'canal-street', name: 'Canal Street', note: 'The Village, karaoke energy' },
    { id: 'manc-uni-library', name: 'Manc Uni Library', note: 'Deadline week HQ' },
    { id: 'fallowfield-share', name: 'Fallowfield-ish', note: 'Student houses, Mo’s sofa' },
    { id: 'depot-manc', name: 'Tram & Bus Depot', note: 'End of the line. Cheers drive.' },
    { id: 'tramstop-didsbury', name: 'Didsbury-ish', note: 'Leafy south, Fletcher Moss-ish' },
    { id: 'didsbury-arms', name: 'Burton Road-ish', note: 'Cafés, deli, the Arms' },
  ],
  stories: [
    { id: 'manc-rain', emoji: '🌧️', title: 'Proper Rain Week', blurb: 'It is raining in Manchester. Properly raining. Brollies up, coats on, and getting out and about pays extra for bravery.', bonusCat: 'life', bonus: 3 },
    { id: 'tram-delays', emoji: '🚊', title: 'Tram Delay Week', blurb: '“Operational reasons” on every line. The 142 is doing its best, Deb is doing her best, everyone is walking. Graft pays extra.', bonusCat: 'earn', bonus: 3 },
    { id: 'gig-night', emoji: '🎸', title: 'Gig Night Week', blurb: 'Every small room in the Northern Quarter has a gig on. Izzy has a guestlist and strong opinions. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
    { id: 'derby-day', emoji: '⚽', title: 'Derby Week', blurb: 'Red versus blue, citywide. Baz and Sal are not speaking until Monday. Pubs full, trams fuller. Social plans pay extra.', bonusCat: 'social', bonus: 3 },
    { id: 'manc-loan-drop', emoji: '💷', title: 'Student Loan Drop', blurb: 'Loans have landed. Fallowfield-ish is briefly rich, the SU is full, and Josh from Fleecems is circling. Earning pays extra (spend it slower).', bonusCat: 'earn', bonus: 3 },
    { id: 'market-day', emoji: '🛍️', title: 'Market Day Week', blurb: 'Market stalls in Albert Square and the Gardens: street food, local makers, Sal in her element. Life plans pay extra.', bonusCat: 'life', bonus: 3 },
  ],
  rhythm: [
    { dayIdx: 0, emoji: '🏠', label: 'Rent day', hint: 'Monday 09:00. Josh is watching.' },
    { dayIdx: 1, emoji: '🧠', label: 'Pub quiz', hint: 'Tuesday at the SU Bar. £50 prize.' },
    { dayIdx: 4, emoji: '🎸', label: 'Gig night', hint: 'Friday at the Gig Institute. Doors 7pm, rain queue included.' },
    { dayIdx: 5, emoji: '🛍️', label: 'Market & derby day', hint: 'Saturday stalls in the Gardens. Red or blue — choose carefully.' },
    { dayIdx: 6, emoji: '🍖', label: 'Sunday roast', hint: 'Yorkshire pudding the size of your head. Canal walk after.' },
  ],
  divergence: {
    priceMods: { food: 0.95, drink: 1, essentials: 1, leisure: 0.85 },
    eventWeights: { party: 1.6, stag: 1.4, strike: 1.3 },
    signature: { emoji: '🌧️', label: 'Rain, trams & rice and three', blurb: 'Leisure is cheap because the gigs never stop; the rain is horizontal and the trams are “operational”.' },
    npcLines: ['Tram delayed for operational reasons. The reasons remain operational.', 'Rice and three weather. Which is all weather, to be fair.', 'Red or blue, we all agree the 142 is a rumour.'],
    casinoName: 'the Northern Quarter slots corner',
  },
  actionFlavour: {
    pint: { cost: 4.5, note: '£4.50. In this economy. Manchester stays winning.', lines: ['£4.50 a pint. You mention it to everyone back home. Twice.', 'Crisp, cold, £4.50. The SU bar at golden hour is unbeatable.', 'You do the maths on London prices and laugh out loud.'] },
    justone: { cost: 13.5, lines: ['“Just one” becomes three. At £4.50 each, your wallet barely notices. Your head will.', 'Three pints, one derby argument, zero regrets. Classic Manchester evening.'] },
    roast: { cost: 15.5, lines: ['Sunday roast, Yorkshire pudding the size of a hat. Wrong side of the Pennines for it, still elite.', 'Gravy boat refilled without asking. This is civilisation.'] },
    oystertop: { label: '🚊 Tram pass top-up £10', note: 'For trams and the 142.', lines: ['Tram pass topped up. The machine took your card, thought about it, and gave it back.'] },
    waitbus: { label: '🚏 Wait for the 142', lines: ['The 142 arrives in 4 minutes. Deb waves. Cheers drive.', 'Three 142s arrive at once. Oxford Road buses travel in packs for safety.', 'It says MANCHESTER on the front. Someone still asks if it goes to town.'] },
    escalator: { label: '🧍 Stand on the left at Piccadilly', lines: ['Piccadilly steps. You stand on the left like a person with standards.', 'Someone runs for the London train. You let them. Growth.'] },
    clive: { label: '🐶 Stroke the pub dog', lines: ['The pub dog accepts your tribute and rolls over. Best mate status: confirmed.', 'You stroke the dog. The whole pub nods. You belong here now.'] },
    fire: { lines: ['Real fire, real warmth. The rain cannot hurt you here.', 'You thaw out by the fire while rain hammers the Northern Quarter.'] },
    round: { lines: ['You buy a round. At Manchester prices, you feel like a monarch.', 'Red Baz and Blue Sal both declare you “sound”. Derby peace, briefly.'] },
    pensioner: { note: 'She tells you about the trams, the rain, and her grandson (single).' },
    busk: { label: '🎸 Busk at the Castlefield-ish Bowl', lines: ['You play by the canal bowl. A dog walker tips you £2 and requests Oasis-ish.', 'Students on the grass applaud. Someone films it. Manchester famous, briefly.'] },
    fountain: { note: 'Piccadilly Gardens. Best seat in Manchester.', lines: ['Kids are running through the fountains. A pigeon is supervising.', 'You watched the water and did absolutely nothing. Elite behaviour.'] },
    'plaza-photo': { note: 'Fountains, tram, you. Rain optional (it is not optional).', lines: ['Posted. Three likes already. One is Auntie Maz. One is a bot. One might be real.'] },
    'busk-plaza': { label: '🎸 Busk on Market Street', lines: ['You did three songs and a request you pretended to know. The tram bell kept time.'] },
    'landmark-photo': { lines: ['Posted. The comments are already arguing red versus blue.'] },
    'landmark-sit': { lines: ['You sat. You watched. The Manchester rain did its thing. You feel 4% more human.'] },
    ducks: { label: 'Feed the canal ducks (peas, not bread)', note: 'The sign is very clear about bread. So is the swan.' },
    bench: { lines: ['A dog stole a whole baguette by the canal. Best thing you’ve seen all week.', 'You watched a narrowboat turn around for 20 minutes. Riveting.'] },
    trolley: { label: 'Fish the trolley out of the canal', lines: ['You got the trolley out of the canal. A duck was living in it. You put the duck back.'] },
    campusheart: { label: 'Sit on the uni steps', note: 'People-watching, Oxford Road edition.', lines: ['A society stall is giving away free pens. You now own four free pens.', 'Someone is busking. Someone else is asleep on the steps. Balance.'] },
    browse: { lines: ['A room of televisions showing static. You nodded like you understood. You nearly did.', 'One painting made you feel something. You are not telling anyone.'] },
    'football@fade-manc': { lines: ['“Don’t talk to me about the derby.” He talked to you about the derby for 15 minutes.'] },
  },
  interiorFlavour: {
    'su-manc': pubInterior('The SU Bar', 'Kel', 'SU bar lead', 'female', 'Runs the SU bar and three societies. Quiz Tuesday is her Super Bowl.', 'PINTS £4.50 · QUIZ TUE', 'Tram'),
    'nq-arms': pubInterior('The NQ Arms', 'Baz', 'Landlord', 'male', 'Red Baz. Derby opinions, strong and immediate. Soft spot for regulars, even blue ones.', 'RED OR BLUE?', 'Vinyl'),
    'village-ish': pubInterior('The Village-ish', 'Gary', 'Host', 'male', 'Glitter Gary. Karaoke royalty and the Village’s unofficial mayor.', 'KARAOKE · QUIZ · GLITTER', 'Glitter'),
    'glitter-tonic': pubInterior('Glitter & Tonic', 'Tonic', 'Bar lead', 'female', 'Cocktails, quiz nights, and a dancefloor the size of a postage stamp.', 'EVERYONE DANCES', 'Tonic'),
    piccadilly: { staff: [{ name: 'Announcer', role: 'Station staff', gender: 'female', at: [8.5, 3.5], face: 'down', bio: 'Knows every delay before the board does.' }] },
    'depot-manc': { staff: [{ name: 'Deb', role: 'Depot lead', gender: 'female', at: [3.5, 2.55], face: 'down', bio: 'Drives the trams and the 142. Cheers drive is her love language.' }] },
    'fleecems-manc': { staff: [{ name: 'Josh', role: 'Lettings agent', gender: 'male', at: [6.5, 2.55], face: 'down', bio: 'Deceptively spacious is a term of art.' }] },
    'town-hall-manc': { title: 'Town Hall (Albert Square)', staff: [{ name: 'Reception', role: 'Council front desk', gender: 'female', at: [7, 2.55], face: 'down', bio: 'Bins, badges and being very patient.' }] },
    'central-library-manc': { staff: [{ name: 'Mrs Okafor', role: 'Librarian', gender: 'female', at: [7.5, 2.55], face: 'down', bio: 'Guardian of the plug sockets and the quiet floor.' }] },
    arndale: { staff: [{ name: 'Phone Case Man', role: 'Trader', gender: 'male', at: [9.5, 4.45], face: 'down', bio: 'Selling phone cases since 2009. Knows your model on sight.' }] },
    'gallery-manc': { title: 'Art Gallery-ish', staff: [{ name: 'Imogen', role: 'Gallery assistant', gender: 'female', at: [12.5, 4.45], face: 'down', bio: 'It is about the rain. Probably.' }] },
    'manc-uni-library': { title: 'Manc Uni Library', staff: [{ name: 'Dr. Okafor', role: 'Librarian', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Deadline week general. Shhh.' }] },
    'lecture-manc': { title: 'Manc Uni Lecture Block', staff: [{ name: 'Dr. Okafor', role: 'Lecturer', gender: 'female', at: [4.5, 2.55], face: 'down', bio: 'Register? Never met her.' }] },
    'met-uni': { title: 'Met-ish Uni', staff: [{ name: 'Society Sam', role: 'Societies officer', gender: 'male', at: [4.5, 2.55], face: 'down', bio: 'Three societies, one clipboard.' }] },
    'didsbury-arms': pubInterior('The Didsbury-ish Arms', 'Ruth', 'Landlady', 'female', 'Leafy local, Sunday roasts, and Moss the dog in the beer garden.', 'ROASTS · QUIZ TUE', 'Moss'),
  },
  npcs: {
    personas,
    gender: {
      'Auntie Maz': 'female', 'Red Baz': 'male', 'Blue Sal': 'female', 'Tram Driver Deb': 'female',
      'Indie Izzy': 'female', 'Loan-Day Liam': 'male', 'Final-Year Freya': 'female', 'Rice-and-Three Ravi': 'male',
      'Glitter Gary': 'male', 'Josh (Fleecems Manc)': 'male', 'Night-Shift Nadia': 'female', Mo: 'male',
    },
    lines: [
      'Cheers drive.', 'Red or blue?', 'Both sauces, obviously.', 'Fountains are on today.',
      'Tram’s delayed, mind.', 'Rice and three?', 'Rain’s coming over the Pennines.',
      '£4.50 a pint. Tell everyone.', 'Deadline week, isn’t it.', 'Mind the pigeons in the Gardens.',
    ],
    welcome: { from: 'Auntie Maz', text: 'Welcome to Manchester, love! Start at Piccadilly, see the fountains in the Gardens, get a rice and three on the Curry Mile-ish. Both sauces, always. Bring a coat. You’ll fit right in. — Maz x' },
    complainer: 'Red Baz',
    complaints: [
      'Pigeon took my chips in the Gardens. AGAIN. Council doing nothing.',
      'Tram delayed another morning. I’ve written letters. Plural.',
      '142 was three buses at once. Deb’s usually spot on, so something’s up.',
      'Someone put mayo on a kebab in front of me. I need a minute.',
      'Derby traffic round town. Worth it. Still moaning.',
    ],
    schedule: {
      'Auntie Maz': [{ from: 9, to: 13, place: 'piccadilly-gardens' }, { from: 13, to: 17, place: 'crumbs-manc' }, { from: 17, to: 20, place: 'pond' }],
      'Red Baz': [{ from: 9, to: 12, place: 'piccadilly-gardens' }, { from: 12, to: 17, place: 'nq-arms' }, { from: 17, to: 23, place: 'nq-arms' }],
      'Blue Sal': [{ from: 9, to: 15, place: 'albert-square' }, { from: 15, to: 18, place: 'piccadilly-gardens' }, { from: 18, to: 22, place: 'nq-arms' }],
      'Tram Driver Deb': [{ from: 7, to: 15, place: 'depot-manc' }, { from: 15, to: 17, place: 'tramstop-gardens' }],
      'Indie Izzy': [{ from: 10, to: 17, place: 'nq-records' }, { from: 17, to: 23, place: 'gig-institute' }],
      'Loan-Day Liam': [{ from: 11, to: 17, place: 'su-manc' }, { from: 17, to: 22, place: 'fallowfield-share' }],
      'Final-Year Freya': [{ from: 10, to: 18, place: 'manc-uni-library' }, { from: 18, to: 21, place: 'drizzle-coffee' }],
      'Rice-and-Three Ravi': [{ from: 11, to: 23, place: 'curry-mile' }],
      'Glitter Gary': [{ from: 12, to: 17, place: 'canal-street' }, { from: 17, to: 23, place: 'village-ish' }],
      'Josh (Fleecems Manc)': [{ from: 9, to: 17, place: 'fleecems-manc' }, { from: 17, to: 19, place: 'fallowfield-share' }],
      'Night-Shift Nadia': [{ from: 8, to: 12, place: 'pond' }, { from: 12, to: 16, place: 'crumbs-manc' }, { from: 16, to: 18, place: 'fletcher-moss' }],
      Mo: [{ from: 10, to: 16, place: 'met-uni' }, { from: 16, to: 22, place: 'fallowfield-sofa' }],
    },
    invitePlaces: ['su-manc', 'crumbs-manc', 'drizzle-coffee', 'gig-institute', 'nq-records', 'didsbury-arms', 'burton-cafe'],
    about: {
      'Auntie Maz': ['I know Manchester like the back of my hand, love. Gardens, canal, rice and three — that’s the holy trinity.'],
      'Red Baz': ['Red side since I was nine. Derby week I’m unbearable. Pigeons owe me chips.'],
      'Blue Sal': ['Blue side, market stall in Albert Square. Baz is my best mate except derby week.'],
      'Tram Driver Deb': ['Trams and the 142, twelve years. I know every stop and most passengers’ life stories.'],
      'Indie Izzy': ['NQ records and gigs at the Institute. If it’s loud and in a small room, I booked it.'],
      'Loan-Day Liam': ['Fallowfield-ish student. Rich for 48 hours a term. The 142 knows me by name.'],
      'Final-Year Freya': ['Final year, Manc Uni. Dissertation’s nearly there. Plug socket is mine.'],
      'Rice-and-Three Ravi': ['Curry Mile-ish counter. Both sauces or go home. The nod is everything.'],
      'Glitter Gary': ['Canal Street host. Karaoke, quiz, glitter. Everyone’s welcome, everyone dances.'],
      'Josh (Fleecems Manc)': ['Fleecems Manc. Student houses, deceptively spacious, going fast.'],
      'Night-Shift Nadia': ['Nights at the hospital, mornings on the canal. Tea is a clinical intervention.'],
      Mo: ['Graduated, never left. Sofa’s yours, cheese is labelled, bins are Tuesday.'],
    },
    favours: {
      'Auntie Maz': { label: '🍲 Sunday dinner invite?', reply: '“Sunday dinner at mine, love. Yorkshire puddings the size of hats. Bring nothing.”', hunger: 60, social: 10, text: 'Maz’s Sunday dinner. You need a lie-down and a bigger belt.' },
      'Red Baz': { label: '🎟️ Spare derby ticket?', reply: '“Spare ticket, derby, Saturday. Face value, because I’m not a tout. Red side, mind.”', money: -20, social: 12, text: 'Derby day. Loud, proud, and Sal is furious you got the ticket.' },
      'Blue Sal': { label: '🧣 Market stall discount?', reply: '“Scarf, either colour, mates’ rates. Don’t tell Baz which one you picked.”', social: 10, text: 'Sal’s stall, mates’ rates. The scarf is warm. The secret is safe.' },
      'Tram Driver Deb': { label: '🚊 Tram secrets?', reply: '“First tram’s empty, love. And I’ll wait if I see you running. Don’t tell.”', social: 8, text: 'Deb’s tram wisdom. Your commute just got civilised.' },
      'Indie Izzy': { label: '🎸 Guestlist?', reply: '“Institute Friday. You’re on the list. Plus one if they’re nice.”', social: 14, text: 'Guestlist at the Gig Institute. You are, briefly, a person of importance.' },
      'Loan-Day Liam': { label: '💷 Loan-day tour?', reply: '“Loan dropped. Rice and three, SU, then we pretend Thursday isn’t coming.”', hunger: 40, social: 10, text: 'Loan-day tour of Fallowfield-ish. Rich until Thursday, both of you.' },
      'Final-Year Freya': { label: '📚 Proofread swap?', reply: '“You proofread my chapter, I’ll proofread your life choices. Deal.”', skill: 'study', social: 8, text: 'Two hours of proofreading. Freya’s dissertation lives another day.' },
      'Rice-and-Three Ravi': { label: '🍛 Chef’s secret?', reply: '“Secret’s the dhal, love. And both sauces. Always both. Here — staff rice and three.”', hunger: 55, social: 8, text: 'Staff rice and three, straight from Ravi. The nod: elite.' },
      'Glitter Gary': { label: '🎤 Karaoke duet?', reply: '“Village-ish, Thursday. You’re doing the high part. No appeals, darling.”', social: 14, text: 'Karaoke duet on Canal Street. The Village applauds. Glitter the dog approves.' },
      'Josh (Fleecems Manc)': { label: '🏠 Any houses going?', reply: '“Fallowfield share, deceptively spacious, viewing Thursday. It’ll go by Friday.”', social: 4, text: 'Josh shows you three houses and a dream. The dream has damp.' },
      'Night-Shift Nadia': { label: '🩺 Health check?', reply: '“Sleep, water, vegetables. In that order. And wash your hands.”', energy: 15, social: 8, text: 'Nadia’s prescription: rest. You actually take it.' },
      Mo: { label: '🛋️ Sofa upgrade?', reply: '“Spare duvet’s yours, mate. And the good cushion. Don’t tell the house.”', energy: 15, social: 8, text: 'The good cushion. Sofa life, upgraded.' },
    },
    chatter: {
      'curry-mile': ['“Both sauces?”', '“Rice and three, boss?”', '“Queue’s out the door, must be raining.”'],
      'su-manc': ['“Quiz team needs a fourth.”', '“£4.50. Still can’t believe it.”', '“Deadline’s Thursday, right? RIGHT?”'],
      'nq-arms': ['“Red or blue?”', '“Same again, Baz?”', '“Quiz Tuesday, don’t forget.”'],
      'village-ish': ['“Karaoke list is open, darling.”', '“Glitter’s in a bow tie again.”'],
      'gig-institute': ['“Support act was unreal.”', '“Encore. Obviously an encore.”'],
      'nq-records': ['“First pressing, that.”', '“Listening post’s free.”'],
      'manc-uni-library': ['“Is that plug socket free?”', '“Shhh.”', '“4,000 words to go. Send help.”'],
      piccadilly: ['“London train’s delayed. Obviously.”', '“Mind the rain.”'],
      'depot-manc': ['“Does this go to town?”', '“Cheers drive.”'],
      'didsbury-arms': ['“Roast on Sunday?”', '“Moss is in the beer garden again.”'],
      'burton-cafe': ['“Flat white, extra hot.”', '“That’s my laptop table.”'],
    },
    ladderWorth: {
      'Auntie Maz': 3200, 'Red Baz': 1100, 'Blue Sal': 2400, 'Tram Driver Deb': 2100,
      'Indie Izzy': 1800, 'Loan-Day Liam': 240, 'Final-Year Freya': 520, 'Rice-and-Three Ravi': 6800,
      'Glitter Gary': 3900, 'Josh (Fleecems Manc)': 9200, 'Night-Shift Nadia': 3400, Mo: 760,
    },
    council: 'Manchester Council-ish',
    gossip: {
      kebab: ['“Rice and three debate? Both sauces, obviously. Anyone saying otherwise is doing it for attention.”'],
      gig: ['“Gig Institute last night? Everyone was there. Everyone is hoarse today.”'],
      derby: ['“Derby week. Baz and Sal aren’t speaking. Normal service resumes Monday.”'],
      photo: ['“Gardens photo? Classic. Everyone’s got one. Yours is a good one though.”'],
    },
    context: {
      rain: ['“Rain over Manchester again. Brolly up, chin up.”'],
      sun: ['“Sun in the Gardens. Manchester in the sun is unbeatable, I’ll die on this hill.”'],
      morning: ['“Morning. Piccadilly coffee or Crumbs queue?”'],
      night: ['“Canal Street at night. Karaoke o’clock.”'],
      monday: ['“Rent day. Mo mentions the sofa. He always mentions the sofa.”'],
      quiz: ['“Quiz Tuesday. SU or the Village-ish — choose your fighter.”'],
      friday: ['“Gig night / loan day. Fallowfield-ish is briefly rich.”'],
      weekend: ['“Market day or derby day. Manchester weekends done right.”'],
      strike: ['“Trams are chaos this week. Deb’s doing her best.”'],
      heatwave: ['“Heatwave in Manchester. The Gardens fountains are basically a beach now.”'],
    },
    neighbourLines: [
      '“Bins out Tuesday, love. Probably.”',
      '“Student house party last night. I slept through it. Earplugs, mate.”',
      '“That sofa’s been in the front garden since freshers’.”',
    ],
    genericReplies: [
      'Cheers, love.', 'Red or blue?', 'Both sauces on that?', 'Fountains day, isn’t it.',
      'That’s Manchester, that is.', 'Mind the trams.', 'Rice and three?', 'See you at the SU.',
    ],
    replyKeywords: [
      { re: /kebab|curry|rice/i, lines: ['“Rice and three. Both sauces. Thank me later.”'] },
      { re: /derby|red|blue|football|match/i, lines: ['“Derby week. Choose carefully, Baz and Sal are listening.”'] },
      { re: /rain|weather/i, lines: ['“Manchester weather. Coat, layers, optimism.”'] },
      { re: /tram|142|bus/i, lines: ['“Tram board says 2 minutes. The board is an optimist.”'] },
      { re: /gig|music|vinyl/i, lines: ['“Institute Friday, records Saturday. Izzy has the list.”'] },
      { re: /rent|house|landlord/i, lines: ['“Fallowfield shares go fast. Josh will sort you. Read the damp clause.”'] },
      { re: /uni|deadline|library/i, lines: ['“Library plug sockets are a blood sport in deadline week.”'] },
    ],
    dmKeywords: [
      { re: /kebab|curry/i, lines: ['Curry Mile-ish, Oxford Road. Rice and three, both sauces. Thank me later.'] },
      { re: /gig/i, lines: ['Gig Institute Friday. Izzy’s guestlist. I’m in if you are.'] },
      { re: /derby|match/i, lines: ['Derby Saturday, NQ Arms. Red or blue — bring your voice.'] },
      { re: /tram/i, lines: ['Gardens tram stop. Board says 2 minutes. Bring a coat and patience.'] },
    ],
  },
};
