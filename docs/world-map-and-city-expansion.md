# World map + bigger cities — plan and what shipped

## Why

Playable cities are slices (Peckwell was 60×46, Middlesbrough and
Manchester were 64×48; all six are now 58–60 rows tall). On their own they can feel small, especially next to games that
show a whole city at once. Two different levers fix the *feeling* of scale:

1. **Zoom out** — a UK map that shows every city, where it sits, who's there,
   and lets you travel. The world reads big even though each slice is focused.
2. **Grow slices district by district** — append new districts to existing
   cities without moving anything that already exists.

Both shipped in this change. This doc is the plan for doing more of (2)
safely, and the assessment of going further.

## What shipped

### UK map (`src/game/worldmap.ts`, `src/ui/WorldMap.tsx`)

- Stylised hand-drawn GB + NI silhouette (no map tiles, no third-party
  geography), rail links, and every registry city in roughly the right place:
  Sunderland → Hartlepool → Middlesbrough down the north-east coast,
  Manchester west of them, London south, fictional Peckwell just south-west
  of London.
- Playable cities show a live headcount; Hartlepool/Sunderland/London show
  as coming soon with their planned districts.
- Counts come from the **global presence channel** every client already
  joins for DMs: presence payloads carry each player's `city`, so
  `CompositeTransport` aggregates them into per-city counts. Positions are
  still never broadcast globally — presence is only retracked (throttled to
  ~5s, and immediately on travel). Local-tab mode counts tabs the same way;
  offline shows "Offline" honestly.
- Travel from the map reuses the existing intercity flow exactly: flat
  £24.50 advance single, ~2h50 compressed journey, App remounts in the
  destination, `posByCity`/`homeByCity`/`jobByCity` preserved. Blocked
  during a delivery shift, and when the fare isn't affordable, with the
  reason shown. Journey labels on the map are distance-flavoured
  (Peckwell→London ~35 min, Peckwell→Manchester ~2h45) — flavour only, the
  fare and clock behaviour are unchanged.
- Entry points: 🗺️ button in the bottom bar, `M` key, and a button in the
  station travel list. The button's label names your current district.
- **District labels per city**: named districts with tile bounds for every
  playable city (e.g. Manchester: Albert Square & Piccadilly, Northern
  Quarter, Market Street & Gardens, Canal Street, Oxford Road, Fallowfield
  & Curry Mile, The Canal, Didsbury & Chorlton). `districtFor(city, pos)`
  resolves where you're standing; the map header and minimap caption show it.
- **City minimap**: canvas render of the selected city's tiles, buildings in
  facade colours, spots, ringed stations, and a marker for you when it's
  your current city. Accessible list underneath mirrors the map for
  keyboard/screen-reader use.

### Manchester expansion (the safe-expansion proof)

Manchester grew **64×48 → 64×60** by appending 12 rows south of the canal:
**Didsbury & Chorlton** — canal bridges, towpath, Burton Road-ish high
street (books/charity, café, deli, the Didsbury-ish Arms, launderette,
terraces, Kwik Mart), Didsbury-ish tram stop, Burton Road-ish traffic with
zebras, Fletcher Moss-ish Gardens and Chorlton-ish Green, a billboard, fake
ad, labels, chatter, invites, and Nadia's afternoon walk extended there.

Nothing that existed moved: every building, spawn, NPC spot, delivery door
and saved coordinate is byte-identical, so `pos`/`posByCity` from before the
expansion are still valid — a player who saved on the canal towpath wakes up
on the canal towpath, with a new district beyond it. Tests assert the old
landmarks' coordinates, door-front reachability for every place (including
the new ones), and district coverage of every tile.

## The expansion rule: append-only districts

City maps are coordinate systems that saves, NPC schedules, delivery doors,
traffic lanes, multiplayer bounds (`sanitizePlayer`) and backdrop art all
point into. That makes the *direction* of growth the whole safety story:

- **Append beyond an edge** (south/east rows/columns, or a new district
  through a gate/bridge): existing coordinates unchanged → saves just work,
  no migration, old clients merely clamp positions they can't render.
  Manchester south is the template.
