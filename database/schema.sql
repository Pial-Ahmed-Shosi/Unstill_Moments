-- =============================================================================
-- UNSTILL MOMENTS — PostgreSQL Schema, RLS Policies, Permission Mode & Storage
-- Paste this entire script into Supabase -> SQL Editor -> New query and click Run.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- TABLE 0: admin_access (Studio Permission Mode — dynamic allowlist of admins)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.admin_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'admin', 'editor')),
  added_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.normalize_admin_access_email()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.email = lower(trim(NEW.email));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_access_normalize_email ON public.admin_access;
CREATE TRIGGER trg_admin_access_normalize_email
  BEFORE INSERT OR UPDATE ON public.admin_access
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_admin_access_email();

-- Seed primary Studio Admins before helper functions
INSERT INTO public.admin_access (email, role, added_by)
VALUES
  ('unstillmoments@gmail.com', 'owner', 'system'),
  ('23201162@uap-bd.edu', 'admin', 'system')
ON CONFLICT (email) DO NOTHING;

-- 1. Admin Role Helpers (checks authenticated JWT email against admin_access)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.role() = 'authenticated' AND EXISTS (
    SELECT 1
    FROM public.admin_access a
    WHERE lower(a.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_studio_manager()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.role() = 'authenticated' AND EXISTS (
    SELECT 1
    FROM public.admin_access a
    WHERE lower(a.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
      AND a.role IN ('owner', 'admin')
  );
$$;

-- 2. Updated-At Trigger Function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- TABLE 1: categories
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- TABLE 2: portfolio_items
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  media_url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL DEFAULT '',
  storage_path TEXT NOT NULL DEFAULT '',
  thumbnail_path TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolio_items_category
  ON public.portfolio_items (category_id);

CREATE INDEX IF NOT EXISTS idx_portfolio_items_public_feed
  ON public.portfolio_items (is_published, media_type, is_featured, display_order);

DROP TRIGGER IF EXISTS trg_portfolio_items_updated_at ON public.portfolio_items;
CREATE TRIGGER trg_portfolio_items_updated_at
  BEFORE UPDATE ON public.portfolio_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- TABLE 3: inquiries
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  service_type TEXT NOT NULL,
  event_date DATE,
  location TEXT NOT NULL DEFAULT '',
  budget TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New'
    CHECK (status IN ('New', 'Contacted', 'In Discussion', 'Confirmed', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status_created
  ON public.inquiries (status, created_at DESC);

-- =============================================================================
-- TABLE 4: social_links
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL,
  url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_social_links_order
  ON public.social_links (display_order ASC);

-- =============================================================================
-- TABLE 5: site_settings
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  photographer_name TEXT NOT NULL,
  hero_title TEXT NOT NULL,
  hero_subtitle TEXT NOT NULL,
  about_text TEXT NOT NULL,
  profile_image TEXT NOT NULL DEFAULT '',
  hero_image TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE public.admin_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- admin_access policies
DROP POLICY IF EXISTS "Admins can view admin access list" ON public.admin_access;
CREATE POLICY "Admins can view admin access list"
  ON public.admin_access FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

DROP POLICY IF EXISTS "Studio managers can grant access" ON public.admin_access;
CREATE POLICY "Studio managers can grant access"
  ON public.admin_access FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_studio_manager()
    AND role IN ('admin', 'editor')
    AND position('@' in email) > 1
  );

DROP POLICY IF EXISTS "Studio managers can update non-owner access" ON public.admin_access;
CREATE POLICY "Studio managers can update non-owner access"
  ON public.admin_access FOR UPDATE
  TO authenticated
  USING (
    public.is_studio_manager()
    AND role <> 'owner'
    AND lower(email) <> lower(COALESCE(auth.jwt() ->> 'email', ''))
  )
  WITH CHECK (public.is_studio_manager() AND role IN ('admin', 'editor'));

DROP POLICY IF EXISTS "Studio managers can revoke non-owner access" ON public.admin_access;
CREATE POLICY "Studio managers can revoke non-owner access"
  ON public.admin_access FOR DELETE
  TO authenticated
  USING (
    public.is_studio_manager()
    AND role <> 'owner'
    AND lower(email) <> lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

-- categories policies
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can manage categories" ON public.categories;
CREATE POLICY "Admin can manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- portfolio_items policies
DROP POLICY IF EXISTS "Public can read published portfolio items" ON public.portfolio_items;
CREATE POLICY "Public can read published portfolio items"
  ON public.portfolio_items FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Admin can manage all portfolio items" ON public.portfolio_items;
CREATE POLICY "Admin can manage all portfolio items"
  ON public.portfolio_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- inquiries policies (Public INSERT only; never expose inquiries publicly)
DROP POLICY IF EXISTS "Public can submit inquiries" ON public.inquiries;
CREATE POLICY "Public can submit inquiries"
  ON public.inquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(client_name)) >= 2
    AND position('@' in email) > 1
    AND char_length(trim(message)) >= 10
    AND status = 'New'
  );

DROP POLICY IF EXISTS "Admin can read inquiries" ON public.inquiries;
CREATE POLICY "Admin can read inquiries"
  ON public.inquiries FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin can update inquiries" ON public.inquiries;
CREATE POLICY "Admin can update inquiries"
  ON public.inquiries FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can delete inquiries" ON public.inquiries;
CREATE POLICY "Admin can delete inquiries"
  ON public.inquiries FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- social_links policies
DROP POLICY IF EXISTS "Public can read social links" ON public.social_links;
CREATE POLICY "Public can read social links"
  ON public.social_links FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can manage social links" ON public.social_links;
CREATE POLICY "Admin can manage social links"
  ON public.social_links FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- site_settings policies
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can manage site settings" ON public.site_settings;
CREATE POLICY "Admin can manage site settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- STORAGE BUCKETS & POLICIES
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'portfolio-images',
    'portfolio-images',
    TRUE,
    15728640, -- 15 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'portfolio-videos',
    'portfolio-videos',
    TRUE,
    52428800, -- 50 MB (Supabase Free tier upload limit)
    ARRAY['video/mp4', 'video/webm', 'video/quicktime']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read portfolio media" ON storage.objects;
CREATE POLICY "Public read portfolio media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('portfolio-images', 'portfolio-videos'));

DROP POLICY IF EXISTS "Admin upload portfolio media" ON storage.objects;
CREATE POLICY "Admin upload portfolio media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('portfolio-images', 'portfolio-videos')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admin update portfolio media" ON storage.objects;
CREATE POLICY "Admin update portfolio media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('portfolio-images', 'portfolio-videos')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admin delete portfolio media" ON storage.objects;
CREATE POLICY "Admin delete portfolio media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('portfolio-images', 'portfolio-videos')
    AND public.is_admin()
  );

-- =============================================================================
-- INITIAL SEED DATA
-- =============================================================================
INSERT INTO public.categories (name, slug)
VALUES
  ('Wedding', 'wedding'),
  ('Portrait', 'portrait'),
  ('Fashion', 'fashion'),
  ('Travel', 'travel'),
  ('Events', 'events'),
  ('Drone Captures', 'drone-captures'),
  ('Others', 'others')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.site_settings (
  id,
  photographer_name,
  hero_title,
  hero_subtitle,
  about_text,
  contact_email,
  contact_phone
)
VALUES (
  1,
  'Md Masukur Rahman Akash',
  'Every Frame Holds a Story.',
  'Cinematic photography and documentary filmmaking shaped by natural light, unhurried silence, and human presence.',
  'For over a decade, Unstill Moments has documented intimate weddings, architectural fashion editorials, and quiet documentary films across Bangladesh, from the heart of Dhaka to destinations beyond the capital. Working primarily with natural window light and cinema-grade prime lenses, each commission is approached as a timeless visual monograph rather than a fleeting trend.',
  'unstillmoments@gmail.com',
  '+880 19945 - 01948'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.social_links (platform, url, display_order)
SELECT v.platform, v.url, v.display_order
FROM (
  VALUES
    ('Facebook Page', 'https://www.facebook.com/share/1J69faLdEF/', 1),
    ('Instagram', 'https://www.instagram.com/unstill_moments2026?fqnt=cXp0MGx2eTVweDR0', 2),
    ('Facebook Profile', 'https://www.facebook.com/mdmasukurrahman.akash', 3)
) AS v(platform, url, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.social_links);

-- =============================================================================
-- GRANT ADMIN ROLE IN AUTH METADATA FOR BOTH PRIMARY ACCOUNTS & RELOAD CACHE
-- =============================================================================
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE lower(email) IN ('unstillmoments@gmail.com', '23201162@uap-bd.edu');

NOTIFY pgrst, 'reload schema';
