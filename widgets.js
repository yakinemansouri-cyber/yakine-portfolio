/* focusline. — shared renderers for the dashboard and stats pages. */

(function (window) {
  'use strict';

  const F = window.Focusline;
  if (!F) return;

  const $ = id => document.getElementById(id);
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
  const HEAT_DAYS = 30;

  function weekValues(account) {
    return F.lastDays(7).map(date => {
      const entry = F.entryFor(account, date);
      return { date: date, entry: entry, minutes: entry ? Number(entry.minutes) || 0 : 0 };
    });
  }

  function renderGoal(account) {
    const ring = $('goalRing');
    if (!ring) return;
    const entries = F.weekEntries(account);
    const minutes = entries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const goalHours = Number(account.goalHours) || 10;
    const progress = Math.min(1, minutes / (goalHours * 60));

    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
    ring.style.stroke = progress >= 1 ? 'var(--ok)' : 'var(--accent)';

    const percent = $('goalPercent');
    if (percent) percent.textContent = Math.round(progress * 100) + '%';
    const text = $('goalText');
    if (text) text.textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + ' / ' + goalHours + 'h';
  }

  function renderNumbers(account) {
    const entries = F.weekEntries(account);
    const minutes = entries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const streak = $('streak');
    const hours = $('hours');
    const sessions = $('sessions');
    if (streak) streak.textContent = String(F.currentStreak(account));
    if (hours) hours.textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + 'h';
    if (sessions) sessions.textContent = String(Object.keys(account.entries || {}).length);
  }

  function renderSummary(account) {
    renderGoal(account);
    renderNumbers(account);
  }

  function renderWeek(account) {
    const box = $('week');
    if (!box) return;
    box.replaceChildren();
    const values = weekValues(account);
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
      label.textContent = F.dayNames()[item.date.getDay()];

      day.append(track, label);
      box.appendChild(day);
    });

    const note = $('patternNote');
    if (!note) return;
    const entries = values.map(item => item.entry).filter(Boolean);
    if (!entries.length) {
      note.textContent = F.t('week.none');
      return;
    }

    const subjects = entries.reduce((all, entry) => all.concat(Array.isArray(entry.subjects) ? entry.subjects : []), []);
    const subject = F.mostCommon(subjects);
    const hours = (entries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0) / 60)
      .toFixed(1).replace(/\.0$/, '');
    note.textContent =
      (subject ? F.t('week.mostly', { subject: F.subjectLabel(subject) }) + ' · ' : '') +
      F.t('week.hours', { hours: hours });
  }

  function drawChart(account) {
    const canvas = $('chart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    const values = weekValues(account);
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
      const level = F.levelByKey(item.entry.level) || F.LEVELS[2];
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
      if (!point) return;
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
      ctx.fillText(F.dayNames()[item.date.getDay()], pad.left + slot * index, height - pad.bottom + 8);
    });
  }

  function renderBreakdown(account) {
    const donut = $('donut');
    const list = $('subjectList');
    if (!donut || !list) return;
    list.replaceChildren();

    const totals = {};
    F.weekEntries(account).forEach(entry => {
      const minutes = Number(entry.minutes) || 0;
      (entry.subjects || []).forEach(subject => {
        totals[subject] = (totals[subject] || 0) + minutes;
      });
    });

    const total = Object.keys(totals).reduce((sum, key) => sum + totals[key], 0);
    if (!total) {
      donut.style.background = 'var(--paper-2)';
      const totalEl = $('donutTotal');
      if (totalEl) totalEl.textContent = '0h';
      const empty = document.createElement('p');
      empty.className = 'subject-empty';
      empty.textContent = F.t('donut.empty');
      list.appendChild(empty);
      return;
    }

    const sorted = Object.keys(totals).sort((a, b) => totals[b] - totals[a]);
    let cursor = 0;
    const slices = sorted.map(subject => {
      const start = cursor;
      cursor += (totals[subject] / total) * 100;
      return F.colourFor(subject) + ' ' + start.toFixed(2) + '% ' + cursor.toFixed(2) + '%';
    });
    donut.style.background = 'conic-gradient(' + slices.join(',') + ')';
    const totalEl = $('donutTotal');
    if (totalEl) totalEl.textContent = (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';

    sorted.forEach(subject => {
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.style.setProperty('--subject-colour', F.colourFor(subject));

      const dot = document.createElement('i');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = F.subjectLabel(subject);
      const value = document.createElement('span');
      value.className = 'val';
      value.textContent = Math.round((totals[subject] / total) * 100) + '% · ' +
        (totals[subject] / 60).toFixed(1).replace(/\.0$/, '') + 'h';

      row.append(dot, name, value);
      list.appendChild(row);
    });
  }

  function heatLevel(minutes) {
    if (!minutes) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
  }

  function renderHeatmap(account) {
    const box = $('heatmap');
    if (!box) return;
    box.replaceChildren();
    let active = 0;
    let total = 0;

    F.lastDays(HEAT_DAYS).forEach(date => {
      const entry = F.entryFor(account, date);
      const minutes = entry ? Number(entry.minutes) || 0 : 0;
      if (minutes > 0) { active++; total += minutes; }

      const cell = document.createElement('span');
      cell.className = 'heat-cell l' + heatLevel(minutes);
      cell.title = F.dayNames()[date.getDay()] + ' ' + (date.getMonth() + 1) + '/' + date.getDate() +
        ' — ' + minutes + 'm';
      box.appendChild(cell);
    });

    const note = $('heatmapNote');
    if (note) {
      note.textContent = active + ' ' + F.t('heat.active') + ' · ' +
        (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';
    }
  }

  function renderBadges(account) {
    const box = $('badges');
    if (!box) return;
    box.replaceChildren();

    const streak = F.currentStreak(account);
    const weekMinutes = F.weekEntries(account)
      .reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const tried = {};
    Object.keys(account.entries || {}).forEach(key => {
      (account.entries[key].subjects || []).forEach(subject => { tried[subject] = true; });
    });

    const list = [
      { icon: '🔥', name: F.t('badge.streak.name'), desc: F.t('badge.streak.desc'), earned: streak >= 7 },
      { icon: '⏱️', name: F.t('badge.week.name'), desc: F.t('badge.week.desc'), earned: weekMinutes >= 600 },
      { icon: '🎯', name: F.t('badge.subjects.name'), desc: F.t('badge.subjects.desc'), earned: Object.keys(tried).length >= 5 }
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
      desc.textContent = item.earned ? F.t('badge.unlocked') : item.desc;
      copy.append(name, desc);

      badge.append(icon, copy);
      box.appendChild(badge);
    });

    const count = $('badgeCount');
    if (count) {
      const earned = list.filter(item => item.earned).length;
      count.textContent = earned + ' / ' + list.length + ' ' + F.t('badge.count');
    }
  }

  function buildHistoryFilter() {
    const select = $('historyFilter');
    if (!select) return;
    const previous = select.value;
    select.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = F.t('hist.all');
    select.appendChild(all);
    F.SUBJECTS.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = F.subjectLabel(name);
      select.appendChild(option);
    });
    select.value = previous;
  }

  function renderHistory(account, options) {
    const box = $('history');
    if (!box) return;
    box.replaceChildren();

    const opts = options || {};
    const select = $('historyFilter');
    const filter = select ? select.value : '';
    const limit = Number.isFinite(opts.limit) ? opts.limit : 500;
    const keys = Object.keys(account.entries || {}).sort().reverse().filter(key => {
      if (!filter) return true;
      return (account.entries[key].subjects || []).indexOf(filter) !== -1;
    }).slice(0, limit);

    if (!keys.length) {
      if (opts.table) {
        renderHistoryTable(account, keys, box, filter);
        return;
      }
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = filter
        ? F.t('hist.none', { subject: F.subjectLabel(filter) })
        : F.t('hist.empty');
      box.appendChild(empty);
      return;
    }

    if (opts.table) {
      renderHistoryTable(account, keys, box, filter);
      return;
    }

    keys.forEach(key => {
      const entry = account.entries[key];
      const date = F.parseKey(key);

      const row = document.createElement('div');
      row.className = 'line-item';

      const dateEl = document.createElement('span');
      dateEl.className = 'date';
      dateEl.textContent = F.dayNames()[date.getDay()] + ' ' + date.getDate();
      const time = F.savedTime(entry.savedAt);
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
      text.textContent = entry.note || F.t('hist.noNote');
      text.title = entry.note || '';

      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = (entry.subjects || []).map(F.subjectLabel).join(', ') || '—';

      row.append(dateEl, amount, text, meta);
      box.appendChild(row);
    });
  }

  function renderHistoryTable(account, keys, box, filter) {
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';

    const table = document.createElement('table');
    table.className = 'session-table';
    table.setAttribute('aria-label', F.t('hist.tableAria'));

    const colgroup = document.createElement('colgroup');
    [116, 84, 128, 176].forEach(width => {
      const col = document.createElement('col');
      col.style.width = width + 'px';
      colgroup.appendChild(col);
    });
    colgroup.appendChild(document.createElement('col'));

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['hist.colDate', 'hist.colDuration', 'hist.colFocus', 'hist.colSubjects', 'hist.colNote'].forEach(key => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = F.t(key);
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    const tbody = document.createElement('tbody');
    if (!keys.length) {
      const row = document.createElement('tr');
      row.className = 'session-empty';
      const cell = document.createElement('td');
      cell.colSpan = 5;
      cell.textContent = filter
        ? F.t('hist.none', { subject: F.subjectLabel(filter) })
        : F.t('hist.empty');
      row.appendChild(cell);
      tbody.appendChild(row);
    }
    keys.forEach(key => {
      const entry = account.entries[key];
      const date = F.parseKey(key);

      const row = document.createElement('tr');

      const dateCell = document.createElement('td');
      dateCell.className = 'cell-date';
      dateCell.dataset.label = F.t('hist.colDate');
      const dateValue = document.createElement('span');
      dateValue.className = 'cell-value';
      const dateStrong = document.createElement('strong');
      dateStrong.textContent = F.dayNames()[date.getDay()] + ' ' + date.getDate();
      dateValue.appendChild(dateStrong);
      const time = F.savedTime(entry.savedAt);
      if (time) {
        const timeEl = document.createElement('small');
        timeEl.textContent = time;
        dateValue.appendChild(timeEl);
      }
      dateCell.appendChild(dateValue);

      const durationCell = document.createElement('td');
      durationCell.className = 'cell-duration';
      durationCell.dataset.label = F.t('hist.colDuration');
      durationCell.textContent = (Number(entry.minutes) || 0) + 'm';

      const focusCell = document.createElement('td');
      focusCell.className = 'cell-focus';
      focusCell.dataset.label = F.t('hist.colFocus');
      const level = entry.level ? F.levelByKey(entry.level) : null;
      if (level) {
        const dot = document.createElement('i');
        dot.className = 'focus-dot';
        dot.style.background = level.color;
        dot.setAttribute('aria-hidden', 'true');
        focusCell.append(dot, document.createTextNode(F.levelLabel(level.key)));
      } else {
        focusCell.textContent = '—';
      }

      const subjectsCell = document.createElement('td');
      subjectsCell.className = 'cell-subjects';
      subjectsCell.dataset.label = F.t('hist.colSubjects');
      subjectsCell.textContent = (entry.subjects || []).map(F.subjectLabel).join(', ') || '—';

      const noteCell = document.createElement('td');
      noteCell.className = 'cell-note';
      noteCell.dataset.label = F.t('hist.colNote');
      noteCell.textContent = entry.note || F.t('hist.noNote');
      if (entry.note) noteCell.title = entry.note;

      row.append(dateCell, durationCell, focusCell, subjectsCell, noteCell);
      tbody.appendChild(row);
    });

    table.append(colgroup, thead, tbody);
    wrap.appendChild(table);
    box.appendChild(wrap);
  }

  function buildTaskSubjectOptions() {
    const select = $('taskSubject');
    if (!select) return;
    const previous = select.value;
    select.replaceChildren();
    const any = document.createElement('option');
    any.value = '';
    any.textContent = F.t('task.any');
    select.appendChild(any);
    F.SUBJECTS.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = F.subjectLabel(name);
      select.appendChild(option);
    });
    select.value = previous;
  }

  function renderTasks(account) {
    const box = $('taskList');
    if (!box || !account) return;
    box.replaceChildren();
    const tasks = Array.isArray(account.tasks) ? account.tasks : [];
    const done = tasks.filter(task => task && task.done).length;
    const count = $('taskCount');
    if (count) count.textContent = F.t('task.count', { done: done, total: tasks.length });

    if (!tasks.length) {
      const empty = document.createElement('p');
      empty.className = 'task-empty';
      empty.textContent = F.t('task.empty');
      box.appendChild(empty);
      return;
    }

    tasks.forEach(task => {
      if (!task) return;
      const row = document.createElement('div');
      row.className = 'task-item' + (task.done ? ' done' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'task-check';
      check.dataset.id = task.id;
      check.checked = Boolean(task.done);
      check.setAttribute('aria-label', F.t('task.toggleAria') + ': ' + task.title);

      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = task.title || '';
      title.title = task.title || '';

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button';
      remove.dataset.removeTask = task.id;
      remove.setAttribute('aria-label', F.t('task.deleteAria') + ': ' + (task.title || ''));
      remove.textContent = '×';

      row.append(check, title);
      if (task.subject) {
        const subject = document.createElement('span');
        subject.className = 'task-subject';
        subject.textContent = F.subjectLabel(task.subject);
        row.appendChild(subject);
      }
      row.appendChild(remove);
      box.appendChild(row);
    });
  }

  function renderDeadlines(account) {
    const box = $('deadlineList');
    if (!box || !account) return;
    box.replaceChildren();

    const dateInput = $('deadlineDate');
    if (dateInput) dateInput.min = F.dateKey(new Date());

    const deadlines = (Array.isArray(account.deadlines) ? account.deadlines : [])
      .filter(item => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
      .sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = deadlines.filter(item => F.daysUntil(item.date) >= 0).length;
    const count = $('deadlineCount');
    if (count) count.textContent = F.t('deadline.count', { count: upcoming });

    if (!deadlines.length) {
      const empty = document.createElement('p');
      empty.className = 'deadline-empty';
      empty.textContent = F.t('deadline.empty');
      box.appendChild(empty);
      return;
    }

    deadlines.forEach(item => {
      const row = document.createElement('div');
      row.className = 'deadline-item';

      const date = F.parseKey(item.date);
      const dateEl = document.createElement('span');
      dateEl.className = 'deadline-date';
      dateEl.textContent = date.getDate() + ' ' + F.monthNames()[date.getMonth()];

      const title = document.createElement('span');
      title.className = 'deadline-title';
      title.textContent = item.title || '';
      title.title = item.title || '';

      const badge = document.createElement('span');
      const days = F.daysUntil(item.date);
      badge.className = 'deadline-days' + (days < 0 ? ' late' : days <= 3 ? ' soon' : '');
      badge.textContent = F.deadlineLabel(days);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button';
      remove.dataset.removeDeadline = item.id;
      remove.setAttribute('aria-label', F.t('deadline.deleteAria') + ': ' + (item.title || ''));
      remove.textContent = '×';

      row.append(dateEl, title, badge, remove);
      box.appendChild(row);
    });
  }

  function renderAll(account, options) {
    if (!account) return;
    const opts = options || {};
    renderSummary(account);
    renderWeek(account);
    drawChart(account);
    renderBreakdown(account);
    renderHeatmap(account);
    renderBadges(account);
    buildTaskSubjectOptions();
    renderTasks(account);
    renderDeadlines(account);
    buildHistoryFilter();
    renderHistory(account, { limit: opts.historyLimit, table: opts.historyTable });
  }

  window.FocuslineWidgets = {
    renderAll: renderAll,
    renderSummary: renderSummary,
    renderWeek: renderWeek,
    drawChart: drawChart,
    renderBreakdown: renderBreakdown,
    renderHeatmap: renderHeatmap,
    renderBadges: renderBadges,
    renderTasks: renderTasks,
    renderDeadlines: renderDeadlines,
    buildTaskSubjectOptions: buildTaskSubjectOptions,
    buildHistoryFilter: buildHistoryFilter,
    renderHistory: renderHistory
  };
})(window);
