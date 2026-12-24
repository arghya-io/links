# BlueOrbit Links & APK Hub

Vercel-hosted public download hub + authenticated admin panel backed by Supabase Storage & Postgres.

## Features
- **Public Download Page (`/`)**: Displays each app's latest active APK, version/code, file size, min/target Android SDK, changelog, **auto-extracted Android permissions**, and build history marking old versions as **Disabled / Deprecated** with dates.
- **Admin Panel (`/admin`)**: Parses `AndroidManifest.xml` directly in the browser using `jszip` + binary AXML decoding, uploads only the latest APK to Supabase Storage (`apks` bucket), auto-deprecates/removes old APK binaries, and includes a **Disable** button for any build.
- **Public-Repo Safe**: Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are used in the frontend. All writes are locked down with Row Level Security (`public.apk_admins`).

## Setup
1. Run `supabase/schema.sql` once in your Supabase SQL Editor.
2. In **Supabase → Authentication → Users**, create/add your admin account (`arghya.open7@gmail.com`).
3. Run the commented `insert into public.apk_admins ...` query at the bottom of `supabase/schema.sql`.
4. Deploy this repo to **Vercel** (preset: `Vite`) with env vars:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Turn off GitHub Pages on `arghya-io/links` once your Vercel URL is live (and update FinTrack's `AuthContext.tsx` / `siteConfig.ts` redirect URLs if needed).
