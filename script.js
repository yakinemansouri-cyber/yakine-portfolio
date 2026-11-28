/* ============================================================
   Signal — Student Success Intelligence
   script.js — theme, filters, counters and hand-drawn canvas charts
   ============================================================ */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    theme: localStorage.getItem('signal-theme') || 'light',
    programme: 'All',
    status: 'All',
    check: 3,
    tutor: 2,
    reminder: 1
  };

  /* ---------- Synthetic cohort data ---------- */
  const programmeData = [
    { name: 'Finance', stable: 31, watch: 18, risk: 11 },
    { name: 'Marketing', stable: 40, watch: 14, risk: 6 },
    { name: 'Analytics', stable: 28, watch: 19, risk: 13 },
    { name: 'Operations', stable: 37, watch: 15, risk: 8 }
  ];

  const riskData = [
    { label: 'Stable', value: 136, token: '--teal' },
    { label: 'Watch', value: 66, token: '--amber' },
    { label: 'At risk', value: 38, token: '--accent' }
  ];

  const students = [
    { id: 'ST-047', programme: 'Finance', attendance: 68, grade: 11.2, work: '3/6', score: 82, status: 'At risk' },
    { id: 'ST-112', programme: 'Analytics', attendance: 74, grade: 12.8, work: '4/6', score: 71, status: 'At risk' },
    { id: 'ST-189', programme: 'Operations', attendance: 79, grade: 13.4, work: '5/6', score: 64, status: 'Watch' },
    { id: 'ST-228', programme: 'Analytics', attendance: 81, grade: 13.0, work: '5/6', score: 55, status: 'Watch' },
    { id: 'ST-203', programme: 'Marketing', attendance: 88, grade: 14.1, work: '6/6', score: 28, status: 'Stable' },
    { id: 'ST-216', programme: 'Finance', attendance: 92, grade: 15.3, work: '6/6', score: 19, status: 'Stable' }
  ];

  const baselineWeeks = [46, 44, 42, 41, 39, 38];

  /* ---------- Theme ---------- */
  const modeButton = $('#modeToggle');
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('signal-theme', theme);
    modeButton.textContent = theme === 'dark' ? 'day mode' : 'night mode';
    requestAnimationFrame(() => requestAnimationFrame(drawAll));
  }
  modeButton.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    setTheme(state.theme);
  });
  setTheme(state.theme);

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const menuButton = $('#menuToggle');
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
  });
  $$('#nav a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  }));

  const navLinks = $$('#nav a');
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-40% 0px -52% 0px' });
  ['overview', 'cohort', 'model', 'actions'].forEach(id => sectionObserver.observe(document.getElementById(id)));

  /* ---------- Reveal and counters ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .14 });
  $$('.reveal').forEach(el => revealObserver.observe(el));

  function countUp(element) {
    if (element.dataset.done) return;
    element.dataset.done = 'yes';
    const target = Number(element.dataset.count);
    const suffix = element.dataset.suffix || '';
    if (reduced) { element.textContent = target.toLocaleString() + suffix; return; }
    const started = performance.now();
    function tick(now) {
      const t = Math.min((now - started) / 1200, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      element.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const countObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      countObserver.unobserve(entry.target);
    });
  }, { threshold: .5 });
  $$('[data-count]').forEach(el => countObserver.observe(el));

  /* ---------- Canvas helpers ---------- */
  const running = new Map();
  function surface(canvas) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), 1);
    const height = Math.max(Math.round(rect.height), 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }
  function css(token, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
  }
  function animate(key, render) {
    const old = running.get(key);
    if (old) cancelAnimationFrame(old);
    if (reduced) { render(1); return; }
    const started = performance.now();
    function frame(now) {
      const t = Math.min((now - started) / 900, 1);
      render(1 - Math.pow(1 - t, 3));
      if (t < 1) running.set(key, requestAnimationFrame(frame));
      else running.delete(key);
    }
    running.set(key, requestAnimationFrame(frame));
  }
  function rounded(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, radius); return; }
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /* ---------- Hero sparkline ---------- */
  function drawSpark() {
    const canvas = $('#heroSpark');
    const values = [44, 46, 43, 48, 45, 50, 47, 52, 49, 54, 51, 56, 53, 58];
    animate('spark', progress => {
      const { ctx, width, height } = surface(canvas);
      const pad = 6;
      const x = i => pad + (i * (width - pad * 2)) / (values.length - 1);
      const y = v => height - pad - ((v - 40) / 22) * (height - pad * 2);
      const accent = css('--accent', '#e4674f');
      const fill = ctx.createLinearGradient(0, 0, 0, height);
      fill.addColorStop(0, accent + '40');
      fill.addColorStop(1, accent + '00');

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width * progress, height);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(x(0), y(values[0]));
      values.forEach((value, i) => { if (i) ctx.lineTo(x(i), y(value)); });
      ctx.lineTo(x(values.length - 1), height);
      ctx.lineTo(x(0), height);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x(0), y(values[0]));
      values.forEach((value, i) => { if (i) ctx.lineTo(x(i), y(value)); });
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });
  }

  /* ---------- Grouped bar chart ---------- */
  function drawProgramme() {
    const canvas = $('#programmeChart');
    animate('programme', progress => {
      const { ctx, width, height } = surface(canvas);
      const pad = { left: 34, right: 12, top: 14, bottom: 28 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      const muted = css('--muted', '#66758a');
      const line = css('--line', 'rgba(20,36,59,.1)');
      const colours = [css('--teal', '#2f8f83'), css('--amber', '#d39a3e'), css('--accent', '#e4674f')];
      const keys = ['stable', 'watch', 'risk'];
      const ceiling = 45;

      ctx.font = '10px ' + css('--mono', 'monospace');
      ctx.fillStyle = muted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 3; i++) {
        const value = (ceiling / 3) * i;
        const y = pad.top + plotH - (value / ceiling) * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillText(String(Math.round(value)), pad.left - 8, y);
      }

      const groupW = plotW / programmeData.length;
      programmeData.forEach((item, i) => {
        const centre = pad.left + groupW * (i + .5);
        const barW = Math.min(20, groupW * .18);
        const gap = 5;
        keys.forEach((key, j) => {
          const value = item[key];
          const h = (value / ceiling) * plotH * progress;
          const x = centre + (j - 1) * (barW + gap) - barW / 2;
          const y = pad.top + plotH - h;
          ctx.globalAlpha = state.programme === 'All' || state.programme === item.name ? 1 : .22;
          ctx.fillStyle = colours[j];
          rounded(ctx, x, y, barW, h, 4);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(item.name, centre, height - pad.bottom + 8);
      });
    });
  }

  /* ---------- Risk donut ---------- */
  function renderRiskLegend() {
    $('#riskLegend').innerHTML = riskData.map(item => `
      <li><span><i style="--swatch:var(${item.token})"></i>${item.label}</span><strong>${item.value}</strong></li>
    `).join('');
  }

  function drawRisk() {
    const canvas = $('#riskChart');
    const total = riskData.reduce((sum, item) => sum + item.value, 0);
    animate('risk', progress => {
      const { ctx, width, height } = surface(canvas);
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - 16;
      const thickness = Math.max(13, radius * .26);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = css('--line', 'rgba(20,36,59,.1)');
      ctx.lineWidth = thickness;
      ctx.stroke();
      let angle = -Math.PI / 2;
      riskData.forEach(item => {
        const full = (item.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, angle + .025, angle + full * progress - .025);
        ctx.strokeStyle = css(item.token, '#e4674f');
        ctx.lineWidth = thickness;
        ctx.lineCap = 'round';
        ctx.stroke();
        angle += full;
      });
    });
  }

  /* ---------- Table ---------- */
  function renderTable() {
    const rows = students.filter(student =>
      (state.programme === 'All' || student.programme === state.programme) &&
      (state.status === 'All' || student.status === state.status)
    );
    $('#tableBody').innerHTML = rows.map(student => `
      <tr>
        <td>${student.id}</td>
        <td>${student.programme}</td>
        <td>${student.attendance}%</td>
        <td>${student.grade.toFixed(1)}</td>
        <td>${student.work}</td>
        <td class="score">${student.score}</td>
        <td><span class="status ${student.status.replace(' ', '-')}">${student.status}</span></td>
      </tr>
    `).join('');
    $('#tableFoot').textContent = `${rows.length} of ${students.length} sample rows shown`;
  }

  $('#programmeTabs').addEventListener('click', event => {
    const button = event.target.closest('button[data-programme]');
    if (!button) return;
    $$('#programmeTabs button').forEach(item => item.classList.toggle('active', item === button));
    state.programme = button.dataset.programme;
    renderTable();
    drawProgramme();
  });

  $('#statusChips').addEventListener('click', event => {
    const button = event.target.closest('button[data-status]');
    if (!button) return;
    $$('#statusChips button').forEach(item => item.classList.toggle('active', item === button));
    state.status = button.dataset.status;
    renderTable();
  });

  /* ---------- Model ---------- */
  function updateModel() {
    const mapping = { checkInput: 'check', tutorInput: 'tutor', reminderInput: 'reminder' };
    Object.keys(mapping).forEach(id => {
      const input = $('#' + id);
      const key = mapping[id];
      const value = Number(input.value);
      const min = Number(input.min);
      const max = Number(input.max);
      input.style.setProperty('--fill', ((value - min) / (max - min)) * 100 + '%');
      state[key] = value;
    });

    $('#checkOut').textContent = String(state.check);
    $('#tutorOut').textContent = String(state.tutor);
    $('#reminderOut').textContent = String(state.reminder);

    const flagged = Math.max(5, Math.round(38 - state.check * 1.8 - state.tutor * 2.4 - state.reminder * 1.2));
    const pass = Math.min(96, Math.round(74 + state.check * 1.3 + state.tutor * 1.7 + state.reminder * .9));
    const actions = Math.max(3, Math.round(flagged * .6));

    $('#resultFlagged').textContent = String(flagged);
    $('#resultPass').textContent = pass + '%';
    $('#resultActions').textContent = String(actions);
    $('#modelStamp').textContent = (state.check === 3 && state.tutor === 2 && state.reminder === 1)
      ? 'CURRENT SETUP' : 'SCENARIO';

    const effects = [
      { name: 'tutoring hours', value: state.tutor * 2.4 },
      { name: 'weekly check-ins', value: state.check * 1.8 },
      { name: 'reminders', value: state.reminder * 1.2 }
    ].sort((a, b) => b.value - a.value);

    const reminderWord = state.reminder === 1 ? 'reminder' : 'reminders';
    $('#briefText').textContent =
      `With ${state.check} weekly check-ins, ${state.tutor} tutoring hours and ${state.reminder} ${reminderWord} per week, the model puts flagged students at ${flagged} and the expected pass rate at ${pass}%. That is ${38 - flagged} fewer flags than the starting setup. Tutoring or check-ins are doing most of the work here — ${effects[0].name} is the strongest lever in this version.`;

    drawModel(flagged);
  }

  function drawModel(flagged) {
    const canvas = $('#modelChart');
    const improvement = 38 - flagged;
    const scenario = baselineWeeks.map((value, i) => Math.max(5, value - improvement * ((i + 1) / baselineWeeks.length)));

    animate('model', progress => {
      const { ctx, width, height } = surface(canvas);
      const pad = { left: 34, right: 12, top: 12, bottom: 26 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      const ceiling = 50;
      const muted = css('--muted', '#66758a');
      const accent = css('--accent', '#e4674f');
      const slot = plotW / baselineWeeks.length;
      const barW = Math.min(16, slot * .3);

      ctx.font = '10px ' + css('--mono', 'monospace');
      ctx.fillStyle = muted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 2; i++) {
        const value = (ceiling / 2) * i;
        const y = pad.top + plotH - (value / ceiling) * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.strokeStyle = css('--line', 'rgba(20,36,59,.1)');
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillText(String(Math.round(value)), pad.left - 8, y);
      }

      baselineWeeks.forEach((value, i) => {
        const centre = pad.left + slot * (i + .5);
        const h = (value / ceiling) * plotH * progress;
        ctx.globalAlpha = .35;
        ctx.fillStyle = muted;
        rounded(ctx, centre - barW - 2, pad.top + plotH - h, barW, h, 4);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = accent;
        const scenarioH = (scenario[i] / ceiling) * plotH * progress;
        rounded(ctx, centre + 2, pad.top + plotH - scenarioH, barW, scenarioH, 4);
        ctx.fill();
        ctx.fillStyle = muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('W' + (i + 1), centre, height - pad.bottom + 7);
      });
    });
  }

  ['checkInput', 'tutorInput', 'reminderInput'].forEach(id => {
    $('#' + id).addEventListener('input', updateModel);
  });

  $('#resetBtn').addEventListener('click', () => {
    $('#checkInput').value = 3;
    $('#tutorInput').value = 2;
    $('#reminderInput').value = 1;
    updateModel();
    toast('Starting values restored');
  });

  /* ---------- Copy ---------- */
  let toastTimer;
  function toast(message) {
    const box = $('#toast');
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), 2000);
  }

  $('#copyBrief').addEventListener('click', async () => {
    const text = $('#briefText').textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    toast('Brief copied');
  });

  /* ---------- Resize ---------- */
  function drawAll() { drawSpark(); drawProgramme(); drawRisk(); drawModel(38 - Math.round(Math.max(5, Math.round(38 - state.check * 1.8 - state.tutor * 2.4 - state.reminder * 1.2)))); }
  let resizeFrame;
  const resizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(drawAll);
  });
  $$('canvas').forEach(canvas => resizeObserver.observe(canvas));

  /* ---------- Start ---------- */
  renderRiskLegend();
  renderTable();
  updateModel();
  drawSpark();
  drawProgramme();
  drawRisk();
})();
