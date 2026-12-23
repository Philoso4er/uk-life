# Depth audit vs Lagos Life (2026-12-23)

Benchmark (known claims): 188 places, 35 careers, 23 minigames, monthly
governor elections, stocks/crypto, casino, player businesses, 3D map.

## UK Life today (counted in repo)
- 7 cities, 376 places total but only 41–59/city (Lagos Life: 188 in one
  city); 235 interiors from 26 templates; London↔Lagos share 45/45 building
  coordinates — layout cloning is the #1 reskin-feel risk. 12 personas/city.
- 10 jobs/city (4 hand-written + 6 template careers), 5-level ladders,
  performance reviews, mid-shift dilemma cards (≥2/job).
- Minigames: barista, rider delivery (in-world), office, bus, triage,
  sequence, timing, memory (new) = 8 shells for 10 jobs.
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
1. Empire signposting: guide step + goal + "for sale" hint at venues;
   stall-first ladder copy; staff wage city-scaling + stall staffing fix
   (hiring currently always loses money on a stall).
2. Business-shift minigame reusing shells by type (café→barista etc.),
   score→reputation/till; careers↔business synergy (trainer→gym…).
3. Careers 10→16 via templates (paramedic, postie, chef, sparky, estate
   agent, streamer) + 2 more shells (rhythm, haggle) — breadth cheapest here.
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
