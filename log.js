/* focusline. — log a session page and focus timer. */

(function () {
  'use strict';

  const F = window.Focusline;
  if (!F) return;

  const $ = id => document.getElementById(id);
  const boot = F.init({ page: 'log', guard: true });
  if (!boot || boot.redirected) return;

  const account = boot.account;
  const minutesInput = $('minutes');
  const noteInput = $('note');
  const savedLabel = $('todayLabel');

  const params = new URLSearchParams(window.location.search);
  const dateParam = params.get('date') || '';
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? F.parseKey(dateParam) : null;
  const editing = Boolean(parsedDate && !isNaN(parsedDate.getTime()));
  const editingKey = editing ? dateParam : F.dateKey(new Date());
  const editingDate = editing ? parsedDate : new Date();

  let chosenLevel = 'steady';
  let chosenSubjects = [];
  let todayEntry = null;
  let timerMode = 'focus';
  let timerSeconds = 25 * 60;
  let timerRunning = false;
  let timerId = null;
  let timerNoteKey = 'timer.note';

  function readToday() {
    todayEntry = F.entryFor(account, editingDate);
    if (!todayEntry) return;
    minutesInput.value = String(todayEntry.minutes || 0);
    noteInput.value = todayEntry.note || '';
    chosenLevel = todayEntry.level || 'steady';
    chosenSubjects = Array.isArray(todayEntry.subjects) ? todayEntry.subjects.slice() : [];
  }

  function buildPickers() {
    const levelBox = $('levels');
    if (levelBox) {
      levelBox.replaceChildren();
      F.LEVELS.forEach(level => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'level';
        button.dataset.level = level.key;
        button.style.setProperty('--level-colour', level.color);
        button.style.setProperty('--level-soft', level.color + '22');

        const dot = document.createElement('i');
        const label = document.createElement('span');
        label.textContent = F.levelLabel(level.key);
        button.append(dot, label);
        button.addEventListener('click', () => selectLevel(level.key));
        levelBox.appendChild(button);
      });
    }

    const tagBox = $('tags');
    if (tagBox) {
      tagBox.replaceChildren();
      F.SUBJECTS.forEach(name => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tag';
        button.dataset.tag = name;
        button.textContent = F.subjectLabel(name);
        button.addEventListener('click', () => toggleSubject(name));
        tagBox.appendChild(button);
      });
    }
  }

  function selectLevel(key) {
    chosenLevel = key;
    document.querySelectorAll('.levels .level').forEach(button => {
      button.classList.toggle('selected', button.dataset.level === key);
    });
  }

  function updateSubjectButtons() {
    const tagBox = $('tags');
    if (!tagBox) return;
    tagBox.querySelectorAll('button[data-tag]').forEach(button => {
      button.classList.toggle('selected', chosenSubjects.indexOf(button.dataset.tag) !== -1);
    });
  }

  function toggleSubject(name) {
    const index = chosenSubjects.indexOf(name);
    if (index === -1) chosenSubjects.push(name);
    else chosenSubjects.splice(index, 1);
    updateSubjectButtons();
  }

  function savedText() {
    if (!savedLabel) return;
    if (!todayEntry) {
      savedLabel.textContent = F.t('today.notLogged');
      return;
    }
    const time = F.savedTime(todayEntry.savedAt) || F.t('today.todayWord');
    const isToday = editingKey === F.dateKey(new Date());
    savedLabel.textContent = isToday
      ? F.t('today.saved', { time: time })
      : F.t('log.savedEntry', { time: time });
  }

  function updateEditingUI() {
    if (!editing) return;
    const banner = $('editBanner');
    const bannerText = $('editBannerText');
    if (bannerText) bannerText.textContent = F.t('log.editing', { date: F.formatDate(editingDate) });
    if (banner) banner.hidden = false;
    const heading = document.querySelector('.page-title');
    if (heading) {
      heading.dataset.i18n = 'log.editTitle';
      heading.textContent = F.t('log.editTitle');
    }
  }

  function updateNotePlaceholder() {
    if (noteInput) noteInput.placeholder = F.t(todayEntry ? 'today.noteEditPh' : 'today.notePh');
  }

  function renderGlance() {
    const minutes = todayEntry ? Number(todayEntry.minutes) || 0 : 0;
    const minutesEl = $('todayMinutes');
    const focusEl = $('todayFocus');
    const subjectsEl = $('todaySubjects');
    if (minutesEl) minutesEl.textContent = F.formatDuration(minutes);
    if (focusEl) focusEl.textContent = todayEntry && todayEntry.level ? F.levelLabel(todayEntry.level) : '—';
    if (subjectsEl) {
      const subjects = todayEntry && Array.isArray(todayEntry.subjects) ? todayEntry.subjects : [];
      subjectsEl.textContent = subjects.length ? subjects.map(F.subjectLabel).join(', ') : '—';
    }
  }

  function setTimerNote(key) {
    timerNoteKey = key;
    const note = $('timerNote');
    if (note) note.textContent = F.t(key);
  }

  function updateTimerDisplay() {
    const display = $('timerDisplay');
    const status = $('timerStatus');
    const start = $('timerStart');
    if (display) display.textContent = Math.floor(timerSeconds / 60) + ':' + String(timerSeconds % 60).padStart(2, '0');
    if (status) {
      status.textContent = F.t(timerMode === 'focus' ? 'timer.focus' : 'timer.break') +
        ' / ' + Math.ceil(timerSeconds / 60);
    }
    if (start) start.textContent = F.t(timerRunning ? 'timer.pause' : 'timer.start');
  }

  function stopTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;
    timerMode = 'focus';
    timerSeconds = 25 * 60;
    updateTimerDisplay();
  }

  function timerComplete() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;

    if (timerMode === 'focus') {
      const minutes = Math.max(0, Number(minutesInput.value) || 0);
      minutesInput.value = String(F.clamp(minutes + 25, 0, 1440));
      if (!noteInput.value.trim()) noteInput.value = F.t('timer.autoNote');
      setTimerNote('timer.doneFocus');
      timerMode = 'break';
      timerSeconds = 5 * 60;
    } else {
      setTimerNote('timer.doneBreak');
      timerMode = 'focus';
      timerSeconds = 25 * 60;
    }
    updateTimerDisplay();
  }

  function tick() {
    timerSeconds = Math.max(0, timerSeconds - 1);
    updateTimerDisplay();
    if (timerSeconds === 0) timerComplete();
  }

  const saveButton = $('saveEntry');
  if (saveButton) {
    saveButton.addEventListener('click', () => {
      const minutes = F.clamp(Math.floor(Number(minutesInput.value) || 0), 0, 1440);
      const previous = account.entries && account.entries[editingKey];
      todayEntry = {
        minutes: minutes,
        level: chosenLevel,
        subjects: chosenSubjects.slice(),
        note: noteInput.value.trim(),
        savedAt: previous && previous.savedAt ? previous.savedAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      account.entries = account.entries || {};
      account.entries[editingKey] = todayEntry;
      F.persistAccount(account);
      savedText();
      updateNotePlaceholder();
      renderGlance();
      F.toast(editing ? F.t('hist.updated') : F.t('today.saved', { time: F.savedTime(todayEntry.savedAt) }));
    });
  }

  if (minutesInput) {
    minutesInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (saveButton) saveButton.click();
      }
    });
  }

  const timerStart = $('timerStart');
  if (timerStart) {
    timerStart.addEventListener('click', () => {
      if (timerRunning) {
        window.clearInterval(timerId);
        timerId = null;
        timerRunning = false;
        setTimerNote('timer.paused');
      } else {
        timerRunning = true;
        timerId = window.setInterval(tick, 1000);
        setTimerNote(timerMode === 'focus' ? 'timer.runningFocus' : 'timer.runningBreak');
      }
      updateTimerDisplay();
    });
  }

  const timerReset = $('timerReset');
  if (timerReset) {
    timerReset.addEventListener('click', () => {
      stopTimer();
      setTimerNote('timer.note');
    });
  }

  function paint() {
    buildPickers();
    selectLevel(chosenLevel);
    updateSubjectButtons();
    savedText();
    updateNotePlaceholder();
    updateEditingUI();
    renderGlance();
    updateTimerDisplay();
    setTimerNote(timerNoteKey);
  }

  document.addEventListener('focusline:lang', paint);
  window.addEventListener('pagehide', () => {
    if (timerId !== null) window.clearInterval(timerId);
  });

  readToday();
  paint();
})();
