// =============================================================================
// UNSTILL MOMENTS — About Page Controller
// =============================================================================

import { studioApi, isSchemaMissingError } from '../config/supabase.js';
import { mountNavbar } from '../components/navbar.js';
import { mountFooter } from '../components/footer.js';
import {
  dismissPageCurtain,
  animateScrollReveals,
  initDesktopCursor,
} from '../components/motion.js';
import { el, clearNode, sanitizeUrl } from '../utils/validation.js';

async function initAboutPage() {
  mountNavbar('about');
  initDesktopCursor();

  const nameEl = document.getElementById('about-photographer-name');
  const bioHost = document.getElementById('about-bio-paragraphs');
  const portraitEl = document.getElementById('about-profile-image');
  const socialHost = document.getElementById('about-social-links');

  try {
    const [settings, socialLinks] = await Promise.all([
      studioApi.getSiteSettings(),
      studioApi.getSocialLinks(),
    ]);

    if (settings) {
      if (nameEl && settings.photographer_name) {
        nameEl.textContent = settings.photographer_name;
      }

      if (bioHost && settings.about_text) {
        clearNode(bioHost);
        const paragraphs = settings.about_text.split(/\n\s*\n/).filter(Boolean);
        paragraphs.forEach((p) => {
          bioHost.appendChild(el('p', { className: 'lead-copy', text: p.trim() }));
        });
      }

      const safeImg = sanitizeUrl(settings.profile_image, {
        allowRelative: true,
        allowMediaData: true,
      });
      if (portraitEl && safeImg) {
        portraitEl.src = safeImg;
        portraitEl.alt = `${settings.photographer_name || 'Photographer'} studio portrait`;
      }
    }

    if (socialHost) {
      clearNode(socialHost);
      socialLinks.forEach((link) => {
        const safeHref = sanitizeUrl(link.url, { allowRelative: false });
        if (!safeHref) return;
        socialHost.appendChild(
          el('a', {
            className: 'btn btn--outline btn--xs',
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
      console.warn('About profile unavailable:', err);
    }
  } finally {
    await mountFooter();
    dismissPageCurtain();
    animateScrollReveals();
  }
}

document.addEventListener('DOMContentLoaded', initAboutPage);
