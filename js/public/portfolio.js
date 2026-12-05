// =============================================================================
// UNSTILL MOMENTS — Portfolio Gallery Page Controller
// =============================================================================

import gsap from 'gsap';
import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { mountNavbar } from '../components/navbar.js';
import { mountFooter } from '../components/footer.js';
import { renderMasonryGallery } from '../components/gallery.js';
import {
  dismissPageCurtain,
  animateScrollReveals,
  initDesktopCursor,
} from '../components/motion.js';
import { el, clearNode } from '../utils/validation.js';

async function initPortfolioPage() {
  mountNavbar('portfolio');
  initDesktopCursor();

  const filterBar = document.getElementById('portfolio-filters');
  const galleryGrid = document.getElementById('portfolio-grid');
  const countLabel = document.getElementById('portfolio-count');

  let allPhotos = [];
  let activeSlug = 'all';

  const applyFilter = (slug, animate = true) => {
    activeSlug = slug;
    const filtered =
      slug === 'all'
        ? allPhotos
        : allPhotos.filter((item) => item.category_slug === slug);

    if (filterBar) {
      filterBar.querySelectorAll('.filter-tab').forEach((btn) => {
        const isCurrent = btn.dataset.slug === slug;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });
    }

    if (countLabel) {
      countLabel.textContent = `${filtered.length} ${filtered.length === 1 ? 'Frame' : 'Frames'}`;
    }

    const renderNow = () => {
      renderMasonryGallery(galleryGrid, filtered);
      animateScrollReveals(galleryGrid);
      if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo(
          galleryGrid,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform,opacity' },
        );
      }
    };

    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.to(galleryGrid, {
        opacity: 0,
        duration: 0.16,
        onComplete: renderNow,
      });
    } else {
      renderNow();
    }
  };

  try {
    const [categories, photos] = await Promise.all([
      studioApi.getCategories(),
      studioApi.getPortfolioItems({ mediaType: 'image', publishedOnly: true }),
    ]);

    allPhotos = photos;

    if (filterBar) {
      clearNode(filterBar);
      const tabs = [
        { name: 'All Works', slug: 'all' },
        ...categories.map((c) => ({ name: c.name, slug: c.slug })),
      ];

      tabs.forEach((tab) => {
        const btn = el('button', {
          type: 'button',
          className: `filter-tab ${tab.slug === 'all' ? 'is-active' : ''}`,
          dataset: { slug: tab.slug },
          'aria-pressed': tab.slug === 'all' ? 'true' : 'false',
          text: tab.name,
        });
        btn.addEventListener('click', () => applyFilter(tab.slug, true));
        filterBar.appendChild(btn);
      });
    }

    applyFilter('all', false);
  } catch (err) {
    const schemaMissing = isSchemaMissingError(err);
    if (!schemaMissing) {
      console.warn('Portfolio unavailable:', err);
    }
    if (countLabel) {
      countLabel.textContent = schemaMissing ? 'Setup pending' : 'Unavailable';
    }
    if (galleryGrid) {
      clearNode(galleryGrid);
      galleryGrid.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', {
            className: 'lead-copy',
            text: schemaMissing
              ? 'Database setup pending — run database/schema.sql in your Supabase SQL Editor to load your photography gallery.'
              : 'Unable to load photography works right now.',
          }),
        ]),
      );
    }
  } finally {
    await mountFooter();
    dismissPageCurtain();
  }
}

document.addEventListener('DOMContentLoaded', initPortfolioPage);