- **Insert/shift** (widen a street, move the park, re-centre the map):
  every stored `posByCity`, schedule place and lane breaks unless a
  coordinate-version migration rewrites saves — and cloud saves/other
  devices would need the same version handshake. Don't, unless a city is
  being rebuilt wholesale behind a save-version bump.
- North/west appends are *not* append-only in tile space (they shift every
  y/x). If a district must go north (e.g. Boro across the Tees), fake it:
  put it south/east in tile space and label it honestly in fiction, or use a
  "bridge" teleport spot into an appended annex. Geography is stylised
  anyway; save safety isn't negotiable.

### Checklist for each appended district

1. Tiles: streets/pavements first, gates/bridges through existing barriers
   (hedges, water), spine roads extended, no existing tile repainted except
   deliberate crossings (Manchester: two canal bridge tiles).
2. Buildings from existing venue templates (new kinds only when the district
   earns one); every place needs actions (terraces need a doorbell action)
   and an interior or menu.
3. Spots, stations/bus stops, billboards + fake ads, backdrop labels.
4. Traffic: new road lanes + zebras + kerb/pavement rows; pedestrians and
   delivery doors pick the rest up automatically.
5. NPCs: chatter, invite places, a schedule slot or two — the cast doesn't
   need to grow for the district to feel lived in.
6. District entry in `worldmap.ts` with tile bounds; tests cover coverage
   and reachability automatically.
7. Screenshots + a walk from spawn to the far corner before calling it done.

### Cost/perf notes

- Tiles are a `Uint8Array` and the prerender is per-city; +25% rows is
  noise. Pathfinding is grid A* over the same array; door-front reachability
  tests scale linearly with places.
- The real cost is content: ~8 buildings + spots + writing per district,
  roughly half a city build. Reusing chain branches and templates keeps it
  there.
- Multiplayer bounds read `city.size`, so appended rows are automatically
  legal positions; older clients receiving a position south of their map
  clamp/drop it via `sanitizePlayer` until they update — acceptable for a
  static deploy that updates on refresh.

## Suggested order from here

1. ~~**Hartlepool, Sunderland, London**~~ — done: all three built at 64×60
   from day one with the district structure in `worldmap.ts`.
2. ~~**Middlesbrough south**~~ — done: **Linthorpe Village & Acklam-ish**
   appended below Albert Park (64×48 → 64×60, rows 48–59), hanging off the
   park's south path with Linthorpe Road's spine carried through: village
   café, deli, books & charity, the Linthorpe-ish Arms, Fade to Grey branch,
   two terraces, Kwik Mart, village market square, Acklam Road-ish traffic
   with zebras, 36 bus stop, village/Acklam greens, billboard + fake ad.
3. ~~**Peckwell south-east**~~ — done: **Peckwell Rye-ish** beyond the
   Common (60×46 → 60×58, rows 46–57), a second high street off Station
   Approach: Rye-ish café, books & charity, deli, Spin City branch, the
   Rye-ish Arms, Rye-ish Chippy, two terraces, Rye market square, Rye road
   traffic with zebras, 436 bus stop, Rye green, billboard + fake ad.
   Peckwell was the smallest map and the starter city, so it gained the
   most feel per row. Every playable city is now 58–60 rows tall.
4. **Manchester east/west** only if it stays the flagship: columns are
   append-only too (x 64–79), but the tram spine and cross-street logic
   assume a centred spine — budget extra care there. Same applies to any
   further south appends (rows 60+ / 58+) in the other cities: the template
   is proven three times now, so the cost is content, not engineering.
5. Revisit **interior district maps** (building-level minimap) only if
   players get lost; the city minimap + district names should carry it.

## Explicitly not doing

- No Google Maps / real tile data, no traced street layouts — stylised
  slices with real place names and parody businesses, per the standing
  naming discipline.
- No coordinate-shifting "bigger version" of an existing city without a
  save-version migration plan.
- No per-city player *positions* on the UK map — counts only. Where exactly
  someone is standing is their business until you're in the same city.
