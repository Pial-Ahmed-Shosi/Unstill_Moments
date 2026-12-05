// =============================================================================
// UNSTILL MOMENTS — Admin Video & Film Management Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { requireAdminAuth } from './auth.js';
import { openCinemaModal, optimizeImageForUpload } from '../utils/media.js';
import {
  el,
  clearNode,
  sanitizeUrl,
  validateVideoFile,
  validateImageFile,
  showToast,
} from '../utils/validation.js';

async function initAdminVideos() {
  const session = await requireAdminAuth('videos', 'Films & Video');
  if (!session) return;

  const form = document.getElementById('video-upload-form');
  const videoInput = document.getElementById('video-file-input');
  const videoExternalUrlInput = document.getElementById('video-external-url');
  const thumbInput = document.getElementById('video-thumb-input');
  const titleInput = document.getElementById('video-title');
  const captionInput = document.getElementById('video-caption');
  const descInput = document.getElementById('video-description');
  const categorySelect = document.getElementById('video-category');
  const orderInput = document.getElementById('video-order');
  const featuredCheck = document.getElementById('video-featured');
  const publishedCheck = document.getElementById('video-published');
  const progressWrap = document.getElementById('video-progress-wrap');
  const progressBar = document.getElementById('video-progress-bar');
  const submitBtn = document.getElementById('video-submit-btn');
  const tableBody = document.getElementById('admin-videos-body');

  const editBackdrop = document.getElementById('video-edit-modal');
  const editForm = document.getElementById('video-edit-form');
  const editIdInput = document.getElementById('edit-video-id');
  const editThumbPreview = document.getElementById('edit-video-thumb-preview');
  const editCurrentSource = document.getElementById('edit-video-current-source');
  const editVideoFileInput = document.getElementById('edit-video-file');
  const editVideoExternalUrlInput = document.getElementById('edit-video-external-url');
  const editThumbFileInput = document.getElementById('edit-video-thumb-file');
  const editTitleInput = document.getElementById('edit-video-title');
  const editCaptionInput = document.getElementById('edit-video-caption');
  const editDescInput = document.getElementById('edit-video-description');
  const editCategorySelect = document.getElementById('edit-video-category');
  const editOrderInput = document.getElementById('edit-video-order');
  const editFeaturedCheck = document.getElementById('edit-video-featured');
  const editPublishedCheck = document.getElementById('edit-video-published');
  const editProgressWrap = document.getElementById('edit-video-progress-wrap');
  const editProgressBar = document.getElementById('edit-video-progress-bar');
  const editSubmitBtn = document.getElementById('edit-video-submit-btn');
  const editCloseBtn = document.getElementById('edit-video-close');

  let categories = [];
  let videos = [];
  let editingFilm = null;
  let editThumbObjectUrl = '';

  const populateCategories = () => {
    [categorySelect, editCategorySelect].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      clearNode(sel);
      categories.forEach((cat) => sel.appendChild(el('option', { value: cat.id, text: cat.name })));
      if (prev && categories.some((c) => c.id === prev)) sel.value = prev;
    });
  };

  const revokeThumbPreview = () => {
    if (editThumbObjectUrl) {
      URL.revokeObjectURL(editThumbObjectUrl);
      editThumbObjectUrl = '';
    }
  };

  const openEditModal = (film) => {
    if (!editBackdrop) return;
    revokeThumbPreview();
    editingFilm = film;
    editIdInput.value = film.id;
    if (editVideoFileInput) editVideoFileInput.value = '';
    if (editVideoExternalUrlInput) {
      editVideoExternalUrlInput.value = !film.storage_path && film.media_url && !film.media_url.startsWith('demo-reel://')
        ? film.media_url
        : '';
    }
    if (editThumbFileInput) editThumbFileInput.value = '';
    if (editThumbPreview) {
      const safeThumb = sanitizeUrl(film.thumbnail_url, {
        allowRelative: true,
        allowMediaData: true,
      });
      editThumbPreview.src = safeThumb || '';
      editThumbPreview.alt = film.title || 'Current film thumbnail';
    }
    if (editCurrentSource) {
      editCurrentSource.textContent = film.storage_path || film.media_url || 'Uploaded film';
    }
    editTitleInput.value = film.title || '';
    editCaptionInput.value = film.caption || '';
    editDescInput.value = film.description || '';
    editCategorySelect.value = film.category_id || (categories[0]?.id || '');
    editOrderInput.value = String(film.display_order ?? 0);
    editFeaturedCheck.checked = Boolean(film.is_featured);
    editPublishedCheck.checked = Boolean(film.is_published);
    editBackdrop.classList.add('is-open');
    editTitleInput.focus();
  };

  const closeEditModal = () => {
    revokeThumbPreview();
    editingFilm = null;
    if (editVideoFileInput) editVideoFileInput.value = '';
    if (editThumbFileInput) editThumbFileInput.value = '';
    if (editBackdrop) editBackdrop.classList.remove('is-open');
  };

  if (editVideoFileInput) {
    editVideoFileInput.addEventListener('change', () => {
      const file = editVideoFileInput.files?.[0];
      if (!file) return;
      const err = validateVideoFile(file);
      if (err) {
        showToast(err, 'error');
        editVideoFileInput.value = '';
        return;
      }
      if (editCurrentSource) {
        editCurrentSource.textContent = `Selected replacement: ${file.name}`;
      }
    });
  }

  if (editThumbFileInput) {
    editThumbFileInput.addEventListener('change', () => {
      const file = editThumbFileInput.files?.[0];
      if (!file) return;
      const err = validateImageFile(file);
      if (err) {
        showToast(err, 'error');
        editThumbFileInput.value = '';
        return;
      }
      revokeThumbPreview();
      editThumbObjectUrl = URL.createObjectURL(file);
      if (editThumbPreview) editThumbPreview.src = editThumbObjectUrl;
    });
  }

  if (editCloseBtn) editCloseBtn.addEventListener('click', closeEditModal);
  if (editBackdrop) {
    editBackdrop.addEventListener('click', (e) => {
      if (e.target === editBackdrop) closeEditModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editBackdrop?.classList.contains('is-open')) {
      closeEditModal();
    }
  });

  const renderTable = () => {
    if (!tableBody) return;
    clearNode(tableBody);

    if (!videos.length) {
      tableBody.appendChild(
        el('tr', {}, [el('td', { colSpan: 7, text: 'No films uploaded yet.' })]),
      );
      return;
    }

    videos.forEach((film) => {
      const thumbSrc = sanitizeUrl(film.thumbnail_url, {
        allowRelative: true,
        allowMediaData: true,
      });

      const pubBtn = el('button', {
        type: 'button',
        className: 'btn btn--ghost btn--xs',
        text: film.is_published ? 'Published' : 'Draft',
        onClick: async () => {
          try {
            await studioApi.updatePortfolioItem(film.id, { is_published: !film.is_published });
            await refreshAll();
          } catch (err) {
            showToast(err.message || 'Update failed.', 'error');
          }
        },
      });

      const featBtn = el('button', {
        type: 'button',
        className: 'btn btn--ghost btn--xs',
        text: film.is_featured ? 'Featured' : 'Standard',
        onClick: async () => {
          try {
            await studioApi.updatePortfolioItem(film.id, { is_featured: !film.is_featured });
            await refreshAll();
          } catch (err) {
            showToast(err.message || 'Update failed.', 'error');
          }
        },
      });

      const previewBtn = el('button', {
        type: 'button',
        className: 'btn btn--ghost btn--xs',
        text: 'Play',
        onClick: () => openCinemaModal(film),
      });

      const editBtn = el('button', {
        type: 'button',
        className: 'btn btn--outline btn--xs',
        text: 'Edit',
        onClick: () => openEditModal(film),
      });

      let armed = false;
      const delBtn = el('button', {
        type: 'button',
        className: 'btn btn--danger btn--xs',
        text: 'Delete',
      });
      delBtn.addEventListener('click', async () => {
        if (!armed) {
          armed = true;
          delBtn.textContent = 'Confirm?';
          window.setTimeout(() => {
            armed = false;
            delBtn.textContent = 'Delete';
          }, 3000);
          return;
        }
        try {
          await studioApi.deletePortfolioItem(film);
          showToast(`Deleted "${film.title}".`, 'success');
          await refreshAll();
        } catch (err) {
          showToast(err.message || 'Delete failed.', 'error');
        }
      });

      tableBody.appendChild(
        el('tr', {}, [
          el('td', {}, [
            thumbSrc
              ? el('img', {
                  className: 'thumb-mini',
                  src: thumbSrc,
                  alt: film.title,
                  referrerPolicy: 'no-referrer',
                })
              : el('span', { className: 'meta-line', text: 'Film' }),
          ]),
          el('td', {}, [
            el('div', { text: film.title }),
            film.caption ? el('div', { className: 'meta-line', text: film.caption }) : null,
          ]),
          el('td', { text: film.category_name || 'Cinema' }),
          el('td', { className: 'col-num', text: String(film.display_order ?? 0) }),
          el('td', {}, [featBtn]),
          el('td', {}, [pubBtn]),
          el('td', {}, [
            el('div', { className: 'admin-actions-cell' }, [previewBtn, editBtn, delBtn]),
          ]),
        ]),
      );
    });
  };

  async function refreshAll() {
    [categories, videos] = await Promise.all([
      studioApi.getCategories(),
      studioApi.getPortfolioItems({ mediaType: 'video', publishedOnly: false }),
    ]);
    populateCategories();
    renderTable();
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const videoFile = videoInput?.files?.[0];
      const externalUrlRaw = String(videoExternalUrlInput?.value || '').trim();
      const externalUrl = externalUrlRaw ? sanitizeUrl(externalUrlRaw, { allowRelative: false }) : '';
      const thumbFile = thumbInput?.files?.[0];

      if (!videoFile && !externalUrl) {
        showToast(
          externalUrlRaw
            ? 'Please enter a valid https:// video URL or select a video file.'
            : 'Please select a video file (max 50 MB) or provide an external video URL.',
          'error',
        );
        return;
      }

      if (videoFile) {
        const videoErr = validateVideoFile(videoFile);
        if (videoErr) {
          showToast(videoErr, 'error');
          return;
        }
      }

      if (thumbFile) {
        const thumbErr = validateImageFile(thumbFile);
        if (thumbErr) {
          showToast(`Thumbnail: ${thumbErr}`, 'error');
          return;
        }
      }

      const title = String(titleInput?.value || '').trim();
      if (!title) {
        showToast('Please enter a film title.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = videoFile ? 'Uploading Film...' : 'Saving Film...';
      if (progressWrap) progressWrap.hidden = false;

      let uploadedVideo = null;
      let uploadedThumb = null;

      try {
        if (videoFile) {
          uploadedVideo = await studioApi.uploadMediaFile(videoFile, 'portfolio-videos', (pct) => {
            if (progressBar) progressBar.style.width = `${Math.round(pct * 0.7)}%`;
          });
        }

        if (thumbFile) {
          const { thumbFile: optimizedThumb } = await optimizeImageForUpload(thumbFile, {
            maxDimension: 1280,
            thumbDimension: 960,
          });
          uploadedThumb = await studioApi.uploadMediaFile(optimizedThumb, 'portfolio-images', (pct) => {
            if (progressBar) progressBar.style.width = `${70 + Math.round(pct * 0.3)}%`;
          });
        }

        await studioApi.createPortfolioItem({
          title,
          caption: String(captionInput?.value || '').trim(),
          description: String(descInput?.value || '').trim(),
          media_type: 'video',
          media_url: uploadedVideo ? uploadedVideo.publicUrl : externalUrl,
          thumbnail_url: uploadedThumb ? uploadedThumb.publicUrl : '',
          storage_path: uploadedVideo ? uploadedVideo.storagePath : '',
          thumbnail_path: uploadedThumb ? uploadedThumb.storagePath : '',
          category_id: categorySelect?.value || null,
          is_featured: Boolean(featuredCheck?.checked),
          is_published: Boolean(publishedCheck?.checked),
          display_order: Number(orderInput?.value || 0),
        });

        form.reset();
        if (publishedCheck) publishedCheck.checked = true;
        showToast('Film saved successfully.', 'success');
        await refreshAll();
      } catch (err) {
        if (uploadedVideo?.storagePath) {
          await studioApi.removeStorageFile('portfolio-videos', uploadedVideo.storagePath);
        }
        if (uploadedThumb?.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', uploadedThumb.storagePath);
        }
        showToast(err.message || 'Film upload failed.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Upload Film';
        if (progressWrap) progressWrap.hidden = true;
        if (progressBar) progressBar.style.width = '0%';
      }
    });
  }

  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newVideoFile = editVideoFileInput?.files?.[0];
      const extUrlRaw = String(editVideoExternalUrlInput?.value || '').trim();
      const extUrl = extUrlRaw ? sanitizeUrl(extUrlRaw, { allowRelative: false }) : '';
      const newThumbFile = editThumbFileInput?.files?.[0];

      if (extUrlRaw && !extUrl) {
        showToast('Please enter a valid https:// external video URL.', 'error');
        return;
      }

      if (newVideoFile) {
        const videoErr = validateVideoFile(newVideoFile);
        if (videoErr) {
          showToast(videoErr, 'error');
          return;
        }
      }
      if (newThumbFile) {
        const thumbErr = validateImageFile(newThumbFile);
        if (thumbErr) {
          showToast(`Cover still: ${thumbErr}`, 'error');
          return;
        }
      }

      if (editSubmitBtn) {
        editSubmitBtn.disabled = true;
        editSubmitBtn.textContent = newVideoFile || newThumbFile ? 'Replacing Media...' : 'Saving...';
      }
      if ((newVideoFile || newThumbFile) && editProgressWrap) editProgressWrap.hidden = false;

      let uploadedVideo = null;
      let uploadedThumb = null;
      const oldVideoPath = editingFilm?.storage_path || '';
      const oldThumbPath = editingFilm?.thumbnail_path || '';

      try {
        const updates = {
          title: editTitleInput.value.trim(),
          caption: editCaptionInput.value.trim(),
          description: editDescInput.value.trim(),
          category_id: editCategorySelect.value || null,
          display_order: Number(editOrderInput.value) || 0,
          is_featured: editFeaturedCheck.checked,
          is_published: editPublishedCheck.checked,
        };

        if (newVideoFile) {
          uploadedVideo = await studioApi.uploadMediaFile(newVideoFile, 'portfolio-videos', (pct) => {
            const scaled = newThumbFile ? Math.round(pct * 0.7) : pct;
            if (editProgressBar) editProgressBar.style.width = `${scaled}%`;
          });
          updates.media_url = uploadedVideo.publicUrl;
          updates.storage_path = uploadedVideo.storagePath;
        } else if (extUrl && extUrl !== editingFilm?.media_url) {
          updates.media_url = extUrl;
          updates.storage_path = '';
        }

        if (newThumbFile) {
          const { thumbFile: optimizedThumb } = await optimizeImageForUpload(newThumbFile, {
            maxDimension: 1280,
            thumbDimension: 960,
          });
          uploadedThumb = await studioApi.uploadMediaFile(optimizedThumb, 'portfolio-images', (pct) => {
            const scaled = newVideoFile ? 70 + Math.round(pct * 0.3) : pct;
            if (editProgressBar) editProgressBar.style.width = `${scaled}%`;
          });
          updates.thumbnail_url = uploadedThumb.publicUrl;
          updates.thumbnail_path = uploadedThumb.storagePath;
        }

        await studioApi.updatePortfolioItem(editIdInput.value, updates);

        if ((uploadedVideo || (extUrl && extUrl !== editingFilm?.media_url)) && oldVideoPath && oldVideoPath !== uploadedVideo?.storagePath) {
          await studioApi.removeStorageFile('portfolio-videos', oldVideoPath);
        }
        if (uploadedThumb && oldThumbPath && oldThumbPath !== uploadedThumb.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', oldThumbPath);
        }

        closeEditModal();
        showToast(
          newVideoFile || newThumbFile ? 'Film media replaced and updated.' : 'Film updated.',
          'success',
        );
        await refreshAll();
      } catch (err) {
        if (uploadedVideo?.storagePath) {
          await studioApi.removeStorageFile('portfolio-videos', uploadedVideo.storagePath);
        }
        if (uploadedThumb?.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', uploadedThumb.storagePath);
        }
        showToast(err.message || 'Update failed.', 'error');
      } finally {
        if (editSubmitBtn) {
          editSubmitBtn.disabled = false;
          editSubmitBtn.textContent = 'Save Changes';
        }
        if (editProgressWrap) editProgressWrap.hidden = true;
        if (editProgressBar) editProgressBar.style.width = '0%';
      }
    });
  }

  try {
    await refreshAll();
  } catch (err) {
    showToast(
      isSchemaMissingError(err)
        ? 'Database setup pending: run database/schema.sql in your Supabase SQL Editor.'
        : err.message || 'Unable to load films.',
      'error',
    );
  }
}

document.addEventListener('DOMContentLoaded', initAdminVideos);
