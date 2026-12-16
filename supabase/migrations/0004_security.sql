-- Security hardening. Run once in the Supabase SQL editor after 0001–0003.
-- Safe to run more than once.
--
-- What this fixes:
--  1. Orders sent straight to the Supabase API (skipping the website) could carry
--     made-up prices and totals. The database now rebuilds every order from the
--     real menu prices, whoever sends it.
--  2. Anyone could flood orders and bookings. Each phone number now has a limit.
--  3. Anyone could list every file in the "media" bucket. Images still load
--     from their public links; only admins can list the bucket now.
--  4. Belt-and-braces: visitors (anon) get no read, edit or delete rights on
--     orders, bookings or the admin list, even if a policy is ever loosened.

-- 1 + 2. Orders: server-side prices and a per-phone limit ---------------------
create or replace function public.check_new_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  item record;
  item_id uuid;
  qty int;
  lines jsonb := '[]'::jsonb;
  total int := 0;
  recent int;
begin
  -- Admins may enter orders by hand without these checks.
  if public.is_admin() then
    return new;
  end if;

  new.status := 'new';
  if new.ref !~ '^DB-[A-Z0-9]{6}$' then
    raise exception 'Invalid order reference.' using errcode = '22023';
  end if;

  select count(*) into recent from public.orders
    where phone = new.phone and created_at > now() - interval '30 minutes';
  if recent >= 5 then
    raise exception 'Too many orders from this phone number. Please call us.' using errcode = 'P0001';
  end if;

  for line in select * from jsonb_array_elements(new.items) loop
    begin
      item_id := (line ->> 'id')::uuid;
      qty := (line ->> 'qty')::int;
    exception when others then
      raise exception 'Invalid order item.' using errcode = '22023';
    end;
    if qty is null or qty < 1 or qty > 50 then
      raise exception 'Invalid quantity.' using errcode = '22023';
    end if;
    select id, name, price, is_available into item from public.menu_items where id = item_id;
    if not found or not item.is_available then
      raise exception 'An item in this order is not available.' using errcode = '22023';
    end if;
    lines := lines || jsonb_build_object('id', item.id, 'name', item.name, 'price', item.price, 'qty', qty);
    total := total + item.price * qty;
  end loop;

  new.items := lines;
  new.subtotal := total;
  return new;
end;
$$;

drop trigger if exists orders_check_new on public.orders;
create trigger orders_check_new before insert on public.orders
  for each row execute function public.check_new_order();

-- 2. Bookings: a per-phone limit and no dates more than a year ahead -----------
create or replace function public.check_new_reservation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent int;
begin
  if public.is_admin() then
    return new;
  end if;

  new.status := 'pending';
  if new.date > (now() at time zone 'Asia/Kathmandu')::date + 365 then
    raise exception 'Bookings can be made up to a year ahead.' using errcode = '22023';
  end if;
  if new.email is not null and (char_length(new.email) > 120 or new.email !~ '^\S+@\S+\.\S+$') then
    raise exception 'Invalid email.' using errcode = '22023';
  end if;

  select count(*) into recent from public.reservations
    where phone = new.phone and created_at > now() - interval '1 hour';
  if recent >= 3 then
    raise exception 'Too many bookings from this phone number. Please call us.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists reservations_check_new on public.reservations;
create trigger reservations_check_new before insert on public.reservations
  for each row execute function public.check_new_reservation();

-- These run only as triggers, never called directly.
revoke execute on function public.check_new_order() from public, anon, authenticated;
revoke execute on function public.check_new_reservation() from public, anon, authenticated;

-- 3. Media bucket: public links keep working, listing is admin-only ------------
drop policy if exists "public read media" on storage.objects;
drop policy if exists "admin read media" on storage.objects;
create policy "admin read media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- Keep the bucket limited to images up to 5 MB (no SVG, which can carry scripts).
update storage.buckets
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  where id = 'media';

-- 4. Least privilege for the public roles ---------------------------------------
revoke all on public.admins from anon;
revoke insert, update, delete, truncate on public.admins from authenticated;
revoke select, update, delete, truncate on public.orders, public.reservations from anon;
revoke insert, update, delete, truncate on
  public.categories, public.menu_items, public.gallery_images, public.posts, public.offers
  from anon;

-- Pin the search path of the remaining helper (Supabase security advisor warning).
alter function public.touch_updated_at() set search_path = public;
