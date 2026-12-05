<<<<<<< HEAD
# Unstill Moments

**Every Frame Holds a Story.**

A multi-page cinematic photography and videography portfolio with a private studio admin CMS, powered by Vanilla HTML5, CSS3, ES6+ JavaScript, GSAP, Vite, and Supabase (with an automatic persistent Demo Mode when Supabase keys are not yet configured).

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Connecting Live Supabase

1. Open your Supabase project (`https://xhempbmtbdoigvccptfh.supabase.co`).
2. Run `database/schema.sql` in the **Supabase SQL Editor**. This provisions:
   - Tables: `admin_access` (seeded with `unstillmoments@gmail.com` as owner and `23201162@uap-bd.edu` as admin), `categories` (Wedding, Portrait, Fashion, Travel, Events, Drone Captures, Others), `portfolio_items`, `inquiries`, `social_links`, `site_settings`
   - Row Level Security (RLS) policies on every table using `public.is_admin()` and `public.is_studio_manager()`
   - Storage buckets: `portfolio-images` (15 MB limit) and `portfolio-videos` (50 MB Supabase Free tier limit) with public read and admin-only write/update/delete policies
3. Ensure both `unstillmoments@gmail.com` and `23201162@uap-bd.edu` exist in **Authentication -> Users**. Running `database/schema.sql` automatically authorizes both accounts; you can grant or revoke additional selective emails anytime inside **Studio Admin -> Site Settings -> Studio Access Control (Permission Mode)**.
4. Configure environment variables locally in `.env.local` (never committed to GitHub) or in your hosting provider:
   ```env
   VITE_SUPABASE_URL="https://xhempbmtbdoigvccptfh.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-publishable-anon-key"
   # Optional: Cloudflare Turnstile site key for CAPTCHA protection on /contact.html
   VITE_TURNSTILE_SITE_KEY=""
   ```

## Deploying the Automated Inquiry Email & Spam-Protection Edge Function

`supabase/functions/submit-inquiry/index.ts` handles server-side validation, IP rate limiting (5 requests / 10 minutes), honeypot filtering, optional Cloudflare Turnstile verification, duplicate inquiry checks, database insertion, and email notification via Resend to `unstillmoments@gmail.com`.

```bash
npx supabase login
npx supabase link --project-ref xhempbmtbdoigvccptfh
npx supabase secrets set RESEND_API_KEY="re_your_api_key"
npx supabase secrets set INQUIRY_NOTIFY_EMAIL="unstillmoments@gmail.com"
# Optional: custom verified sender & Turnstile CAPTCHA secret
# npx supabase secrets set RESEND_FROM_EMAIL="Unstill Moments <studio@yourdomain.com>"
# npx supabase secrets set TURNSTILE_SECRET_KEY="your-turnstile-secret"
npx supabase functions deploy submit-inquiry --no-verify-jwt
```

## Media Upload Notes (Supabase Free Tier)

- **Photographs**: Automatically resized and compressed to WebP in-browser before upload, alongside an optimized `720px` WebP thumbnail for fast masonry grid rendering.
- **Videos & Films**: Direct uploads to `portfolio-videos` support MP4, WebM, and MOV up to **50 MB** (the Supabase Free tier file upload cap). For larger 4K films, paste an external `https://` MP4/WebM URL in the **Films & Video** manager.
=======
# Unstill_Moments
A cinematic photography and videography portfolio with an integrated admin studio.
>>>>>>> origin/main
