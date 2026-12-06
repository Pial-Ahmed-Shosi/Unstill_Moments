# Unstill Moments

### Every Frame Holds a Story.

**A Cinematic Photography & Videography Portfolio**

Unstill Moments is a cinematic photography and videography portfolio designed to showcase visual stories through an elegant, immersive digital experience. It combines a modern public-facing portfolio with a private Studio Admin CMS, allowing the studio to manage photographs, films, inquiries, categories, and website settings from one place.

---

## ✨ Overview

Every photograph captures a moment. Every film tells a story.

Unstill Moments brings those stories together through a carefully crafted digital experience featuring cinematic visuals, smooth animations, responsive layouts, and an integrated content management system.

## 🎬 Key Features

### Public Portfolio
- **Cinematic Homepage** — An immersive visual introduction to the studio.
- **Photography Portfolio** — Masonry-style gallery with category filtering.
- **Fullscreen Lightbox** — Explore photographs with keyboard navigation.
- **Films & Videography** — Showcase video projects with an integrated playback experience.
- **About the Studio** — Discover the photographer and creative vision.
- **Contact & Inquiries** — A dedicated form for photography and videography bookings.

### Studio Admin CMS
- **Secure Admin Access** — Authentication with role-based studio permissions.
- **Gallery Management** — Upload, edit, organize, and publish photographs.
- **Video Management** — Manage films and external video links.
- **Inquiry Management** — Review and manage client inquiries.
- **Website Settings** — Update studio information and social links.
- **Studio Access Control** — Manage authorized studio accounts.

### Performance & Security
- Responsive design for desktop, tablet, and mobile.
- GSAP-powered animations and visual transitions.
- Optimized WebP images and thumbnails.
- Supabase Row Level Security (RLS).
- Server-side inquiry validation and spam protection.
- Optional Cloudflare Turnstile CAPTCHA.
- Automated inquiry email notifications through Resend.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (ES6+) |
| Build Tool | Vite |
| Animations | GSAP |
| Backend & Database | Supabase |
| Authentication | Supabase Auth |
| Media Storage | Supabase Storage |
| Serverless Functions | Supabase Edge Functions |
| Email Notifications | Resend |
| CAPTCHA Protection | Cloudflare Turnstile (Optional) |
| Deployment | Netlify |

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Pial-Ahmed-Shosi/Unstill_Moments.git
cd Unstill_Moments
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL="https://xhempbmtbdoigvccptfh.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-publishable-key"

# Optional: Cloudflare Turnstile site key
VITE_TURNSTILE_SITE_KEY=""
```

**Important:** Never commit `.env.local`, private API keys, or Supabase service-role credentials to GitHub.

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### 5. Build for Production

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

## 🗄️ Supabase Configuration

Unstill Moments uses Supabase for database management, authentication, and media storage.

### Database Setup

1. Open your Supabase project.
2. Navigate to **SQL Editor**.
3. Execute `database/schema.sql`.

The schema provisions:

- `admin_access` — Studio access and permissions.
- `categories` — Portfolio categories.
- `portfolio_items` — Photography and video records.
- `inquiries` — Client booking inquiries.
- `social_links` — Studio social media links.
- `site_settings` — Website and studio configuration.

It also configures Row Level Security policies and the storage buckets used by the application.

### Storage Buckets

| Bucket | Purpose | Upload Limit |
|---|---|---|
| `portfolio-images` | Photography and gallery images | 15 MB |
| `portfolio-videos` | Films and video projects | 50 MB |

The configured policies provide public access to published media and restrict media management to authorized administrators.

### Admin Accounts

Ensure the authorized accounts exist under:

**Supabase Dashboard → Authentication → Users**

The project schema includes initial authorization for:

- `unstillmoments@gmail.com`
- `23201162@uap-bd.edu`

Additional access can be managed through:

**Studio Admin → Site Settings → Studio Access Control**

---

## 📩 Inquiry Email & Spam Protection

The Supabase Edge Function:

`supabase/functions/submit-inquiry/index.ts`

handles the public contact form and provides:

- Server-side form validation.
- IP-based rate limiting.
- Honeypot spam filtering.
- Duplicate inquiry checks.
- Optional Cloudflare Turnstile verification.
- Database insertion.
- Email notifications through Resend.

### Deploy the Edge Function

Install and authenticate the Supabase CLI:

```bash
npx supabase login
```

Link the project:

```bash
npx supabase link --project-ref xhempbmtbdoigvccptfh
```

Configure the required secrets:

```bash
npx supabase secrets set RESEND_API_KEY="re_your_api_key"
npx supabase secrets set INQUIRY_NOTIFY_EMAIL="unstillmoments@gmail.com"
```

Optional configuration:

```bash
npx supabase secrets set RESEND_FROM_EMAIL="Unstill Moments <studio@yourdomain.com>"
npx supabase secrets set TURNSTILE_SECRET_KEY="your-turnstile-secret"
```

Deploy the function:

```bash
npx supabase functions deploy submit-inquiry --no-verify-jwt
```

**Security note:** Keep Resend and Turnstile secret keys inside Supabase secrets, never in frontend environment variables.

---

## 📸 Media Optimization

### Photography
- Images are resized and compressed in the browser before upload.
- Optimized WebP images reduce storage and loading costs.
- Additional 720px WebP thumbnails support faster gallery rendering.

### Films & Videography
- Supports MP4, WebM, and MOV formats.
- Direct Supabase uploads support files up to 50 MB under the configured limit.
- Larger video projects can be displayed using external HTTPS video URLs through the Films & Video manager.

---

## 🌐 Live Project

**Website:** https://unstill-moments.netlify.app/

**GitHub Repository:** https://github.com/Pial-Ahmed-Shosi/Unstill_Moments

---

## 🎞️ Project Philosophy

> Photography is not just about capturing what we see. It is about preserving what we feel.

**Unstill Moments — Every Frame Holds a Story.**

Crafted with creativity, technology, and attention to every detail.
