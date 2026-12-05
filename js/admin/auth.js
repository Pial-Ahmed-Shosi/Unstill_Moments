// =============================================================================
// UNSTILL MOMENTS — Admin Authentication, Route Guard & Shared Chrome
// =============================================================================

import { studioApi, isSupabaseConfigured } from '../config/supabase.js';
import { el, clearNode } from '../utils/validation.js';

const ADMIN_NAV = [
  { key: 'dashboard', label: 'Overview', href: '/admin/dashboard.html' },
  { key: 'gallery', label: 'Photo Gallery', href: '/admin/gallery.html' },
  { key: 'videos', label: 'Films & Video', href: '/admin/videos.html' },
  { key: 'inquiries', label: 'Client Inquiries', href: '/admin/inquiries.html' },
  { key: 'settings', label: 'Site Settings', href: '/admin/settings.html' },
];

export async function requireAdminAuth(activeKey, pageTitle) {
  const session = await studioApi.getAdminSession();
  if (!session) {
    window.location.replace('/admin/login.html');
    return null;
  }

  mountAdminChrome(activeKey, pageTitle, session);
  return session;
}

function mountAdminChrome(activeKey, pageTitle, session) {
  const sidebarHost = document.getElementById('admin-sidebar');
  const topbarHost = document.getElementById('admin-topbar');
  const noticeHost = document.getElementById('admin-mode-notice');

  if (sidebarHost) {
    clearNode(sidebarHost);
    sidebarHost.className = 'admin-sidebar';

    const brand = el('div', { className: 'admin-brand' }, [
      el('a', { className: 'admin-brand__title', href: '/index.html', text: 'Unstill Moments' }),
      el('span', { className: 'admin-brand__sub', text: 'Studio Management' }),
    ]);

    const nav = el(
      'nav',
      { className: 'admin-nav', 'aria-label': 'Admin Navigation' },
      ADMIN_NAV.map((item) =>
        el('a', {
          className: `admin-nav__link ${item.key === activeKey ? 'is-active' : ''}`,
          href: item.href,
          text: item.label,
          'aria-current': item.key === activeKey ? 'page' : undefined,
        }),
      ),
    );

    const logoutBtn = el('button', {
      type: 'button',
      className: 'btn btn--outline btn--xs',
      text: 'Sign Out',
      onClick: async () => {
        await studioApi.signOutAdmin();
        window.location.replace('/admin/login.html');
      },
    });

    const publicLink = el('a', {
      className: 'btn btn--ghost btn--xs',
      href: '/index.html',
      text: 'View Public Site',
    });

    const footer = el('div', { className: 'admin-sidebar__footer' }, [
      el('div', { className: 'meta-line', text: session.user?.email || 'Studio Admin' }),
      publicLink,
      logoutBtn,
    ]);

    sidebarHost.appendChild(el('div', {}, [brand, nav]));
    sidebarHost.appendChild(footer);
  }

  if (topbarHost) {
    clearNode(topbarHost);
    topbarHost.className = 'admin-topbar';

    const crumb = el('div', { className: 'admin-breadcrumb' }, [
      el('span', { text: 'Studio Admin / ' }),
      el('strong', { text: pageTitle }),
    ]);

    const quickAdd =
      activeKey === 'gallery'
        ? null
        : el('a', {
            className: 'btn btn--outline btn--xs',
            href: '/admin/gallery.html',
            text: 'Upload Photos',
          });

    topbarHost.appendChild(crumb);
    if (quickAdd) topbarHost.appendChild(quickAdd);
  }

  if (noticeHost) {
    clearNode(noticeHost);
    if (!isSupabaseConfigured) {
      noticeHost.appendChild(
        el('div', { className: 'admin-notice' }, [
          el('span', {
            text: 'Preview Demo Mode: Changes save locally in this browser. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect live Supabase.',
          }),
        ]),
      );
    }
  }
}

