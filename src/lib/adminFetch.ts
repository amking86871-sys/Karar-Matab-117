import { supabase } from './supabase';

/**
 * Performs a fetch against an admin-protected API endpoint using the freshest
 * available Supabase access token (falling back to the React authToken prop).
 * If the server responds 401, attempts one Supabase session refresh and retries.
 */
export async function adminFetch(
  url: string,
  init: RequestInit = {},
  fallbackToken?: string | null
): Promise<Response> {
  const buildHeaders = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  };

  let token: string | null = fallbackToken || null;
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        token = data.session.access_token;
      }
    } catch {
      // fall back to prop token
    }
  }

  const res = await fetch(url, { ...init, headers: buildHeaders(token) });
  if (res.status === 401 && supabase) {
    try {
      const { data } = await supabase.auth.refreshSession();
      const refreshed = data.session?.access_token;
      if (refreshed && refreshed !== token) {
        return await fetch(url, { ...init, headers: buildHeaders(refreshed) });
      }
    } catch {
      // fall through and return original 401
    }
  }
  return res;
}
