// =============================================================================
// UNSTILL MOMENTS — Media Rendering, Lightbox & Cinema Video Player
// =============================================================================

import { el, clearNode, sanitizeUrl } from './validation.js';

export function generateUniqueStoragePath(prefix, fileName) {
  const cleanName = String(fileName || 'media')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-');
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}/${stamp}-${cleanName}`;
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode image for optimization.'));
    };
    img.src = url;
  });
}

function canvasToPreferredBlob(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob) {
          resolve({ blob: webpBlob, mime: 'image/webp', ext: 'webp' });
          return;
        }
        canvas.toBlob(
          (jpegBlob) => {
            resolve({
              blob: jpegBlob,
              mime: 'image/jpeg',
              ext: 'jpg',
            });
          },
          'image/jpeg',
          quality,
        );
      },
      'image/webp',
      quality,
    );
  });
}

async function resizeToBlob(img, maxDim, quality) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvasToPreferredBlob(canvas, quality);
}

/**
 * Compresses & converts photographs to WebP and builds a responsive 720px thumbnail.
 */
export async function optimizeImageForUpload(
  file,
  { maxDimension = 2200, thumbDimension = 720, quality = 0.86 } = {},
) {
  if (!file || file.type === 'image/avif') {
    return { mainFile: file, thumbFile: file };
  }

  try {
    const img = await loadImageElement(file);
    const stem = String(file.name || 'image').replace(/\.[^.]+$/, '');
    const mainRes = await resizeToBlob(img, maxDimension, quality);
    const thumbRes = await resizeToBlob(img, thumbDimension, 0.8);

    const mainFile = mainRes.blob
      ? new File([mainRes.blob], `${stem}.${mainRes.ext}`, { type: mainRes.mime })
      : file;
    const thumbFile = thumbRes.blob
      ? new File([thumbRes.blob], `${stem}-thumb.${thumbRes.ext}`, { type: thumbRes.mime })
      : mainFile;

    return {
      mainFile: mainFile.size < file.size || file.type !== 'image/webp' ? mainFile : file,
      thumbFile,
    };
  } catch {
    return { mainFile: file, thumbFile: file };
  }
}

/**
 * Renders a resilient media frame with fallback container if image fails.
 */
export function createMediaFrame({
  src,
  alt,
  aspectClass = 'media-frame--4x3',
  overlayTitle = '',
  overlayMeta = '',
  onClick = null,
}) {
  const safeSrc = sanitizeUrl(src, { allowRelative: true, allowMediaData: true });
  const frame = el('div', {
    className: `media-frame ${aspectClass}`,
    tabIndex: onClick ? 0 : undefined,
    role: onClick ? 'button' : undefined,
    'aria-label': onClick ? `View ${alt || 'photograph'}` : undefined,
    dataset: { cursorMedia: 'true' },
  });

  if (onClick) {
    frame.addEventListener('click', onClick);
    frame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    });
  }

  const showFallback = () => {
    clearNode(frame);
    frame.appendChild(
      el('div', { className: 'media-fallback' }, [
        el('span', { className: 'eyebrow', text: 'Unstill Moments' }),
        el('p', { className: 'card-title', text: overlayTitle || alt || 'Editorial Frame' }),
      ]),
    );
  };

  if (!safeSrc) {
    showFallback();
    return frame;
  }

  const img = el('img', {
    src: safeSrc,
    alt: alt || 'Unstill Moments portfolio frame',
    loading: 'lazy',
    decoding: 'async',
    referrerPolicy: 'no-referrer',
  });
  img.addEventListener('error', showFallback);
  frame.appendChild(img);

  if (overlayTitle || overlayMeta) {
    const overlay = el('div', { className: 'media-frame__overlay' }, [
      el('div', {}, [
        overlayMeta ? el('div', { className: 'meta-line', text: overlayMeta }) : null,
        overlayTitle ? el('div', { className: 'card-title', text: overlayTitle }) : null,
      ]),
    ]);
    frame.appendChild(overlay);
  }

  return frame;
}

/**
 * Fullscreen Photography Lightbox Modal
 */
let activeLightboxCleanup = null;

export function openLightbox(items, startIndex = 0) {
  if (!Array.isArray(items) || items.length === 0) return;
  if (activeLightboxCleanup) activeLightboxCleanup();

  let currentIndex = Math.max(0, Math.min(startIndex, items.length - 1));
  const previousFocus = document.activeElement;

  const backdrop = el('div', {
    className: 'modal-backdrop is-open',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': 'Photography Lightbox',
  });

  const closeBtn = el('button', {
    className: 'modal-close',
    type: 'button',
    'aria-label': 'Close lightbox',
    text: '✕',
  });

  const stage = el('div', { className: 'lightbox-stage' });
  const metaCategory = el('div', { className: 'meta-line' });
  const metaTitle = el('h2', { className: 'display-section' });
  const metaCaption = el('p', { className: 'lead-copy' });
  const metaDescription = el('p', { className: 'body-copy' });
  const counterEl = el('span', { className: 'meta-line tabular-nums' });

  const prevBtn = el('button', {
    className: 'btn btn--outline btn--xs',
    type: 'button',
    text: '← Previous',
  });
  const nextBtn = el('button', {
    className: 'btn btn--outline btn--xs',
    type: 'button',
    text: 'Next →',
  });

  const metaCol = el('div', { className: 'lightbox-meta' }, [
    metaCategory,
    metaTitle,
    metaCaption,
    metaDescription,
    el('div', { className: 'lightbox-controls' }, [prevBtn, nextBtn, counterEl]),
  ]);

  const shell = el('div', { className: 'lightbox-shell' }, [stage, metaCol]);
  backdrop.appendChild(closeBtn);
  backdrop.appendChild(shell);
  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  const renderSlide = () => {
    const item = items[currentIndex];
    clearNode(stage);

    const safeSrc = sanitizeUrl(item.media_url, { allowRelative: true, allowMediaData: true });
    if (safeSrc) {
      const img = el('img', {
        src: safeSrc,
        alt: item.title || 'Unstill Moments photograph',
        referrerPolicy: 'no-referrer',
      });
      img.addEventListener('error', () => {
        clearNode(stage);
        stage.appendChild(
          el('div', { className: 'media-fallback' }, [
            el('p', { className: 'card-title', text: item.title || 'Image unavailable' }),
          ]),
        );
      });
      stage.appendChild(img);
    } else {
      stage.appendChild(
        el('div', { className: 'media-fallback' }, [
          el('p', { className: 'card-title', text: item.title || 'Image unavailable' }),
        ]),
      );
    }

    clearNode(metaCategory);
    const parts = [item.category_name || 'Editorial', item.is_featured ? 'Featured' : null].filter(Boolean);
    parts.forEach((p, idx) => {
      if (idx > 0) metaCategory.appendChild(el('span', { className: 'meta-sep', text: '·' }));
      metaCategory.appendChild(el('span', { text: p }));
    });

    metaTitle.textContent = item.title || 'Untitled Frame';
    metaCaption.textContent = item.caption || '';
    metaDescription.textContent = item.description || '';
    counterEl.textContent = `${currentIndex + 1} / ${items.length}`;

    prevBtn.disabled = items.length <= 1;
    nextBtn.disabled = items.length <= 1;
  };

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    document.body.style.overflow = '';
    activeLightboxCleanup = null;
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
  };

  const step = (delta) => {
    currentIndex = (currentIndex + delta + items.length) % items.length;
    renderSlide();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  document.addEventListener('keydown', onKeyDown);

  renderSlide();
  closeBtn.focus();
  activeLightboxCleanup = close;
}

/**
 * On-demand Cinema Video Modal (Supports real MP4/WebM/Blob videos + procedural demo cinema reels)
 */
let activeCinemaCleanup = null;

export function openCinemaModal(film) {
  if (!film) return;
  if (activeCinemaCleanup) activeCinemaCleanup();

  const previousFocus = document.activeElement;
  const backdrop = el('div', {
    className: 'modal-backdrop is-open',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': `Film screening: ${film.title || 'Unstill Moments Film'}`,
  });

  const closeBtn = el('button', {
    className: 'modal-close',
    type: 'button',
    'aria-label': 'Close video player',
    text: '✕',
  });

  const playerBox = el('div', { className: 'cinema-player-box' });
  const playToggleBtn = el('button', {
    className: 'btn btn--outline btn--xs',
    type: 'button',
    text: 'Pause',
  });
  const scrubber = el('input', {
    className: 'cinema-scrubber',
    type: 'range',
    min: '0',
    max: '100',
    value: '0',
    'aria-label': 'Seek video timeline',
  });
  const timeDisplay = el('span', {
    className: 'meta-line tabular-nums',
    text: '00:00 / 00:00',
  });
  const fullscreenBtn = el('button', {
    className: 'btn btn--outline btn--xs',
    type: 'button',
    text: 'Fullscreen',
  });

  const controlsBar = el('div', { className: 'cinema-controls-bar' }, [
    playToggleBtn,
    scrubber,
    timeDisplay,
    fullscreenBtn,
  ]);

  const infoRow = el('div', {}, [
    el('div', { className: 'meta-line', text: `${film.category_name || 'Cinema'} · ${film.caption || 'Selected Film'}` }),
    el('h2', { className: 'display-card', text: film.title || 'Untitled Film' }),
    film.description ? el('p', { className: 'body-copy', text: film.description }) : null,
  ]);

  const shell = el('div', { className: 'cinema-shell' }, [playerBox, controlsBar, infoRow]);
  backdrop.appendChild(closeBtn);
  backdrop.appendChild(shell);
  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  const formatSecs = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  let cleanupMedia = () => {};
  const mediaUrl = sanitizeUrl(film.media_url, { allowRelative: true, allowMediaData: true });

  if (mediaUrl && !mediaUrl.startsWith('demo-reel://')) {
    // Real uploaded or hosted video stream (loaded on demand here)
    const video = el('video', {
      src: mediaUrl,
      poster: sanitizeUrl(film.thumbnail_url, { allowRelative: true, allowMediaData: true }) || undefined,
      playsInline: true,
      autoplay: true,
      preload: 'metadata',
    });
    playerBox.appendChild(video);

    const syncUI = () => {
      const dur = video.duration || 0;
      const cur = video.currentTime || 0;
      scrubber.value = dur ? String((cur / dur) * 100) : '0';
      timeDisplay.textContent = `${formatSecs(cur)} / ${formatSecs(dur)}`;
      playToggleBtn.textContent = video.paused ? 'Play' : 'Pause';
    };

    video.addEventListener('timeupdate', syncUI);
    video.addEventListener('loadedmetadata', syncUI);
    video.addEventListener('play', syncUI);
    video.addEventListener('pause', syncUI);
    video.addEventListener('ended', syncUI);

    playToggleBtn.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });

    scrubber.addEventListener('input', () => {
      if (video.duration) {
        video.currentTime = (Number(scrubber.value) / 100) * video.duration;
      }
    });

    cleanupMedia = () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  } else {
    // Curated procedural 24fps cinema reel playback for bundled sample films
    const canvas = el('canvas', { width: 1280, height: 720 });
    playerBox.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const stillImg = new Image();
    stillImg.referrerPolicy = 'no-referrer';
    const thumbSafe = sanitizeUrl(film.thumbnail_url, { allowRelative: true, allowMediaData: true });
    if (thumbSafe) stillImg.src = thumbSafe;

    const totalSeconds = 24;
    let currentTime = 0;
    let isPlaying = true;
    let lastTick = performance.now();
    let rafId = 0;

    const drawFrame = (now) => {
      const dt = (now - lastTick) / 1000;
      lastTick = now;

      if (isPlaying) {
        currentTime += dt;
        if (currentTime >= totalSeconds) currentTime = 0;
      }

      const progress = currentTime / totalSeconds;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, w, h);

      if (stillImg.complete && stillImg.naturalWidth > 0) {
        const zoom = 1.04 + Math.sin(progress * Math.PI) * 0.08;
        const panX = (progress - 0.5) * 44;
        const imgAspect = stillImg.naturalWidth / stillImg.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w * zoom;
        let drawH = drawW / imgAspect;
        if (drawH < h * zoom) {
          drawH = h * zoom;
          drawW = drawH * imgAspect;
        }
        const x = (w - drawW) / 2 - panX;
        const y = (h - drawH) / 2;
        ctx.save();
        ctx.globalAlpha = Math.min(1, currentTime * 1.4, (totalSeconds - currentTime) * 1.4 + 0.15);
        ctx.drawImage(stillImg, x, y, drawW, drawH);
        ctx.restore();
      }

      // Cinema letterbox bars & subtle vignette
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(5,5,7,0.58)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const barH = 54;
      ctx.fillStyle = '#040406';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);

      // Subtle opening title slate during first 4 seconds
      if (currentTime < 4.2) {
        const titleAlpha = currentTime < 0.8 ? currentTime / 0.8 : Math.max(0, 1 - (currentTime - 3.2));
        ctx.save();
        ctx.globalAlpha = titleAlpha;
        ctx.fillStyle = '#f5f2eb';
        ctx.font = '500 38px "Playfair Display", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(film.title || 'Unstill Moments', w / 2, h / 2);
        ctx.fillStyle = '#d4b483';
        ctx.font = '500 13px "DM Sans", sans-serif';
        ctx.fillText('AN UNSTILL MOMENTS FILM', w / 2, h / 2 + 34);
        ctx.restore();
      }

      scrubber.value = String((currentTime / totalSeconds) * 100);
      timeDisplay.textContent = `${formatSecs(currentTime)} / ${formatSecs(totalSeconds)}`;
      playToggleBtn.textContent = isPlaying ? 'Pause' : 'Play';

      rafId = window.requestAnimationFrame(drawFrame);
    };

    playToggleBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      playToggleBtn.textContent = isPlaying ? 'Pause' : 'Play';
    });

    scrubber.addEventListener('input', () => {
      currentTime = (Number(scrubber.value) / 100) * totalSeconds;
    });

    rafId = window.requestAnimationFrame(drawFrame);
    cleanupMedia = () => window.cancelAnimationFrame(rafId);
  }

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      playerBox.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    cleanupMedia();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    backdrop.remove();
    document.body.style.overflow = '';
    activeCinemaCleanup = null;
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') close();
  };

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onKeyDown);
  closeBtn.focus();
  activeCinemaCleanup = close;
}
