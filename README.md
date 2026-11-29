# Tap~N~Rate website

A responsive multi-page static website built with plain HTML, CSS, and JavaScript, ready for Vercel hosting with a Supabase backend.

## Pages & Files
- `index.html` — Home page (hero, highlights, and site directory)
- `products.html` — Product collection (static fallback or hydrated from Supabase `products`)
- `how-it-works.html` — Three-step setup overview
- `benefits.html` — Core customer and business benefits
- `about.html` — About Tap~N~Rate
- `contact.html` — Direct contact and enquiry form backed by Supabase `enquiries`
- `bag.html` — Dedicated selection bag persisted via `localStorage`
- `styles.css` — Shared responsive design and light/dark theme tokens
- `script.js` — Persistent bag, multi-page navigation, theme switcher, and Supabase/email submission
- `supabase-config.js` — Client Supabase project URL and public `anon` key settings
- `supabase/schema.sql` — PostgreSQL tables and Row Level Security (RLS) policies for Supabase

## Required before publishing
1. **Supabase backend**:
   - Connected to Supabase project `Tap n Rate` (`ihhsfgcmeiplfjnuvdrl`) in `supabase-config.js` using the project URL and public publishable key (`sb_publishable_...`).
   - Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor (or apply via Supabase MCP) if tables haven't been created yet.
2. **Configure fallback business email (optional)**:
   - Open `script.js` and replace `YOUR_EMAIL@example.com` in `SITE_EMAIL` with your real business enquiry email.

## How ordering works
There is no payment gateway or customer account. Adding items on `products.html` persists a temporary selection in browser `localStorage` across pages until cleared or submitted on `bag.html` → `contact.html`. Submitted enquiries insert into the Supabase `enquiries` table (protected by insert-only RLS for anonymous visitors), or fall back to `mailto:` if Supabase is not configured.

## Publish to Vercel
Push this repository to GitHub and import it into Vercel (**Framework Preset: Other**, no build command required). `.vercelignore` keeps `README.md` and `supabase/` out of the public static deployment.

## Product images
The product visuals are lightweight CSS illustrations, so there are no external image dependencies. Replace them with real product photography when available for the most authentic product presentation.

## Important
No prices, phone numbers, testimonials, business address or unprovided business claims have been invented. The Supabase config and fallback contact email are clearly marked placeholder values that must be replaced before launch.