export async function initLoginPage() {
  const isRecoveryUrl =
    window.location.hash.includes('type=recovery') ||
    window.location.search.includes('type=recovery');

  if (!isRecoveryUrl) {
    const existing = await studioApi.getAdminSession();
    if (existing) {
      window.location.replace('/admin/dashboard.html');
      return;
    }
  }

  const form = document.getElementById('admin-login-form');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const errorBox = document.getElementById('login-error');
  const successBox = document.getElementById('login-success');
  const submitBtn = document.getElementById('login-submit-btn');
  const demoBox = document.getElementById('demo-mode-panel');
  const demoEnterBtn = document.getElementById('demo-enter-btn');

  const forgotBtn = document.getElementById('forgot-password-toggle');
  const resetForm = document.getElementById('admin-reset-form');
  const resetEmailInput = document.getElementById('reset-email');
  const resetSubmitBtn = document.getElementById('reset-submit-btn');
  const backToLoginBtn = document.getElementById('back-to-login-btn');

  const recoveryForm = document.getElementById('admin-recovery-form');
  const recoveryPassInput = document.getElementById('recovery-password');
  const recoveryConfirmInput = document.getElementById('recovery-password-confirm');
  const recoverySubmitBtn = document.getElementById('recovery-submit-btn');

  const clearAlerts = () => {
    if (errorBox) {
      errorBox.hidden = true;
      errorBox.textContent = '';
    }
    if (successBox) {
      successBox.hidden = true;
      successBox.textContent = '';
    }
  };

  const showMode = (mode) => {
    clearAlerts();
    if (form) form.hidden = mode !== 'login';
    if (resetForm) resetForm.hidden = mode !== 'reset';
    if (recoveryForm) recoveryForm.hidden = mode !== 'recovery';
  };

  if (isRecoveryUrl) {
    showMode('recovery');
  }

  studioApi.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      showMode('recovery');
    }
  });

  if (demoBox) {
    if (isSupabaseConfigured) {
      demoBox.remove();
    } else {
      demoBox.hidden = false;
    }
  }

  if (forgotBtn) {
    if (!isSupabaseConfigured) {
      forgotBtn.hidden = true;
    } else {
      forgotBtn.addEventListener('click', () => {
        if (resetEmailInput && emailInput?.value) {
          resetEmailInput.value = emailInput.value.trim();
        }
        showMode('reset');
        resetEmailInput?.focus();
      });
    }
  }

  if (backToLoginBtn) {
    backToLoginBtn.addEventListener('click', () => {
      showMode('login');
      emailInput?.focus();
    });
  }

  if (demoEnterBtn && !isSupabaseConfigured) {
    demoEnterBtn.addEventListener('click', async () => {
      try {
        await studioApi.signInAdmin('unstillmoments@gmail.com', '');
        window.location.replace('/admin/dashboard.html');
      } catch (err) {
        if (errorBox) {
          errorBox.textContent = err.message || 'Unable to enter Demo Studio.';
          errorBox.hidden = false;
        }
      }
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlerts();

      const email = String(emailInput?.value || '').trim();
      const password = String(passwordInput?.value || '');

      if (!email || (isSupabaseConfigured && !password)) {
        if (errorBox) {
          errorBox.textContent = 'Please enter both your admin email and password.';
          errorBox.hidden = false;
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in...';
      }

      try {
        await studioApi.signInAdmin(email, password);
        window.location.replace('/admin/dashboard.html');
      } catch (err) {
        if (errorBox) {
          errorBox.textContent =
            err.message || 'Unable to sign in. Verify your admin email and password.';
          errorBox.hidden = false;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In to Studio';
        }
      }
    });
  }

  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlerts();
      const email = String(resetEmailInput?.value || '').trim();
      if (!email) {
        if (errorBox) {
          errorBox.textContent = 'Please enter your admin email address.';
          errorBox.hidden = false;
        }
        return;
      }

      if (resetSubmitBtn) {
        resetSubmitBtn.disabled = true;
        resetSubmitBtn.textContent = 'Sending Reset Link...';
      }

      try {
        await studioApi.requestPasswordReset(email);
        if (successBox) {
          successBox.textContent =
            'Password reset email sent. Check your inbox and open the recovery link to choose a new password.';
          successBox.hidden = false;
        }
      } catch (err) {
        if (errorBox) {
          errorBox.textContent = err.message || 'Unable to send reset link.';
          errorBox.hidden = false;
        }
      } finally {
        if (resetSubmitBtn) {
          resetSubmitBtn.disabled = false;
          resetSubmitBtn.textContent = 'Send Password Reset Link';
        }
      }
    });
  }

  if (recoveryForm) {
    recoveryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlerts();
      const nextPass = String(recoveryPassInput?.value || '');
      const confirmPass = String(recoveryConfirmInput?.value || '');

      if (nextPass.length < 8) {
        if (errorBox) {
          errorBox.textContent = 'New password must be at least 8 characters.';
          errorBox.hidden = false;
        }
        return;
      }
      if (nextPass !== confirmPass) {
        if (errorBox) {
          errorBox.textContent = 'Passwords do not match.';
          errorBox.hidden = false;
        }
        return;
      }

      if (recoverySubmitBtn) {
        recoverySubmitBtn.disabled = true;
        recoverySubmitBtn.textContent = 'Updating Password...';
      }

      try {
        await studioApi.updateAdminPassword(nextPass);
        const session = await studioApi.getAdminSession();
        if (session) {
          window.location.replace('/admin/dashboard.html');
          return;
        }
        showMode('login');
        if (successBox) {
          successBox.textContent = 'Password updated. Please sign in with your new password.';
          successBox.hidden = false;
        }
      } catch (err) {
        if (errorBox) {
          errorBox.textContent = err.message || 'Unable to update password.';
          errorBox.hidden = false;
        }
      } finally {
        if (recoverySubmitBtn) {
          recoverySubmitBtn.disabled = false;
          recoverySubmitBtn.textContent = 'Update Studio Password';
        }
      }
    });
  }
}

if (document.body?.dataset?.page === 'admin-login') {
  document.addEventListener('DOMContentLoaded', initLoginPage);
}
