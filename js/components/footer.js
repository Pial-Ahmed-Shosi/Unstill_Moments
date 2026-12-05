// =============================================================================
// UNSTILL MOMENTS — Editorial Footer Component
// =============================================================================

import { studioApi } from '../config/supabase.js';
import { el, clearNode, sanitizeUrl } from '../utils/validation.js';

export async function mountFooter() {
  const host = document.getElementById('site-footer');
  if (!host) return;
  clearNode(host);

  host.className = 'site-footer';

  let settings = null;
  let socialLinks = [];

  try {
    [settings, socialLinks] = await Promise.all([
      studioApi.getSiteSettings(),
      studioApi.getSocialLinks(),
    ]);
  } catch {
    settings = {
      photographer_name: 'Unstill Moments',
      contact_email: 'unstillmoments@gmail.com',
      contact_phone: '+880 19945 - 01948',
    };
  }

  const brandBlock = el('div', {}, [
    el('div', { className: 'brand-wordmark', text: 'Unstill Moments' }),
    el('p', {
      className: 'body-copy',
      text: 'Every Frame Holds a Story.',
    }),
    settings?.contact_email
      ? el('p', {
          className: 'meta-line',
          text: settings.contact_phone
            ? `${settings.contact_email} · ${settings.contact_phone}`
            : settings.contact_email,
        })
      : null,
  ]);

  const pageLinks = el('div', { className: 'footer-links' }, [
    el('a', { href: '/index.html', text: 'Home' }),
    el('a', { href: '/portfolio.html', text: 'Portfolio' }),
    el('a', { href: '/films.html', text: 'Films' }),
    el('a', { href: '/about.html', text: 'About' }),
    el('a', { href: '/contact.html', text: 'Hire Me' }),
    el('a', { href: '/admin/login.html', text: 'Studio Admin' }),
  ]);

  const socialNav = el(
    'div',
    { className: 'footer-links', 'aria-label': 'Social Media' },
    socialLinks
      .map((link) => {
        const safeHref = sanitizeUrl(link.url, { allowRelative: false });
        if (!safeHref) return null;
        return el('a', {
          href: safeHref,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: link.platform,
        });
      })
      .filter(Boolean),
  );

  const grid = el('div', { className: 'footer-grid' }, [brandBlock, pageLinks, socialNav]);

  const year = new Date().getFullYear();
  const bottom = el('div', { className: 'footer-bottom' }, [
    el('span', {
      text: `© ${year} Unstill Moments · ${settings?.photographer_name || 'Studio'}`,
    }),
    el('span', { text: 'Photography & Cinematography' }),
  ]);

  host.appendChild(el('div', { className: 'container' }, [grid, bottom]));
}
