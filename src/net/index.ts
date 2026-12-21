import { ACTIVE_CITY, GLOBAL_CHANNEL } from '../game/cities';
import type { CityDef } from '../game/city';
import { CompositeTransport } from './composite';
import { LocalTransport } from './local';
import type { Transport } from './types';

export { SUPABASE_URL, SUPABASE_KEY, hasSupabase } from './client';
import { hasSupabase } from './client';
export const hasRealtime = hasSupabase;

/**
 * Per-city presence/Natter channel + a global DM channel (see composite.ts).
 * Local (BroadcastChannel) names keep the historic 'uklife-peckwell' shape.
 */
export async function createTransport(city: CityDef = ACTIVE_CITY): Promise<Transport> {
  if (hasRealtime()) {
    const { SupabaseTransport } = await import('./supabase');
    return new CompositeTransport(
      new SupabaseTransport(city.channel),
      new SupabaseTransport(GLOBAL_CHANNEL),
    );
  }
  return new CompositeTransport(
    new LocalTransport(city.channel.replace(':', '-')),
    new LocalTransport(GLOBAL_CHANNEL.replace(':', '-')),
  );
}
