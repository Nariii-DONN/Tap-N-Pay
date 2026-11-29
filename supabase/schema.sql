-- Tap~N~Rate Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Applied to project: Tap n Rate (ihhsfgcmeiplfjnuvdrl)

create extension if not exists pgcrypto;

-- 1. Enquiries submitted from contact.html / bag selection
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  interest text not null,
  selected_items jsonb not null default '[]'::jsonb,
  message text,
  source_page text not null default 'contact',
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint enquiries_name_len check (char_length(trim(customer_name)) between 1 and 120),
  constraint enquiries_email_format check (
    char_length(trim(customer_email)) between 3 and 254
    and position('@' in customer_email) > 1
  ),
  constraint enquiries_interest_len check (char_length(trim(interest)) between 1 and 120),
  constraint enquiries_message_len check (message is null or char_length(message) <= 3000),
  constraint enquiries_items_array check (jsonb_typeof(selected_items) = 'array'),
  constraint enquiries_status_valid check (status in ('new', 'contacted', 'archived'))
);

create index if not exists idx_enquiries_status_created
  on public.enquiries (status, created_at desc);

alter table public.enquiries enable row level security;

-- Least-privilege Data API grants: public visitors can only INSERT enquiries, never read/modify/delete.
revoke all on table public.enquiries from public, anon, authenticated;
grant insert on table public.enquiries to anon, authenticated;

drop policy if exists "Allow public enquiry submission" on public.enquiries;
create policy "Allow public enquiry submission"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (
    status = 'new'
    and char_length(trim(customer_name)) between 1 and 120
    and char_length(trim(customer_email)) between 3 and 254
    and char_length(trim(interest)) between 1 and 120
  );

-- 2. Public product catalog (falls back to built-in static catalog when offline/unreachable)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kicker text not null,
  name text not null,
  description text not null,
  visual_key text not null,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_active_order
  on public.products (is_active, sort_order asc);

alter table public.products enable row level security;

-- Least-privilege Data API grants: public visitors can only SELECT active products.
revoke all on table public.products from public, anon, authenticated;
grant select on table public.products to anon, authenticated;

drop policy if exists "Allow public read of active products" on public.products;
create policy "Allow public read of active products"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

-- Seed initial products matching products.html
insert into public.products (slug, kicker, name, description, visual_key, is_featured, sort_order)
values
  ('nfc-google-review-cards', 'BEST FOR REVIEW COLLECTION', 'NFC Google Review Cards', 'Give customers a quick, convenient way to open your Google review page with an NFC tap. A QR code is included as a backup.', 'review', true, 1),
  ('qr-code-review-solutions', 'QUICK & ACCESSIBLE', 'QR Code Review Solutions', 'Make your review link easy to access on menus, counters, packaging and printed materials.', 'qr', false, 2),
  ('customized-nfc-cards', 'MADE TO MATCH YOU', 'Customized NFC Cards', 'Branded NFC cards configured around the link or digital destination your business wants to share.', 'custom', false, 3),
  ('digital-business-cards', 'YOUR DETAILS, DIGITALLY', 'Digital Business Cards', 'Share your professional details through a simple digital profile that customers can open and save.', 'digital', false, 4),
  ('bulk-nfc-card-orders', 'FOR TEAMS & LOCATIONS', 'Bulk NFC Card Orders', 'Equip multiple employees, counters or business locations with consistent NFC card solutions.', 'bulk', false, 5),
  ('customized-digital-solutions', 'LET’S BUILD SOMETHING USEFUL', 'Customized Digital Solutions', 'Have a specific customer interaction in mind? Tell us what you need and let’s explore a practical solution.', 'solutions', false, 6)
on conflict (slug) do nothing;
