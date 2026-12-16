-- Fixes from the December 2026 security audit. Run once in the Supabase SQL editor
-- after 0001–0004. Safe to run more than once.
--
-- What this fixes:
--  1. Orders and bookings sent straight to the Supabase API could set their own
--     created date and id. Fake orders dated in the future would then sit on top of
--     the admin order list and hide real ones. The database now sets these itself.
--  2. The per-phone limit could be dodged by writing the same number differently
--     ("+977 98…", "98-…") or by sending many requests at the same moment. Numbers are
--     now stored as plain digits, and the count is done one request at a time.
--  3. A safety ceiling for the whole site: at most 60 orders and 40 bookings in any
--     10 minutes, so nobody can fill the database with millions of fake rows.
--  4. Offers that are scheduled for later (or have ended) are no longer readable
--     through the public API before their start date.

-- 1–3. Orders ---------------------------------------------------------------------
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

  -- Columns the database owns: never taken from the caller.
  new.id := gen_random_uuid();
  new.created_at := now();
  new.updated_at := now();
  new.status := 'new';

  if new.ref !~ '^DB-[A-Z0-9]{6}$' then
    raise exception 'Invalid order reference.' using errcode = '22023';
  end if;

  -- One spelling per number: digits only, without the +977 country code.
  new.phone := regexp_replace(regexp_replace(new.phone, '\D', '', 'g'), '^977(\d{6,})$', '\1');
  if new.phone !~ '^\d{6,15}$' then
    raise exception 'Invalid phone number.' using errcode = '22023';
  end if;

  -- Count one request at a time for each number, so parallel requests can't slip past.
  perform pg_advisory_xact_lock(hashtext('dalbhat-order:' || new.phone));
  select count(*) into recent from public.orders
    where phone = new.phone and created_at > now() - interval '30 minutes';
  if recent >= 5 then
    raise exception 'Too many orders from this phone number. Please call us.' using errcode = 'P0001';
  end if;

  select count(*) into recent from public.orders
    where created_at > now() - interval '10 minutes';
  if recent >= 60 then
    raise exception 'Too many orders right now. Please call us to order.' using errcode = 'P0001';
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

-- 1–3. Bookings -------------------------------------------------------------------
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

  new.id := gen_random_uuid();
  new.created_at := now();
  new.status := 'pending';

  if new.date > (now() at time zone 'Asia/Kathmandu')::date + 365 then
    raise exception 'Bookings can be made up to a year ahead.' using errcode = '22023';
  end if;
  if new.email is not null and (char_length(new.email) > 120 or new.email !~ '^\S+@\S+\.\S+$') then
    raise exception 'Invalid email.' using errcode = '22023';
  end if;

  new.phone := regexp_replace(regexp_replace(new.phone, '\D', '', 'g'), '^977(\d{6,})$', '\1');
  if new.phone !~ '^\d{6,15}$' then
    raise exception 'Invalid phone number.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('dalbhat-booking:' || new.phone));
  select count(*) into recent from public.reservations
    where phone = new.phone and created_at > now() - interval '1 hour';
  if recent >= 3 then
    raise exception 'Too many bookings from this phone number. Please call us.' using errcode = 'P0001';
  end if;

  select count(*) into recent from public.reservations
    where created_at > now() - interval '10 minutes';
  if recent >= 40 then
    raise exception 'Too many bookings right now. Please call us to book.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- The triggers from 0004 already call these functions; make sure they exist.
drop trigger if exists orders_check_new on public.orders;
create trigger orders_check_new before insert on public.orders
  for each row execute function public.check_new_order();
drop trigger if exists reservations_check_new on public.reservations;
create trigger reservations_check_new before insert on public.reservations
  for each row execute function public.check_new_reservation();

revoke execute on function public.check_new_order() from public, anon, authenticated;
revoke execute on function public.check_new_reservation() from public, anon, authenticated;

-- 4. Offers: visitors only see offers that are live today -------------------------
drop policy if exists "public read offers" on public.offers;
create policy "public read offers" on public.offers for select using (
  public.is_admin()
  or (
    is_active
    and (starts_on is null or starts_on <= (now() at time zone 'Asia/Kathmandu')::date)
    and (ends_on is null or ends_on >= (now() at time zone 'Asia/Kathmandu')::date)
  )
);
