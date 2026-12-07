/* focusline. — sign in and create a local account. */

(function () {
  'use strict';

  const F = window.Focusline;
  if (!F) return;

  const $ = id => document.getElementById(id);
  const form = $('authForm');
  if (!form) return;

  const boot = F.init({ page: 'login', guard: false });
  if (!boot || boot.redirected) return;

  const emailInput = $('email');
  const passwordInput = $('password');
  const confirmInput = $('passwordConfirm');
  const confirmWrap = $('confirmWrap');
  const profileFields = $('profileFields');
  const genreField = $('genreField');
  const nomInput = $('nom');
  const prenomInput = $('prenom');
  const ageInput = $('age');
  const villeInput = $('ville');
  const specialiteInput = $('specialite');
  const genreInputs = Array.from(document.querySelectorAll('input[name="genre"]'));

  function paintGenre() {
    document.querySelectorAll('.auth-card label.radio').forEach(label => {
      const input = label.querySelector('input');
      label.classList.toggle('selected', Boolean(input && input.checked));
    });
  }
  const note = $('authNote');
  const submit = $('authSubmit');
  const submitLabel = $('authSubmitLabel');
  const toggle = $('toggleMode');
  const showButton = $('showPassword');
  const hint = $('passwordHint');
  const authTitle = $('authTitle');
  const authSub = $('authSub');
  const authCard = document.querySelector('.auth-card');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode = 'login';
  let busy = false;
  let bootReason = boot.reason || null;

  function showError(message) {
    note.textContent = message;
    note.classList.add('error');
  }

  function showInfo(message) {
    note.textContent = message;
    note.classList.remove('error');
  }

  function showReason() {
    if (!bootReason) return;
    note.textContent = F.t(bootReason);
    note.classList.toggle('error', bootReason !== 'auth.loggedOut');
  }

  function setMode(next, keepReason) {
    mode = next;
    document.title = F.t(mode === 'login' ? 'meta.title.login' : 'meta.title.register');
    submitLabel.textContent = F.t(mode === 'login' ? 'auth.enter' : 'auth.create');
    toggle.textContent = F.t(mode === 'login' ? 'auth.toggleLogin' : 'auth.toggleRegister');
    authTitle.textContent = F.t(mode === 'login' ? 'auth.titleLogin' : 'auth.titleRegister');
    authSub.textContent = F.t(mode === 'login' ? 'auth.subLogin' : 'auth.subRegister');
    confirmWrap.hidden = mode !== 'register';
    confirmInput.required = mode === 'register';
    passwordInput.required = true;
    profileFields.hidden = mode !== 'register';
    genreField.hidden = mode !== 'register';
    nomInput.required = mode === 'register';
    prenomInput.required = mode === 'register';
    ageInput.required = mode === 'register';
    villeInput.required = mode === 'register';
    specialiteInput.required = mode === 'register';
    hint.hidden = mode !== 'register';
    passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    passwordInput.dataset.i18nPlaceholder = mode === 'login' ? 'auth.passwordLoginPh' : 'auth.passwordPh';
    passwordInput.placeholder = F.t(mode === 'login' ? 'auth.passwordLoginPh' : 'auth.passwordPh');
    confirmInput.autocomplete = 'new-password';
    passwordInput.type = 'password';
    confirmInput.type = 'password';
    showButton.textContent = F.t('auth.show');

    if (keepReason && bootReason) showReason();
    else showInfo(F.t(mode === 'login' ? 'auth.noteLogin' : 'auth.noteRegister'));
  }

  toggle.addEventListener('click', () => {
    bootReason = null;
    passwordInput.value = '';
    confirmInput.value = '';
    setMode(mode === 'login' ? 'register' : 'login', false);
    (mode === 'register' ? nomInput : emailInput).focus();
  });

  showButton.addEventListener('click', () => {
    const reveal = passwordInput.type === 'password';
    passwordInput.type = reveal ? 'text' : 'password';
    confirmInput.type = reveal ? 'text' : 'password';
    showButton.textContent = F.t(reveal ? 'auth.hide' : 'auth.show');
  });

  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    // Keep keyboard focus obvious; no decorative motion needed.
    authCard.addEventListener('pointerdown', () => authCard.classList.add('is-pressed'));
    authCard.addEventListener('pointerup', () => authCard.classList.remove('is-pressed'));
    authCard.addEventListener('pointerleave', () => authCard.classList.remove('is-pressed'));
  }

  function nextTarget() {
    const params = new URLSearchParams(window.location.search);
    return F.sanitizeNext(params.get('next')) || 'dashboard.html';
  }

  function finish() {
    window.location.replace(nextTarget());
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirm = confirmInput.value;
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail || !password) {
      showError(F.t('auth.errInvalid'));
      return;
    }

    let profile = null;

    if (mode === 'register') {
      const nom = nomInput.value.trim();
      const prenom = prenomInput.value.trim();
      const age = Number(ageInput.value);
      const ville = villeInput.value;
      const specialite = specialiteInput.value.trim();
      const genreInput = genreInputs.find(input => input.checked);

      if (!nom || !prenom || !Number.isInteger(age) || age < 5 || age > 120 || !ville || !specialite || !genreInput) {
        showError(F.t('auth.errProfile'));
        return;
      }
      profile = { nom: nom, prenom: prenom, age: age, ville: ville, specialite: specialite, genre: genreInput.value };
      if (password.length < 8) {
        showError(F.t('auth.errWeak'));
        return;
      }
      if (password !== confirm) {
        showError(F.t('auth.errMismatch'));
        return;
      }
      if (F.getAccount(email)) {
        showError(F.t('auth.errTaken'));
        return;
      }
    } else {
      const lock = F.attemptLock(email);
      if (lock > 0) {
        showError(F.t('auth.errLocked', { seconds: Math.ceil(lock / 1000) }));
        return;
      }
    }

    busy = true;
    submit.disabled = true;
    submitLabel.textContent = F.t('auth.working');

    try {
      if (mode === 'register') {
        await F.createAccount(email, password, profile);
        F.clearFailures(email);
      } else {
        const account = F.getAccount(email);
        const ok = account ? await F.verifyPassword(account, password) : false;
        if (!ok) {
          const wait = F.recordFailure(email);
          showError(wait
            ? F.t('auth.errLocked', { seconds: Math.ceil(wait / 1000) })
            : F.t('auth.errWrong'));
          return;
        }
        F.clearFailures(email);
      }

      F.startSession(email, false);
      passwordInput.value = '';
      confirmInput.value = '';
      finish();
    } catch (error) {
      showError(F.t('auth.errUnsupported'));
    } finally {
      busy = false;
      submit.disabled = false;
      submitLabel.textContent = F.t(mode === 'login' ? 'auth.enter' : 'auth.create');
    }
  });

  [nomInput, prenomInput, ageInput, villeInput, specialiteInput, emailInput, passwordInput, confirmInput].forEach(input => {
    input.addEventListener('input', () => {
      if (!note.classList.contains('error')) return;
      showInfo(F.t(mode === 'login' ? 'auth.noteLogin' : 'auth.noteRegister'));
    });
  });

  genreInputs.forEach(input => {
    input.addEventListener('change', () => {
      paintGenre();
      if (!note.classList.contains('error')) return;
      showInfo(F.t('auth.noteRegister'));
    });
  });

  document.addEventListener('focusline:lang', () => {
    if (busy) return;
    setMode(mode, true);
  });

  setMode('login', true);
  if (bootReason) showReason();
  emailInput.focus();
})();
