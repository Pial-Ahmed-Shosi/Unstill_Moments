// =============================================================================
// UNSTILL MOMENTS — 3-Zone Top Bar & Mobile Drawer Component
// =============================================================================

import { el, clearNode } from '../utils/validation.js';

const NAV_ITEMS = [
  { label: 'Home', href: '/index.html', key: 'home' },
  { label: 'Portfolio', href: '/portfolio.html', key: 'portfolio' },
  { label: 'Films', href: '/films.html', key: 'films' },
  { label: 'About', href: '/about.html', key: 'about' },
  { label: 'Contact', href: '/contact.html', key: 'contact' },
];

export function mountNavbar(activeKey = 'home') {
  const host = document.getElementById('site-header');
  if (!host) return;
  clearNode(host);

  host.className = 'site-header';

  // Zone 1: Single-line Brand Wordmark
  const brand = el('a', {
    className: 'brand-wordmark',
    href: '/index.html',
    text: 'Unstill Moments',
  });

  // Zone 2: 5 concise single-line text links
  const nav = el(
    'nav',
    { className: 'nav-links', 'aria-label': 'Primary Navigation' },
    NAV_ITEMS.map((item) =>
      el('a', {
        className: `nav-link ${item.key === activeKey ? 'is-active' : ''}`,
        href: item.href,
        text: item.label,
        'aria-current': item.key === activeKey ? 'page' : undefined,
      }),
    ),
  );

  // Zone 3: 1 primary CTA + mobile drawer toggle
  const cta = el('a', {
    className: 'btn btn--outline',
    href: '/contact.html',
    text: 'Hire Me',
  });

  const menuToggle = el('button', {
    className: 'nav-toggle',
    type: 'button',
    'aria-label': 'Open navigation menu',
    'aria-expanded': 'false',
    text: '☰',
  });

  const actions = el('div', { className: 'header-actions' }, [cta, menuToggle]);
  const inner = el('div', { className: 'site-header__inner' }, [brand, nav, actions]);
  host.appendChild(inner);

  // Mobile Drawer
  const drawerClose = el('button', {
    className: 'mobile-drawer__close',
    type: 'button',
    'aria-label': 'Close navigation menu',
    text: '✕',
  });

  const drawerLinks = el(
    'nav',
    { className: 'mobile-drawer__links', 'aria-label': 'Mobile Navigation' },
    [
      ...NAV_ITEMS.map((item) =>
        el('a', {
          className: 'mobile-drawer__link',
          href: item.href,
          text: item.label,
        }),
      ),
      el('a', {
        className: 'mobile-drawer__link',
        href: '/admin/login.html',
        text: 'Studio Admin',
      }),
    ],
  );

  const drawerFooter = el('div', {}, [
    el('a', {
      className: 'btn btn--primary',
      href: '/contact.html',
      text: 'Book a Shoot',
    }),
  ]);

  const drawer = el('div', { className: 'mobile-drawer', 'aria-hidden': 'true' }, [
    drawerClose,
    drawerLinks,
    drawerFooter,
  ]);
  document.body.appendChild(drawer);

  const toggleDrawer = (open) => {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      drawerClose.focus();
    } else {
      menuToggle.focus();
    }
  };

  menuToggle.addEventListener('click', () => toggleDrawer(true));
  drawerClose.addEventListener('click', () => toggleDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      toggleDrawer(false);
    }
  });

  const onScroll = () => {
    host.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
