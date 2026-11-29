# Tap~N~Rate website

A responsive multi-page static website built with plain HTML, CSS, and JavaScript, ready for Vercel hosting with Firebase Authentication & Cloud Firestore (plus optional Supabase support).

## Pages & Files
- `index.html` — Home page (hero, interactive 360° 3D exploded NFC card showcase, highlights)
- `products.html` — Product collection (static fallback or hydrated from Firestore / Supabase `products`)
- `how-it-works.html` — Three-step setup overview
- `benefits.html` — Core customer and business benefits
- `about.html` — About Tap~N~Rate
- `contact.html` — Direct contact and enquiry form backed by Cloud Firestore / Supabase `enquiries`
- `bag.html` — Dedicated selection bag persisted via `localStorage`
- `login.html` — Firebase sign in, password reset, Google sign-in, profile management, and enquiry history
- `signup.html` — Firebase registration creating user profiles in Cloud Firestore
- `styles.css` — Shared responsive design and light/dark theme tokens
- `script.js` — Interactive 3D showcase, persistent bag, navigation, theme switcher, Firebase Auth & Firestore / Supabase sync
- `firebase-config.js` — Client Firebase Web App SDK configuration
- `firebase/firestore.rules` — Cloud Firestore Security Rules for `users`, `enquiries`, and `products`
- `supabase-config.js` — Optional legacy Supabase URL and public `anon` key settings
- `supabase/schema.sql` — PostgreSQL tables and Row Level Security (RLS) policies for Supabase

## Firebase setup (Authentication & Cloud Firestore)
1. **Create / open your Firebase project** in [Firebase Console](https://console.firebase.google.com/):
   - Add a **Web App** (`</>`) and copy its `firebaseConfig` object into [`firebase-config.js`](firebase-config.js).
   - Enable **Authentication -> Sign-in method**: turn on **Email/Password** and (optionally) **Google**.
   - Add your live domain (e.g., `your-site.vercel.app`) under **Authentication -> Settings -> Authorized domains**.
   - Create a **Cloud Firestore** database and publish the rules in [`firebase/firestore.rules`](firebase/firestore.rules).
2. **Fallback business email**:
   - Configured in `script.js` (`SITE_EMAIL`) and `contact.html` as `tapnpay.official@gmail.com`.

## How ordering works
There is no payment gateway required. Adding items on `products.html` persists a temporary selection in browser `localStorage` across pages until cleared or submitted on `bag.html` → `contact.html`. Submitted enquiries insert into Cloud Firestore `enquiries` (or Supabase if Firebase is unconfigured, or fall back to `mailto:`). Signed-in users automatically attach their `uid` so they can view past enquiries in their account view (`login.html`).

## Publish to Vercel
Push this repository to GitHub and import it into Vercel (**Framework Preset: Other**, no build command required). `.vercelignore` keeps `README.md`, `firebase/`, and `supabase/` out of the public static deployment.

## Product images
The product visuals are lightweight CSS illustrations, so there are no external image dependencies. Replace them with real product photography when available for the most authentic product presentation.

## Important
No prices, phone numbers, testimonials, business address or unprovided business claims have been invented.
