# UK Life · Peckwell, London

A cheeky, free, browser-based life sim set on one fictional London high street. Make a character, sleep on your mate Dave's sofa, get a job at **Jobcentre Minus**, earn a few quid, eat a sausage roll from **Crumbs & Co.**, rent a box room off Nigel, and try to survive **rent day** (every Monday, 09:00). It rains. Obviously.

Working title, prototype stage. Inspired by the *idea* of Lagos Life (a social life-sim in your own city, part-funded by in-game billboards), but done the British way: Tube, Oyster, Greggs-style bakery, corner shop, chicken shop, Pret-style café, council tax, landlords and drizzle. All brands are parodies, and all art is drawn in code. There are no third-party assets except two OFL fonts.

<p>
  <img src="docs/desktop-04-highstreet.png" width="62%" alt="Peckwell High Street on desktop" />
  <img src="docs/mobile-09-rent-due.png" width="18%" alt="Rent day on mobile" />
  <img src="docs/mobile-06-shift-barista.png" width="18%" alt="Barista shift mini-game" />
</p>

**Stack:** React 19 + Vite + TypeScript, Canvas 2D renderer, optional Supabase Realtime for multiplayer. It's a static site, so it hosts on Vercel with no server.

---

## What's in the prototype

| | |
|---|---|
| **Character creation** | Name, **gender (Male, Female or Other)** and **pronouns (he/him, she/her, they/them)**, 9 skin tones, 10 hairstyles (short, fade, curly, long, ponytail, bun, afro, braids, mohawk, bald), hair colour, 9 outfits (hoodie, puffer, trackie, suit, dress, hi-vis, mac, jumper, football kit), 10 colours, extras (cap, beanie, flat cap, specs, headphones, scarf) and facial hair. Trousers, shoes and eye colour vary per look. Every style is open to every gender; picking a gender sets your build, default pronouns and a couple of starting picks. Pronouns are what locals use when they gossip about you on Natter, in DMs and in event text, and you can change gender and pronouns any time (free) in 📱 Me or Settings. Saves from before this existed start as Other, they/them (it never guesses from your name). Change your look later at Fade to Grey Barbers for £12. |
| **Characters** | Detailed procedural vector characters (faces with eyes, brows, blush and expressions; shaded hair and clothes; soft outline) with front, back and side views, an 8-frame walk cycle, breathing idle, blinking and a phone-scrolling pose. Each frame is baked once into a small sprite cache, so a busy high street is just image blits (smooth on phones). Builds differ by gender: male characters have broader shoulders, a squarer jaw, heavier brows and no blush; female characters have a waist, lashes and blush; Other sits in between. The same art is used for the feed/DM portraits. Named locals are a fixed mix of men, women and non-binary people (they/them), each with a look seeded by their name, and the unnamed passers-by are a seeded mix too. |
| **Map** | Peckwell: a 60×44-tile neighbourhood with a high street, a residential road, a cross street, an Overground line and a park (pond, bandstand, a trolley in the pond). Two Tube stations and an Overground station. Traffic drives on the **left**, a slow 436 bus holds everyone up. Pedestrians stick to the pavements, cross at the three zebras or the junction, wait at the kerb and look both ways for a gap; drivers brake smoothly for anyone in the road and stop for people waiting at a zebra, and nobody ever walks through a car (you included). Unnamed passers-by fill the pavements. Your own tap-to-move path mildly prefers pavements too. pigeons scatter, trains rattle past, street lamps come on at night and it rains now and then. |
| **Places** | Peckwell Broadway & Peckwell Common (Tube), Albion Road (Overground), Crumbs & Co. (bakery), Kwik Mart Food & Wine (corner shop), Prêt-à-Pricey (café), PFC Peckwell Fried Chicken, The Leaky Brolly (pub), Jobcentre Minus, Fleecems Lettings, Fade to Grey Barbers, Spin City Launderette, Second Chances charity shop, Peckwell Library, LadBroke Bookmakers, PureGrind 24/7 Gym, Pawnderful, Synergy House (office), Peckwell Bus Garage, Inkerman Terrace, plus three places to live, and four outdoor spots with floating markers: the duck pond, the bandstand, the allotments and the 436 bus stop. |
| **Walk-in interiors** | Shops, the pub, cafés, the Jobcentre, the bookies, the gym, the library, the office, the stations and your own home all have a walkable room with furniture, a member of staff (Shaz at Crumbs, Raj at Kwik Mart, Mo behind the bar, Sandra at the Jobcentre…) and **use spots** (the counter, the bar, the quiz table, the job board, the pool table, your sofa) where the timed actions happen. Tap a spot to walk there and use it; the full menu is still one tap away (📋 What's here). Walk out of the door gap and you're back on the street exactly where you went in. Same tap-to-move and camera as outside. Places that are shut (the Jobcentre out of hours), other people's homes and the terraces keep the old menu. |
| **Who's here** | A bar at the top of every room shows who's in right now (other players, locals, staff) with faces and a count; 💬 opens the **Here now** list, the room's **chat spot** and everything you can do there. Out on the street, doors show a 👥 badge with how many people are inside. Named locals follow daily routines (Big Tel is in the bookies at lunchtime and the Brolly in the evening; Nan does Crumbs, the charity shop, then the library), so places feel different through the day. |
| **Tap people** | Tap anyone (a player, a local or staff) for a profile card: face, name, pronouns, bio, mood and how well you know them. Actions: **Chat** (DM), **Wave / nod**, **Small talk** (pick topics; locals answer based on your life: your job, your rent, the weather, gossip), **Compliment**, **Buy a drink** (a pint, a cuppa, a flat white or a can, depending where you are), **Follow on Natter**, **Invite to…** (the pub, Crumbs, Prêt, the gym, the library; locals turn up if it's open, players get an accept/decline card) and a **favour** that unlocks once you're mates. Relationship levels go Stranger → Nodding terms → Acquaintance → Mate → Good mate → Best mate, with a Natter post when someone levels up. Every action has a cooldown, and player-to-player actions are rate-limited both ways (send and receive), canned (no free text except the filtered room chat), and filtered. |
| **Streaks & wishes** | Talk to someone on consecutive days to build a **friendship streak** (bonus points on day 3 and every 7 days). **Lifetime wishes** in 📱 Goals (become a Brolly regular, have 3 mates, know every member of staff, a 7-day streak, a best mate, win the quiz, reach the top of a career) pay a one-off reward. 📱 Goals also lists the people you know. |
| **Timed actions** | Every door has a menu of things to do, each taking 4–40 real seconds with a progress bar, a cost, effects and a cheeky result line: buy a round, enter the Tuesday pub quiz (£50 prize), pat Clive the pub dog, use the library's free Wi-Fi (opening hours apply), feed the ducks (peas, not bread), help Nan with her marrows, do a service wash, sit next to the tumble dryers, ask Crumbs if there's any warm ones, lose £2 on a horse called *Nigel's Deposit*, wait for the 436, busk in the ticket hall… about 100 in total. |
| **Needs & moodlets** | Five needs (⚡ energy, 🍔 fullness, 💬 social, 🫧 hygiene, 🧣 warm & dry) feed your 🙂 mood, and mood scales your pay. Moodlets like *Had a Crumbs* (+8), *Soaked* (−10), *Hangry*, *Whiffy*, *Quiz Champions* or *Swanned* (a swan chased you) nudge mood for a while. Tap the HUD to see them. |
| **Real UK time** | Peckwell runs on the real Europe/London clock: lamps come on at real dusk, the pub quiz is on real Tuesday nights, and rent leaves your account at the real **Monday 09:00**. While you're out and about your personal "life clock" runs 4× faster so needs actually move. Come back after a break and a capped (12h), gentle catch-up tells you what happened while you were out. Daily things (the meter, damp, appointments) are replayed for each missed day (up to 13): the meter keeps draining but never eats your emergency credit while you're away, an empty flat gets damp more slowly, and a missed appointment is one sanction, not one per day. Daily login streak with a small reward each day. |
| **Economy loop** | Needs drain over time; places restore them for £. You work shifts to earn money. Rent and council tax leave your account every Monday at 09:00 **for every city you have a home in** (being away doesn't skip it; the city you're in is billed first), each with its own landlord WhatsApp (and a surprise rent rise about 45% of the time, "because of The Market"). Miss a payment and that home is in arrears; miss two and you're evicted from that home back to a sofa there. A home you **own** (`ownsHome` per city) pays no rent — council tax and the meter still apply, and council-tax arrears never evict you. Buy-to-let flats are investments, not your home, so they don't exempt you from rent where you live. Oyster balance pays for fast travel between stations (£2.80). A brolly stops rain hurting your mood, until you lose it (3 days, guaranteed). The park lifts your mood. Run out of energy and you pass out on the night bus. |
| **Jobs** (each takes in-game hours) | **Barista** at Prêt-à-Pricey: build drinks in the right order against the clock. **Delivery Rider** at PFC: an on-map shift where you ride to 3 doors with a timer, and quicker drops earn bigger tips. **Office Temp** at Synergy House (unlocks after 1 shift): inbox triage, i.e. reply to the boss, archive the yoghurt thread, report the phishing. **Bus Driver** at the Bus Garage (unlocks after 3 shifts): stop the 436 at the stop. |
| **Life happens** (event cards) | Every 5–9 minutes of play (and soon after a new day starts) a British life event lands as a choice card: a Tube strike (the Tube is shut all day, so take the rail replacement bus), a TV Licensing-ish letter, a boiler that only works if you hit it, a “Sorry we missed you” card (you were in), a dodgy “Royal Mall” parcel text, a stag do in Bournemouth with a spreadsheet of fines, a 24°C heatwave (national emergency), the council tax single person discount form, Mum ringing (a CALL, not a text), a fox in the bins, a one-footed pigeon nicking your lunch, the party upstairs, which-bin-is-it bin day, a landlord “popping round in 30 mins”, and a leaving-do envelope for someone you've never met. Choices cost money, move needs, add moodlets, post to Natter or change the world for the day. |
| **Careers** | Every shift earns XP (more for a good score). Fill the bar and you're called in for a **performance review** card: accept, negotiate with Charm for a signing bonus, or say you're not ready. Sixteen careers in every city (barista, rider, temp, bus driver, nurse, teacher, DJ, mechanic, council worker, trainer, paramedic, postie, chef, sparky, estate agent, streamer — the later ones unlock with shifts worked), five titles per job, pay ×1 → ×2.35, a signature skill per job, and shift mini-games across ten shells (triage, sequence, timing, memory, rhythm, haggle…). During shifts a **mid-shift dilemma** card pauses the mini-game (out of oat milk; spelling “Siobhan”; cake in the kitchen; the reply-all apocalypse; someone running for the bus; “could you take the bins out?”). Your choice nudges the pay multiplier or adds a tip. |
| **Empire** | Own businesses from 📱 Empire, stall-first: 🧺 market stall → ☕ café → 🏪 corner shop → 🏋️ gym → 🍺 pub (max 3, prices scale by city; you start with £120 so shifts come first). Set budget/standard/premium prices, hire staff (wages scale by city; a stall hand is part-time), reputation drifts with pricing and daily customer reviews, Monday P&L statement lands in Messages. Your staff stand in the venue under your sign; “for sale” hints at the market/café/pub show the next rung, and the first-session guide ends pointing at Empire. |
| **Prepayment meter & damp** | Rented homes have a key meter that drains every real day (more in winter). Top up £10/£20 at Kwik Mart. Run dry and you're on £5 emergency credit, then the electric goes off: no kettle, cold showers, a mood penalty. Damp creeps up every day, faster in winter and if you never put the heating on. Fight it by putting the heating on (uses meter credit, gives *Toasty*), opening the windows, bleaching Kevin the mould, or texting the landlord (25% chance he actually sends someone). |
| **Universal Credit-ish** | Claim at Jobcentre Minus: £92/week plus half your rent, paid on the real Monday with a statement in Messages. A 55% taper applies to earnings over £100 a week. Jobcentre Minus is open Monday–Friday 9am–5pm (the job kiosk outside, the window job board and the online claim work any time). Commitments: a weekly work-coach appointment with Sandra (a weekday, 9–5; miss it and you're sanctioned) and 2 job searches a week (job board or library Wi-Fi). Miss searches once and you get a warning; twice and you lose half the standard allowance. The Work app shows your estimate. |
| **Things to own** | **Allotment:** help Nan with her marrows twice and she gets you Maureen's old plot (£3/wk). Plant radishes (45 real minutes), potatoes (4 hours) or a show marrow (12 hours), water and weed to speed things up, watch for slugs, then cook a veg stew at home, sell to Raj at Kwik Mart, or enter the Peckwell Show and try to beat Nan. **Flogit:** rummage at Second Chances for something to flip, list it at home, and it sells over the next few real minutes, unless Gaz_1987 asks “is this still available? would you take a tenner?” (a choice card). **Buy-to-let:** a £6,000 deposit at Fleecems buys a flat (up to 3) with a weekly landlord statement: rent in, agent fee, mortgage and whatever broke. Dave starts calling you Nigel. **Amazin'** (phone app): status items like an air fryer, a Smeg-ish kettle, a Barbour-ish jacket or a Pedalon-ish bike. They give a *Nice Things* mood boost and some unlock actions at home. Everything is in pretend pounds. **My Stuff** shows it all. |
| **Homes** | Dave's sofa (free) → box room in a flatshare (£165/wk) → studio (£295/wk) → one-bed with a concierge (£520/wk). Move in costs a week's rent plus a deposit. Sleep, nap, shower, beans on toast or put the kettle on (teabags required) at home. |
| **Your phone** (📱) | **Natter**, the local social feed: post, like and reply, while the NPC locals moan about the 436, gossip about what you’ve just done (“{you} at the pond feeding the ducks. Gerald the duck looked so happy.”), reply to your posts, and Big Tel says he can't complain (then complains in a reply thread). **Messages**: one-to-one DMs with locals (typing indicator, occasionally left on read), Mum, Dave, and other real players; landlords and the bank text you here too. Plus Work, Bank (rent countdown), Goals (12), Me (needs, moodlets, skills, stats), Amazin' (shop), My Stuff and Settings (mute list, allow DMs, help). |
| **Billboards** | 6 ad slots on the map (rooftops, the railway bridge, the park gate) showing "YOUR AD HERE · £X/week". Tap one for price, estimated footfall and a mock enquiry. No payments are taken and nothing is sent. |
| **Multiplayer** | See other players walking around in real time with name tags and speech bubbles. Players' Natter posts appear in that city's feed and as speech bubbles (Natter is per-city); DMs go only to the addressed player and are global, reaching them in any city (they're relayed, **not end-to-end encrypted**, and the UI says so). Posts are limited to 140 characters (1 per 8s), DMs to 200, and everything goes through a profanity filter. Mute and report are on every post and thread. The filter allows mild British banter ("bloody", "git", "muppet"), masks strong swearing including leetspeak, removes slurs, and is re-applied on receive. There's a live player counter in the HUD. |
| **Sound & haptics** | Quiet synthesised sound (no audio files): rain that follows the weather (muffled indoors), footsteps, the two-tone Tube chime, a phone buzz (plus a real vibration on supporting phones) for DMs, a till ka-ching for purchases and a soft pop for cards. Audio only starts after your first tap/keypress (browser autoplay rules). Sound and Vibration toggles live in 📱 → Settings. |
| **First-session guide** | New characters get a small, skippable banner and a bouncing arrow through the first three goals: a sausage roll at Crumbs, a job from Jobcentre Minus, then your first shift. Existing saves never see it. |
| **Today** (📅 phone app) | **Daily 3**: one earn, one life, one social task a day (same for everyone, resets midnight London), small cash rewards scaled by your login streak, all-three bonus. **Weekly rhythm**: Mon rent, Tue quiz, Fri payday bonus (5% of the week's earnings, capped), Sat allotment show, Sun roast — plus a rotating story arc (Strike Week, Heatwave Week, Fox Week…) that boosts one daily category. **Mayor of the city**: weekly vote between three locals — or stand yourself on a platform you pick; mates, streak and campaign actions (leaflets, hustings, posters, door-knocking, daily-capped) are votes. Each candidate pledges a policy (cheaper nights out, market days, rent freeze, bins & clean streets, cheap travel, night economy) and the winner's policy is **in force for the following week in that city**: action prices, the Monday rent/council-tax bill, local fares and event-card odds all actually move. Winner gets the sash (and a £50 allowance if it's you), result lands Monday. **Casino floor**: slots + roulette-lite at the arcade/bookies, in-game money only, with one hard daily cap across *all* betting (£20 staked / 10 plays / £15 net loss), cooldowns, a losing-run breather, responsible-play signposting and a 7-day self-exclusion lock. **Per-city divergence**: every city has its own price profile (food/drink/essentials/leisure multipliers over the shared templates), event-deck bias, a signature event card that only fires there, and local NPC lines — Peckwell is the 1.0 baseline. **The Ladder**: net-worth tiers from Sofa Surfer to Peckwell Royalty and a leaderboard of locals + you + online players who opted in (toggle in the app; worth is shared via presence only if you leave it on). |
| **Installable (PWA)** | Add to home screen for the full app feel and an offline shell (service worker; deploys still land immediately, navigations are network-first). Optional **local reminders** in 📱 Settings (rent tomorrow, quiz tonight, payday, unfinished Daily 3) — no push server, nothing leaves the phone. |
| **Analytics** | Off by default. Set `VITE_ANALYTICS_URL` at build time to receive anonymous, coarse event counts (app open, character created, goal/daily/mayor/ladder milestones) via JSON POST; never name/email/save id, and players can opt out in 📱 Settings. |
| **Persistence** | Your progress saves to `localStorage` every few seconds and when the tab is hidden. Save v3 is per-city (position/home/job in each city, one character free to travel); v1/v2 saves migrate automatically. **Optional account** (email magic link, no password): syncs the one character across devices with revision-checked uploads; first-login merge never silently overwrites a life (loser is backed up); anonymous play is untouched. Sign in from the title screen or 📱 Settings. |
| **Controls** | Tap or click to walk there (hold to keep walking). Tap a building to walk to its door and go in, then tap furniture, use spots or people inside. WASD or arrow keys also work. `E`/`Enter` goes in, `T` opens Natter, `P` opens the phone, `Esc` closes things. |
| **UK map** | 🗺️ (or `M`) zooms out to a stylised UK map: Peckwell, Middlesbrough, Manchester, Hartlepool and Sunderland playable (London coming soon), live per-city player counts from global presence, named districts per city, a minimap of the selected city with your marker, and intercity travel straight from the map (flat £24.50 advance single; your home/job/spot in each city wait for you). Manchester has grown south of the canal into Didsbury & Chorlton (64×60) by appending rows — existing saves and coordinates are untouched. Hartlepool was built at 64×60 from day one (Church Street, Marina/Fish Quay, Headland, Seaton Carew-ish), as was Sunderland (River Wear/Wearmouth Bridge, Stadium of Light-ish backdrop, Fawcett Street, Bridges-ish/market, Empire-ish, Roker/Seaburn-ish). See `docs/world-map-and-city-expansion.md`. |

### Single-player vs multiplayer

- **No env vars (default, e.g. local dev or a fresh Vercel deploy):** the HUD shows **Offline mode**. Peckwell is populated by 8 NPC locals (tagged `NPC`) who wander between shops and post on Natter. Other tabs in **the same browser** also show up as real players over `BroadcastChannel`, which is handy for testing.
- **With `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`:** everyone joins their city's Supabase Realtime channel (`uklife:peckwell`, later `uklife:middlesbrough`) plus a global DM channel (`uklife:global`). **Presence** handles who's online in that city and the player count. **Broadcast** carries positions (about 5 messages/s while moving, plus a heartbeat every 2.5s), Natter posts and likes on the city channel, and DMs on the global one. 4 NPCs still wander around locally so the street never feels dead. They're clearly tagged and their posts only appear on your own screen.
- Your money, job, home and stats live in your save: local to your device when anonymous, synced to your account's `saves` row (RLS, only you can read it) when signed in. Nothing economic is server-authoritative yet (see caveats).

---

## Run it locally

```bash
npm install
npm run dev          # http://localhost:5173
```

Other scripts:

```bash
npm run typecheck    # tsc --noEmit
npm test             # vitest: allotment, Flogit, buy-to-let, status items, event cards, careers/reviews, meter + damp, UC taper + sanctions, London clock + rent key, billing, catch-up, streaks, save migration, needs/moodlets, timed actions, social store + NPC brain, filter, wire sanitising, map, two-client transport
npm run build        # typecheck + production build to dist/
npm run preview      # serve dist/ on http://localhost:4173

# headless screenshot tour + two-tab multiplayer check (needs a Chrome; set CHROME=/path/to/chrome)
npm run preview &    # in another terminal
npm run shots        # writes ./shots/*.png
npm run test:mp      # also checks two players in the same pub: presence, tap-to-interact, room chat
node scripts/inside.mjs http://localhost:4173   # mobile walkthrough: street → pub → Here now → profile → small talk (shots/round6)
node scripts/rooms.mjs http://localhost:4173    # a screenshot of every interior + contact sheets (shots/round6/rooms)
```

Character line-ups and pedestrian-crossing frame sequences: `node scripts/lineup.mjs http://localhost:4173 out.png down|up|right` and `node scripts/crossing.mjs http://localhost:4173 shots/crossing zebra|junction` (then `python3 scripts/contact.py 'shots/crossing/zebra-[0-9]*.png' sheet.png 0,2,4,6,7,9,11,13 0.3`).

Add `?debug=1` to the URL to expose `window.__ukl` (the engine) in the console, e.g. `__ukl.engine.setRain(true)` or `__ukl.setClockOffset(__ukl.msUntilRent() - 5000)` (five seconds before rent day). `?debug=1&clock=<ms>` starts the whole game shifted in time. `__ukl.showEvent('strike')` shows any event card, and `__ukl.events.off = true` stops random ones.

To enable multiplayer locally, copy `.env.example` to `.env.local` and fill it in.

---

## Deploy on Vercel

1. Go to **vercel.com → Add New… → Project → Import** `Philoso4er/uk-life`.
2. Framework preset: **Vite** (detected automatically; `vercel.json` pins `npm run build` → `dist`).
3. Click **Deploy**. That's it: the game runs in offline mode with NPCs.

### Turn on real multiplayer (optional, free tier is fine for a prototype)

1. Create a project at [supabase.com](https://supabase.com) (free plan).
2. **Project Settings → API**: copy the **Project URL** and the **anon / publishable** public key.
3. In Vercel: **Project → Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = `https://<your-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<anon public key>`
4. **Redeploy.** `VITE_` vars are baked in at build time, so a redeploy is required.

**Supabase setup you need: nothing else.** Realtime is on by default, and Broadcast and Presence don't use any database tables, migrations or RLS policies. The one setting to check is **Realtime → Settings → "Allow public access"**, which must stay **Enabled** (that's the default). If you switch it off, the project only allows private channels, and you'd have to add Realtime Authorization (RLS on `realtime.messages`) and `config: { private: true }` in `src/net/supabase.ts`.

The anon key is public by design, so it's fine to ship in a static bundle. Because the channel is public, anyone with the key could post to it. That's why every incoming message is validated and re-filtered on each client (`src/net/types.ts`).

### Turn on accounts + cloud save (optional)

1. In Supabase **SQL Editor**, run `supabase/migrations/20261221_accounts_cloud_save.sql` once (creates `saves` + `save_backups` with RLS, `upsert_save` and `delete_my_account` RPCs). Safe to re-run.
2. Supabase **Authentication → URL Configuration**: set Site URL to `https://uklife.vercel.app` and add redirect URLs `https://uklife.vercel.app/**` and `http://localhost:5173/**`.
3. Same env vars as multiplayer; redeploy. Before promoting accounts publicly, set up custom SMTP (Authentication → Emails) — the built-in mailer is rate-limited.

### Monetisation + launch prep

Billboard booking (£25/week fixed launch rate; enquire → 48h reserve → Stripe Payment Link) and game-money top-ups (Phone → Bank; 10× rate, £1 = £10 in-game, packs £1/£5/£10/£20 plus custom £1–£1,000) are built but **payments are not live**: with no `VITE_STRIPE_*` links set, the UI reserves locally and charges/credits nothing. A checkout success URL never credits anything — fulfilment is a signature-verified Stripe webhook (`api/stripe-webhook.js`, env-gated off until a Stripe account exists; entitlements land in Supabase for manual fulfilment). Analytics collector (`api/analytics.js`) is likewise built and off by default. Full checklist (Stripe, webhook, creative moderation, custom SMTP, SEO): `docs/monetisation-and-launch.md`. Privacy/terms live at `/privacy.html` + `/terms.html` and in-game (title + Settings).

---

## Project layout

```
src/
  game/
    world.ts      map, buildings, billboards, stations (tile grid + metadata)
    render.ts     pre-rendered static world + dynamic drawing (vehicles, billboards, pigeons, train)
    avatar.ts     character options, sprite-frame cache, drawAvatar/drawPortrait
    engine.ts     game loop, input, camera, collisions, NPCs, ambient life, net sync, snapshot store
    time.ts       real Europe/London clock, rent key (Monday 09:00), debug clock offset
    needs.ts      needs, moodlets, mood, passing time
    actions.ts    every place's timed actions (costs, effects, outcomes)
    owning.ts     allotment, Flogit reselling, buy-to-let, status items
    events.ts     life-event cards, performance reviews, mid-shift dilemmas, prepayment meter, damp, Universal Credit-ish
    economy.ts    jobs + career ladders, homes, rent/council tax, streaks, catch-up, save/load + migration
    social.ts     Natter feed + Messages store (posts, likes, replies, DMs, mute/report)
    npcs.ts       NPC personas, their posts, gossip, replies and DMs
    pathfind.ts   weighted A* (binary heap) + path smoothing; separate cost maps for NPCs and the player
    traffic.ts    roads, lanes, zebras, vehicle braking, gap checks, pedestrian cost map
    bots.ts       NPC regulars + unnamed passers-by (kerb waiting, crossing)
    character.ts  vector character art (views, walk/idle/blink/phone frames)
    audio.ts      WebAudio-synthesised sound effects + haptics, settings
    guide.ts      first-session guide steps
    interiors.ts  walk-in rooms: layouts, furniture, staff, use spots, prerendering
    people.ts     locals' routines, relationships + levels, social actions, small talk, favours, wishes, rate limiter
    pronouns.ts   gender/pronoun options and {they}/{them}/{is}… text tokens
    shared.ts     shared world days (strikes, heatwaves): WorldFeed seam for a future server
  net/
    supabase.ts   Supabase Realtime transport (presence + broadcast)
    local.ts      BroadcastChannel transport (offline mode / tests)
    filter.ts     profanity filter + length limits
    types.ts      wire types + sanitising
  ui/             React screens: title, creator, HUD, place menus, phone, event cards, mini-games
scripts/          Playwright screenshot tour + two-tab multiplayer check
```

---

## Roadmap

- **More boroughs:** a second neighbourhood per line (Shoreditch-ish, Brixton-ish, Croydon-ish), with the Tube map as the world map and zone-based fares.
- **Travel further:** a mainline station with trains to Manchester, Birmingham, Edinburgh and Cardiff, a Heathrow-ish airport for "going on holiday" events, plus a night bus and Santander-ish hire bikes.
- **Paid billboards:** a self-serve booking flow with Stripe Checkout, uploaded creative with moderation, impression counts from real player footfall, and a scheduling calendar.
- **Housing upgrades:** furnish your flat, flatmates (other players), house parties, and Right to Buy jokes.
- **Server-side economy:** move money and rent to Supabase (Postgres + RLS + edge functions) so progress follows you across devices and can't be faked. Add accounts via magic link.
- **Social:** emotes (the British nod), group chats, shared likes/history via a database, five-a-side as a real multiplayer event.
- **Seasonal events:** Notting Hill-ish carnival, Bonfire Night, a Boxing Day sale queue.
- **Moderation:** report/mute, server-side filtering, and rate limits enforced by an edge function.
- **Shared events for real:** `src/game/shared.ts` already routes strike and heatwave days through a `WorldFeed`. Today it's a date-seeded local feed (so everyone gets the same strike day with no server); swap in a Supabase-backed feed (a `world_days` table, cached per day, falling back to the local feed offline) with `setWorldFeed()`.
- **Sound:** a proper "mind the gap" and station announcements.

## Honest caveats

- Multiplayer is **positions, rooms, canned social actions, room chat and Natter posts/likes/DMs only**. Locals and staff inside rooms are simulated on each player's own device (two players may see different locals in the same pub). Relationship points with other players are stored only on your device. Feed history and like counts are per-device (they aren't stored on a server), and NPC posts are local to each player. The economy is client-side, so it's easy to cheat in your own save, which is fine for a prototype.
- The Supabase transport has been type-checked against `@supabase/supabase-js` v2 but **not tested against a live project** (no credentials were available while building this). The same code paths (remote players, interpolation, chat, counter) were tested end-to-end with the BroadcastChannel transport in two headless tabs, plus unit tests.
- On Supabase's free tier, the realtime **message quota** will be the first thing you hit if it gets busy: every position update is fanned out to every connected player. Check the current plan limits. Before going big, add area-based channels, lower the tick rate or move to a dedicated game server.
- The profanity filter is a word list. It's decent but beatable.
- Universal Credit-ish is a loose, comedic simplification (a flat allowance, half your rent, a weekly appointment), not real benefits advice.
- Time is real: rent day is once a real week. Your needs run on a faster personal "life clock" while you play, so the two don't line up exactly (by design).
- Parody names are deliberately not real trademarks, and the station mark is our own diamond, not the TfL roundel. It's still worth a sanity check before any commercial launch.

## Credits

Fonts: [Rubik](https://github.com/googlefonts/rubik) and [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), both SIL Open Font License 1.1 (see `public/fonts/OFL.txt`). Everything else (map, characters, vehicles, UI) is drawn in code.
