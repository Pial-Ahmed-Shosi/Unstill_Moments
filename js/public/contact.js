// =============================================================================
// UNSTILL MOMENTS — Contact / Client Inquiry Page Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { mountNavbar } from '../components/navbar.js';
import { mountFooter } from '../components/footer.js';
import {
  dismissPageCurtain,
  animateScrollReveals,
  initDesktopCursor,
} from '../components/motion.js';
import {
  el,
  clearNode,
  sanitizeUrl,
  validateInquiryForm,
  SERVICE_TYPES,
  showToast,
} from '../utils/validation.js';

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
const COOLDOWN_MS = 15000;
let lastSubmittedAt = 0;

function loadTurnstileWidget(container, onToken) {
  if (!TURNSTILE_SITE_KEY || !container) return;
  container.hidden = false;

  const renderWidget = () => {
    if (window.turnstile && typeof window.turnstile.render === 'function') {
      window.turnstile.render(container, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        callback: (token) => onToken(token),
        'expired-callback': () => onToken(''),
      });
    }
  };

  if (window.turnstile) {
    renderWidget();
    return;
  }

  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.defer = true;
  script.onload = renderWidget;
  document.head.appendChild(script);
}

async function initContactPage() {
  mountNavbar('contact');
  initDesktopCursor();

  const emailEl = document.getElementById('studio-contact-email');
  const phoneEl = document.getElementById('studio-contact-phone');
  const socialHost = document.getElementById('contact-social-links');
  const form = document.getElementById('inquiry-form');
  const serviceSelect = document.getElementById('service_type');
  const bannerHost = document.getElementById('inquiry-feedback');
  const submitBtn = document.getElementById('inquiry-submit-btn');
  const turnstileContainer = document.getElementById('turnstile-container');
  let turnstileToken = '';

  loadTurnstileWidget(turnstileContainer, (token) => {
    turnstileToken = token;
  });

  if (serviceSelect && serviceSelect.options.length <= 1) {
    SERVICE_TYPES.forEach((svc) => {
      serviceSelect.appendChild(el('option', { value: svc, text: svc }));
    });
  }

  try {
    const [settings, socialLinks] = await Promise.all([
      studioApi.getSiteSettings(),
      studioApi.getSocialLinks(),
    ]);

    if (settings) {
      if (emailEl && settings.contact_email) {
        emailEl.textContent = settings.contact_email;
        emailEl.href = `mailto:${settings.contact_email}`;
      }
      if (phoneEl && settings.contact_phone) {
        phoneEl.textContent = settings.contact_phone;
      }
    }

    if (socialHost) {
      clearNode(socialHost);
      socialLinks.forEach((link) => {
        const safeHref = sanitizeUrl(link.url, { allowRelative: false });
        if (!safeHref) return;
        socialHost.appendChild(
          el('a', {
            href: safeHref,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: link.platform,
          }),
        );
      });
    }
  } catch (err) {
    if (!isSchemaMissingError(err)) {
      console.warn('Contact info unavailable:', err);
    }
  }

  if (form) {
    let isSubmitting = false;

    const clearFieldErrors = () => {
      form.querySelectorAll('[data-error-for]').forEach((node) => {
        node.textContent = '';
      });
      if (bannerHost) clearNode(bannerHost);
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      clearFieldErrors();

      const now = Date.now();
      if (now - lastSubmittedAt < COOLDOWN_MS) {
        const waitSec = Math.ceil((COOLDOWN_MS - (now - lastSubmittedAt)) / 1000);
        if (bannerHost) {
          bannerHost.appendChild(
            el('div', {
              className: 'form-banner form-banner--error',
              text: `Your previous inquiry was just received. Please wait ${waitSec}s before sending another.`,
            }),
          );
        }
        return;
      }

      const formData = new FormData(form);
      const payload = {
        client_name: formData.get('client_name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        service_type: formData.get('service_type'),
        event_date: formData.get('event_date'),
        location: formData.get('location'),
        budget: '',
        message: formData.get('message'),
      };
      const honeypotValue = String(formData.get('website_url') || '');

      const errors = validateInquiryForm(payload, { honeypotValue });
      if (Object.keys(errors).length > 0) {
        for (const [field, msg] of Object.entries(errors)) {
          if (field === '_form' && bannerHost) {
            bannerHost.appendChild(
              el('div', { className: 'form-banner form-banner--error', text: msg }),
            );
          } else {
            const errNode = form.querySelector(`[data-error-for="${field}"]`);
            if (errNode) errNode.textContent = msg;
          }
        }
        return;
      }

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending Inquiry...';
      }

      try {
        await studioApi.submitInquiry({
          ...payload,
          website_url: honeypotValue,
          turnstile_token: turnstileToken,
        });
        lastSubmittedAt = Date.now();
        turnstileToken = '';
        if (window.turnstile && turnstileContainer) {
          window.turnstile.reset?.(turnstileContainer);
        }
        form.reset();
        if (bannerHost) {
          bannerHost.appendChild(
            el('div', {
              className: 'form-banner form-banner--success',
              text: 'Thank you. Your inquiry has been received—our studio will respond within 48 hours.',
            }),
          );
        }
        showToast('Inquiry submitted successfully.', 'success');
      } catch (err) {
        const schemaMissing = isSchemaMissingError(err);
        if (!schemaMissing) {
          console.warn('Inquiry submit error:', err);
        }
        if (bannerHost) {
          bannerHost.appendChild(
            el('div', {
              className: 'form-banner form-banner--error',
              text: schemaMissing
                ? 'Database setup pending — please run database/schema.sql in Supabase SQL Editor before submitting inquiries.'
                : err.message || 'Unable to submit inquiry right now. Please email us directly.',
            }),
          );
        }
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Inquiry';
        }
      }
    });
  }

  await mountFooter();
  dismissPageCurtain();
  animateScrollReveals();
}

document.addEventListener('DOMContentLoaded', initContactPage);
