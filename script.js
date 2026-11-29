/* story.dice — roll a story seed, then write it in a quiet ten-minute page. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const WORDS = {
    who: [
      'a retired astronaut', 'a night-shift nurse', 'a runaway chef',
      'a shy magician', 'the last bus driver', 'a bored librarian',
      'a teenage cartographer', 'a disgraced referee'
    ],
    where: [
      'in a flooded library', 'on the last train north', 'under a burnt-out stadium',
      'in a village with no clocks', 'inside a closed cinema', 'at a border checkpoint',
      'on an island made of salt', 'in a hotel with no guests'
    ],
    problem: [
      'finds a letter they never sent', 'must return a stolen moon',
      'hears a song nobody else knows', 'has one hour to confess',
      'discovers a map drawn by their future self', 'is asked to identify a body that looks like them',
      'must keep the secret that saves the town', 'cannot remember the day their sister left'
    ]
  };

  const PIPS = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  const KEYS = ['who', 'where', 'problem'];
  const state = { who: '', where: '', problem: '' };
  const timers = {};

  const seedEl = $('seed');
  seedEl.setAttribute('aria-live', 'polite');

  /* Fill each dice face with nine pip slots. */
  document.querySelectorAll('.pips').forEach(pips => {
    for (let i = 0; i < 9; i++) pips.appendChild(document.createElement('i'));
  });

  function pick(list, current) {
    if (list.length < 2) return list[0];
    let next = current;
    while (next === current) next = list[Math.floor(Math.random() * list.length)];
    return next;
  }

  function capitalise(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function setDie(key, value, animate) {
    const die = document.querySelector('.die[data-die="' + key + '"]');
    $(key + 'Value').textContent = value;

    const face = 1 + Math.floor(Math.random() * 6);
    const active = PIPS[face];
    Array.from(die.querySelectorAll('.pips i')).forEach((pip, index) => {
      pip.classList.toggle('on', active.indexOf(index) !== -1);
    });

    if (animate && !reduced) {
      die.classList.add('rolling');
      clearTimeout(timers[key]);
      timers[key] = setTimeout(() => die.classList.remove('rolling'), 400);
    }
  }

  function rollOne(key, animate) {
    const next = pick(WORDS[key], state[key]);
    state[key] = next;
    setDie(key, next, animate !== false);
  }

  function updateSeed() {
    seedEl.textContent = capitalise(state.who) + ' ' + state.where + ' ' + state.problem + '.';
  }

  function rollAll(animate) {
    KEYS.forEach(key => rollOne(key, animate));
    updateSeed();
  }

  document.querySelectorAll('.die').forEach(die => {
    die.addEventListener('click', () => {
      rollOne(die.dataset.die, true);
      updateSeed();
    });
  });

  $('roll').addEventListener('click', () => rollAll(true));

  /* ---------- Focus mode ---------- */
  const focus = $('focus');
  const draft = $('draft');
  const timerEl = $('timer');
  const wordCount = $('wordCount');
  const savedNote = $('savedNote');
  const STORAGE_KEY = 'story-dice-draft';
  const FULL_TIME = 10 * 60;

  let remaining = FULL_TIME;
  let timerId = null;
  let saveTimer = null;

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return minutes + ':' + String(rest).padStart(2, '0');
  }

  function renderTimer() {
    timerEl.textContent = formatTime(remaining);
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  function startTimer() {
    if (timerId || remaining <= 0) return;
    timerId = setInterval(() => {
      remaining--;
      renderTimer();
      if (remaining <= 0) {
        stopTimer();
        savedNote.textContent = 'Time is up — keep writing if you want.';
      }
    }, 1000);
  }

  function countWords(text) {
    const matches = text.trim().match(/\S+/g);
    return matches ? matches.length : 0;
  }

  function renderWordCount() {
    wordCount.textContent = countWords(draft.value) + ' words';
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, draft.value);
      savedNote.textContent = 'Saved in this browser';
    } catch (error) {
      savedNote.textContent = 'Browser storage unavailable';
    }
  }

  try {
    draft.value = localStorage.getItem(STORAGE_KEY) || '';
  } catch (error) {
    savedNote.textContent = 'Browser storage unavailable';
  }
  renderWordCount();

  draft.addEventListener('input', () => {
    renderWordCount();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 350);
  });

  function openFocus() {
    focus.hidden = false;
    startTimer();
    renderWordCount();
    setTimeout(() => draft.focus(), 30);
  }

  function closeFocus() {
    stopTimer();
    focus.hidden = true;
    saveDraft();
  }

  $('write').addEventListener('click', openFocus);
  $('closeFocus').addEventListener('click', closeFocus);
  $('resetTimer').addEventListener('click', () => {
    remaining = FULL_TIME;
    renderTimer();
    savedNote.textContent = 'Saved in this browser';
    if (!focus.hidden) startTimer();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !focus.hidden) closeFocus();
  });

  /* First roll. */
  rollAll(false);
  renderTimer();
})();
