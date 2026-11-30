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
  const rememberInput = $('remember');
  const note = $('authNote');
  const submit = $('authSubmit');
  const submitLabel = $('authSubmitLabel');
  const toggle = $('toggleMode');
  const showButton = $('showPassword');
  const hint = $('passwordHint');
  const cardKind = $('cardKind');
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
    cardKind.textContent = F.t(mode === 'login' ? 'auth.cardLogin' : 'auth.cardRegister');
    confirmWrap.hidden = mode !== 'register';
    confirmInput.required = mode === 'register';
    hint.hidden = mode !== 'register';
    passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    confirmInput.autocomplete = 'new-password';
    passwordInput.type = 'password';
    confirmInput.type = 'password';
    showButton.textContent = F.t('auth.show');

    if (keepReason && bootReason) showReason();
    else showInfo(F.t(mode === 'login' ? 'auth.noteLogin' : 'auth.noteRegister'));

    if (authCard) authCard.classList.remove('accepted');
  }

  toggle.addEventListener('click', () => {
    bootReason = null;
    passwordInput.value = '';
    confirmInput.value = '';
    setMode(mode === 'login' ? 'register' : 'login', false);
    emailInput.focus();
  });

  showButton.addEventListener('click', () => {
    const reveal = passwordInput.type === 'password';
    passwordInput.type = reveal ? 'text' : 'password';
    confirmInput.type = reveal ? 'text' : 'password';
    showButton.textContent = F.t(reveal ? 'auth.hide' : 'auth.show');
  });

  if (!reduced && authCard) {
    authCard.addEventListener('pointermove', event => {
      const rect = authCard.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      authCard.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
      authCard.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    });
    authCard.addEventListener('pointerleave', () => {
      authCard.style.setProperty('--rx', '0deg');
      authCard.style.setProperty('--ry', '0deg');
    });
  }

  function nextTarget() {
    const params = new URLSearchParams(window.location.search);
    return F.sanitizeNext(params.get('next')) || 'dashboard.html';
  }

  function finish() {
    const go = () => window.location.replace(nextTarget());
    if (reduced || !authCard) {
      go();
      return;
    }
    authCard.classList.add('accepted');
    window.setTimeout(go, 420);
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

    if (mode === 'register') {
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
        await F.createAccount(email, password);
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

      F.startSession(email, Boolean(rememberInput.checked));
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

  [emailInput, passwordInput, confirmInput].forEach(input => {
    input.addEventListener('input', () => {
      if (!note.classList.contains('error')) return;
      showInfo(F.t(mode === 'login' ? 'auth.noteLogin' : 'auth.noteRegister'));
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
