// Vercel serverless function: POST /api/analytics
// First-party collector, OFF by default (204 drop). Enable with
// ANALYTICS_COLLECTOR_ENABLED=1 + Supabase server env, then build the
// client with VITE_ANALYTICS_URL=/api/analytics. See docs.
import { handleAnalytics } from './_lib/analyticsCollector.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) return res.status(413).json({ error: 'too large' });
    chunks.push(chunk);
  }
  const { status, body } = await handleAnalytics({ bodyText: Buffer.concat(chunks).toString('utf8') });
  if (status === 204) return res.status(204).end();
  return res.status(status).json(body);
}
