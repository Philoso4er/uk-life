// Minimal first-party analytics collector logic (api/analytics.js).
// Off unless ANALYTICS_COLLECTOR_ENABLED=1 AND Supabase server env is set.
// Stores: event name, hashed anon id, tiny sanitised props, client ts.
// Never stores IP, user-agent, email, name or save id — the client never
// sends them and this validator rejects PII-shaped prop keys outright.
import { createHash } from 'node:crypto';

const PII_KEYS = new Set(['email', 'name', 'username', 'phone', 'address', 'password', 'save_id', 'saveid', 'character_id', 'user_id', 'userid', 'token']);

export function validateAnalyticsEvent(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const event = typeof payload.event === 'string' ? payload.event : '';
  if (!/^[a-z][a-z0-9_]{0,63}$/.test(event)) return null;
  const anon = typeof payload.anon === 'string' ? payload.anon : '';
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(anon)) return null;
  const rawProps = payload.props && typeof payload.props === 'object' && !Array.isArray(payload.props) ? payload.props : {};
  const props = {};
  for (const [k, v] of Object.entries(rawProps).slice(0, 10)) {
    if (!/^[a-z][a-z0-9_]{0,31}$/.test(k) || PII_KEYS.has(k)) continue;
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) props[k] = v;
    else if (typeof v === 'string' && v.length <= 64 && !v.includes('@')) props[k] = v;
  }
  const ts = Number(payload.ts);
  return { event, anon, props, client_ts: Number.isFinite(ts) && ts > 0 ? new Date(ts).toISOString() : null };
}

export async function handleAnalytics({ bodyText, env = process.env, fetchFn = fetch } = {}) {
  if (env.ANALYTICS_COLLECTOR_ENABLED !== '1') return { status: 204, body: null }; // drop silently
  if (typeof bodyText !== 'string' || bodyText.length > 4096) return { status: 413, body: { error: 'too large' } };
  let payload;
  try { payload = JSON.parse(bodyText); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  const clean = validateAnalyticsEvent(payload);
  if (!clean) return { status: 400, body: { error: 'invalid event' } };
  const url = (env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) return { status: 503, body: { error: 'collector store not configured' } };
  const anon_hash = createHash('sha256').update(`${env.ANALYTICS_HASH_SALT || 'uklife'}:${clean.anon}`).digest('hex').slice(0, 32);
  try {
    const res = await fetchFn(`${url}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', prefer: 'return=minimal' },
      body: JSON.stringify({ event: clean.event, anon_hash, props: clean.props, client_ts: clean.client_ts }),
    });
    return res.ok ? { status: 204, body: null } : { status: 502, body: { error: 'collector write failed' } };
  } catch {
    return { status: 502, body: { error: 'collector store unreachable' } };
  }
}
