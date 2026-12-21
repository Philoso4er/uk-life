import { ACTIVE_CITY, GLOBAL_CHANNEL } from '../game/cities';
import type { CityDef } from '../game/city';
import { CompositeTransport } from './composite';
import { LocalTransport } from './local';
import type { Transport } from './types';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const hasRealtime = () => !!(SUPABASE_URL && SUPABASE_KEY);

/**
 * Per-city presence/Natter channel + a global DM channel (see composite.ts).
 * Local (BroadcastChannel) names keep the historic 'uklife-peckwell' shape.
 */
export async function createTransport(city: CityDef = ACTIVE_CITY): Promise<Transport> {
  if (hasRealtime()) {
    const { SupabaseTransport } = await import('./supabase');
    return new CompositeTransport(
      new SupabaseTransport(SUPABASE_URL!, SUPABASE_KEY!, city.channel),
      new SupabaseTransport(SUPABASE_URL!, SUPABASE_KEY!, GLOBAL_CHANNEL),
    );
  }
  return new CompositeTransport(
    new LocalTransport(city.channel.replace(':', '-')),
    new LocalTransport(GLOBAL_CHANNEL.replace(':', '-')),
  );
}
