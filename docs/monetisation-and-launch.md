# Monetisation + public-push prep

Status: **live Stripe Payment Links verified in production (no test-mode banner).**
No keys are in the repo. With no env vars set (e.g. local dev), billboard enquiry → 48h local
reservation and top-up pack selection both work and clearly say checkout
isn't live yet / nothing charged / nothing credited.

## How the flows work today

- **Billboards:** fixed launch rate **£25/week per billboard** for every
  slot in every city. One booking can rent **multiple billboards** (tick
  slots in the tapped billboard's city) for 1/2/4 weeks; total =
  billboards × weeks × £25 (e.g. 3 boards × 2 weeks = £150). Tap any
  billboard → footfall → enquiry form (business, contact email, headline
  ≤42 chars, slot checkboxes, 1/2/4 weeks) → reserve (reference `UKL-BB-…`,
  held 48h in localStorage; item encodes the slot list plus
  `<count>b:<weeks>w`) → Stripe Payment Link if configured, else graceful
  no-key notice (+ optional `VITE_ADS_CONTACT_EMAIL` mailto with the
  reference). On Stripe the buyer sets **quantity = billboards × weeks**
  on the single £25 link; the UI spells that quantity out.
- **Top-ups:** Phone → Bank → **any amount from £1 to £1,000** at the
  owner-set **10× rate** (£1 real = £10 in-game, so £1,000→£10,000
  in-game) is the primary flow; the £1/£5/£10/£20 packs are optional
  quick amounts and can also be bought **in quantity** (total still capped
  at £1,000 per checkout). → reserve (`UKL-TU-…`) → Payment Link if
  configured. Custom reservations encode the exact pence in the checkout
  reference item (`custom_<pence>p`, e.g. `custom_100000p`) and the
  webhook only activates when Stripe's paid `amount_total` matches that
  pence exactly inside the £1–£1,000 cap. Pack reservations encode the
  pack id; the webhook accepts any exact multiple of the pack price
  (adjustable quantity on Stripe) up to £1,000. Either way entitlement
  `game_money` is recorded at 10× the total paid.
- **Return URLs + claiming:** `?checkout=success` resumes the saved life
  in its own city (no title screen) and starts polling
  `/api/entitlements`. The browser never credits from the return URL
  itself — a success URL is forgeable. It claims the webhook-verified
  entitlement with the reservation reference + a per-reservation claim
  token stored only on the buyer's device; the server atomically moves
  `active -> fulfilled`, binds the row to that token, and returns a
  receipt. Same-token retries return the same receipt and the client
  credits idempotently (entitlement id recorded on reservation + save);
  a different token gets `already_claimed` and no amounts. Top-ups credit
  10x on the spot with a toast; billboards confirm activation the same
  way (creative scheduling/moderation still manual). Amount mismatches
  stay `pending_review`, uncredited, and remain claimable if a human
  activates them later. Claim endpoint is rate-limited per IP/reference;
  references carry ~80 bits of randomness.

## Turning payments on (checklist — do in order)

1. [ ] Decide the seller: sole trader/company, UK tax/VAT position, business
       bank account. Get advice if unsure; Stripe will ask for identity/tax info.
2. [ ] Create the Stripe account; complete verification; set statement
       descriptor, support email, refund policy URL (`/terms.html` section).
3. [ ] Create **Payment Links** (not secret-key Checkout from the browser):
       one billboard link priced £25 with quantity adjustable 1/2/4
       (weeks; totals £25/£50/£100), one per top-up pack
       (£1/£5/£10/£20), and **one custom-amount top-up link**: create the
       product (e.g. "UK Life custom top-up"), choose **"Customer sets
       price"** (customer-set / pay-what-you-want pricing), set
       **minimum £1, maximum £1,000** and a preset such as £5 if Stripe
       asks for one. The game appends Stripe's `prefilled_amount` URL
       parameter (pence) so the custom link opens at the amount typed
       in-game, not the stored preset; the buyer can still edit it, so
       the Bank UI prominently tells them to check it matches — a
       different amount lands `pending_review` and does not auto-credit.
       (Fixed-price pack/billboard links have no quantity prefill
       parameter; the UI spells out the quantity to set.) Success URL `https://uklife.vercel.app/?checkout=success`,
       cancel URL `https://uklife.vercel.app/?checkout=cancelled`.
4. [x] **Fulfilment built (code):** `api/stripe-webhook.js` (Vercel function)
       verifies the Stripe signature (HMAC, 5-min replay window), handles
       `checkout.session.completed` / async success, validates reference +
       GBP amount (custom top-up amount must match the exact pence and
       £1–£1,000 cap encoded in `client_reference_id`; a quick pack must
       be an exact multiple of its price, total ≤ £1,000, quantity
       included; entitlement `game_money` recorded at 10× total paid;
       billboard amount must equal £25 × billboards × weeks encoded as
       `…_<count>b_<weeks>w` in the reference item, slot list included),
       writes `public.entitlements` idempotently
       (unique event/session), revokes on `charge.refunded`, and records
       mismatches/chargebacks as `pending_review` instead of guessing.
       Fail-closed: no `STRIPE_WEBHOOK_SECRET` or no Supabase server env =
       503, so Stripe retries rather than us acking an unrecorded payment.
       Still to do at go-live: run
       `supabase/migrations/20261222_entitlements_analytics.sql` AND
       `supabase/migrations/20261222_entitlement_claims.sql` (claim_id /
       claimed_at columns for `/api/entitlements`), create the
       Stripe webhook endpoint -> `https://uklife.vercel.app/api/stripe-webhook`
       (events above), and set server env in Vercel (`STRIPE_WEBHOOK_SECRET`,
       `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — never `VITE_`).
       Entitlement -> in-game credit / billboard activation is the claim
       flow described above; no manual step for matched payments.
5. [ ] Billboard creative pipeline: upload/approve creative, schedule by
       city+slot+week, label "Ad" in-world, impression counting, reject/refund
       path. Until this exists, fulfil manually from the Stripe dashboard.
6. [ ] Set env vars in Vercel (Production): `VITE_STRIPE_BILLBOARD_LINK`,
       `VITE_STRIPE_TOPUP_LINK_1|5|10|20`, `VITE_STRIPE_TOPUP_LINK_CUSTOM`
       (the customer-sets-price link above), `VITE_ADS_CONTACT_EMAIL`.
       Only `https://buy.stripe.com/…` / `checkout.stripe.com` URLs are
       honoured; anything else is ignored as unconfigured. Redeploy (VITE_
       vars bake in at build).
7. [ ] Test end-to-end in Stripe test mode first: pay (including a custom amount at the £1 and £1,000 bounds, a
       quick pack in quantity e.g. £5 ×3, a multi-billboard booking with
       quantity = boards × weeks, and deliberately mismatched amounts /
       quantities -> `pending_review`, no credit),
       webhook fires, entitlement lands once (replay the webhook — still once),
       return resumes in-game and credits once (replay the claim — still
       once), refund path, cancelled checkout charges nothing and resumes
       where you left off.
8. [ ] Consumer-law pass: prices incl. VAT where applicable, clear
       "game money has no cash value", digital-content cancellation wording,
       ad labelling (ASA), age suitability for paid items.

**Never:** put `sk_live_…`/webhook secrets in any `VITE_` var, repo file, or
chat; credit from a return URL; promise footfall numbers as guarantees.

## Custom SMTP for magic links (before promoting accounts)

Supabase's built-in mailer is rate-limited and sends from a Supabase domain —
fine for testing, not for a public push.

1. [ ] Pick a sender domain you control (e.g. `mail.<yourdomain>`); create
       accounts with a transactional provider (Resend, Postmark, SES, …).
2. [ ] Add DNS records the provider gives you: SPF, DKIM (CNAME/TXT), and a
       DMARC record (`v=DMARC1; p=none; rua=…` to start, tighten later).
       Wait for verification.
3. [ ] Supabase → Authentication → Emails → SMTP settings: host, port
       (587 STARTTLS), username, password/API key (stored in Supabase only),
       sender name "UK Life", sender email on the verified domain.
4. [ ] Customise the magic-link + confirmation templates: plain subject
       ("Your UK Life sign-in link"), expiry wording, no marketing content.
5. [ ] Authentication → URL Configuration: Site URL
       `https://uklife.vercel.app`, redirects `https://uklife.vercel.app/**`
       (+ localhost for dev). Remove stale redirects.
6. [ ] Raise Auth rate limits appropriately; test: fresh email sign-in,
       link expiry, resend, spam-folder check (Gmail + Outlook), account
       deletion still works.
7. [ ] Monitor bounces/complaints in the provider; a burned sender domain
       kills sign-ins, so never send marketing from the auth domain.

## Landing / SEO (done in this change)

- Title/description for all seven cities, canonical, robots, Open Graph +
  Twitter card with `public/og.png` (1200×630), VideoGame JSON-LD,
  `<noscript>` landing copy, `robots.txt`, `sitemap.xml`, manifest updated.
- Static `/privacy.html` + `/terms.html` (linkable for Stripe/review);
  in-game summaries on title screen + Settings, kept in sync by tests.
- After deploy: check the OG card in a share debugger, submit sitemap in
  Google Search Console, confirm canonical domain if a custom domain lands
  (then update canonical/OG/sitemap/robots + Supabase URLs together).

## Still open before a big push

- [ ] Analytics: first-party collector built (`api/analytics.js`, off by
      default, hashed anon id, PII props rejected, opt-out in Settings).
      To enable: run the 20261222 migration, set
      `ANALYTICS_COLLECTOR_ENABLED=1` + `ANALYTICS_HASH_SALT` + Supabase
      server env in Vercel, rebuild client with
      `VITE_ANALYTICS_URL=/api/analytics`. Decide retention/pruning first.
- [ ] Creative moderation/scheduling for claimed billboards before real
      ad payments; webhook + claim code is done and tested.
- [ ] Legal review of privacy/terms, parody names, and paid-item wording.
- [ ] Support contact published in-game and on Stripe receipts.


## Correction note — 2026-12-23 test top-up credited 100x

A £10 test top-up credited £10,000 in-game instead of £100. The webhook
maths (`amount_pence / 100 x 10`) was already correct, so the excess
entered either as a £1,000 Stripe total on a £10 reservation (link
price / quantity / prefill — check the entitlement row: `amount_pence`
100000 means Stripe really charged £1,000 test money) or as an inflated
stored `game_money` (10000 against `amount_pence` 1000). Both paths are
now closed: the claim endpoint re-validates item/amount/stored
`game_money` and recomputes the receipt from pence, and the client
rejects any receipt whose paid amount differs from the reserved total.

Idempotent correction for the affected test save (do once, test mode
only): deduct the £9,900 excess a single time — either reset the test
character, or edit the save balance down by £9,900 and leave it; the
entitlement is already `fulfilled` and its id is flagged in the save,
so it cannot credit again on reload. Audit query for any other rows:

```sql
select id, reference, item, amount_pence, game_money, status
from public.entitlements
where kind = 'topup' and game_money is distinct from amount_pence / 10.0;
```
