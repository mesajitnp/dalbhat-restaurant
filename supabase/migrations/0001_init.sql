-- DalBhat Restaurant schema. Run in the Supabase SQL editor (or `supabase db push`).

create extension if not exists pgcrypto;

-- Admins -------------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- Menu ---------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  slug text not null unique,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 100),
  name_np text,
  description text,
  price int not null check (price between 0 and 100000),
  is_veg boolean not null default true,
  spice_level smallint not null default 0 check (spice_level between 0 and 3),
  image_url text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  tags text[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menu_items_category_idx on public.menu_items (category_id, sort);

-- Gallery ------------------------------------------------------------------
create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  path text,
  caption text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- Blog ---------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 150),
  slug text not null unique,
  excerpt text,
  content text not null default '',
  cover_url text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_published_idx on public.posts (published, published_at desc);

-- Orders (placed from the website, sent to WhatsApp) -----------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (char_length(phone) between 6 and 20),
  order_type text not null check (order_type in ('delivery', 'pickup')),
  address text check (address is null or char_length(address) <= 300),
  notes text check (notes is null or char_length(notes) <= 300),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  subtotal int not null check (subtotal >= 0),
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);

-- Reservations -------------------------------------------------------------
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 6 and 20),
  email text,
  date date not null,
  time time not null,
  guests int not null check (guests between 1 and 20),
  notes text check (notes is null or char_length(notes) <= 500),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);
create index reservations_date_idx on public.reservations (date, time);

-- updated_at triggers -------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger menu_items_touch before update on public.menu_items for each row execute function public.touch_updated_at();
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- Row level security ---------------------------------------------------------
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.gallery_images enable row level security;
alter table public.posts enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;

-- Public can read the menu, gallery and published posts.
create policy "public read categories" on public.categories for select using (true);
create policy "public read menu" on public.menu_items for select using (true);
create policy "public read gallery" on public.gallery_images for select using (true);
create policy "public read published posts" on public.posts for select using (published or public.is_admin());

-- Public can create orders/reservations but never read them back.
create policy "public create orders" on public.orders for insert to anon, authenticated
  with check (status = 'new');
create policy "public create reservations" on public.reservations for insert to anon, authenticated
  with check (status = 'pending' and date >= (now() at time zone 'Asia/Kathmandu')::date);

-- Admins can do everything.
create policy "admin all categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all menu" on public.menu_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all gallery" on public.gallery_images for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all posts" on public.posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all reservations" on public.reservations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Storage: public "media" bucket for gallery, menu and blog images ---------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "public read media" on storage.objects for select using (bucket_id = 'media');
create policy "admin write media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());
