// Vercel serverless function: /api/entitlements
//   GET  ?reference=UKL-TU-…          -> claim status (no amounts once claimed)
//   POST { reference, claimId }       -> atomically claim a webhook-verified
//                                        entitlement; returns the receipt the
//                                        client credits from, exactly once.
// Service-role Supabase env only (never VITE_*); fail-closed 503 without it.
// See docs/monetisation-and-launch.md.
import { handleEntitlements } from './_lib/entitlements.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (req.method === 'GET') {
    const reference = new URL(req.url, 'https://uklife.vercel.app').searchParams.get('reference') || '';
    const { status, body } = await handleEntitlements({ method: 'GET', reference, ip });
    res.setHeader('cache-control', 'no-store');
    return res.status(status).json(body);
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) return res.status(413).json({ error: 'payload too large' });
    chunks.push(chunk);
  }
  let parsed = {};
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { /* invalid -> 400 below */ }
  const { status, body } = await handleEntitlements({
    method: 'POST',
    reference: typeof parsed.reference === 'string' ? parsed.reference : '',
    claimId: typeof parsed.claimId === 'string' ? parsed.claimId : '',
    ip,
  });
  res.setHeader('cache-control', 'no-store');
  return res.status(status).json(body);
}
