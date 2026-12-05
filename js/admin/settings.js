// =============================================================================
// UNSTILL MOMENTS — Admin Website Settings & Social Links Controller
// =============================================================================

import { studioApi, isSupabaseConfigured, isSchemaMissingError } from '../config/supabase.js';
import { requireAdminAuth } from './auth.js';
import {
  el,
  clearNode,
  sanitizeUrl,
  validateImageFile,
  showToast,
} from '../utils/validation.js';

async function initAdminSettings() {
  const session = await requireAdminAuth('settings', 'Site Settings');
  if (!session) return;

  const settingsForm = document.getElementById('site-settings-form');
  const photographerName = document.getElementById('set-photographer-name');
  const heroTitle = document.getElementById('set-hero-title');
  const heroSubtitle = document.getElementById('set-hero-subtitle');
  const aboutText = document.getElementById('set-about-text');
  const contactEmail = document.getElementById('set-contact-email');
  const contactPhone = document.getElementById('set-contact-phone');
  const heroImageUrl = document.getElementById('set-hero-image');
  const heroImageFile = document.getElementById('set-hero-file');
  const profileImageUrl = document.getElementById('set-profile-image');
  const profileImageFile = document.getElementById('set-profile-file');
  const saveBtn = document.getElementById('settings-save-btn');

  const socialForm = document.getElementById('social-add-form');
  const socialPlatform = document.getElementById('social-platform');
  const socialUrl = document.getElementById('social-url');
  const socialOrder = document.getElementById('social-order');
  const socialListHost = document.getElementById('admin-social-list');

  const accessForm = document.getElementById('access-add-form');
  const accessEmailInput = document.getElementById('access-email');
  const accessRoleSelect = document.getElementById('access-role');
  const accessGrantBtn = document.getElementById('access-grant-btn');
  const accessListHost = document.getElementById('admin-access-list');

  const resetDemoWrap = document.getElementById('demo-reset-wrap');
  const resetDemoBtn = document.getElementById('demo-reset-btn');

  if (resetDemoWrap && !isSupabaseConfigured) {
    resetDemoWrap.hidden = false;
  }

  let socialLinks = [];
  let adminAccessList = [];
  const currentUserEmail = String(session.user?.email || '').trim().toLowerCase();
  const canManageAccess = session.adminRole === 'owner' || session.adminRole === 'admin';

  const renderSocialLinks = () => {
    if (!socialListHost) return;
    clearNode(socialListHost);
    if (!socialLinks.length) {
      socialListHost.appendChild(el('p', { className: 'meta-line', text: 'No social links added yet.' }));
      return;
    }

    socialLinks.forEach((link) => {
      let armed = false;
      const delBtn = el('button', {
        type: 'button',
        className: 'btn btn--danger btn--xs',
        text: 'Remove',
      });
      delBtn.addEventListener('click', async () => {
        if (!armed) {
          armed = true;
          delBtn.textContent = 'Confirm?';
          window.setTimeout(() => {
            armed = false;
            delBtn.textContent = 'Remove';
          }, 3000);
          return;
        }
        try {
          await studioApi.deleteSocialLink(link.id);
          showToast(`Removed ${link.platform}.`, 'success');
          await refreshAll();
        } catch (err) {
          showToast(err.message || 'Could not remove link.', 'error');
        }
      });

      socialListHost.appendChild(
        el('div', {
          className: 'admin-topbar',
          style: 'height:auto; padding:12px 0; border-bottom:1px solid var(--border-subtle);',
        }, [
          el('div', {}, [
            el('div', { text: `${link.platform} (Order: ${link.display_order})` }),
            el('div', { className: 'meta-line', text: link.url }),
          ]),
          delBtn,
        ]),
      );
    });
  };

  const renderAdminAccess = () => {
    if (!accessListHost) return;
    clearNode(accessListHost);

    if (accessForm) {
      accessForm.hidden = !canManageAccess;
    }

    if (!adminAccessList.length) {
      accessListHost.appendChild(
        el('p', { className: 'meta-line', text: 'No studio access entries found.' }),
      );
      return;
    }

    adminAccessList.forEach((entry) => {
      const isOwner = entry.role === 'owner';
      const isSelf = String(entry.email || '').toLowerCase() === currentUserEmail;
      const roleLabel = isOwner ? 'Owner' : entry.role === 'admin' ? 'Admin' : 'Editor';

      let actionNode = el('span', {
        className: 'meta-line',
        text: isOwner ? 'Protected' : isSelf ? 'Current Session' : 'Read-only',
      });

      if (canManageAccess && !isOwner && !isSelf) {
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
            await studioApi.revokeAdminAccess(entry.id);
            showToast(`Revoked studio access for ${entry.email}.`, 'success');
            await refreshAll();
          } catch (err) {
            showToast(err.message || 'Could not remove access.', 'error');
          }
        });
        actionNode = delBtn;
      }

      accessListHost.appendChild(
        el(
          'div',
          {
            className: 'admin-topbar',
            style: 'height:auto; padding:12px 0; border-bottom:1px solid var(--border-subtle);',
          },
          [
            el('div', {}, [
              el('div', { text: entry.email }),
              el('div', { className: 'meta-line', text: `Role: ${roleLabel}` }),
            ]),
            actionNode,
          ],
        ),
      );
    });
  };

  async function refreshAll() {
    const [settings, links, accessEntries] = await Promise.all([
      studioApi.getSiteSettings(),
      studioApi.getSocialLinks(),
      studioApi.getAdminAccessList().catch(() => []),
    ]);

    if (settings) {
      photographerName.value = settings.photographer_name || '';
      heroTitle.value = settings.hero_title || '';
      heroSubtitle.value = settings.hero_subtitle || '';
      aboutText.value = settings.about_text || '';
      contactEmail.value = settings.contact_email || '';
      contactPhone.value = settings.contact_phone || '';
      heroImageUrl.value = settings.hero_image || '';
      profileImageUrl.value = settings.profile_image || '';
    }

    socialLinks = links;
    adminAccessList = accessEntries;
    renderSocialLinks();
    renderAdminAccess();
  }

  if (settingsForm) {
    settingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        let nextHeroImg = heroImageUrl.value.trim();
        let nextProfileImg = profileImageUrl.value.trim();

        const heroFile = heroImageFile?.files?.[0];
        if (heroFile) {
          const err = validateImageFile(heroFile);
          if (err) throw new Error(`Hero image: ${err}`);
          const uploaded = await studioApi.uploadMediaFile(heroFile, 'portfolio-images');
          nextHeroImg = uploaded.publicUrl;
          heroImageUrl.value = nextHeroImg;
        }

        const profileFile = profileImageFile?.files?.[0];
        if (profileFile) {
          const err = validateImageFile(profileFile);
          if (err) throw new Error(`Profile image: ${err}`);
          const uploaded = await studioApi.uploadMediaFile(profileFile, 'portfolio-images');
          nextProfileImg = uploaded.publicUrl;
          profileImageUrl.value = nextProfileImg;
        }

        await studioApi.updateSiteSettings({
          photographer_name: photographerName.value,
          hero_title: heroTitle.value,
          hero_subtitle: heroSubtitle.value,
          about_text: aboutText.value,
          contact_email: contactEmail.value,
          contact_phone: contactPhone.value,
          hero_image: nextHeroImg,
          profile_image: nextProfileImg,
        });

        if (heroImageFile) heroImageFile.value = '';
        if (profileImageFile) profileImageFile.value = '';
        showToast('Website settings saved.', 'success');
      } catch (err) {
        showToast(err.message || 'Unable to save settings.', 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Website Settings';
      }
    });
  }

  if (socialForm) {
    socialForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const platform = String(socialPlatform?.value || '').trim();
      const safeUrl = sanitizeUrl(socialUrl?.value || '', { allowRelative: false });
      const order = Number(socialOrder?.value || 0);

      if (!platform || !safeUrl) {
        showToast('Please enter a valid platform name and https:// URL.', 'error');
        return;
      }

      try {
        await studioApi.createSocialLink({ platform, url: safeUrl, display_order: order });
        socialForm.reset();
        showToast(`Added ${platform}.`, 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message || 'Could not add social link.', 'error');
      }
    });
  }

  if (accessForm) {
    accessForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = String(accessEmailInput?.value || '').trim().toLowerCase();
      const role = accessRoleSelect?.value === 'admin' ? 'admin' : 'editor';

      if (!email) {
        showToast('Please enter an email address.', 'error');
        return;
      }

      if (accessGrantBtn) {
        accessGrantBtn.disabled = true;
        accessGrantBtn.textContent = 'Granting...';
      }

      try {
        await studioApi.grantAdminAccess({ email, role });
        accessForm.reset();
        showToast(`Granted ${role} access to ${email}.`, 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message || 'Could not grant access.', 'error');
      } finally {
        if (accessGrantBtn) {
          accessGrantBtn.disabled = false;
          accessGrantBtn.textContent = 'Grant Access';
        }
      }
    });
  }

  if (resetDemoBtn) {
    resetDemoBtn.addEventListener('click', async () => {
      studioApi.resetDemoData();
      showToast('Demo studio data restored to defaults.', 'success');
      await refreshAll();
    });
  }

  try {
    await refreshAll();
  } catch (err) {
    showToast(
      isSchemaMissingError(err)
        ? 'Database setup pending: run database/schema.sql in your Supabase SQL Editor.'
        : err.message || 'Unable to load studio settings.',
      'error',
    );
  }
}

document.addEventListener('DOMContentLoaded', initAdminSettings);
