/* focusline. — a private study log with a chart and streaks. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const USERS_KEY = 'focusline_accounts';
  const SESSION_KEY = 'focusline_auth';

  const LEVELS = [
    { key: 'scattered', label: 'Scattered', score: 1, color: '#6c7a89' },
    { key: 'light', label: 'Light', score: 2, color: '#7aa6c2' },
    { key: 'steady', label: 'Steady', score: 3, color: '#8ab6d6' },
    { key: 'focused', label: 'Focused', score: 4, color: '#9b8cff' },
    { key: 'deep', label: 'Deep', score: 5, color: '#5eead4' }
  ];
  const SUBJECTS = ['SQL', 'Excel', 'Power BI', 'HTML/CSS', 'JavaScript', 'French', 'Other'];
  const SUBJECT_COLOURS = {
    'SQL': '#9b8cff', 'Excel': '#5eead4', 'Power BI': '#ffc857',
    'HTML/CSS': '#7aa6c2', 'JavaScript': '#f4a261', 'French': '#e87aa0', 'Other': '#8b93a7'
  };
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
  const HEAT_DAYS = 30;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const auth = $('auth');
  const app = $('app');
  const authCard = document.querySelector('.auth-card');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let users = load(USERS_KEY, {});
  let session = load(SESSION_KEY, null);
  let current = null;
  let mode = 'login';
  let chosenLevel = 'steady';
  let chosenSubjects = [];
  let timerMode = 'focus';
  let timerSeconds = 25 * 60;
  let timerRunning = false;
  let timerId = null;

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

  function levelByKey(key) {
    return LEVELS.find(level => level.key === key);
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

  function colourFor(subject) {
    return SUBJECT_COLOURS[subject] || SUBJECT_COLOURS.Other;
  }

  function formatTime(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function heatLevel(minutes) {
    if (!minutes) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
  }

  function updateClock() {
    const now = new Date();
    const date = DAYS[now.getDay()] + ' ' + pad(now.getDate()) + ' ' + MONTHS[now.getMonth()] + ' ' + now.getFullYear();
    const time = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    $('clock').textContent = date + ' · ' + time;
  }

  function savedTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    return pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /* ---------- Pickers ---------- */
  function buildPickers() {
    const levelBox = $('levels');
    LEVELS.forEach(level => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level';
      button.dataset.level = level.key;
      button.style.setProperty('--level-colour', level.color);
      button.style.setProperty('--level-soft', level.color + '22');

      const dot = document.createElement('i');
      const label = document.createElement('span');
      label.textContent = level.label;
      button.append(dot, label);
      button.addEventListener('click', () => selectLevel(level.key));
      levelBox.appendChild(button);
    });

    const tagBox = $('tags');
    SUBJECTS.forEach(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tag';
      button.dataset.tag = name;
      button.textContent = name;
      button.addEventListener('click', () => toggleSubject(name));
      tagBox.appendChild(button);
    });
  }

  function selectLevel(key) {
    chosenLevel = key;
    document.querySelectorAll('.levels .level').forEach(button =>
      button.classList.toggle('selected', button.dataset.level === key)
    );
  }

  function updateSubjectButtons() {
    $('tags').querySelectorAll('button').forEach(button =>
      button.classList.toggle('selected', chosenSubjects.indexOf(button.dataset.tag) !== -1)
    );
  }

  function toggleSubject(name) {
    const index = chosenSubjects.indexOf(name);
    if (index === -1) chosenSubjects.push(name);
    else chosenSubjects.splice(index, 1);
    updateSubjectButtons();
  }

  /* ---------- Login ---------- */
  function setMode(next) {
    mode = next;
    $('authSubmit').textContent = mode === 'login' ? 'Enter' : 'Create log';
    $('toggleMode').textContent = mode === 'login' ? 'New here? Create a log' : 'Already have a log? Enter';
    const note = $('authNote');
    note.textContent = mode === 'login'
      ? 'Already have a log? Enter your email and password.'
      : 'Choose an email and a password to start.';
    note.classList.remove('error');
    $('cardKind').textContent = mode === 'login' ? 'FOCUSLINE / MEMBER ACCESS' : 'FOCUSLINE / NEW MEMBER';
    $('password').type = 'password';
    $('showPassword').textContent = 'Show';
    authCard.classList.remove('accepted');
  }

  $('toggleMode').addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));

  if (!reduced) {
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

  $('showPassword').addEventListener('click', () => {
    const input = $('password');
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    $('showPassword').textContent = reveal ? 'Hide' : 'Show';
  });

  $('authForm').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    const password = $('password').value;
    const note = $('authNote');
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail || password.length < 6) {
      note.textContent = 'Enter a valid email and a password of at least 6 characters.';
      note.classList.add('error');
      return;
    }

    if (mode === 'register') {
      if (users[email]) {
        note.textContent = 'That email already has a log. Enter instead.';
        note.classList.add('error');
        return;
      }
      users[email] = { email: email, password: password, goalHours: 10, entries: {} };
    } else {
      if (!users[email] || users[email].password !== password) {
        note.textContent = 'Wrong email or password.';
        note.classList.add('error');
        return;
      }
    }

    saveUsers();
    session = email;
    saveSession();
    $('password').value = '';

    if (reduced) {
      showApp();
      return;
    }
    authCard.classList.add('accepted');
    setTimeout(showApp, 430);
  });

  $('logout').addEventListener('click', () => {
    stopTimer();
    session = null;
    current = null;
    saveSession();
    app.hidden = true;
    auth.hidden = false;
    $('password').value = '';
    $('minutes').value = '';
    $('note').value = '';
    $('historyFilter').value = '';
    chosenSubjects = [];
    updateSubjectButtons();
    setMode('login');
    $('authNote').textContent = 'Logged out. Enter your email and password.';
    $('email').focus();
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
    if (typeof current.goalHours !== 'number') {
      current.goalHours = 10;
      saveUsers();
    }
    $('hello').textContent = 'Hello, ' + (current.email.split('@')[0] || 'there');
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

  function renderNumbers(weekEntries) {
    const minutes = weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const goalHours = current.goalHours;
    const progress = Math.min(1, minutes / (goalHours * 60));
    const ring = $('goalRing');

    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
    ring.style.stroke = progress >= 1 ? '#5eead4' : 'var(--accent)';
    $('goalPercent').textContent = Math.round(progress * 100) + '%';
    $('goalText').textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + ' / ' + goalHours + 'h';
    $('weekGoal').value = String(goalHours);

    $('streak').textContent = String(currentStreak());
    $('hours').textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + 'h';
    $('sessions').textContent = String(Object.keys(current.entries || {}).length);
  }

  function renderWeek(weekEntries) {
    const box = $('week');
    box.replaceChildren();
    const values = lastDays(7).map(date => {
      const entry = entryFor(date);
      return { date: date, minutes: entry ? Number(entry.minutes) || 0 : 0, entry: entry };
    });
    const max = Math.max(60, Math.max.apply(null, values.map(item => item.minutes)));

    values.forEach(item => {
      const day = document.createElement('div');
      day.className = 'bar-day' + (item.entry ? '' : ' empty');
      day.style.setProperty('--height', item.minutes ? Math.max(4, (item.minutes / max) * 100) + '%' : '0%');

      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      track.appendChild(fill);

      const label = document.createElement('span');
      label.className = 'day';
      label.textContent = DAYS[item.date.getDay()];

      day.append(track, label);
      box.appendChild(day);
    });

    if (!weekEntries.length) {
      $('patternNote').textContent = 'No sessions yet';
      return;
    }

    const subjects = weekEntries.reduce((all, entry) => all.concat(Array.isArray(entry.subjects) ? entry.subjects : []), []);
    const subject = mostCommon(subjects);
    const total = weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    $('patternNote').textContent = (subject ? 'Mostly ' + subject.toLowerCase() + ' · ' : '') +
      (total / 60).toFixed(1).replace(/\.0$/, '') + 'h this week';
  }

  function renderBreakdown(weekEntries) {
    const donut = $('donut');
    const list = $('subjectList');
    list.replaceChildren();

    const totals = {};
    weekEntries.forEach(entry => {
      const minutes = Number(entry.minutes) || 0;
      (entry.subjects || []).forEach(subject => {
        totals[subject] = (totals[subject] || 0) + minutes;
      });
    });

    const total = Object.keys(totals).reduce((sum, key) => sum + totals[key], 0);
    if (!total) {
      donut.style.background = 'rgba(244,242,237,.08)';
      $('donutTotal').textContent = '0h';
      const empty = document.createElement('p');
      empty.className = 'subject-empty';
      empty.textContent = 'Add subjects to a session to see the split.';
      list.appendChild(empty);
      return;
    }

    const sorted = Object.keys(totals).sort((a, b) => totals[b] - totals[a]);
    let cursor = 0;
    const slices = sorted.map(subject => {
      const start = cursor;
      cursor += (totals[subject] / total) * 100;
      return colourFor(subject) + ' ' + start.toFixed(2) + '% ' + cursor.toFixed(2) + '%';
    });
    donut.style.background = 'conic-gradient(' + slices.join(',') + ')';
    $('donutTotal').textContent = (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';

    sorted.forEach(subject => {
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.style.setProperty('--subject-colour', colourFor(subject));

      const dot = document.createElement('i');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = subject;
      const value = document.createElement('span');
      value.className = 'val';
      value.textContent = Math.round((totals[subject] / total) * 100) + '% · ' +
        (totals[subject] / 60).toFixed(1).replace(/\.0$/, '') + 'h';

      row.append(dot, name, value);
      list.appendChild(row);
    });
  }

  function renderHeatmap() {
    const box = $('heatmap');
    box.replaceChildren();
    const days = lastDays(HEAT_DAYS);
    let active = 0;
    let total = 0;

    days.forEach(date => {
      const entry = entryFor(date);
      const minutes = entry ? Number(entry.minutes) || 0 : 0;
      if (minutes > 0) { active++; total += minutes; }

      const cell = document.createElement('span');
      cell.className = 'heat-cell l' + heatLevel(minutes);
      cell.title = DAYS[date.getDay()] + ' ' + (date.getMonth() + 1) + '/' + date.getDate() +
        ' — ' + minutes + 'm';
      box.appendChild(cell);
    });

    $('heatmapNote').textContent = active + ' active · ' +
      (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';
  }

  function renderBadges(weekEntries) {
    const box = $('badges');
    box.replaceChildren();

    const streak = currentStreak();
    const weekMinutes = weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const tried = {};
    Object.keys(current.entries || {}).forEach(key => {
      (current.entries[key].subjects || []).forEach(subject => { tried[subject] = true; });
    });

    const list = [
      { icon: '🔥', name: '7-day streak', desc: 'Study seven days in a row', earned: streak >= 7 },
      { icon: '⏱️', name: '10h week', desc: 'Log ten hours in one week', earned: weekMinutes >= 600 },
      { icon: '🎯', name: '5 subjects', desc: 'Try five different subjects', earned: Object.keys(tried).length >= 5 }
    ];

    list.forEach(item => {
      const badge = document.createElement('div');
      badge.className = 'badge ' + (item.earned ? 'earned' : 'locked');

      const icon = document.createElement('div');
      icon.className = 'badge-icon';
      icon.textContent = item.icon;

      const copy = document.createElement('div');
      copy.className = 'badge-copy';
      const name = document.createElement('strong');
      name.textContent = item.name;
      const desc = document.createElement('span');
      desc.textContent = item.earned ? 'Unlocked' : item.desc;
      copy.append(name, desc);

      badge.append(icon, copy);
      box.appendChild(badge);
    });

    const earned = list.filter(item => item.earned).length;
    $('badgeCount').textContent = earned + ' / ' + list.length + ' unlocked';
  }

  function drawChart(values) {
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
    const pad = { left: 42, right: 14, top: 16, bottom: 28 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const max = Math.max(60, Math.max.apply(null, values.map(item => item.minutes)) * 1.1);
    const y = minutes => pad.top + plotH - (minutes / max) * plotH;
    const slot = plotW / 6;

    const styles = getComputedStyle(document.documentElement);
    const muted = styles.getPropertyValue('--muted').trim() || '#9aa3bb';
    const accent = styles.getPropertyValue('--accent').trim() || '#9b8cff';
    const line = styles.getPropertyValue('--line').trim() || 'rgba(244,242,237,.14)';
    const mono = styles.getPropertyValue('--mono').trim() || 'monospace';

    ctx.font = '10px ' + mono;
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    [0, max / 2, max].forEach(value => {
      const lineY = y(value);
      ctx.beginPath();
      ctx.moveTo(pad.left, lineY);
      ctx.lineTo(width - pad.right, lineY);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(Math.round(value) + 'm', pad.left - 8, lineY);
    });

    const points = values.map((item, index) => {
      if (!item.entry || !item.minutes) return null;
      const level = levelByKey(item.entry.level) || LEVELS[2];
      return { x: pad.left + slot * index, y: y(item.minutes), colour: level.color };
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
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = point.colour;
      ctx.fill();
      ctx.strokeStyle = '#0f1220';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.fillStyle = muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    values.forEach((item, index) => {
      ctx.fillText(DAYS[item.date.getDay()], pad.left + slot * index, height - pad.bottom + 8);
    });
  }

  function renderHistory() {
    const box = $('history');
    box.replaceChildren();
    const filter = $('historyFilter').value;
    const keys = Object.keys(current.entries || {}).sort().reverse().filter(key => {
      if (!filter) return true;
      return (current.entries[key].subjects || []).indexOf(filter) !== -1;
    }).slice(0, 7);

    if (!keys.length) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = filter
        ? 'No sessions with ' + filter + '.'
        : 'Nothing logged yet. Your first session will appear here.';
      box.appendChild(empty);
      return;
    }

    keys.forEach(key => {
      const entry = current.entries[key];
      const date = parseKey(key);

      const row = document.createElement('div');
      row.className = 'line-item';

      const dateEl = document.createElement('span');
      dateEl.className = 'date';
      dateEl.textContent = DAYS[date.getDay()] + ' ' + date.getDate();
      const time = savedTime(entry.savedAt);
      if (time) {
        const timeEl = document.createElement('small');
        timeEl.textContent = time;
        dateEl.appendChild(timeEl);
      }

      const amount = document.createElement('span');
      amount.className = 'amount';
      amount.textContent = (Number(entry.minutes) || 0) + 'm';

      const text = document.createElement('span');
      text.className = 'text';
      text.textContent = entry.note || 'No note';
      text.title = entry.note || '';

      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = (entry.subjects || []).join(', ') || '—';

      row.append(dateEl, amount, text, meta);
      box.appendChild(row);
    });
  }

  function render() {
    if (!current) return;
    const weekEntries = lastDays(7).map(entryFor).filter(Boolean);
    const values = lastDays(7).map(date => {
      const entry = entryFor(date);
      return { date: date, entry: entry, minutes: entry ? Number(entry.minutes) || 0 : 0 };
    });
    const todayEntry = entryFor(new Date());

    if (todayEntry) {
      $('minutes').value = String(todayEntry.minutes || 0);
      chosenLevel = todayEntry.level || 'steady';
      chosenSubjects = Array.isArray(todayEntry.subjects) ? todayEntry.subjects.slice() : [];
      $('note').value = todayEntry.note || '';
    }

    selectLevel(chosenLevel);
    updateSubjectButtons();
    $('todayLabel').textContent = todayEntry
      ? 'Saved at ' + (savedTime(todayEntry.savedAt) || 'today') + ' — edit and save again'
      : 'Not logged yet';
    $('note').placeholder = todayEntry ? 'Edit your line for today…' : 'One line about the session…';

    renderNumbers(weekEntries);
    renderWeek(weekEntries);
    drawChart(values);
    renderBreakdown(weekEntries);
    renderHeatmap();
    renderBadges(weekEntries);
    renderHistory();
  }

  /* ---------- Save ---------- */
  $('saveEntry').addEventListener('click', () => {
    if (!current) return;
    const minutes = Math.max(0, Math.min(1440, Math.floor(Number($('minutes').value) || 0)));
    current.entries = current.entries || {};
    current.entries[dateKey(new Date())] = {
      minutes: minutes,
      level: chosenLevel,
      subjects: chosenSubjects.slice(),
      note: $('note').value.trim(),
      savedAt: new Date().toISOString()
    };
    saveUsers();
    render();
  });

  $('minutes').addEventListener('keydown', event => {
    if (event.key === 'Enter') $('saveEntry').click();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!current) return;
      const values = lastDays(7).map(date => {
        const entry = entryFor(date);
        return { date: date, entry: entry, minutes: entry ? Number(entry.minutes) || 0 : 0 };
      });
      drawChart(values);
    }).observe($('chart'));
  }

  /* ---------- Pomodoro ---------- */
  function updateTimerDisplay() {
    $('timerDisplay').textContent = formatTime(timerSeconds);
    $('timerStatus').textContent = (timerMode === 'focus' ? 'FOCUS' : 'BREAK') + ' / ' + Math.ceil(timerSeconds / 60);
    $('timerStart').textContent = timerRunning ? 'Pause' : 'Start';
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;
    timerMode = 'focus';
    timerSeconds = 25 * 60;
    updateTimerDisplay();
  }

  function timerComplete() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;

    if (timerMode === 'focus') {
      const minutes = Math.max(0, Number($('minutes').value) || 0);
      $('minutes').value = String(clamp(minutes + 25, 0, 1440));
      if (!$('note').value.trim()) $('note').value = 'Focus block complete';
      $('timerNote').textContent = '25m added to the form. Save the session, or start a break.';
      timerMode = 'break';
      timerSeconds = 5 * 60;
    } else {
      $('timerNote').textContent = 'Break over. Ready for another focus block?';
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

  $('timerStart').addEventListener('click', () => {
    if (timerRunning) {
      clearInterval(timerId);
      timerId = null;
      timerRunning = false;
      $('timerNote').textContent = 'Paused.';
    } else {
      timerRunning = true;
      timerId = setInterval(tick, 1000);
      $('timerNote').textContent = timerMode === 'focus'
        ? 'Focusing. Stay with it.'
        : 'Break time. Step away from the screen.';
    }
    updateTimerDisplay();
  });

  $('timerReset').addEventListener('click', () => {
    stopTimer();
    $('timerNote').textContent = 'Finish a block and it fills the form for you.';
  });

  /* ---------- Weekly goal ---------- */
  $('weekGoal').addEventListener('change', () => {
    if (!current) return;
    const value = clamp(Math.floor(Number($('weekGoal').value) || 10), 1, 80);
    current.goalHours = value;
    saveUsers();
    render();
  });

  /* ---------- Export CSV ---------- */
  function exportCsv() {
    const keys = Object.keys(current.entries || {}).sort().reverse();
    const rows = [['Date', 'Saved', 'Minutes', 'Focus', 'Subjects', 'Note']];

    keys.forEach(key => {
      const entry = current.entries[key];
      const level = LEVELS.find(item => item.key === entry.level);
      rows.push([
        key,
        entry.savedAt ? new Date(entry.savedAt).toLocaleString() : '',
        String(Number(entry.minutes) || 0),
        level ? level.label : '',
        (entry.subjects || []).join('; '),
        entry.note || ''
      ]);
    });

    const csv = rows.map(row => row.map(value =>
      '"' + String(value).replace(/"/g, '""') + '"'
    ).join(',')).join('\r\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'focusline-' + dateKey(new Date()) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  $('exportCsv').addEventListener('click', () => {
    if (current) exportCsv();
  });

  /* ---------- History filter ---------- */
  function buildHistoryFilter() {
    const select = $('historyFilter');
    SUBJECTS.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
    select.addEventListener('change', renderHistory);
  }

  /* ---------- Start ---------- */
  updateClock();
  setInterval(updateClock, 1000);
  buildPickers();
  buildHistoryFilter();
  setMode('login');
  if (session && users[session]) showApp();
})();
