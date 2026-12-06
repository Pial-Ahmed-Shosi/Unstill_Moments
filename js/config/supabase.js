// =============================================================================
// UNSTILL MOMENTS — Supabase Client & Unified Demo-Fallback Data Layer
// =============================================================================

import { createClient } from '@supabase/supabase-js';
import { fileToDataUrl, generateUniqueStoragePath } from '../utils/media.js';
import { slugify } from '../utils/validation.js';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function isSchemaMissingError(err) {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /Could not find the table|relation .* does not exist/i.test(msg)
  );
}

const DEMO_STORAGE_KEY = 'unstill_moments_demo_db_v2';
const DEMO_SESSION_KEY = 'unstill_moments_demo_admin_session';

function createInitialDemoSeed() {
  const now = new Date().toISOString();
  const catWedding = '11111111-1111-4111-8111-111111111101';
  const catPortrait = '11111111-1111-4111-8111-111111111102';
  const catFashion = '11111111-1111-4111-8111-111111111103';
  const catTravel = '11111111-1111-4111-8111-111111111104';
  const catEvents = '11111111-1111-4111-8111-111111111105';
  const catDrone = '11111111-1111-4111-8111-111111111106';
  const catOthers = '11111111-1111-4111-8111-111111111107';

  return {
    categories: [
      { id: catWedding, name: 'Wedding', slug: 'wedding', created_at: now },
      { id: catPortrait, name: 'Portrait', slug: 'portrait', created_at: now },
      { id: catFashion, name: 'Fashion', slug: 'fashion', created_at: now },
      { id: catTravel, name: 'Travel', slug: 'travel', created_at: now },
      { id: catEvents, name: 'Events', slug: 'events', created_at: now },
      { id: catDrone, name: 'Drone Captures', slug: 'drone-captures', created_at: now },
      { id: catOthers, name: 'Others', slug: 'others', created_at: now },
    ],
    portfolio_items: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        title: 'Cloister Dusk, Cotswolds',
        caption: 'Clara & Julian — Evening Vows',
        description: 'Photographed on 35mm medium-grain stock as warm evening light crossed the limestone arches after rain.',
        media_type: 'image',
        media_url: '/src/assets/images/hero_cinema_couple_1796139334143.jpg',
        thumbnail_url: '/src/assets/images/hero_cinema_couple_1796139334143.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catWedding,
        is_featured: true,
        is_published: true,
        display_order: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        title: 'North Window Study IV',
        caption: 'Monochrome Studio Session',
        description: 'Available natural window illumination in a quiet nineteenth-century loft, captured with a 50mm prime.',
        media_type: 'image',
        media_url: '/src/assets/images/portfolio_portrait_editorial_1796139332510.jpg',
        thumbnail_url: '/src/assets/images/portfolio_portrait_editorial_1796139332510.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catPortrait,
        is_featured: true,
        is_published: true,
        display_order: 2,
        created_at: now,
        updated_at: now,
      },
      {
        id: '22222222-2222-4222-8222-222222222203',
        title: 'Travertine Silhouette',
        caption: 'Autumn Tailoring Lookbook — Rome',
        description: 'Sculpted wool silhouettes framed against classical travertine colonnades in late afternoon shadow.',
        media_type: 'image',
        media_url: '/src/assets/images/portfolio_fashion_silhouette_1796139333325.jpg',
        thumbnail_url: '/src/assets/images/portfolio_fashion_silhouette_1796139333325.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catFashion,
        is_featured: true,
        is_published: true,
        display_order: 3,
        created_at: now,
        updated_at: now,
      },
      {
        id: '22222222-2222-4222-8222-222222222204',
        title: 'First Light Over Cadini',
        caption: 'Dolomites Aerial & Alpine Essay',
        description: 'Before dawn at 2,400 meters as low cloud cleared across the jagged spires of the eastern Alps.',
        media_type: 'image',
        media_url: '/src/assets/images/portfolio_travel_alps_1796139332791.jpg',
        thumbnail_url: '/src/assets/images/portfolio_travel_alps_1796139332791.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catDrone,
        is_featured: true,
        is_published: true,
        display_order: 4,
        created_at: now,
        updated_at: now,
      },
      {
        id: '22222222-2222-4222-8222-222222222205',
        title: 'Candlelight Banquet, Oxford',
        caption: 'Private Black-Tie Soiree',
        description: 'Unscripted laughter and warm brass candlelight documented unobtrusively throughout dinner.',
        media_type: 'image',
        media_url: '/src/assets/images/portfolio_event_gala_1796139332880.jpg',
        thumbnail_url: '/src/assets/images/portfolio_event_gala_1796139332880.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catEvents,
        is_featured: false,
        is_published: true,
        display_order: 5,
        created_at: now,
        updated_at: now,
      },
      {
        id: '22222222-2222-4222-8222-222222222206',
        title: 'Rangefinder Quiet',
        caption: 'Behind the Monograph',
        description: 'Studio study between portrait sittings, working exclusively with primes and natural shadow.',
        media_type: 'image',
        media_url: '/src/assets/images/photographer_profile_1796139333577.jpg',
        thumbnail_url: '/src/assets/images/photographer_profile_1796139333577.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catPortrait,
        is_featured: false,
        is_published: false,
        display_order: 6,
        created_at: now,
        updated_at: now,
      },
      {
        id: '33333333-3333-4333-8333-333333333301',
        title: 'When Stone Remembers',
        caption: '03:40 · Wedding Super-16 Film',
        description: 'An intimate documentary wedding film woven from ambient vows, rain on flagstones, and twilight portraits.',
        media_type: 'video',
        media_url: 'demo-reel://when-stone-remembers',
        thumbnail_url: '/src/assets/images/hero_cinema_couple_1796139334143.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catWedding,
        is_featured: true,
        is_published: true,
        display_order: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: '33333333-3333-4333-8333-333333333302',
        title: 'Silence Above the Cloudline',
        caption: '04:15 · Travel Motion Essay',
        description: 'Four days trekking high ridges in northern Italy with an anamorphic lens and field audio recorder.',
        media_type: 'video',
        media_url: 'demo-reel://cloudline-dolomites',
        thumbnail_url: '/src/assets/images/portfolio_travel_alps_1796139332791.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catTravel,
        is_featured: true,
        is_published: true,
        display_order: 2,
        created_at: now,
        updated_at: now,
      },
      {
        id: '33333333-3333-4333-8333-333333333303',
        title: 'Architecture in Wool & Light',
        caption: '02:20 · Fashion Campaign Film',
        description: 'Motion lookbook capturing movement, drape, and afternoon shadows across Roman colonnades.',
        media_type: 'video',
        media_url: 'demo-reel://rome-lookbook',
        thumbnail_url: '/src/assets/images/portfolio_fashion_silhouette_1796139333325.jpg',
        storage_path: '',
        thumbnail_path: '',
        category_id: catFashion,
        is_featured: false,
        is_published: true,
        display_order: 3,
        created_at: now,
        updated_at: now,
      },
    ],
    inquiries: [
      {
        id: '44444444-4444-4444-8444-444444444401',
        client_name: 'Camille Laurent',
        email: 'camille.laurent@example.com',
        phone: '+33 6 12 44 89 10',
        service_type: 'Wedding Photography',
        event_date: '2027-06-18',
        location: 'Lake Como, Italy',
        budget: '',
        message: 'We are hosting an intimate 60-guest weekend celebration at Villa Balbiano and love the moody editorial tone of your Cotswolds series. Happy to discuss budget on a call.',
        status: 'New',
        created_at: now,
      },
      {
        id: '44444444-4444-4444-8444-444444444402',
        client_name: 'Marcus Sterling',
        email: 'm.sterling@atelier-nord.example',
        phone: '+44 7700 900412',
        service_type: 'Fashion Photography',
        event_date: '2027-03-11',
        location: 'London, UK',
        budget: '',
        message: 'Looking for both still editorial frames and a 90-second campaign film for our Autumn/Winter tailoring presentation.',
        status: 'In Discussion',
        created_at: now,
      },
      {
        id: '44444444-4444-4444-8444-444444444403',
        client_name: 'Sofia & Henrik Lindqvist',
        email: 'sofia.lindqvist@example.com',
        phone: '+46 70 555 0148',
        service_type: 'Videography',
        event_date: '2027-08-22',
        location: 'Gotland, Sweden',
        budget: '',
        message: 'Seeking a quiet, documentary-style Super-16 inspired wedding film without staged interruptions.',
        status: 'Confirmed',
        created_at: now,
      },
    ],
    social_links: [
      {
        id: '55555555-5555-4555-8555-555555555501',
        platform: 'Facebook Page',
        url: 'https://www.facebook.com/share/1J69faLdEF/',
        display_order: 1,
      },
      {
        id: '55555555-5555-4555-8555-555555555502',
        platform: 'Instagram',
        url: 'https://www.instagram.com/unstill_moments2026?fqnt=cXp0MGx2eTVweDR0',
        display_order: 2,
      },
      {
        id: '55555555-5555-4555-8555-555555555503',
        platform: 'Facebook Profile',
        url: 'https://www.facebook.com/mdmasukurrahman.akash',
        display_order: 3,
      },
    ],
    site_settings: {
      id: 1,
      photographer_name: 'Md Masukur Rahman Akash',
      hero_title: 'Every Frame Holds a Story.',
      hero_subtitle:
        'Cinematic photography and documentary filmmaking shaped by natural light, unhurried silence, and authentic human presence.',
      about_text:
        'For over a decade, Unstill Moments has documented intimate weddings, architectural fashion editorials, and quiet documentary films across Bangladesh, from the heart of Dhaka to destinations beyond the capital. Working primarily with natural window light and cinema-grade prime lenses, each commission is approached as a timeless visual monograph rather than a fleeting trend.',
      profile_image: '/src/assets/images/photographer_profile_1796139333577.jpg',
      hero_image: '/src/assets/images/hero_cinema_couple_1796139334143.jpg',
      contact_email: 'unstillmoments@gmail.com',
      contact_phone: '+880 19945 - 01948',
      updated_at: now,
    },
    admin_access: [
      {
        id: '66666666-6666-4666-8666-666666666601',
        email: 'unstillmoments@gmail.com',
        role: 'owner',
        added_by: 'system',
        created_at: now,
      },
      {
        id: '66666666-6666-4666-8666-666666666602',
        email: '23201162@uap-bd.edu',
        role: 'admin',
        added_by: 'system',
        created_at: now,
      },
    ],
  };
}

