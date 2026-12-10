<div align="center">

# 🎞️ Unstill Moments

### *Every Frame Holds a Story.*

**A cinematic photography & videography portfolio with a built-in studio CMS.**

[**🌐 View Live Site**](https://unstill-moments.netlify.app/) · [**📂 GitHub Repository**](https://github.com/Pial-Ahmed-Shosi/Unstill_Moments)

![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=flat&logo=greensock&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=flat&logo=netlify&logoColor=white)

</div>

---

## 📖 About

Every photograph captures a moment. Every film tells a story.

**Unstill Moments** brings both together in one immersive web experience. It pairs a cinematic, fast, fully responsive public portfolio with a private **Studio Admin CMS**, so the studio can manage photographs, films, client inquiries, categories, and site settings from a single dashboard, with no code changes needed.

---

## ✨ Features

### 🖼️ Public Portfolio

| Feature | Description |
|---|---|
| **Cinematic Homepage** | An immersive, animation-driven introduction to the studio |
| **Photography Gallery** | Masonry-style layout with smooth category filtering |
| **Fullscreen Lightbox** | Distraction-free viewing with keyboard navigation |
| **Films & Videography** | Integrated playback for studio video projects |
| **About the Studio** | The photographer's story and creative vision |
| **Booking Inquiries** | A dedicated form for photography and videography requests |

### 🛠️ Studio Admin CMS

- **Secure Access**: authentication with role-based studio permissions
- **Gallery Manager**: upload, edit, organize, and publish photographs
- **Video Manager**: manage uploaded films and external video links
- **Inquiry Manager**: review and track client inquiries
- **Site Settings**: update studio details and social links
- **Access Control**: manage which accounts can enter the studio dashboard

### ⚡ Performance & Security

- Fully responsive on desktop, tablet, and mobile
- GSAP-powered animations and page transitions
- Browser-side image compression with optimized WebP and 720px thumbnails
- Supabase **Row Level Security (RLS)** on all data
- Server-side inquiry validation with IP rate limiting, honeypot filtering, and duplicate detection
- Optional **Cloudflare Turnstile** CAPTCHA
- Automatic email notifications for new inquiries via **Resend**

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3, JavaScript (ES6+) |
| **Build Tool** | Vite |
| **Animation** | GSAP |
| **Backend & Database** | Supabase |
| **Authentication** | Supabase Auth |
| **Media Storage** | Supabase Storage |
| **Serverless** | Supabase Edge Functions |
| **Email** | Resend |
| **Bot Protection** | Cloudflare Turnstile (optional) |
| **Hosting** | Netlify |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) and npm
- Git
- A free [Supabase](https://supabase.com/) project

### 1. Clone the repository

```bash
git clone https://github.com/Pial-Ahmed-Shosi/Unstill_Moments.git
cd Unstill_Moments
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-publishable-key"

# Optional: Cloudflare Turnstile site key
VITE_TURNSTILE_SITE_KEY=""
```

> ⚠️ **Never commit** `.env.local`, private API keys, or Supabase service-role credentials.

### 4. Run the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
npm run preview   # preview the production build locally
```

---

## 🗄️ Supabase Setup

### Database

1. Open your Supabase project and go to **SQL Editor**.
2. Run `database/schema.sql`.

This creates the following tables, along with RLS policies and storage buckets:

| Table | Purpose |
|---|---|
| `admin_access` | Studio access and permissions |
| `categories` | Portfolio categories |
| `portfolio_items` | Photography and video records |
| `inquiries` | Client booking inquiries |
| `social_links` | Studio social media links |
| `site_settings` | Website and studio configuration |

### Storage Buckets

| Bucket | Purpose | Upload Limit |
|---|---|---|
| `portfolio-images` | Photography and gallery images | 15 MB |
| `portfolio-videos` | Films and video projects | 50 MB |

Published media is publicly readable, while uploads and edits are restricted to authorized studio admins.

### Admin Accounts

1. Create your admin users in **Supabase Dashboard → Authentication → Users**.
2. Authorize them in `admin_access` (or later through **Studio Admin → Site Settings → Studio Access Control**).

---

## 📩 Inquiry Form & Spam Protection

The `submit-inquiry` Edge Function (`supabase/functions/submit-inquiry/index.ts`) powers the public contact form with:

- ✅ Server-side validation
- ✅ IP-based rate limiting
- ✅ Honeypot spam filtering
- ✅ Duplicate inquiry detection
- ✅ Optional Cloudflare Turnstile verification
- ✅ Database storage and Resend email notifications

### Deploy the function

```bash
npx supabase login
npx supabase link --project-ref your-project-ref

npx supabase secrets set RESEND_API_KEY="your-resend-api-key"
npx supabase secrets set INQUIRY_NOTIFY_EMAIL="your-notification-email"

# Optional
npx supabase secrets set RESEND_FROM_EMAIL="Your Studio <studio@yourdomain.com>"
npx supabase secrets set TURNSTILE_SECRET_KEY="your-turnstile-secret"

npx supabase functions deploy submit-inquiry --no-verify-jwt
```

> 🔒 Keep Resend and Turnstile secrets in **Supabase secrets** only, never in frontend environment variables.

---

## 📸 Media Optimization

**Photography**
- Images are resized and compressed in the browser before upload
- Optimized WebP files and 720px thumbnails keep galleries fast and storage light

**Films & Videography**
- Supports MP4, WebM, and MOV
- Direct uploads up to 50 MB
- Larger films can be embedded through external HTTPS video URLs

---

## 🎞️ Philosophy

> *Photography is not just about capturing what we see. It is about preserving what we feel.*

**Unstill Moments — Every Frame Holds a Story.**

Crafted with creativity, technology, and attention to every detail.
