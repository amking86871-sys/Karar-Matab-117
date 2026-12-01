import { createClient, SupabaseClient } from '@supabase/supabase-js';

const nextUrl = import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined;
const nextKey = (
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
) as string | undefined;

const viteUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const viteKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
) as string | undefined;

const useNextPair = Boolean(nextUrl && nextKey);
const supabaseUrl = useNextPair ? nextUrl : viteUrl;
const supabasePublishableKey = useNextPair ? nextKey : viteKey;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;
