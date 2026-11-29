/* ink. — a private writing log with a chart and streaks. Local browser storage only. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const USERS_KEY = 'ink_users';
  const SESSION_KEY = 'ink_session';

  const auth = $('auth');
  const app = $('app');
  let users = load(USERS_KEY, {});
  let session = load(SESSION_KEY, null);
  let current = null;
  let mode = 'login';

  /* ---------- Small helpers ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function saveUsers() {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch (error) { /* storage full or blocked */ }
  }

  function saveSession() {
    try {
      if (session) localStorage.setItem(SESSION_KEY, session);
      else localStorage.removeItem(SESSION_KEY);
    } catch (error) { /* storage blocked */ }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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
    const days = [];
    for (let i = count - 1; i >= 0; i--) days.push(addDays(today, -i));
    return days;
  }

  function wordsOn(date) {
    if (!current || !current.entries) return 0;
    return current.entries[dateKey(date)] || 0;
  }

  /* ---------- Login / register ---------- */
  function setMode(next) {
    mode = next;
    $('goalField').hidden = mode !== 'register';
    $('authSubmit').textContent = mode === 'login' ? 'Enter' : 'Create log';
    $('toggleMode').textContent = mode === 'login' ? 'New here? Create a log' : 'Already have a log? Enter';
    const note = $('authNote');
    note.textContent = mode === 'login'
      ? 'Already have a log? Enter your name and PIN.'
      : 'Choose a name, a 4-digit PIN and a daily goal.';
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
      users[key] = {
        name: name,
        pin: pin,
        goal: clamp(Math.floor(Number($('goal').value) || 500), 50, 10000),
        entries: {}
      };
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
    setMode('login');
    const note = $('authNote');
    note.textContent = 'Logged out. Enter your name and PIN.';
    note.classList.remove('error');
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

  /* ---------- Streaks ---------- */
  function currentStreak() {
    let day = new Date();
    day.setHours(0, 0, 0, 0);
    if (wordsOn(day) <= 0) day = addDays(day, -1);

    let count = 0;
    while (wordsOn(day) > 0) {
      count++;
      day = addDays(day, -1);
    }
    return count;
  }

  function bestStreak() {
    const keys = Object.keys(current.entries || {}).filter(key => current.entries[key] > 0).sort();
    let best = 0;
    let run = 0;
    let previous = null;

    keys.forEach(key => {
      const date = parseKey(key);
      if (previous && Math.round((date - previous) / 86400000) === 1) run++;
      else run = 1;
      best = Math.max(best, run);
      previous = date;
    });

    return best;
  }

  /* ---------- Render ---------- */
  function renderDays() {
    const box = $('days');
    box.replaceChildren();
    let goalDays = 0;

    lastDays(14).forEach(date => {
      const value = wordsOn(date);
      if (value >= current.goal) goalDays++;

      const dot = document.createElement('span');
      dot.className = 'day' + (value >= current.goal ? ' full' : value > 0 ? ' some' : '');
      dot.textContent = String(date.getDate());
      dot.title = dateKey(date) + ': ' + value + ' words';
      box.appendChild(dot);
    });

    $('calendarNote').textContent = goalDays + ' goal ' + (goalDays === 1 ? 'day' : 'days');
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
    const pad = { left: 40, right: 12, top: 16, bottom: 28 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const days = lastDays(7);
    const values = days.map(wordsOn);
    const goal = current.goal;
    const max = Math.max(goal * 1.3, Math.max.apply(null, values), 1);
    const y = value => pad.top + plotH - (value / max) * plotH;

    const styles = getComputedStyle(document.documentElement);
    const muted = styles.getPropertyValue('--muted').trim() || '#706b63';
    const accent = styles.getPropertyValue('--accent').trim() || '#e0533a';
    const line = styles.getPropertyValue('--line').trim() || 'rgba(20,20,20,.13)';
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
      ctx.fillText(Math.round(value).toLocaleString(), pad.left - 8, lineY);
    });

    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = .55;
    ctx.beginPath();
    ctx.moveTo(pad.left, y(goal));
    ctx.lineTo(width - pad.right, y(goal));
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('goal ' + goal.toLocaleString(), pad.left + 5, y(goal) - 4);

    const slot = plotW / days.length;
    const barWidth = Math.min(46, slot * .5);
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    days.forEach((date, index) => {
      const value = values[index];
      const centre = pad.left + slot * index + slot / 2;
      const top = y(value);

      ctx.fillStyle = value >= goal ? accent : 'rgba(224,83,58,.32)';
      roundedRect(ctx, centre - barWidth / 2, top, barWidth, pad.top + plotH - top, 8);
      ctx.fill();

      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(names[date.getDay()], centre, height - pad.bottom + 8);
    });
  }

  function render() {
    if (!current) return;
    const entries = current.entries || {};
    const total = Object.keys(entries).reduce((sum, key) => sum + (Number(entries[key]) || 0), 0);
    const todayValue = entries[dateKey(new Date())] || 0;

    $('streak').textContent = String(currentStreak());
    $('total').textContent = total.toLocaleString();
    $('best').textContent = String(bestStreak());
    $('goalEdit').value = String(current.goal);

    $('todayNote').textContent = todayValue >= current.goal
      ? 'Goal reached. Nice work.'
      : todayValue > 0
        ? (current.goal - todayValue).toLocaleString() + ' words to go.'
        : 'Nothing logged yet today.';

    if (!$('words').value) {
      $('words').placeholder = todayValue > 0 ? 'Update today’s count' : 'Words written today';
    }

    renderDays();
    drawChart();
  }

  /* ---------- Actions ---------- */
  $('logWords').addEventListener('click', () => {
    if (!current) return;
    const value = Math.max(0, Math.floor(Number($('words').value) || 0));
    current.entries[dateKey(new Date())] = value;
    saveUsers();
    $('words').value = '';
    render();
  });

  $('words').addEventListener('keydown', event => {
    if (event.key === 'Enter') $('logWords').click();
  });

  $('goalEdit').addEventListener('change', () => {
    if (!current) return;
    current.goal = clamp(Math.floor(Number($('goalEdit').value) || 500), 50, 10000);
    saveUsers();
    render();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => drawChart()).observe($('chart'));
  }

  /* ---------- Start ---------- */
  setMode('login');
  if (session && users[session]) showApp();
})();
