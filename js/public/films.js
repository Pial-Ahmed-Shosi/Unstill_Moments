// =============================================================================
// UNSTILL MOMENTS — Films Showcase Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { mountNavbar } from '../components/navbar.js';
import { mountFooter } from '../components/footer.js';
import { createFilmCard } from '../components/gallery.js';
import {
  dismissPageCurtain,
  animateScrollReveals,
  initDesktopCursor,
} from '../components/motion.js';
import { openCinemaModal } from '../utils/media.js';
import { el, clearNode, sanitizeUrl } from '../utils/validation.js';

async function initFilmsPage() {
  mountNavbar('films');
  initDesktopCursor();

  const featuredHost = document.getElementById('featured-film-spotlight');
  const filterBar = document.getElementById('films-filters');
  const filmsGrid = document.getElementById('films-grid');

  let allFilms = [];

  const renderGrid = (slug) => {
    if (!filmsGrid) return;
    clearNode(filmsGrid);

    const list =
      slug === 'all' ? allFilms : allFilms.filter((f) => f.category_slug === slug);

    if (filterBar) {
      filterBar.querySelectorAll('.filter-tab').forEach((btn) => {
        const active = btn.dataset.slug === slug;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    if (!list.length) {
      filmsGrid.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { className: 'lead-copy', text: 'No published films in this category yet.' }),
        ]),
      );
      return;
    }

    list.forEach((film) => filmsGrid.appendChild(createFilmCard(film)));
    animateScrollReveals(filmsGrid);
  };

  try {
    const [categories, films] = await Promise.all([
      studioApi.getCategories(),
      studioApi.getPortfolioItems({ mediaType: 'video', publishedOnly: true }),
    ]);

    allFilms = films;

    if (featuredHost) {
      clearNode(featuredHost);
      const spotlight = films.find((f) => f.is_featured) || films[0];

      if (spotlight) {
        const poster = el('div', {
          className: 'film-poster',
          dataset: { cursorMedia: 'true' },
        });
        const thumbSafe = sanitizeUrl(spotlight.thumbnail_url, {
          allowRelative: true,
          allowMediaData: true,
        });
        if (thumbSafe) {
          poster.appendChild(
            el('img', {
              src: thumbSafe,
              alt: `${spotlight.title} featured film frame`,
              referrerPolicy: 'no-referrer',
            }),
          );
        }
        const playBtn = el(
          'button',
          {
            type: 'button',
            className: 'film-play-btn',
            'aria-label': `Play featured film ${spotlight.title}`,
          },
          [el('span', { className: 'film-play-ring', text: '▶' })],
        );
        playBtn.addEventListener('click', () => openCinemaModal(spotlight));
        poster.appendChild(playBtn);

        const copyCol = el('div', { className: 'card-caption' }, [
          el('p', { className: 'eyebrow', text: 'Featured Film' }),
          el('h2', { className: 'display-section', text: spotlight.title }),
          el('div', {
            className: 'meta-line',
            text: `${spotlight.category_name || 'Cinema'} · ${spotlight.caption || 'Selected Reel'}`,
          }),
          spotlight.description
            ? el('p', { className: 'body-copy', text: spotlight.description })
            : null,
          el('div', { className: 'hero__actions' }, [
            el('button', {
              type: 'button',
              className: 'btn btn--primary',
              text: 'Watch Film',
              onClick: () => openCinemaModal(spotlight),
            }),
          ]),
        ]);

        featuredHost.appendChild(poster);
        featuredHost.appendChild(copyCol);
      }
    }

    if (filterBar) {
      clearNode(filterBar);
      const usedSlugs = new Set(films.map((f) => f.category_slug));
      const tabs = [
        { name: 'All Films', slug: 'all' },
        ...categories.filter((c) => usedSlugs.has(c.slug)).map((c) => ({ name: c.name, slug: c.slug })),
      ];
      tabs.forEach((tab) => {
        const btn = el('button', {
          type: 'button',
          className: `filter-tab ${tab.slug === 'all' ? 'is-active' : ''}`,
          dataset: { slug: tab.slug },
          'aria-pressed': tab.slug === 'all' ? 'true' : 'false',
          text: tab.name,
        });
        btn.addEventListener('click', () => renderGrid(tab.slug));
        filterBar.appendChild(btn);
      });
    }

    renderGrid('all');
  } catch (err) {
    const schemaMissing = isSchemaMissingError(err);
    if (!schemaMissing) {
      console.warn('Films unavailable:', err);
    }
    if (filmsGrid) {
      clearNode(filmsGrid);
      filmsGrid.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', {
            className: 'lead-copy',
            text: schemaMissing
              ? 'Database setup pending — run database/schema.sql in your Supabase SQL Editor to load your cinematic films.'
              : 'Unable to load films right now.',
          }),
        ]),
      );
    }
  } finally {
    await mountFooter();
    dismissPageCurtain();
    animateScrollReveals();
  }
}

document.addEventListener('DOMContentLoaded', initFilmsPage);
