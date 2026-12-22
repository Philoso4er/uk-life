// Vercel serverless function: POST /api/stripe-webhook
// Point the Stripe webhook endpoint here once a Stripe account exists.
// Env-gated + fail-closed: without STRIPE_WEBHOOK_SECRET (server-only,
// never VITE_*) it returns 503 and acknowledges nothing. See
// docs/monetisation-and-launch.md for the go-live checklist.
import { handleStripeWebhook } from './_lib/fulfilment.js';

// Signature verification needs the exact raw bytes Stripe sent.
export const config = { api: { bodyParser: false } };

async function readRaw(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new Error('payload too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  let rawBody;
  try { rawBody = await readRaw(req); } catch { return res.status(413).json({ error: 'payload too large' }); }
  const { status, body } = await handleStripeWebhook({
    rawBody,
    signature: req.headers['stripe-signature'],
  });
  return res.status(status).json(body);
}
