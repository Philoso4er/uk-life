# Depth audit vs Lagos Life (2026-12-23)

Benchmark (known claims): 188 places, 35 careers, 23 minigames, monthly
governor elections, stocks/crypto, casino, player businesses, 3D map.

## UK Life today (counted in repo)
- 7 cities, 376 places total but only 41–59/city (Lagos Life: 188 in one
  city); 235 interiors from 26 templates; London↔Lagos share 45/45 building
  coordinates — layout cloning is the #1 reskin-feel risk. 12 personas/city.
- 16 jobs/city (4 hand-written + 12 template careers; was 10 at audit), 5-level ladders,
  performance reviews, mid-shift dilemma cards (≥2/job).
- Minigames: barista, rider delivery (in-world), office, bus, triage,
  sequence, timing, memory, rhythm, haggle = 10 shells for 16 jobs
  (8 shells/10 jobs at audit).
- 215 action defs (37 terrace doorbells), 40 event cards (16 ambient), needs (5) + moodlets,
  skills (4), relationships/favours/streaks, goals + lifetime wishes.
- Businesses: 5 types, max 3, staff/prices/reputation/Monday P&L.
- Homes: rent/own/mortgage/showcase/open house. Mayor vote weekly,
  Daily 3, weekly rhythm, ladder/leaderboard, Natter/DMs, multiplayer
  presence/rooms (client-side economy, not server-authoritative).
- Gambling-ish: scratchcards, accumulator. No casino, no stocks (until now).

## Biggest feel gaps (why it felt far off)
1. **Systems existed in phone menus, not in the world.** Business staff were
   names in Empire; no sign, no bodies, no daily life between Mondays.
2. **Careers were title+pay.** No perks, no signature skill, template
   careers had no clock-in spot inside their venue, 3 of 6 shared triage.
3. **No investing.** Lagos Life's stocks/crypto give money somewhere to go
   between house/business grinds.
4. **Breadth:** 10 vs 35 careers, 8 vs 23 minigames, elections are weekly
   mayor (lighter), no casino floor, economy not shared/server-run.
5. **Discoverability:** Empire is phone-only, prices (£900–£10k) vs £120
   start with no visible ladder; guide ends at first pint.

## Fixed in this pass
- Business staff bodies in your venue under your sign/title (building-scoped
  for new purchases), daily customer reviews nudging reputation, rebrand.
- Career perks: signature skill per job, seniority cuts shift energy/hunger
  cost up to 24%, shown in Work app + promotion card.
- Clock-in spot injected for template careers inside their venue.
- Teacher gets a new memory minigame shell (know your class).
- Investments in Bank: 3 parody funds (FTSE-ish/Tech-ish/Coin-ish),
  deterministic daily prices shared by all players, buy/sell, portfolio in
  net worth/ladder.

## Prioritised roadmap (next, in order)
1. ✅ DONE (2026-12-23): Empire signposting — guide now ends on an Empire
   step (stall price vs £120 start, arrow to the market), `empire` goal in
   📱 Goals completed on first buy, "for sale" hint action at
   market/café/shop/gym/pub showing the next rung, stall-first ladder copy
   in the Empire app. Staff wages city-scale like takings/lease and a stall
   hand is part-time (half wage): hiring on a stall went from −£19…−£45/wk
   (first hire, every city) to +£22…+£31/wk, second hire +£12…+£16, third
   ~breakeven (reputation/cover). Empire app shows the forecast delta of
   hiring one more.
2. Business-shift minigame reusing shells by type (café→barista etc.),
   score→reputation/till; careers↔business synergy (trainer→gym…).
3. ✅ DONE (2026-12-23): Careers 10→16 via templates — paramedic (triage),
   postie (triage: sort the round), chef (sequence: work the pass), sparky
   (sequence: isolate & certify), estate agent (new haggle shell: negotiate
   offers vs hidden ceilings/patience), streamer (new rhythm shell: tap
   every beat as tempo rises). All 16 in all 7 cities (venue lists end in a
   kind every city has), 5-rung ladders, signature skills, clock-in spots,
   ≥2 dilemma cards each. Shells 8→10 for 16 jobs.
4. ~~Casino-ish floor~~ DONE (roadmap-casino): slots/roulette-lite at
   arcade/bookies, in-game money only, ONE hard daily cap across all
   betting (£20 staked / 10 plays / £15 net loss incl. scratch/horses/acca),
   2-min cooldown, 30-min losing-run breather, 7-day self-exclusion,
   responsible-play copy with real signposting. Scratchcard/acca kept.
5. ~~Elections depth~~ DONE (roadmap-casino): 6 mayor policies, winner's
   policy in force the following week in that city (action prices, Monday
   rent/council tax, local fare, event odds); campaign actions bank votes
   with daily caps. Per-city divergence in the same pass: price profiles,
   event-deck bias, one signature event per city, local NPC lines.
6. Server-authoritative economy/market + player-to-player business
   footfall — the real multiplayer gap; needs backend design, not a patch.
7. Per-property furniture/wall customisation; real players entering homes.

## Side-notes pass (2026-12-23, external review screenshots)

Fixed: billboard tap targets padded (~0.8 tile, nearest wins) with a
hover highlight + "tap to book" tag; pop-up cards queue until you stop
moving (waiting pill, urgent pass-out bypasses) instead of covering
Go in / Leave / zoom mid-walk; billboard booking defaults to 1 week
(£25, was 2 weeks/£50 sticker shock); live in-world preview of the
buyer's ad in the booking dialog, updating as they type; calmer first
minute (money + 3 needs, no badges/chips until you have a job, shorter
guide copy, toasts capped at 2 and moved off the zoom column);
first-10-minutes job → cash → rent checklist in the guide; shareable
starting-roll life card in 📱 Me ("My Boro life", deterministic trait /
curse / lucky charm / luck score, PNG via Web Share with download +
copy-text fallbacks).

Noted gaps, honestly still open (in rough value order):
1. **Cars** — traffic and transport jobs exist, no ownable car. A banger
   (£800 Corsa-ish → Range Rover-ish) as money sink + faster travel +
   Natter clout is the obvious grind goal after the stall.
2. **Relationships/dating** — friendship points, levels, streaks,
   favours and wishes exist (people.ts); no romance meter, partner
   progression or dating app. A phone dating/friends app reuses the
   existing phone UI + humour and is the cheapest big replayability win.
3. **Visual room** — furniture is a list + score; the home interior
   doesn't show your pieces arranged. A 2D room view turns the showcase
   into something people screenshot (pairs with the life card).
4. **Pets** — pub dogs exist as flavour; no adoptable cat/dog at home
   (mood boost, small upkeep, crowd-pleaser).
5. **More quick minigames** — 10 shells + pub quiz/quiz machine/
   scratchcards/acca/casino exist; repeatable day-5+ games (proper pub
   quiz rounds, phone game) plus UK curveball events (HMRC letter, rail
   strike, landlord inspection) keep later days from feeling repetitive.
6. Account sync/cloud saves and lightweight multiplayer already exist
   (optional magic-link accounts, presence/rooms/leaderboard); the
   remaining multiplayer gap is server-authoritative economy (roadmap 6)
   and real players entering homes (roadmap 7).
