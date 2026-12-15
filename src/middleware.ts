import { defineMiddleware } from 'astro:middleware';
import { createSupabase } from '@/lib/supabase';

const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/setup'];

export const onRequest = defineMiddleware(async (context, next) => {
  const supabase = createSupabase(context.request, context.cookies);
  context.locals.supabase = supabase;
  context.locals.user = null;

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
  }

  const response = await next();
  if (isAdminArea) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex');
  }
  return response;
});
