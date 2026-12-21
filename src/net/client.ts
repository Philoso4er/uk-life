import type { SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const hasSupabase = () => !!(SUPABASE_URL && SUPABASE_KEY);

let clientPromise: Promise<SupabaseClient> | null = null;

/**
 * One shared Supabase client for Auth + Realtime + cloud save.
 * Anonymous players simply have no session; public Realtime channels work
 * exactly as before. The publishable/anon key is public by design — RLS is
 * the security boundary for the saves table.
 */
export function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!hasSupabase()) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL!, SUPABASE_KEY!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
          storageKey: 'uklife.auth',
        },
        realtime: { params: { eventsPerSecond: 15 } },
      }),
    );
  }
  return clientPromise;
}
