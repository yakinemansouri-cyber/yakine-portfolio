/* focusline. — settings page: account, goal, language and password. */

(function () {
  'use strict';

  const F = window.Focusline;
  if (!F) return;

  const $ = id => document.getElementById(id);
  const boot = F.init({ page: 'settings', guard: true });
  if (!boot || boot.redirected) return;

  const account = boot.account;
  const goalForm = $('goalForm');
  const goalInput = $('weekGoal');
  const goalNote = $('goalNote');
  const passwordForm = $('passwordForm');
  const passwordNote = $('passwordNote');
  const passwordSubmit = $('savePassword');
  let passwordBusy = false;

  const emailEl = $('accountEmail');
  const sinceEl = $('accountSince');
  const expiresEl = $('sessionExpires');

  function setNote(element, message, kind) {
    if (!element) return;
    element.textContent = message || '';
    element.classList.remove('error', 'ok');
    if (kind) element.classList.add(kind);
  }

  function renderAccount() {
    const session = F.getSession();
    if (emailEl) emailEl.textContent = account.email;
    if (sinceEl) sinceEl.textContent = account.createdAt ? F.formatDate(account.createdAt) : '—';
    if (expiresEl) expiresEl.textContent = session ? F.formatDate(new Date(session.expiresAt), true) : '—';
    if (goalInput) goalInput.value = String(account.goalHours);
    document.querySelectorAll('[data-set-lang]').forEach(button => {
      button.classList.toggle('active', button.dataset.setLang === F.getLang());
    });
    document.querySelectorAll('[data-set-theme]').forEach(button => {
      button.classList.toggle('active', button.dataset.setTheme === F.getTheme());
    });
  }

  renderAccount();
  document.addEventListener('focusline:lang', () => {
    renderAccount();
    setNote(goalNote, '');
    setNote(passwordNote, '');
    if (!passwordBusy && passwordSubmit) passwordSubmit.textContent = F.t('settings.savePassword');
  });

  if (goalForm) {
    goalForm.addEventListener('submit', event => {
      event.preventDefault();
      const value = F.clamp(Math.floor(Number(goalInput.value) || 10), 1, 80);
      account.goalHours = value;
      F.persistAccount(account);
      goalInput.value = String(value);
      setNote(goalNote, F.t('settings.goalSaved'), 'ok');
      F.toast(F.t('settings.goalSaved'));
    });
  }

  const languageBox = $('langChoices');
  if (languageBox) {
    languageBox.addEventListener('click', event => {
      const button = event.target.closest('[data-set-lang]');
      if (button) F.setLang(button.dataset.setLang);
    });
  }

  const themeBox = $('themeChoices');
  if (themeBox) {
    themeBox.addEventListener('click', event => {
      const button = event.target.closest('[data-set-theme]');
      if (button) F.setTheme(button.dataset.setTheme);
    });
  }

  if (passwordForm) {
    passwordForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (passwordBusy) return;

      const currentInput = $('currentPassword');
      const newInput = $('newPassword');
      const confirmInput = $('confirmPassword');
      const current = currentInput.value;
      const next = newInput.value;
      const confirm = confirmInput.value;

      if (next.length < 8) {
        setNote(passwordNote, F.t('settings.passwordWeak'), 'error');
        return;
      }
      if (next !== confirm) {
        setNote(passwordNote, F.t('settings.passwordMismatch'), 'error');
        return;
      }

      passwordBusy = true;
      if (passwordSubmit) {
        passwordSubmit.disabled = true;
        passwordSubmit.textContent = F.t('auth.working');
      }
      setNote(passwordNote, '');

      try {
        const ok = await F.verifyPassword(account, current);
        if (!ok) {
          setNote(passwordNote, F.t('settings.passwordWrong'), 'error');
          return;
        }
        await F.setPassword(account, next);
        passwordForm.reset();
        setNote(passwordNote, F.t('settings.passwordChanged'), 'ok');
        F.toast(F.t('settings.passwordChanged'));
      } catch (error) {
        setNote(passwordNote, F.t('auth.errUnsupported'), 'error');
      } finally {
        passwordBusy = false;
        if (passwordSubmit) {
          passwordSubmit.disabled = false;
          passwordSubmit.textContent = F.t('settings.savePassword');
        }
      }
    });
  }
})();
