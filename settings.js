/* focusline. — settings page: account, goal, language, theme. */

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

  const emailEl = $('accountEmail');
  const nameEl = $('accountName');
  const cityEl = $('accountCity');
  const specialtyEl = $('accountSpecialty');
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
    const fullName = [account.firstName, account.lastName].filter(Boolean).join(' ').trim();
    if (nameEl) nameEl.textContent = fullName || '—';
    if (emailEl) emailEl.textContent = account.email;
    if (cityEl) cityEl.textContent = account.city || '—';
    if (specialtyEl) specialtyEl.textContent = account.specialty || '—';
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
})();
