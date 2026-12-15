-- Table privileges for the Data API roles.
-- Newer Supabase projects no longer grant anon/authenticated access to new tables
-- automatically, so without this every request fails with "permission denied".
-- Row level security (0001_init.sql) still decides which rows each role can touch.
-- Safe to run more than once.

-- Visitors (anon): read the public content, create orders and reservations.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.menu_items, public.gallery_images, public.posts to anon;
grant insert on public.orders, public.reservations to anon;

-- Signed-in users (authenticated): RLS limits everything beyond the public content to admins.
grant select, insert, update, delete on
  public.categories, public.menu_items, public.gallery_images, public.posts,
  public.orders, public.reservations
  to authenticated;
grant select on public.admins to authenticated;
