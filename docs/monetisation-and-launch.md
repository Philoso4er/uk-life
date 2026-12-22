# Monetisation + public-push prep

Status: **UI and flows are built; real payments are deliberately NOT live.**
No keys are in the repo. With no env vars set, billboard enquiry → 48h local
reservation and top-up pack selection both work and clearly say checkout
isn't live yet / nothing charged / nothing credited.

## How the flows work today

- **Billboards:** tap any billboard → price/footfall → enquiry form
  (business, contact email, headline ≤42 chars, 1/2/4 weeks) → reserve
  (reference `UKL-BB-…`, held 48h in localStorage) → Stripe Payment Link if
  configured, else graceful no-key notice (+ optional `VITE_ADS_CONTACT_EMAIL`
  mailto with the reference).
- **Top-ups:** Phone → Bank → packs (£0.99/£250, £2.99/£900, £4.99/£1,750
  in-game) → reserve (`UKL-TU-…`) → per-pack Payment Link if configured.
- **Return URLs:** `?checkout=success` only ever shows "pending
  verification". The browser never credits game money or activates an ad —
  a success URL is forgeable by typing it.

## Turning payments on (checklist — do in order)

1. [ ] Decide the seller: sole trader/company, UK tax/VAT position, business
       bank account. Get advice if unsure; Stripe will ask for identity/tax info.
2. [ ] Create the Stripe account; complete verification; set statement
       descriptor, support email, refund policy URL (`/terms.html` section).
3. [ ] Create **Payment Links** (not secret-key Checkout from the browser):
       one billboard link (consider per-week pricing via quantity/tiers) and
       one per top-up pack. Success URL `https://uklife.vercel.app/?checkout=success`,
       cancel URL `https://uklife.vercel.app/?checkout=cancelled`.
4. [ ] **Build fulfilment before taking money:** a server/edge function
       (e.g. Supabase Edge Function) receiving Stripe webhooks, verifying the
       signature with the webhook secret (server-only env, never `VITE_`),
       handling `checkout.session.completed`, matching `client_reference_id`
       to the reservation/order, then writing the entitlement (billboard
       schedule row / top-up credit) idempotently. Handle refunds/chargebacks
       by revoking unused entitlement.
5. [ ] Billboard creative pipeline: upload/approve creative, schedule by
       city+slot+week, label "Ad" in-world, impression counting, reject/refund
       path. Until this exists, fulfil manually from the Stripe dashboard.
6. [ ] Set env vars in Vercel (Production): `VITE_STRIPE_BILLBOARD_LINK`,
       `VITE_STRIPE_TOPUP_LINK_SMALL|MEDIUM|LARGE`, `VITE_ADS_CONTACT_EMAIL`.
       Only `https://buy.stripe.com/…` / `checkout.stripe.com` URLs are
       honoured; anything else is ignored as unconfigured. Redeploy (VITE_
       vars bake in at build).
7. [ ] Test end-to-end in Stripe test mode first: pay, webhook fires,
       entitlement lands once (replay the webhook — still once), refund path,
       cancelled checkout charges nothing.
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

- Title/description for all six cities, canonical, robots, Open Graph +
  Twitter card with `public/og.png` (1200×630), VideoGame JSON-LD,
  `<noscript>` landing copy, `robots.txt`, `sitemap.xml`, manifest updated.
- Static `/privacy.html` + `/terms.html` (linkable for Stripe/review);
  in-game summaries on title screen + Settings, kept in sync by tests.
- After deploy: check the OG card in a share debugger, submit sitemap in
  Google Search Console, confirm canonical domain if a custom domain lands
  (then update canonical/OG/sitemap/robots + Supabase URLs together).

## Still open before a big push

- [ ] Analytics collector choice + `VITE_ANALYTICS_URL` (hooks already inert
      by default; opt-out in Settings).
- [ ] Webhook fulfilment + creative moderation (above) before real payments.
- [ ] Legal review of privacy/terms, parody names, and paid-item wording.
- [ ] Support contact published in-game and on Stripe receipts.
