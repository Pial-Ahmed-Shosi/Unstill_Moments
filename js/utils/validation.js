// =============================================================================
// UNSTILL MOMENTS — Input Validation, URL Sanitization & Safe DOM Helpers
// =============================================================================

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase Free tier limit)

export const INQUIRY_STATUSES = [
  'New',
  'Contacted',
  'In Discussion',
  'Confirmed',
  'Completed',
  'Cancelled',
];

export const SERVICE_TYPES = [
  'Wedding Photography',
  'Portrait Photography',
  'Fashion Photography',
  'Event Photography',
  'Drone & Aerial Photography',
  'Videography',
  'Other',
];

/**
 * Validates URLs to prevent javascript: or unsafe data: injection.
 */
export function sanitizeUrl(rawUrl, { allowRelative = true, allowMediaData = false } = {}) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../'))) {
    if (trimmed.startsWith('//')) return '';
    return trimmed;
  }

  if (trimmed.startsWith('demo-reel://')) {
    return trimmed;
  }

  if (allowMediaData && (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:'))) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.href;
    }
  } catch {
    return '';
  }

  return '';
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function validateImageFile(file) {
  if (!file) return 'Please select an image file.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported image format. Please use JPG, PNG, WebP, or AVIF.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image exceeds the 15 MB size limit.';
  }
  return null;
}

export function validateVideoFile(file) {
  if (!file) return 'Please select a video file.';
  if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
    return 'Unsupported video format. Please use MP4, WebM, or MOV.';
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return 'Video exceeds the 50 MB limit. Compress the video or provide an external MP4/WebM URL.';
  }
  return null;
}

export function validateInquiryForm(data, { honeypotValue = '' } = {}) {
  const errors = {};

  if (honeypotValue && honeypotValue.trim().length > 0) {
    errors._form = 'Submission rejected.';
    return errors;
  }

  const name = String(data.client_name || '').trim();
  if (name.length < 2) {
    errors.client_name = 'Please enter your full name.';
  }

  const email = String(data.email || '').trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const phone = String(data.phone || '').trim();
  if (phone && phone.length < 6) {
    errors.phone = 'Please enter a valid phone number or leave blank.';
  }

  const serviceType = String(data.service_type || '').trim();
  if (!serviceType) {
    errors.service_type = 'Please select a photography or film service.';
  }

  const message = String(data.message || '').trim();
  if (message.length < 10) {
    errors.message = 'Please share a few details about your project (at least 10 characters).';
  }

  return errors;
}

/**
 * Safe DOM element builder — never uses innerHTML for untrusted data.
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') {
      node.className = val;
    } else if (key === 'text') {
      node.textContent = String(val);
    } else if (key === 'dataset' && typeof val === 'object') {
      for (const [dKey, dVal] of Object.entries(val)) {
        node.dataset[dKey] = String(dVal);
      }
    } else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (val === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(val));
    }
  }

  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof Node) {
      node.appendChild(child);
    }
  }
  return node;
}

export function clearNode(node) {
  if (!node) return;
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

export function formatDateShort(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function showToast(message, type = 'default') {
  let region = document.getElementById('toast-region');
  if (!region) {
    region = el('div', { id: 'toast-region', className: 'toast-region', 'aria-live': 'polite' });
    document.body.appendChild(region);
  }

  const toast = el('div', {
    className: `toast ${type !== 'default' ? `toast--${type}` : ''}`,
    role: 'status',
    text: message,
  });
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 200ms ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 3600);
}
