# DalBhat Restaurant website

Website and admin portal for DalBhat Restaurant, built with [Astro](https://astro.build), React islands, Tailwind CSS and [Supabase](https://supabase.com).

## Features

**Public site**
- Homepage with a dish slideshow, offers, best sellers, chef's specials, a thali guide, story, guest quotes and visit details. Slides and quotes live in `src/data/home.ts` (quotes are placeholders)
- Home, Menu, About, Gallery, Blog, Contact (map and hours) and Reservations pages
- Menu with typo-tolerant live search (`mommo`, `chowmin`, `dalbhat`, Nepali script all work), "Did you mean" suggestions, category and veg filters
- Favourites and cart saved on the customer's device
- Checkout sends the order to the restaurant's WhatsApp. Prices are re-checked on the server and the order is saved with a reference like `DB-7KQ2MX`
- Reservation requests with validation

**Admin portal (`/admin`)**
- Dashboard with today's orders and pending reservations
- Orders: filter, search, update status (new → confirmed → preparing → ready → out for delivery → completed)
- Reservations: confirm or cancel
- Menu: add/edit dishes, photos, quick price and availability edits, categories, and homepage flags (best seller, chef's special with a chef's note)
- Offers: homepage offers with price, usual price, tag, start/end dates and a show/hide switch
- Gallery: upload multiple photos, captions, order, delete
- Blog: write posts in Markdown with cover images, draft or publish

## Getting started

Requires Node 22+.

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:4321
```

Without Supabase settings the public site runs on the sample menu in `src/data/seed.ts`, orders still open WhatsApp, and the admin portal shows a setup notice.

## Connecting Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/migrations/0001_init.sql`, `0002_grants.sql` and `0003_homepage.sql` in order, then `supabase/seed.sql` to load the sample menu and, optionally, `supabase/seed-homepage.sql` for sample best sellers, chef's specials and offers.
3. Copy the project URL and anon key from **Project settings → API** into `.env`.
4. In **Authentication → Users**, add a user with an email and password for the restaurant admin. Under **Authentication → Providers → Email**, turn off "Allow new users to sign up".
5. Give that user admin access in the SQL editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'admin@example.com';
   ```
6. Restart `npm run dev` and log in at `/admin`.

## Restaurant details

Name, address, phone, hours and social links live in `src/config/site.ts`. Values marked `PLACEHOLDER` need replacing. The WhatsApp number that receives orders is `PUBLIC_WHATSAPP_NUMBER` in `.env` (international format, e.g. `9779812345678`).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Production build into `dist/` |
| `npm start` | Run the production build |
| `npm run check` | Type-check Astro and TypeScript |
| `npm run seed:sql` | Regenerate `supabase/seed.sql` from `src/data/seed.ts` |

## Project layout

```
src/
  config/site.ts        Restaurant details and navigation
  data/seed.ts          Sample menu and blog post
  lib/                  Supabase client, data loading, search, WhatsApp, validation
  stores/cart.ts        Cart and favourites (localStorage)
  components/menu/      Menu explorer, dish card, cart drawer
  pages/                Public pages, /api routes and /admin portal
  middleware.ts         Protects /admin (logged-in users listed in `admins`)
supabase/               Database schema, security policies and seed data
```

## Deployment

Not deployed yet. When the domain is ready, the plan is Vercel: swap `@astrojs/node` for `@astrojs/vercel` in `astro.config.mjs`, set the same environment variables in Vercel, and point the domain at it. Update `site` in `astro.config.mjs` to the real domain.
