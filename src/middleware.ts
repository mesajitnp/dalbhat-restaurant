import { defineMiddleware } from 'astro:middleware';
import { takeFlash } from '@/lib/admin';
import { createSupabase } from '@/lib/supabase';

const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/setup'];

// Added to the Content-Security-Policy that Astro builds from `security.csp` in
// astro.config.mjs (script and style hashes, image and frame sources).
const EXTRA_CSP = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";

// Sent with every response.
const SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // Browsers ignore this on plain http (localhost), so it only takes effect once live on https.
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export const onRequest = defineMiddleware(async (context, next) => {
  const supabase = createSupabase(context.request, context.cookies);
  context.locals.supabase = supabase;
  context.locals.user = null;
  context.locals.flash = null;

  const path = context.url.pathname;
  const isAdminArea = path.startsWith('/admin') || path.startsWith('/api/admin');

  if (isAdminArea && !PUBLIC_ADMIN_PATHS.includes(path)) {
    if (!supabase) return context.redirect('/admin/setup');
    const { data } = await supabase.auth.getUser();
    if (!data.user) return context.redirect(`/admin/login?next=${encodeURIComponent(path)}`);
    // Only users listed in the `admins` table may use the portal.
    const { data: isAdmin } = await supabase.rpc('is_admin');
    if (!isAdmin) {
      await supabase.auth.signOut();
      return context.redirect('/admin/login?error=not-admin');
    }
    context.locals.user = data.user;
    // A one-off message from the last admin action (see flash() in src/lib/admin.ts).
    if (context.request.method === 'GET') context.locals.flash = takeFlash(context.cookies);
  }

  const response = await next();
  try {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
    const csp = response.headers.get('Content-Security-Policy');
    response.headers.set('Content-Security-Policy', csp ? `${csp.replace(/;\s*$/, '')}; ${EXTRA_CSP}` : EXTRA_CSP);
    if (isAdminArea) {
      response.headers.set('Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex');
    }
  } catch {
    // Some responses (e.g. Response.redirect) have read-only headers.
  }
  return response;
});
