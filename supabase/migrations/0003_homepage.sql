-- Homepage sections managed from the admin portal: best sellers, chef's specials and offers.
-- Run once in the Supabase SQL editor after 0001 and 0002. Safe to run more than once.

-- Dish flags ------------------------------------------------------------------
alter table public.menu_items add column if not exists is_bestseller boolean not null default false;
alter table public.menu_items add column if not exists is_chef_special boolean not null default false;
-- A line from the kitchen shown with chef's specials on the homepage.
alter table public.menu_items add column if not exists chef_note text
  check (chef_note is null or char_length(chef_note) <= 240);

-- Offers ----------------------------------------------------------------------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  title_np text check (title_np is null or char_length(title_np) <= 80),
  description text check (description is null or char_length(description) <= 300),
  -- Short tag such as "20% off" or "Weekdays 12–3".
  badge text check (badge is null or char_length(badge) <= 30),
  price int check (price is null or price between 0 and 100000),
  original_price int check (original_price is null or original_price between 0 and 100000),
  image_url text,
  starts_on date,
  ends_on date,
  is_active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists offers_active_idx on public.offers (is_active, sort);

drop trigger if exists offers_touch on public.offers;
create trigger offers_touch before update on public.offers for each row execute function public.touch_updated_at();

alter table public.offers enable row level security;

drop policy if exists "public read offers" on public.offers;
create policy "public read offers" on public.offers for select using (is_active or public.is_admin());

drop policy if exists "admin all offers" on public.offers;
create policy "admin all offers" on public.offers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- This project does not grant new tables to the Data API roles automatically.
grant select on public.offers to anon;
grant select, insert, update, delete on public.offers to authenticated;
