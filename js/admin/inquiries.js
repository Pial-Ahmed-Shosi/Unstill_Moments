// =============================================================================
// UNSTILL MOMENTS — Admin Client Inquiry Management Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { requireAdminAuth } from './auth.js';
import {
  el,
  clearNode,
  formatDateShort,
  INQUIRY_STATUSES,
  showToast,
} from '../utils/validation.js';

function statusClassFor(status) {
  const s = String(status || 'New').toLowerCase().replace(/\s+/g, '');
  if (s === 'new') return 'status-label--new';
  if (s === 'contacted') return 'status-label--contacted';
  if (s === 'indiscussion') return 'status-label--discussion';
  if (s === 'confirmed') return 'status-label--confirmed';
  if (s === 'cancelled') return 'status-label--cancelled';
  return 'status-label--completed';
}

async function initAdminInquiries() {
  const session = await requireAdminAuth('inquiries', 'Client Inquiries');
  if (!session) return;

  const searchInput = document.getElementById('inquiry-search');
  const statusFilter = document.getElementById('inquiry-status-filter');
  const tableBody = document.getElementById('admin-inquiries-body');

  const detailBackdrop = document.getElementById('inquiry-detail-modal');
  const detailHost = document.getElementById('inquiry-detail-content');
  const detailClose = document.getElementById('inquiry-detail-close');

  if (statusFilter && statusFilter.options.length <= 1) {
    INQUIRY_STATUSES.forEach((st) => statusFilter.appendChild(el('option', { value: st, text: st })));
  }

  let inquiries = [];

  const openDetail = (inq) => {
    if (!detailBackdrop || !detailHost) return;
    clearNode(detailHost);

    detailHost.appendChild(
      el('div', { style: 'display:flex; flex-direction:column; gap:14px;' }, [
        el('div', { className: 'meta-line', text: `${inq.service_type} · Submitted ${formatDateShort(inq.created_at)}` }),
        el('h3', { className: 'display-card', text: inq.client_name }),
        el('div', { className: 'meta-line', text: `${inq.email}${inq.phone ? ` · ${inq.phone}` : ''}` }),
        el('div', {
          className: 'meta-line',
          text: `Event Date: ${inq.event_date ? formatDateShort(inq.event_date) : 'Flexible'} · Location: ${inq.location || 'TBD'}${inq.budget ? ` · Budget: ${inq.budget}` : ''}`,
        }),
        el('div', {
          style: 'padding-top:12px; border-top:1px solid var(--border-subtle);',
        }, [
          el('p', { className: 'body-copy', text: inq.message }),
        ]),
      ]),
    );

    detailBackdrop.classList.add('is-open');
    detailClose?.focus();
  };

  const closeDetail = () => detailBackdrop?.classList.remove('is-open');
  detailClose?.addEventListener('click', closeDetail);
  detailBackdrop?.addEventListener('click', (e) => {
    if (e.target === detailBackdrop) closeDetail();
  });

  const renderTable = () => {
    if (!tableBody) return;
    clearNode(tableBody);

    const term = String(searchInput?.value || '').trim().toLowerCase();
    const statusVal = statusFilter?.value || 'all';

    const filtered = inquiries.filter((inq) => {
      const matchesStatus = statusVal === 'all' || inq.status === statusVal;
      const matchesSearch =
        !term ||
        String(inq.client_name || '').toLowerCase().includes(term) ||
        String(inq.email || '').toLowerCase().includes(term) ||
        String(inq.location || '').toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });

    if (!filtered.length) {
      tableBody.appendChild(
        el('tr', {}, [
          el('td', { colSpan: 6, text: 'No inquiries match the current search or status filter.' }),
        ]),
      );
      return;
    }

    filtered.forEach((inq) => {
      const statusSelect = el(
        'select',
        {
          className: `form-select ${statusClassFor(inq.status)}`,
          style: 'min-height:34px; padding:4px 10px; font-size:12.5px; min-width:140px;',
          'aria-label': `Status for ${inq.client_name}`,
        },
        INQUIRY_STATUSES.map((st) =>
          el('option', { value: st, text: st, selected: st === inq.status }),
        ),
      );

      statusSelect.addEventListener('change', async () => {
        try {
          await studioApi.updateInquiryStatus(inq.id, statusSelect.value);
          inq.status = statusSelect.value;
          statusSelect.className = `form-select ${statusClassFor(inq.status)}`;
          showToast(`Updated ${inq.client_name} to "${inq.status}".`, 'success');
        } catch (err) {
          showToast(err.message || 'Status update failed.', 'error');
        }
      });

      const viewBtn = el('button', {
        type: 'button',
        className: 'btn btn--outline btn--xs',
        text: 'View',
        onClick: () => openDetail(inq),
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
          await studioApi.deleteInquiry(inq.id);
          showToast('Inquiry deleted.', 'success');
          await refreshAll();
        } catch (err) {
          showToast(err.message || 'Delete failed.', 'error');
        }
      });

      tableBody.appendChild(
        el('tr', {}, [
          el('td', {}, [
            el('div', { text: inq.client_name }),
            el('div', { className: 'meta-line', text: inq.email }),
          ]),
          el('td', { text: inq.service_type }),
          el('td', { text: inq.event_date ? formatDateShort(inq.event_date) : 'Flexible' }),
          el('td', { text: inq.location || '—' }),
          el('td', {}, [statusSelect]),
          el('td', {}, [el('div', { className: 'admin-actions-cell' }, [viewBtn, delBtn])]),
        ]),
      );
    });
  };

  async function refreshAll() {
    inquiries = await studioApi.getInquiries();
    renderTable();
  }

  searchInput?.addEventListener('input', renderTable);
  statusFilter?.addEventListener('change', renderTable);

  try {
    await refreshAll();
  } catch (err) {
    showToast(
      isSchemaMissingError(err)
        ? 'Database setup pending: run database/schema.sql in your Supabase SQL Editor.'
        : err.message || 'Unable to load client inquiries.',
      'error',
    );
  }
}

document.addEventListener('DOMContentLoaded', initAdminInquiries);
