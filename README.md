# Tap~N~Rate website

A responsive multi-page static website built with plain HTML, CSS, and JavaScript, hosted on Vercel with Firebase Authentication & Cloud Firestore.

## Pages & Files
- `index.html` — Home page (hero, interactive 360° 3D exploded NFC card showcase, highlights)
- `products.html` — Product collection (static fallback or hydrated from Firestore `products`)
- `how-it-works.html` — Three-step setup overview
- `benefits.html` — Core customer and business benefits
- `about.html` — About Tap~N~Rate
- `contact.html` — Direct contact and enquiry form backed by Cloud Firestore `enquiries`
- `bag.html` — Dedicated selection bag synced per signed-in account via Cloud Firestore
- `login.html` — Firebase sign in, password reset, Google sign-in, email verification status, profile & enquiry history
- `signup.html` — Firebase registration creating user profiles in Cloud Firestore
- `theme-init.js` — Early external theme bootstrapper (eliminates inline `<script>` for strict CSP)
- `styles.css` — Shared responsive design and light/dark theme tokens
- `script.js` — Interactive 3D showcase, user-scoped bag, navigation, theme switcher, Firebase Auth & Firestore sync
- `firebase-config.js` — Client Firebase Web App SDK configuration & optional App Check reCAPTCHA site key
- `firebase/firestore.rules` — Strict Cloud Firestore Security Rules (`email_verified` gate, token email match, `bagJson <= 4KB`, CSV-safe guards)
- `vercel.json` — Production HTTP security headers (`Content-Security-Policy`, HSTS, anti-clickjacking, COOP)

## Firebase setup (Authentication & Cloud Firestore)
1. **Configure Firebase project (`tap-n-rate`)** in [Firebase Console](https://console.firebase.google.com/):
   - Client config is set in [`firebase-config.js`](firebase-config.js). (Restrict the API key in Google Cloud Console by HTTP referrer + Identity Toolkit / Firestore / App Check APIs.)
   - Enable **Authentication -> Sign-in method**: **Email/Password** and **Google** (plus **Email enumeration protection** under Settings -> User actions).
   - Add your live domain (e.g., `your-site.vercel.app`) under **Authentication -> Settings -> Authorized domains**.
   - Publish [`firebase/firestore.rules`](firebase/firestore.rules) under **Firestore Database -> Rules**.
   - Optional anti-bot protection: register reCAPTCHA v3 in **App Check** and set `appCheckSiteKey` in [`firebase-config.js`](firebase-config.js), then enforce App Check on Cloud Firestore & Authentication.
2. **Fallback business email**:
   - Configured in `script.js` (`SITE_EMAIL`) and `contact.html` as `tapnpay.official@gmail.com`.

## How ordering works
There is no payment gateway required. Guests can build a selection locally, and signed-in, email-verified users sync their bounded bag (`users/{uid}.bagJson`) in Firestore (defaulting to tab-scoped `SESSION` auth persistence unless "Keep me signed in" is checked, and wiping local cache on sign-out). Submitted enquiries insert into Cloud Firestore `enquiries` (or fall back to `mailto:`). Verified signed-in users automatically attach their `uid` so they can view past enquiries in their account view (`login.html`).

## Publish to Vercel
Push this repository to GitHub and import it into Vercel (**Framework Preset: Other**, no build command or env vars required). `vercel.json` configures strict CSP and security headers, and `.vercelignore` excludes `README.md`, `.gitignore`, `firebase/`, `supabase/`, and `supabase-config.js` from the public deployment.

## Product images
The product visuals are lightweight CSS illustrations, so there are no external image dependencies. Replace them with real product photography when available for the most authentic product presentation.

## Important
No prices, phone numbers, testimonials, business address or unprovided business claims have been invented.
