// =============================================================================
// UNSTILL MOMENTS — Admin Dashboard Overview Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { requireAdminAuth } from './auth.js';
import { el, clearNode, formatDateShort, sanitizeUrl, showToast } from '../utils/validation.js';

async function initDashboard() {
  const session = await requireAdminAuth('dashboard', 'Overview');
  if (!session) return;

  const kpiPhotos = document.getElementById('kpi-photos');
  const kpiVideos = document.getElementById('kpi-videos');
  const kpiPublished = document.getElementById('kpi-published');
  const kpiDrafts = document.getElementById('kpi-drafts');
  const kpiInquiries = document.getElementById('kpi-inquiries');
  const recentUploadsBody = document.getElementById('recent-uploads-body');
  const recentInquiriesBody = document.getElementById('recent-inquiries-body');

  try {
    const [items, inquiries] = await Promise.all([
      studioApi.getPortfolioItems({ publishedOnly: false }),
      studioApi.getInquiries(),
    ]);

    const photos = items.filter((i) => i.media_type === 'image');
    const videos = items.filter((i) => i.media_type === 'video');
    const published = items.filter((i) => i.is_published);
    const drafts = items.filter((i) => !i.is_published);
    const newInquiries = inquiries.filter((inq) => inq.status === 'New');

    if (kpiPhotos) kpiPhotos.textContent = String(photos.length);
    if (kpiVideos) kpiVideos.textContent = String(videos.length);
    if (kpiPublished) kpiPublished.textContent = String(published.length);
    if (kpiDrafts) kpiDrafts.textContent = String(drafts.length);
    if (kpiInquiries) kpiInquiries.textContent = String(newInquiries.length);

    if (recentUploadsBody) {
      clearNode(recentUploadsBody);
      const recent = [...items]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 5);

      if (!recent.length) {
        recentUploadsBody.appendChild(
          el('tr', {}, [
            el('td', { colSpan: 4, text: 'No uploads yet. Add your first photograph or film.' }),
          ]),
        );
      } else {
        recent.forEach((item) => {
          const thumbSrc = sanitizeUrl(item.thumbnail_url || item.media_url, {
            allowRelative: true,
            allowMediaData: true,
          });
          recentUploadsBody.appendChild(
            el('tr', {}, [
              el('td', {}, [
                thumbSrc
                  ? el('img', {
                      className: 'thumb-mini',
                      src: thumbSrc,
                      alt: item.title,
                      referrerPolicy: 'no-referrer',
                    })
                  : el('span', { className: 'meta-line', text: 'Media' }),
              ]),
              el('td', {}, [
                el('div', { text: item.title }),
                el('div', {
                  className: 'meta-line',
                  text: `${item.media_type === 'video' ? 'Film' : 'Photo'} · ${item.category_name || 'Editorial'}`,
                }),
              ]),
              el('td', {}, [
                el('span', {
                  className: `status-label ${item.is_published ? 'status-label--confirmed' : 'status-label--completed'}`,
                  text: item.is_published ? 'Published' : 'Draft',
                }),
              ]),
              el('td', { className: 'col-num', text: formatDateShort(item.created_at) }),
            ]),
          );
        });
      }
    }

    if (recentInquiriesBody) {
      clearNode(recentInquiriesBody);
      const recentInq = inquiries.slice(0, 5);
      if (!recentInq.length) {
        recentInquiriesBody.appendChild(
          el('tr', {}, [el('td', { colSpan: 4, text: 'No client inquiries yet.' })]),
        );
      } else {
        recentInq.forEach((inq) => {
          const slug = String(inq.status || 'New').toLowerCase().replace(/\s+/g, '');
          const statusClass =
            slug === 'new'
              ? 'status-label--new'
              : slug === 'contacted'
                ? 'status-label--contacted'
                : slug === 'indiscussion'
                  ? 'status-label--discussion'
                  : slug === 'confirmed'
                    ? 'status-label--confirmed'
                    : slug === 'cancelled'
                      ? 'status-label--cancelled'
                      : 'status-label--completed';

          recentInquiriesBody.appendChild(
            el('tr', {}, [
              el('td', {}, [
                el('div', { text: inq.client_name }),
                el('div', { className: 'meta-line', text: inq.service_type }),
              ]),
              el('td', { text: inq.event_date ? formatDateShort(inq.event_date) : 'Flexible' }),
              el('td', {}, [
                el('span', { className: `status-label ${statusClass}`, text: inq.status }),
              ]),
              el('td', { className: 'col-num', text: inq.location || '—' }),
            ]),
          );
        });
      }
    }
  } catch (err) {
    const schemaMissing = isSchemaMissingError(err);
    if (!schemaMissing) {
      console.warn('Dashboard load error:', err);
    }
    showToast(
      schemaMissing
        ? 'Database setup pending: run database/schema.sql in your Supabase SQL Editor.'
        : err.message || 'Unable to load studio overview.',
      'error',
    );
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);