function loadDemoDb() {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.portfolio_items) && parsed.site_settings) {
        if (!Array.isArray(parsed.admin_access)) {
          parsed.admin_access = createInitialDemoSeed().admin_access;
          saveDemoDb(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const seed = createInitialDemoSeed();
  saveDemoDb(seed);
  return seed;
}

function saveDemoDb(db) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors on large local demo data URLs
  }
}

function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function attachCategoryNames(items, categories) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  return items.map((item) => {
    const cat = catMap.get(item.category_id);
    return {
      ...item,
      category_name: cat ? cat.name : 'Editorial',
      category_slug: cat ? cat.slug : 'editorial',
    };
  });
}

// =============================================================================
// UNIFIED STUDIO API
// =============================================================================

export const studioApi = {
  isLiveSupabase() {
    return isSupabaseConfigured;
  },

  // --- Site Settings & Social Links ---
  async getSiteSettings() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return (
        data || {
          id: 1,
          photographer_name: 'Unstill Moments',
          hero_title: 'Every Frame Holds a Story.',
          hero_subtitle: '',
          about_text: '',
          profile_image: '',
          hero_image: '',
          contact_email: 'unstillmoments@gmail.com',
          contact_phone: '+880 19945 - 01948',
        }
      );
    }
    return loadDemoDb().site_settings;
  },

  async updateSiteSettings(updates) {
    const payload = {
      photographer_name: String(updates.photographer_name || '').trim(),
      hero_title: String(updates.hero_title || '').trim(),
      hero_subtitle: String(updates.hero_subtitle || '').trim(),
      about_text: String(updates.about_text || '').trim(),
      profile_image: String(updates.profile_image || '').trim(),
      hero_image: String(updates.hero_image || '').trim(),
      contact_email: String(updates.contact_email || '').trim(),
      contact_phone: String(updates.contact_phone || '').trim(),
    };

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload })
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    const db = loadDemoDb();
    db.site_settings = {
      ...db.site_settings,
      ...payload,
      updated_at: new Date().toISOString(),
    };
    saveDemoDb(db);
    return db.site_settings;
  },

  async getSocialLinks() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('social_links')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    const db = loadDemoDb();
    return [...db.social_links].sort((a, b) => a.display_order - b.display_order);
  },

  async createSocialLink({ platform, url, display_order = 0 }) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('social_links')
        .insert({ platform, url, display_order })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = loadDemoDb();
    const row = { id: uuid(), platform, url, display_order: Number(display_order) || 0 };
    db.social_links.push(row);
    saveDemoDb(db);
    return row;
  },

  async deleteSocialLink(id) {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('social_links').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDemoDb();
    db.social_links = db.social_links.filter((l) => l.id !== id);
    saveDemoDb(db);
  },

  // --- Categories ---
  async getCategories() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return loadDemoDb().categories;
  },

  async createCategory(name) {
    const cleanName = String(name || '').trim();
    const slug = slugify(cleanName);
    if (!cleanName || !slug) throw new Error('Category name is required.');

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('categories')
        .insert({ name: cleanName, slug })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = loadDemoDb();
    if (db.categories.some((c) => c.slug === slug)) {
      throw new Error('A category with this name already exists.');
    }
    const row = { id: uuid(), name: cleanName, slug, created_at: new Date().toISOString() };
    db.categories.push(row);
    saveDemoDb(db);
    return row;
  },

  async deleteCategory(id) {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDemoDb();
    db.categories = db.categories.filter((c) => c.id !== id);
    db.portfolio_items = db.portfolio_items.map((item) =>
      item.category_id === id ? { ...item, category_id: null } : item,
    );
    saveDemoDb(db);
  },

  // --- Portfolio Items (Photos & Videos) ---
  async getPortfolioItems({ mediaType = null, publishedOnly = true } = {}) {
    if (isSupabaseConfigured) {
      let query = supabase
        .from('portfolio_items')
        .select('*, categories(id, name, slug)')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (publishedOnly) query = query.eq('is_published', true);
      if (mediaType) query = query.eq('media_type', mediaType);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((row) => ({
        ...row,
        category_name: row.categories?.name || 'Editorial',
        category_slug: row.categories?.slug || 'editorial',
      }));
    }

    const db = loadDemoDb();
    let items = [...db.portfolio_items];
    if (publishedOnly) items = items.filter((i) => i.is_published);
    if (mediaType) items = items.filter((i) => i.media_type === mediaType);
    items.sort((a, b) => (a.display_order - b.display_order) || b.created_at.localeCompare(a.created_at));
    return attachCategoryNames(items, db.categories);
  },

  async uploadMediaFile(file, bucketName, onProgress = () => {}) {
    const path = generateUniqueStoragePath(
      bucketName === 'portfolio-videos' ? 'films' : 'stills',
      file.name,
    );

    if (isSupabaseConfigured) {
      onProgress(20);
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });
      if (uploadError) throw uploadError;
      onProgress(85);
      const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(path);
      onProgress(100);
      return {
        publicUrl: urlData.publicUrl,
        storagePath: path,
      };
    }

    // Demo mode upload
    onProgress(35);
    const dataUrl =
      bucketName === 'portfolio-videos'
        ? URL.createObjectURL(file)
        : await fileToDataUrl(file);
    onProgress(100);
    return {
      publicUrl: dataUrl,
      storagePath: path,
    };
  },

  async removeStorageFile(bucketName, storagePath) {
    if (!isSupabaseConfigured || !storagePath) return;
    await supabase.storage.from(bucketName).remove([storagePath]);
  },

  async createPortfolioItem(payload) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('portfolio_items')
        .insert(payload)
        .select('*, categories(id, name, slug)')
        .single();
      if (error) throw error;
      return {
        ...data,
        category_name: data.categories?.name || 'Editorial',
        category_slug: data.categories?.slug || 'editorial',
      };
    }

    const db = loadDemoDb();
    const now = new Date().toISOString();
    const row = {
      id: uuid(),
      title: payload.title,
      description: payload.description || '',
      caption: payload.caption || '',
      media_type: payload.media_type,
      media_url: payload.media_url,
      thumbnail_url: payload.thumbnail_url || payload.media_url,
      storage_path: payload.storage_path || '',
      thumbnail_path: payload.thumbnail_path || '',
      category_id: payload.category_id || null,
      is_featured: Boolean(payload.is_featured),
      is_published: Boolean(payload.is_published),
      display_order: Number(payload.display_order) || 0,
      created_at: now,
      updated_at: now,
    };
    db.portfolio_items.unshift(row);
    saveDemoDb(db);
    return attachCategoryNames([row], db.categories)[0];
  },

  async updatePortfolioItem(id, updates) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('portfolio_items')
        .update(updates)
        .eq('id', id)
        .select('*, categories(id, name, slug)')
        .single();
      if (error) throw error;
      return {
        ...data,
        category_name: data.categories?.name || 'Editorial',
        category_slug: data.categories?.slug || 'editorial',
      };
    }

    const db = loadDemoDb();
    const idx = db.portfolio_items.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('Portfolio item not found.');
    db.portfolio_items[idx] = {
      ...db.portfolio_items[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    saveDemoDb(db);
    return attachCategoryNames([db.portfolio_items[idx]], db.categories)[0];
  },

  async deletePortfolioItem(item) {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('portfolio_items').delete().eq('id', item.id);
      if (error) throw error;
      if (item.storage_path) {
        const bucket = item.media_type === 'video' ? 'portfolio-videos' : 'portfolio-images';
        await this.removeStorageFile(bucket, item.storage_path);
      }
      if (item.thumbnail_path) {
        await this.removeStorageFile('portfolio-images', item.thumbnail_path);
      }
      return;
    }

    const db = loadDemoDb();
    db.portfolio_items = db.portfolio_items.filter((i) => i.id !== item.id);
    saveDemoDb(db);
  },

  // --- Client Inquiries ---
  async submitInquiry(payload) {
    const clean = {
      client_name: String(payload.client_name || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      service_type: String(payload.service_type || '').trim(),
      event_date: payload.event_date ? String(payload.event_date).trim() : null,
      location: String(payload.location || '').trim(),
      budget: String(payload.budget || '').trim(),
      message: String(payload.message || '').trim(),
      status: 'New',
    };

    if (isSupabaseConfigured) {
      // Prefer the server-side Edge Function (rate limiting, Turnstile, Resend email)
      try {
        const { data, error } = await supabase.functions.invoke('submit-inquiry', {
          body: {
            ...clean,
            website_url: payload.website_url || '',
            turnstile_token: payload.turnstile_token || '',
          },
        });

        if (!error) {
          return data || true;
        }

        const status = error?.context?.status;
        if (status && status >= 400 && status < 500 && status !== 404) {
          let msg = error.message || 'Unable to submit inquiry.';
          try {
            const body = await error.context.json();
            if (body?.error) msg = body.error;
          } catch {
            // keep fallback message
          }
          throw new Error(msg);
        }
        // If Edge Function is not deployed yet (404 / fetch unavailable), fall back to direct RLS table insert
      } catch (fnErr) {
        if (fnErr instanceof Error && !/Failed to send a request|404|not found/i.test(fnErr.message)) {
          throw fnErr;
        }
      }

      const { error } = await supabase.from('inquiries').insert(clean);
      if (error) throw error;
      return true;
    }

    const db = loadDemoDb();
    db.inquiries.unshift({
      id: uuid(),
      ...clean,
      created_at: new Date().toISOString(),
    });
    saveDemoDb(db);
    return true;
  },

  async getInquiries() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const db = loadDemoDb();
    return [...db.inquiries].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateInquiryStatus(id, status) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('inquiries')
        .update({ status })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = loadDemoDb();
    const idx = db.inquiries.findIndex((inq) => inq.id === id);
    if (idx === -1) throw new Error('Inquiry not found.');
    db.inquiries[idx] = { ...db.inquiries[idx], status };
    saveDemoDb(db);
    return db.inquiries[idx];
  },

  async deleteInquiry(id) {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('inquiries').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDemoDb();
    db.inquiries = db.inquiries.filter((inq) => inq.id !== id);
    saveDemoDb(db);
  },

  // --- Studio Access Control (Permission Mode) ---
  async getAdminAccessList() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('admin_access')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return [...loadDemoDb().admin_access];
  },

  async grantAdminAccess({ email, role = 'editor' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    const safeRole = role === 'admin' ? 'admin' : 'editor';

    if (isSupabaseConfigured) {
      const { data: sessionData } = await supabase.auth.getSession();
      const addedBy = String(sessionData?.session?.user?.email || '').toLowerCase();
      const { data, error } = await supabase
        .from('admin_access')
        .insert({ email: cleanEmail, role: safeRole, added_by: addedBy })
        .select()
        .single();
      if (error) {
        if (error.code === '23505') {
          throw new Error('This email already has Studio Admin access.');
        }
        throw error;
      }
      return data;
    }

    const db = loadDemoDb();
    if (db.admin_access.some((a) => a.email.toLowerCase() === cleanEmail)) {
      throw new Error('This email already has Studio Admin access.');
    }
    const row = {
      id: uuid(),
      email: cleanEmail,
      role: safeRole,
      added_by: 'demo-admin',
      created_at: new Date().toISOString(),
    };
    db.admin_access.push(row);
    saveDemoDb(db);
    return row;
  },

  async revokeAdminAccess(id) {
    if (isSupabaseConfigured) {
      const { error } = await supabase.from('admin_access').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDemoDb();
    const target = db.admin_access.find((a) => a.id === id);
    if (target?.role === 'owner') {
      throw new Error('The primary studio owner account cannot be removed.');
    }
    db.admin_access = db.admin_access.filter((a) => a.id !== id);
    saveDemoDb(db);
  },

  // --- Admin Auth ---
  async signInAdmin(email, password) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const userEmail = String(data.user?.email || '').trim().toLowerCase();
      const { data: accessRow, error: accessErr } = await supabase
        .from('admin_access')
        .select('id, email, role')
        .eq('email', userEmail)
        .maybeSingle();

      const allowed = accessErr
        ? isSchemaMissingError(accessErr) && data.user?.app_metadata?.role === 'admin'
        : Boolean(accessRow);

      if (!allowed) {
        await supabase.auth.signOut();
        throw new Error('This account is not authorized for studio admin access.');
      }

      return {
        ...data.session,
        adminRole: accessRow?.role || 'admin',
      };
    }

    // Demo mode sign-in (only active when Supabase env vars are unconfigured)
    const cleanEmail = String(email || 'unstillmoments@gmail.com').trim().toLowerCase();
    const session = {
      user: {
        email: cleanEmail,
        app_metadata: { role: 'admin', mode: 'demo' },
      },
      adminRole: 'owner',
      demo: true,
    };
    window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    return session;
  },

  async getAdminSession() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) return null;

      const userEmail = String(data.session.user?.email || '').trim().toLowerCase();
      const { data: accessRow, error: accessErr } = await supabase
        .from('admin_access')
        .select('id, email, role')
        .eq('email', userEmail)
        .maybeSingle();

      if (accessErr) {
        if (isSchemaMissingError(accessErr) && data.session.user?.app_metadata?.role === 'admin') {
          return { ...data.session, adminRole: 'admin' };
        }
        return null;
      }

      if (!accessRow) {
        await supabase.auth.signOut();
        return null;
      }

      return { ...data.session, adminRole: accessRow.role };
    }

    try {
      const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.user?.app_metadata?.role === 'admin' ? parsed : null;
    } catch {
      return null;
    }
  },

  async signOutAdmin() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
      return;
    }
    window.sessionStorage.removeItem(DEMO_SESSION_KEY);
  },

  async requestPasswordReset(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Please enter your studio admin email address.');
    }
    if (!isSupabaseConfigured) {
      throw new Error('Password reset emails require a live Supabase connection.');
    }
    const redirectTo = `${window.location.origin}/admin/login.html`;
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) throw error;
    return true;
  },

  async updateAdminPassword(newPassword) {
    const cleanPassword = String(newPassword || '');
    if (cleanPassword.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    if (!isSupabaseConfigured) {
      throw new Error('Password update requires a live Supabase connection.');
    }
    const { data, error } = await supabase.auth.updateUser({ password: cleanPassword });
    if (error) throw error;
    return data.user;
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) return { unsubscribe: () => {} };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return data.subscription;
  },

  resetDemoData() {
    const seed = createInitialDemoSeed();
    saveDemoDb(seed);
    return seed;
  },
};
