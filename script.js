/* moodline. — a private daily mood log with a chart, streaks and patterns. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const USERS_KEY = 'moodline_users';
  const SESSION_KEY = 'moodline_session';

  const MOODS = [
    { key: 'heavy', label: 'Heavy', score: 1, color: '#4b4e6d' },
    { key: 'low', label: 'Low', score: 2, color: '#6c7a89' },
    { key: 'okay', label: 'Okay', score: 3, color: '#8ab6d6' },
    { key: 'good', label: 'Good', score: 4, color: '#f4a261' },
    { key: 'radiant', label: 'Radiant', score: 5, color: '#ffc857' }
  ];
  const TAGS = ['Work', 'Study', 'People', 'Rest', 'Health', 'Alone'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const auth = $('auth');
  const app = $('app');
  let users = load(USERS_KEY, {});
  let session = load(SESSION_KEY, null);
  let current = null;
  let mode = 'login';
  let chosenMood = 'okay';
  let chosenTags = [];

  /* ---------- Helpers ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function saveUsers() {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch (error) { /* blocked */ }
  }

  function saveSession() {
    try {
      if (session) localStorage.setItem(SESSION_KEY, session);
      else localStorage.removeItem(SESSION_KEY);
    } catch (error) { /* blocked */ }
  }

  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function parseKey(key) {
    const parts = key.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(date, amount) {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + amount);
    return copy;
  }

  function lastDays(count) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result = [];
    for (let i = count - 1; i >= 0; i--) result.push(addDays(today, -i));
    return result;
  }

  function moodByKey(key) {
    return MOODS.find(mood => mood.key === key);
  }

  function entryFor(date) {
    if (!current || !current.entries) return null;
    return current.entries[dateKey(date)] || null;
  }

  function mostCommon(values) {
    if (!values.length) return null;
    const counts = {};
    values.forEach(value => { counts[value] = (counts[value] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  }

  /* ---------- Pickers ---------- */
  function buildPickers() {
    const moodBox = $('moods');
    MOODS.forEach(mood => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mood';
      button.dataset.mood = mood.key;
      button.style.setProperty('--mood-colour', mood.color);
      button.style.setProperty('--mood-soft', mood.color + '22');

      const dot = document.createElement('i');
      const label = document.createElement('span');
      label.textContent = mood.label;
      button.append(dot, label);
      button.addEventListener('click', () => selectMood(mood.key));
      moodBox.appendChild(button);
    });

    const tagBox = $('tags');
    TAGS.forEach(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tag';
      button.dataset.tag = name;
      button.textContent = name;
      button.addEventListener('click', () => toggleTag(name));
      tagBox.appendChild(button);
    });
  }

  function selectMood(key) {
    chosenMood = key;
    document.querySelectorAll('.moods .mood').forEach(button =>
      button.classList.toggle('selected', button.dataset.mood === key)
    );
  }

  function updateTagButtons() {
    $('tags').querySelectorAll('button').forEach(button =>
      button.classList.toggle('selected', chosenTags.indexOf(button.dataset.tag) !== -1)
    );
  }

  function toggleTag(name) {
    const index = chosenTags.indexOf(name);
    if (index === -1) chosenTags.push(name);
    else chosenTags.splice(index, 1);
    updateTagButtons();
  }

  /* ---------- Login ---------- */
  function setMode(next) {
    mode = next;
    $('authSubmit').textContent = mode === 'login' ? 'Enter' : 'Create log';
    $('toggleMode').textContent = mode === 'login' ? 'New here? Create a log' : 'Already have a log? Enter';
    const note = $('authNote');
    note.textContent = mode === 'login'
      ? 'Already have a log? Enter your name and PIN.'
      : 'Choose a name and a 4-digit PIN to start.';
    note.classList.remove('error');
  }

  $('toggleMode').addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));

  $('authForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('username').value.trim();
    const pin = $('pin').value.trim();
    const note = $('authNote');

    if (!name || !/^\d{4}$/.test(pin)) {
      note.textContent = 'Enter a name and a 4-digit PIN.';
      note.classList.add('error');
      return;
    }

    const key = name.toLowerCase();
    if (mode === 'register') {
      if (users[key]) {
        note.textContent = 'That name already has a log. Enter instead.';
        note.classList.add('error');
        return;
      }
      users[key] = { name: name, pin: pin, entries: {} };
    } else {
      if (!users[key] || users[key].pin !== pin) {
        note.textContent = 'Wrong name or PIN.';
        note.classList.add('error');
        return;
      }
    }

    saveUsers();
    session = key;
    saveSession();
    $('pin').value = '';
    showApp();
  });

  $('logout').addEventListener('click', () => {
    session = null;
    current = null;
    saveSession();
    app.hidden = true;
    auth.hidden = false;
    $('pin').value = '';
    $('note').value = '';
    chosenTags = [];
    updateTagButtons();
    setMode('login');
    $('authNote').textContent = 'Logged out. Enter your name and PIN.';
    $('username').focus();
  });

  function showApp() {
    current = users[session];
    if (!current) {
      session = null;
      saveSession();
      auth.hidden = false;
      app.hidden = true;
      return;
    }
    auth.hidden = true;
    app.hidden = false;
    $('hello').textContent = 'Hello, ' + current.name;
    render();
  }

  /* ---------- Summary ---------- */
  function currentStreak() {
    let day = new Date();
    day.setHours(0, 0, 0, 0);
    if (!entryFor(day)) day = addDays(day, -1);

    let count = 0;
    while (entryFor(day)) {
      count++;
      day = addDays(day, -1);
    }
    return count;
  }

  function renderNumbers() {
    const week = lastDays(7).map(entryFor).filter(Boolean);
    const totalScore = week.reduce((sum, entry) => {
      const mood = moodByKey(entry.mood);
      return sum + (mood ? mood.score : 0);
    }, 0);

    $('streak').textContent = String(currentStreak());
    $('average').textContent = week.length ? (totalScore / week.length).toFixed(1) : '—';
    $('entries').textContent = String(Object.keys(current.entries || {}).length);
  }

  function renderWeek() {
    const box = $('week');
    box.replaceChildren();
    const entries = [];

    lastDays(7).forEach(date => {
      const entry = entryFor(date);
      const mood = entry ? moodByKey(entry.mood) : null;
      if (entry) entries.push(entry);

      const orb = document.createElement('div');
      orb.className = 'orb' + (entry ? '' : ' empty');
      orb.style.setProperty('--mood-colour', mood ? mood.color : '');
      orb.style.setProperty('--mood-soft', mood ? mood.color + '22' : '');

      const ball = document.createElement('div');
      ball.className = 'ball';
      const inner = document.createElement('i');
      ball.appendChild(inner);

      const label = document.createElement('span');
      label.className = 'day';
      label.textContent = DAYS[date.getDay()];

      orb.append(ball, label);
      box.appendChild(orb);
    });

    if (!entries.length) {
      $('patternNote').textContent = 'No check-ins yet';
      return;
    }

    const mood = moodByKey(mostCommon(entries.map(entry => entry.mood)));
    const tagValues = entries.reduce((all, entry) => all.concat(Array.isArray(entry.tags) ? entry.tags : []), []);
    const tag = mostCommon(tagValues);
    $('patternNote').textContent = 'Mostly ' + (mood ? mood.label.toLowerCase() : 'mixed') +
      (tag ? ' · ' + tag.toLowerCase() + ' often' : '');
  }

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawChart() {
    if (!current) return;
    const canvas = $('chart');
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const width = rect.width;
    const height = rect.height;
    const pad = { left: 34, right: 14, top: 16, bottom: 28 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const y = score => pad.top + plotH - ((score - 1) / 4) * plotH;
    const slot = plotW / 6;

    const styles = getComputedStyle(document.documentElement);
    const muted = styles.getPropertyValue('--muted').trim() || '#706b63';
    const accent = styles.getPropertyValue('--accent').trim() || '#e0533a';
    const line = styles.getPropertyValue('--line').trim() || 'rgba(22,22,22,.13)';
    const mono = styles.getPropertyValue('--mono').trim() || 'monospace';

    ctx.font = '10px ' + mono;
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let score = 1; score <= 5; score++) {
      const lineY = y(score);
      ctx.beginPath();
      ctx.moveTo(pad.left, lineY);
      ctx.lineTo(width - pad.right, lineY);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(String(score), pad.left - 8, lineY);
    }

    const days = lastDays(7);
    const points = days.map((date, index) => {
      const entry = entryFor(date);
      const mood = entry && moodByKey(entry.mood);
      if (!mood) return null;
      return { x: pad.left + slot * index, y: y(mood.score), mood: mood };
    });

    ctx.beginPath();
    let drawing = false;
    points.forEach(point => {
      if (!point) { drawing = false; return; }
      if (!drawing) { ctx.moveTo(point.x, point.y); drawing = true; }
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    points.forEach(point => {
      if (!point) return;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = point.mood.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.fillStyle = muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    days.forEach((date, index) => {
      ctx.fillText(DAYS[date.getDay()], pad.left + slot * index, height - pad.bottom + 8);
    });
  }

  function renderHistory() {
    const box = $('history');
    box.replaceChildren();
    const keys = Object.keys(current.entries || {}).sort().reverse().slice(0, 7);

    if (!keys.length) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = 'Nothing logged yet. Your first check-in will appear here.';
      box.appendChild(empty);
      return;
    }

    keys.forEach(key => {
      const entry = current.entries[key];
      const mood = moodByKey(entry.mood) || MOODS[2];
      const date = parseKey(key);

      const row = document.createElement('div');
      row.className = 'line-item';
      row.style.setProperty('--mood-colour', mood.color);

      const dateEl = document.createElement('span');
      dateEl.className = 'date';
      dateEl.textContent = DAYS[date.getDay()] + ' ' + date.getDate();

      const swatch = document.createElement('span');
      swatch.className = 'swatch';

      const text = document.createElement('span');
      text.className = 'text';
      text.textContent = entry.note || 'No note';
      text.title = entry.note || '';

      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = (entry.tags || []).join(', ') || '—';

      row.append(dateEl, swatch, text, meta);
      box.appendChild(row);
    });
  }

  function render() {
    if (!current) return;
    const todayEntry = entryFor(new Date());

    if (todayEntry) {
      chosenMood = todayEntry.mood || 'okay';
      chosenTags = Array.isArray(todayEntry.tags) ? todayEntry.tags.slice() : [];
      $('note').value = todayEntry.note || '';
    }

    selectMood(chosenMood);
    updateTagButtons();
    $('todayLabel').textContent = todayEntry ? 'Saved — edit and save again' : 'Not logged yet';
    $('note').placeholder = todayEntry ? 'Edit your line for today…' : 'One line about today…';

    renderNumbers();
    renderWeek();
    drawChart();
    renderHistory();
  }

  /* ---------- Save ---------- */
  $('saveEntry').addEventListener('click', () => {
    if (!current) return;
    current.entries = current.entries || {};
    current.entries[dateKey(new Date())] = {
      mood: chosenMood,
      note: $('note').value.trim(),
      tags: chosenTags.slice()
    };
    saveUsers();
    render();
  });

  $('note').addEventListener('keydown', event => {
    if (event.key === 'Enter') $('saveEntry').click();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => drawChart()).observe($('chart'));
  }

  /* ---------- Start ---------- */
  buildPickers();
  setMode('login');
  if (session && users[session]) showApp();
})();
