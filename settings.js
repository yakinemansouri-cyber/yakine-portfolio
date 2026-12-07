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

  const profileForm = $('profileForm');
  const profileNom = $('profileNom');
  const profilePrenom = $('profilePrenom');
  const profileAge = $('profileAge');
  const profileVille = $('profileVille');
  const profileSpecialite = $('profileSpecialite');
  const profileNote = $('profileNote');
  const profileGenreInputs = Array.from(document.querySelectorAll('input[name="profileGenre"]'));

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

  function fillProfile() {
    if (profileNom) profileNom.value = account.lastName || '';
    if (profilePrenom) profilePrenom.value = account.firstName || '';
    if (profileAge) profileAge.value = account.age == null ? '' : String(account.age);
    if (profileVille) {
      const city = account.city || 'Sousse';
      if (!Array.from(profileVille.options).some(option => option.value === city)) {
        const extra = document.createElement('option');
        extra.value = city;
        extra.textContent = city;
        profileVille.appendChild(extra);
      }
      profileVille.value = city;
    }
    if (profileSpecialite) profileSpecialite.value = account.specialty || '';
    profileGenreInputs.forEach(input => {
      input.checked = input.value === account.genre;
    });
  }

  renderAccount();
  fillProfile();
  document.addEventListener('focusline:lang', () => {
    renderAccount();
    setNote(goalNote, '');
    setNote(profileNote, '');
  });

  if (profileForm) {
    profileForm.addEventListener('submit', event => {
      event.preventDefault();
      const nom = profileNom ? profileNom.value.trim() : '';
      const prenom = profilePrenom ? profilePrenom.value.trim() : '';
      const age = profileAge ? Number(profileAge.value) : NaN;
      const ville = profileVille ? profileVille.value : '';
      const specialite = profileSpecialite ? profileSpecialite.value.trim() : '';
      const genre = profileGenreInputs.find(input => input.checked);

      if (!nom || !prenom || !Number.isInteger(age) || age < 5 || age > 120 || !ville || !specialite || !genre) {
        setNote(profileNote, F.t('settings.errProfile'), 'error');
        return;
      }

      account.lastName = nom;
      account.firstName = prenom;
      account.age = age;
      account.city = ville;
      account.specialty = specialite;
      account.genre = genre.value;
      F.persistAccount(account);
      renderAccount();
      setNote(profileNote, F.t('settings.profileSaved'), 'ok');
      F.toast(F.t('settings.profileSaved'));
    });
  }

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
