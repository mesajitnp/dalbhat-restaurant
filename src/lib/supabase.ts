import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

/** Per-request Supabase client that keeps the admin session in cookies. */
export function createSupabase(request: Request, cookies: AstroCookies) {
  if (!url || !anonKey) return null;
  return createServerClient(url, anonKey, {
    // The session is only read on the server, so keep it away from page scripts
    // (httpOnly) and send it over https only once the site is live.
    cookieOptions: { httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/' },
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({
          name: c.name,
          value: c.value ?? '',
        }));
      },
      setAll(toSet) {
        for (const { name, value, options } of toSet) {
          cookies.set(name, value, { ...options, path: options?.path ?? '/' });
        }
      },
    },
  });
}

export const MEDIA_BUCKET = 'media';
