/**
 * src/lib/supabase.js
 * ─────────────────────────────────────────────────────────
 * Single shared Supabase client instance.
 * Import this wherever you need DB access or Realtime.
 *
 * Credentials come from .env so they are never hard-coded.
 * Vite exposes .env values prefixed with VITE_ via import.meta.env.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey  = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing Supabase env vars. ' +
    'Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});
