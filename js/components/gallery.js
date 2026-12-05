// =============================================================================
// UNSTILL MOMENTS — Reusable Photo & Film Grid Renderers
// =============================================================================

import { el, clearNode } from '../utils/validation.js';
import { createMediaFrame, openLightbox, openCinemaModal } from '../utils/media.js';

function buildMetaLine(item) {
  const line = el('div', { className: 'meta-line' });
  const parts = [
    item.category_name || 'Editorial',
    item.caption || null,
  ].filter(Boolean);

  parts.forEach((part, index) => {
    if (index > 0) {
      line.appendChild(el('span', { className: 'meta-sep', 'aria-hidden': 'true', text: '·' }));
    }
    line.appendChild(el('span', { text: part }));
  });
  return line;
}

/**
 * Renders an asymmetric editorial featured grid on the homepage.
 */
export function renderFeaturedPhotos(container, items) {
  clearNode(container);

  if (!items.length) {
    container.appendChild(
      el('div', { className: 'empty-state' }, [
        el('p', { className: 'lead-copy', text: 'Featured photographs will appear here once published.' }),
      ]),
    );
    return;
  }

  const slots = items.slice(0, 4);
  slots.forEach((item, index) => {
    const isWide = index === 0 || index === 3;
    const aspectClass = isWide ? 'media-frame--16x9' : 'media-frame--4x3';
    const colClass = index === 0 ? 'featured-item featured-item--wide' : index === 3 ? 'featured-item featured-item--half' : index === 2 ? 'featured-item featured-item--half' : 'featured-item featured-item--tall';

    const frame = createMediaFrame({
      src: item.thumbnail_url || item.media_url,
      alt: item.title,
      aspectClass,
      overlayTitle: item.title,
      overlayMeta: item.category_name,
      onClick: () => openLightbox(slots, index),
    });

    const card = el('article', { className: colClass, dataset: { reveal: 'true' } }, [
      frame,
      el('div', { className: 'card-caption' }, [
        buildMetaLine(item),
        el('h3', { className: 'card-title', text: item.title }),
      ]),
    ]);

    container.appendChild(card);
  });
}

/**
 * Renders the full masonry portfolio gallery with lightbox binding.
 */
export function renderMasonryGallery(container, items) {
  clearNode(container);

  if (!items.length) {
    container.appendChild(
      el('div', { className: 'empty-state' }, [
        el('h3', { className: 'display-card', text: 'No frames in this category yet' }),
        el('p', {
          className: 'body-copy',
          text: 'Select another category or return soon for newly curated works.',
        }),
      ]),
    );
    return;
  }

  items.forEach((item, index) => {
    const aspectPattern = index % 3 === 1 ? 'media-frame--3x4' : 'media-frame--4x3';
    const frame = createMediaFrame({
      src: item.thumbnail_url || item.media_url,
      alt: item.title,
      aspectClass: aspectPattern,
      overlayTitle: item.title,
      overlayMeta: item.category_name,
      onClick: () => openLightbox(items, index),
    });

    const card = el('article', { className: 'gallery-card', dataset: { reveal: 'true' } }, [
      frame,
      el('div', { className: 'card-caption' }, [
        buildMetaLine(item),
        el('h3', { className: 'card-title', text: item.title }),
        item.description
          ? el('p', { className: 'card-sub', text: item.description })
          : null,
      ]),
    ]);

    container.appendChild(card);
  });
}

/**
 * Renders a cinematic video showcase card that loads stream on-demand.
 */
export function createFilmCard(film) {
  const posterWrap = el('div', {
    className: 'film-poster',
    dataset: { cursorMedia: 'true' },
  });

  const thumbUrl = film.thumbnail_url || '';
  if (thumbUrl) {
    const img = el('img', {
      src: thumbUrl,
      alt: `${film.title} film still`,
      loading: 'lazy',
      referrerPolicy: 'no-referrer',
    });
    img.addEventListener('error', () => {
      img.remove();
      posterWrap.prepend(
        el('div', { className: 'media-fallback' }, [
          el('span', { className: 'eyebrow', text: 'Selected Film' }),
          el('p', { className: 'card-title', text: film.title }),
        ]),
      );
    });
    posterWrap.appendChild(img);
  } else {
    posterWrap.appendChild(
      el('div', { className: 'media-fallback' }, [
        el('span', { className: 'eyebrow', text: 'Selected Film' }),
        el('p', { className: 'card-title', text: film.title }),
      ]),
    );
  }

  const playBtn = el('button', {
    className: 'film-play-btn',
    type: 'button',
    'aria-label': `Play ${film.title}`,
  }, [
    el('span', { className: 'film-play-ring', text: '▶' }),
  ]);
  playBtn.addEventListener('click', () => openCinemaModal(film));
  posterWrap.appendChild(playBtn);

  return el('article', { className: 'film-card', dataset: { reveal: 'true' } }, [
    posterWrap,
    el('div', { className: 'card-caption' }, [
      buildMetaLine(film),
      el('h3', { className: 'card-title', text: film.title }),
      film.description ? el('p', { className: 'card-sub', text: film.description }) : null,
    ]),
  ]);
}
