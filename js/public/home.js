// =============================================================================
// UNSTILL MOMENTS — Homepage Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { mountNavbar } from '../components/navbar.js';
import { mountFooter } from '../components/footer.js';
import { renderFeaturedPhotos, createFilmCard } from '../components/gallery.js';
import {
  dismissPageCurtain,
  animateHeroReveal,
  animateScrollReveals,
  initDesktopCursor,
} from '../components/motion.js';
import { el, clearNode, sanitizeUrl } from '../utils/validation.js';

async function initHomePage() {
  mountNavbar('home');
  initDesktopCursor();

  const heroTitleEl = document.getElementById('hero-title');
  const heroSubtitleEl = document.getElementById('hero-subtitle');
  const heroImageEl = document.getElementById('hero-image');
  const featuredPhotosHost = document.getElementById('featured-photos-grid');
  const featuredFilmsHost = document.getElementById('featured-films-grid');
  const aboutNameEl = document.getElementById('home-about-name');
  const aboutBioEl = document.getElementById('home-about-bio');
  const aboutImgEl = document.getElementById('home-about-image');

  try {
    const [settings, photos, films] = await Promise.all([
      studioApi.getSiteSettings(),
      studioApi.getPortfolioItems({ mediaType: 'image', publishedOnly: true }),
      studioApi.getPortfolioItems({ mediaType: 'video', publishedOnly: true }),
    ]);

    if (settings) {
      if (heroTitleEl && settings.hero_title) heroTitleEl.textContent = settings.hero_title;
      if (heroSubtitleEl && settings.hero_subtitle) heroSubtitleEl.textContent = settings.hero_subtitle;

      const safeHero = sanitizeUrl(settings.hero_image, { allowRelative: true, allowMediaData: true });
      if (heroImageEl && safeHero) {
        heroImageEl.src = safeHero;
      }

      if (aboutNameEl && settings.photographer_name) {
        aboutNameEl.textContent = settings.photographer_name;
      }
      if (aboutBioEl && settings.about_text) {
        const firstParagraph = settings.about_text.split(/\n\s*\n/)[0] || settings.about_text;
        aboutBioEl.textContent = firstParagraph;
      }

      const safeProfile = sanitizeUrl(settings.profile_image, { allowRelative: true, allowMediaData: true });
      if (aboutImgEl && safeProfile) {
        aboutImgEl.src = safeProfile;
        aboutImgEl.alt = `${settings.photographer_name || 'Photographer'} portrait`;
      }
    }

    if (featuredPhotosHost) {
      const featured = photos.filter((p) => p.is_featured);
      const selectedPhotos = featured.length >= 2 ? featured : photos;
      renderFeaturedPhotos(featuredPhotosHost, selectedPhotos);
    }

    if (featuredFilmsHost) {
      clearNode(featuredFilmsHost);
      const featuredFilms = films.filter((f) => f.is_featured);
      const selectedFilms = (featuredFilms.length ? featuredFilms : films).slice(0, 2);

      if (!selectedFilms.length) {
        featuredFilmsHost.appendChild(
          el('div', { className: 'empty-state' }, [
            el('p', { className: 'lead-copy', text: 'Selected films will appear here once published.' }),
          ]),
        );
      } else {
        selectedFilms.forEach((film) => featuredFilmsHost.appendChild(createFilmCard(film)));
      }
    }
  } catch (err) {
    const schemaMissing = isSchemaMissingError(err);
    if (!schemaMissing) {
      console.warn('Homepage content unavailable:', err);
    }
    const notice = schemaMissing
      ? 'Database setup pending — run database/schema.sql in your Supabase SQL Editor to display your live portfolio.'
      : 'Unable to load featured content right now.';
    if (featuredPhotosHost) {
      clearNode(featuredPhotosHost);
      featuredPhotosHost.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { className: 'lead-copy', text: notice }),
        ]),
      );
    }
    if (featuredFilmsHost) {
      clearNode(featuredFilmsHost);
      featuredFilmsHost.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { className: 'lead-copy', text: notice }),
        ]),
      );
    }
  } finally {
    await mountFooter();
    dismissPageCurtain();
    animateHeroReveal();
    animateScrollReveals();
  }
}

document.addEventListener('DOMContentLoaded', initHomePage);
