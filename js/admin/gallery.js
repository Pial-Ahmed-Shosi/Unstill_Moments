// =============================================================================
// UNSTILL MOMENTS — Admin Photo Gallery & Category Management Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { requireAdminAuth } from './auth.js';
import { optimizeImageForUpload } from '../utils/media.js';
import {
  el,
  clearNode,
  sanitizeUrl,
  validateImageFile,
  showToast,
} from '../utils/validation.js';

async function initAdminGallery() {
  const session = await requireAdminAuth('gallery', 'Photo Gallery');
  if (!session) return;

  const uploadForm = document.getElementById('photo-upload-form');
  const fileInput = document.getElementById('photo-files-input');
  const dropzone = document.getElementById('photo-dropzone');
  const dropzoneLabel = document.getElementById('photo-dropzone-label');
  const titleInput = document.getElementById('photo-title');
  const captionInput = document.getElementById('photo-caption');
  const descInput = document.getElementById('photo-description');
  const categorySelect = document.getElementById('photo-category');
  const orderInput = document.getElementById('photo-order');
  const featuredCheck = document.getElementById('photo-featured');
  const publishedCheck = document.getElementById('photo-published');
  const uploadProgressWrap = document.getElementById('photo-progress-wrap');
  const uploadProgressBar = document.getElementById('photo-progress-bar');
  const uploadSubmitBtn = document.getElementById('photo-submit-btn');

  const tableBody = document.getElementById('admin-photos-body');
  const categoryListHost = document.getElementById('admin-categories-list');
  const categoryForm = document.getElementById('category-add-form');
  const categoryNameInput = document.getElementById('category-new-name');

  const editBackdrop = document.getElementById('photo-edit-modal');
  const editForm = document.getElementById('photo-edit-form');
  const editIdInput = document.getElementById('edit-photo-id');
  const editPreviewImg = document.getElementById('edit-photo-preview');
  const editFileInput = document.getElementById('edit-photo-file');
  const editTitleInput = document.getElementById('edit-photo-title');
  const editCaptionInput = document.getElementById('edit-photo-caption');
  const editDescInput = document.getElementById('edit-photo-description');
  const editCategorySelect = document.getElementById('edit-photo-category');
  const editOrderInput = document.getElementById('edit-photo-order');
  const editFeaturedCheck = document.getElementById('edit-photo-featured');
  const editPublishedCheck = document.getElementById('edit-photo-published');
  const editProgressWrap = document.getElementById('edit-photo-progress-wrap');
  const editProgressBar = document.getElementById('edit-photo-progress-bar');
  const editSubmitBtn = document.getElementById('edit-photo-submit-btn');
  const editCloseBtn = document.getElementById('edit-photo-close');

  let categories = [];
  let photos = [];
  let pendingFiles = [];
  let editingItem = null;
  let editPreviewObjectUrl = '';

  const populateCategorySelects = () => {
    [categorySelect, editCategorySelect].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      clearNode(sel);
      categories.forEach((cat) => {
        sel.appendChild(el('option', { value: cat.id, text: cat.name }));
      });
      if (prev && categories.some((c) => c.id === prev)) {
        sel.value = prev;
      }
    });
  };

  const renderCategories = () => {
    if (!categoryListHost) return;
    clearNode(categoryListHost);
    if (!categories.length) {
      categoryListHost.appendChild(el('p', { className: 'meta-line', text: 'No categories yet.' }));
      return;
    }

    categories.forEach((cat) => {
      let armedDelete = false;
      const delBtn = el('button', {
        type: 'button',
        className: 'btn btn--danger btn--xs',
        text: 'Remove',
      });
      delBtn.addEventListener('click', async () => {
        if (!armedDelete) {
          armedDelete = true;
          delBtn.textContent = 'Confirm?';
          window.setTimeout(() => {
            armedDelete = false;
            delBtn.textContent = 'Remove';
          }, 3000);
          return;
        }
        try {
          await studioApi.deleteCategory(cat.id);
          showToast(`Removed category "${cat.name}".`, 'success');
          await refreshAll();
        } catch (err) {
          showToast(err.message || 'Could not remove category.', 'error');
        }
      });

      categoryListHost.appendChild(
        el('div', {
          className: 'admin-topbar',
          style: 'height:auto; padding:10px 0; border-bottom:1px solid var(--border-subtle);',
        }, [
          el('span', { text: `${cat.name} (${cat.slug})` }),
          delBtn,
        ]),
      );
    });
  };

  const revokeEditPreview = () => {
    if (editPreviewObjectUrl) {
      URL.revokeObjectURL(editPreviewObjectUrl);
      editPreviewObjectUrl = '';
    }
  };

  const openEditModal = (item) => {
    if (!editBackdrop) return;
    revokeEditPreview();
    editingItem = item;
    editIdInput.value = item.id;
    if (editFileInput) editFileInput.value = '';
    if (editPreviewImg) {
      const safePreview = sanitizeUrl(item.thumbnail_url || item.media_url, {
        allowRelative: true,
        allowMediaData: true,
      });
      editPreviewImg.src = safePreview || '';
      editPreviewImg.alt = item.title || 'Current photograph';
    }
    editTitleInput.value = item.title || '';
    editCaptionInput.value = item.caption || '';
    editDescInput.value = item.description || '';
    editCategorySelect.value = item.category_id || (categories[0]?.id || '');
    editOrderInput.value = String(item.display_order ?? 0);
    editFeaturedCheck.checked = Boolean(item.is_featured);
    editPublishedCheck.checked = Boolean(item.is_published);
    editBackdrop.classList.add('is-open');
    editTitleInput.focus();
  };

  const closeEditModal = () => {
    revokeEditPreview();
    editingItem = null;
    if (editFileInput) editFileInput.value = '';
    if (editBackdrop) editBackdrop.classList.remove('is-open');
  };

  if (editFileInput) {
    editFileInput.addEventListener('change', () => {
      const file = editFileInput.files?.[0];
      if (!file) return;
      const err = validateImageFile(file);
      if (err) {
        showToast(err, 'error');
        editFileInput.value = '';
        return;
      }
      revokeEditPreview();
      editPreviewObjectUrl = URL.createObjectURL(file);
      if (editPreviewImg) editPreviewImg.src = editPreviewObjectUrl;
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

  const renderPhotosTable = () => {
    if (!tableBody) return;
    clearNode(tableBody);

    if (!photos.length) {
      tableBody.appendChild(
        el('tr', {}, [
          el('td', { colSpan: 7, text: 'No photographs uploaded yet. Use the form above to upload.' }),
        ]),
      );
      return;
    }

    photos.forEach((item) => {
      const thumbSrc = sanitizeUrl(item.thumbnail_url || item.media_url, {
        allowRelative: true,
        allowMediaData: true,
      });

      const pubBtn = el('button', {
        type: 'button',
        className: 'btn btn--ghost btn--xs',
        text: item.is_published ? 'Published' : 'Draft',
        onClick: async () => {
          try {
            await studioApi.updatePortfolioItem(item.id, { is_published: !item.is_published });
            showToast(item.is_published ? 'Moved to drafts.' : 'Published to portfolio.', 'success');
            await refreshAll();
          } catch (err) {
            showToast(err.message || 'Update failed.', 'error');
          }
        },
      });

      const featBtn = el('button', {
        type: 'button',
        className: 'btn btn--ghost btn--xs',
        text: item.is_featured ? 'Featured' : 'Standard',
        onClick: async () => {
          try {
            await studioApi.updatePortfolioItem(item.id, { is_featured: !item.is_featured });
            await refreshAll();
          } catch (err) {
            showToast(err.message || 'Update failed.', 'error');
          }
        },
      });

      const editBtn = el('button', {
        type: 'button',
        className: 'btn btn--outline btn--xs',
        text: 'Edit',
        onClick: () => openEditModal(item),
      });

      let armedDelete = false;
      const deleteBtn = el('button', {
        type: 'button',
        className: 'btn btn--danger btn--xs',
        text: 'Delete',
      });
      deleteBtn.addEventListener('click', async () => {
        if (!armedDelete) {
          armedDelete = true;
          deleteBtn.textContent = 'Confirm?';
          window.setTimeout(() => {
            armedDelete = false;
            deleteBtn.textContent = 'Delete';
          }, 3000);
          return;
        }
        try {
          await studioApi.deletePortfolioItem(item);
          showToast(`Deleted "${item.title}".`, 'success');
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
                  alt: item.title,
                  referrerPolicy: 'no-referrer',
                })
              : el('span', { className: 'meta-line', text: 'No thumb' }),
          ]),
          el('td', {}, [
            el('div', { text: item.title }),
            item.caption ? el('div', { className: 'meta-line', text: item.caption }) : null,
          ]),
          el('td', { text: item.category_name || 'Editorial' }),
          el('td', { className: 'col-num', text: String(item.display_order ?? 0) }),
          el('td', {}, [featBtn]),
          el('td', {}, [pubBtn]),
          el('td', {}, [
            el('div', { className: 'admin-actions-cell' }, [editBtn, deleteBtn]),
          ]),
        ]),
      );
    });
  };

  async function refreshAll() {
    [categories, photos] = await Promise.all([
      studioApi.getCategories(),
      studioApi.getPortfolioItems({ mediaType: 'image', publishedOnly: false }),
    ]);
    populateCategorySelects();
    renderCategories();
    renderPhotosTable();
  }

  // Dropzone & File Selection
  const setSelectedFiles = (fileList) => {
    const valid = [];
    for (const file of Array.from(fileList || [])) {
      const err = validateImageFile(file);
      if (err) {
        showToast(`${file.name}: ${err}`, 'error');
      } else {
        valid.push(file);
      }
    }
    pendingFiles = valid;
    if (dropzoneLabel) {
      dropzoneLabel.textContent = valid.length
        ? `${valid.length} ${valid.length === 1 ? 'image' : 'images'} selected (${valid.map((f) => f.name).join(', ')})`
        : 'Click or drag & drop JPG, PNG, WebP, or AVIF images (max 15 MB each)';
    }
  };

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      setSelectedFiles(e.dataTransfer?.files);
    });
    fileInput.addEventListener('change', () => setSelectedFiles(fileInput.files));
  }

  if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pendingFiles.length) {
        showToast('Please select at least one photograph to upload.', 'error');
        return;
      }

      uploadSubmitBtn.disabled = true;
      uploadSubmitBtn.textContent = 'Uploading...';
      if (uploadProgressWrap) uploadProgressWrap.hidden = false;

      const baseTitle = String(titleInput?.value || '').trim();
      const baseOrder = Number(orderInput?.value || 0);
      let uploadedCount = 0;

      try {
        for (let i = 0; i < pendingFiles.length; i += 1) {
          const file = pendingFiles[i];
          const stem = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
          const itemTitle =
            baseTitle && pendingFiles.length === 1
              ? baseTitle
              : baseTitle
                ? `${baseTitle} (${i + 1})`
                : stem;

          let uploadedMain = null;
          let uploadedThumb = null;
          try {
            const { mainFile, thumbFile } = await optimizeImageForUpload(file);

            uploadedMain = await studioApi.uploadMediaFile(mainFile, 'portfolio-images', (pct) => {
              const overall = Math.round(((i + pct / 120) / pendingFiles.length) * 100);
              if (uploadProgressBar) uploadProgressBar.style.width = `${overall}%`;
            });

            uploadedThumb = await studioApi.uploadMediaFile(thumbFile, 'portfolio-images', (pct) => {
              const overall = Math.round(((i + 0.8 + pct / 500) / pendingFiles.length) * 100);
              if (uploadProgressBar) uploadProgressBar.style.width = `${Math.min(100, overall)}%`;
            });

            await studioApi.createPortfolioItem({
              title: itemTitle,
              caption: String(captionInput?.value || '').trim(),
              description: String(descInput?.value || '').trim(),
              media_type: 'image',
              media_url: uploadedMain.publicUrl,
              thumbnail_url: uploadedThumb.publicUrl,
              storage_path: uploadedMain.storagePath,
              thumbnail_path: uploadedThumb.storagePath,
              category_id: categorySelect?.value || null,
              is_featured: Boolean(featuredCheck?.checked),
              is_published: Boolean(publishedCheck?.checked),
              display_order: baseOrder + i,
            });
            uploadedCount += 1;
          } catch (innerErr) {
            if (uploadedMain?.storagePath) {
              await studioApi.removeStorageFile('portfolio-images', uploadedMain.storagePath);
            }
            if (uploadedThumb?.storagePath) {
              await studioApi.removeStorageFile('portfolio-images', uploadedThumb.storagePath);
            }
            throw innerErr;
          }
        }

        uploadForm.reset();
        pendingFiles = [];
        if (dropzoneLabel) {
          dropzoneLabel.textContent =
            'Click or drag & drop JPG, PNG, WebP, or AVIF images (max 15 MB each)';
        }
        if (publishedCheck) publishedCheck.checked = true;
        showToast(`Uploaded ${uploadedCount} ${uploadedCount === 1 ? 'photograph' : 'photographs'}.`, 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message || 'Upload failed.', 'error');
      } finally {
        uploadSubmitBtn.disabled = false;
        uploadSubmitBtn.textContent = 'Upload Photographs';
        if (uploadProgressWrap) uploadProgressWrap.hidden = true;
        if (uploadProgressBar) uploadProgressBar.style.width = '0%';
      }
    });
  }

  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const replacementFile = editFileInput?.files?.[0];
      if (replacementFile) {
        const fileErr = validateImageFile(replacementFile);
        if (fileErr) {
          showToast(fileErr, 'error');
          return;
        }
      }

      if (editSubmitBtn) {
        editSubmitBtn.disabled = true;
        editSubmitBtn.textContent = replacementFile ? 'Replacing Photo...' : 'Saving...';
      }
      if (replacementFile && editProgressWrap) editProgressWrap.hidden = false;

      let uploadedReplacement = null;
      let uploadedThumb = null;
      const oldStoragePath = editingItem?.storage_path || '';
      const oldThumbPath = editingItem?.thumbnail_path || '';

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

        if (replacementFile) {
          const { mainFile, thumbFile } = await optimizeImageForUpload(replacementFile);
          uploadedReplacement = await studioApi.uploadMediaFile(
            mainFile,
            'portfolio-images',
            (pct) => {
              if (editProgressBar) editProgressBar.style.width = `${Math.round(pct * 0.7)}%`;
            },
          );
          uploadedThumb = await studioApi.uploadMediaFile(
            thumbFile,
            'portfolio-images',
            (pct) => {
              if (editProgressBar) editProgressBar.style.width = `${70 + Math.round(pct * 0.3)}%`;
            },
          );
          updates.media_url = uploadedReplacement.publicUrl;
          updates.thumbnail_url = uploadedThumb.publicUrl;
          updates.storage_path = uploadedReplacement.storagePath;
          updates.thumbnail_path = uploadedThumb.storagePath;
        }

        await studioApi.updatePortfolioItem(editIdInput.value, updates);

        if (uploadedReplacement && oldStoragePath && oldStoragePath !== uploadedReplacement.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', oldStoragePath);
        }
        if (uploadedThumb && oldThumbPath && oldThumbPath !== uploadedThumb.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', oldThumbPath);
        }

        closeEditModal();
        showToast(replacementFile ? 'Photograph optimized, replaced, and updated.' : 'Photograph updated.', 'success');
        await refreshAll();
      } catch (err) {
        if (uploadedReplacement?.storagePath) {
          await studioApi.removeStorageFile('portfolio-images', uploadedReplacement.storagePath);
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

  if (categoryForm) {
    categoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = String(categoryNameInput?.value || '').trim();
      if (!name) return;
      try {
        await studioApi.createCategory(name);
        categoryNameInput.value = '';
        showToast(`Category "${name}" added.`, 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message || 'Could not add category.', 'error');
      }
    });
  }

  try {
    await refreshAll();
  } catch (err) {
    showToast(
      isSchemaMissingError(err)
        ? 'Database setup pending: run database/schema.sql in your Supabase SQL Editor.'
        : err.message || 'Unable to load gallery items.',
      'error',
    );
  }
}

document.addEventListener('DOMContentLoaded', initAdminGallery);
