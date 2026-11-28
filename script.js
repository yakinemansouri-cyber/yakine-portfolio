/* ============================================================
   Counter — campus sales mini-project
   script.js — small interactions, counters and hand-rolled canvas charts
   ============================================================ */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    theme: localStorage.getItem('counter-theme') || 'light',
    range: '3M',
    filter: 'All',
    price: 0,
    staff: 1,
    weekend: 10
  };

  /* ---------- The dataset (small on purpose) ---------- */
  const orderData = {
    '6W': {
      labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'],
      actual: [312, 405, 378, 466, 520, 610],
      target: [350, 390, 430, 470, 510, 550]
    },
    '3M': {
      labels: ['J1', 'J2', 'J3', 'J4', 'F1', 'F2', 'F3', 'F4', 'M1', 'M2', 'M3', 'M4'],
      actual: [1080, 1190, 1140, 1260, 1310, 1240, 1380, 1420, 1490, 1440, 1560, 1620],
      target: [1100, 1150, 1200, 1250, 1300, 1350, 1400, 1450, 1500, 1550, 1600, 1650]
    },
    '6M': {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      actual: [4200, 4650, 4480, 5120, 5380, 5900],
      target: [4300, 4500, 4700, 4900, 5100, 5300]
    }
  };

  const stalls = [
    { label: 'Noodle bowl', value: 34, token: '--accent' },
    { label: 'Chai cart', value: 26, token: '--blue' },
    { label: 'Dosa counter', value: 22, token: '--green' },
    { label: 'Bakery', value: 12, token: '--gold' },
    { label: 'Juice stand', value: 6, token: '--muted' }
  ];

  const counterRows = [
    { name: 'Noodle bowl', orders: '8,430', share: '34%', wait: '6 min', reading: 'Busy' },
    { name: 'Chai cart', orders: '6,450', share: '26%', wait: '4 min', reading: 'Busy' },
    { name: 'Dosa counter', orders: '5,460', share: '22%', wait: '8 min', reading: 'Steady' },
    { name: 'Bakery', orders: '2,980', share: '12%', wait: '3 min', reading: 'Steady' },
    { name: 'Juice stand', orders: '1,490', share: '6%', wait: '5 min', reading: 'Slow' }
  ];

  const baseMonths = [5000, 5200, 5400, 5500, 5700, 5900];

  /* ---------- Theme ---------- */
  const modeButton = $('#modeToggle');

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('counter-theme', theme);
    modeButton.textContent = theme === 'dark' ? 'light mode' : 'dark mode';
    requestAnimationFrame(() => requestAnimationFrame(drawAll));
  }
  modeButton.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    setTheme(state.theme);
  });
  setTheme(state.theme);

  /* ---------- Menu and section highlighting ---------- */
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

  const links = $$('#nav a');
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-40% 0px -52% 0px' });

  ['data', 'charts', 'whatif', 'findings'].forEach(id => sectionObserver.observe(document.getElementById(id)));

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .14 });
  $$('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Number counters ---------- */
  function countUp(element) {
    if (element.dataset.done) return;
    element.dataset.done = 'yes';
    const target = Number(element.dataset.count);
    if (reduced) { element.textContent = target.toLocaleString(); return; }

    const started = performance.now();
    const duration = 1200;
    function tick(now) {
      const t = Math.min((now - started) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      element.textContent = Math.round(target * eased).toLocaleString();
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
  const animations = new Map();

  function surfaceFor(canvas) {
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

  function paint(token, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
  }

  function drawAnimated(key, render) {
    const old = animations.get(key);
    if (old) cancelAnimationFrame(old);
    if (reduced) { render(1); return; }

    const started = performance.now();
    const duration = 900;
    function frame(now) {
      const t = Math.min((now - started) / duration, 1);
      render(1 - Math.pow(1 - t, 3));
      if (t < 1) animations.set(key, requestAnimationFrame(frame));
      else animations.delete(key);
    }
    animations.set(key, requestAnimationFrame(frame));
  }

  function roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, width, height, r); return; }
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------- Chart 1: orders over time ---------- */
  function drawOrders() {
    const canvas = $('#ordersChart');
    const data = orderData[state.range];

    drawAnimated('orders', progress => {
      const { ctx, width, height } = surfaceFor(canvas);
      const pad = { left: 44, right: 10, top: 14, bottom: 26 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      const all = data.actual.concat(data.target);
      const min = Math.min.apply(null, all) * .85;
      const max = Math.max.apply(null, all) * 1.08;
      const ink = paint('--muted', '#6d7880');
      const grid = paint('--line', 'rgba(0,0,0,.15)');
      const accent = paint('--accent', '#cf5238');
      const x = i => pad.left + (i * plotW) / (data.actual.length - 1);
      const y = value => pad.top + plotH - ((value - min) / (max - min)) * plotH;

      ctx.font = '10px ' + paint('--mono', 'monospace');
      ctx.fillStyle = ink;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 3; i++) {
        const value = min + ((max - min) * i) / 3;
        const lineY = y(value);
        ctx.beginPath();
        ctx.moveTo(pad.left, lineY);
        ctx.lineTo(width - pad.right, lineY);
        ctx.strokeStyle = grid;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillText(Math.round(value).toLocaleString(), pad.left - 8, lineY);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const step = width < 520 ? 2 : 1;
      data.labels.forEach((label, i) => {
        if (i % step && i !== data.labels.length - 1) return;
        ctx.fillText(label, x(i), height - pad.bottom + 8);
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left - 2, 0, plotW * progress + 4, height);
      ctx.clip();

      ctx.beginPath();
      data.target.forEach((value, i) => i ? ctx.lineTo(x(i), y(value)) : ctx.moveTo(x(i), y(value)));
      ctx.setLineDash([4, 5]);
      ctx.globalAlpha = .65;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      const fill = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      fill.addColorStop(0, accent + '38');
      fill.addColorStop(1, accent + '00');
      ctx.beginPath();
      ctx.moveTo(x(0), y(data.actual[0]));
      data.actual.forEach((value, i) => i && ctx.lineTo(x(i), y(value)));
      ctx.lineTo(x(data.actual.length - 1), pad.top + plotH);
      ctx.lineTo(x(0), pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x(0), y(data.actual[0]));
      data.actual.forEach((value, i) => i && ctx.lineTo(x(i), y(value)));
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();

      const last = data.actual.length - 1;
      ctx.beginPath();
      ctx.arc(x(last), y(data.actual[last]), 4, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();
    });
  }

  /* ---------- Chart 2: counter share ---------- */
  function renderLegend() {
    $('#stallLegend').innerHTML = stalls.map(item => `
      <li><span><i style="--swatch:var(${item.token})"></i>${item.label}</span><b>${item.value}%</b></li>
    `).join('');
  }

  function drawStalls() {
    const canvas = $('#stallChart');
    const total = stalls.reduce((sum, item) => sum + item.value, 0);

    drawAnimated('stalls', progress => {
      const { ctx, width, height } = surfaceFor(canvas);
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - 16;
      const thickness = Math.max(12, radius * .28);

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = paint('--line', 'rgba(0,0,0,.15)');
      ctx.lineWidth = thickness;
      ctx.stroke();

      let angle = -Math.PI / 2;
      stalls.forEach(item => {
        const full = (item.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, angle + .035, angle + full * progress - .035);
        ctx.strokeStyle = paint(item.token, '#cf5238');
        ctx.lineWidth = thickness;
        ctx.lineCap = 'round';
        ctx.stroke();
        angle += full;
      });
    });
  }

  /* ---------- Table ---------- */
  function renderTable(filter) {
    const rows = counterRows.filter(row => filter === 'All' || row.reading === filter);
    $('#tableBody').innerHTML = rows.map(row => `
      <tr>
        <td>${row.name}</td>
        <td>${row.orders}</td>
        <td>${row.share}</td>
        <td>${row.wait}</td>
        <td><span class="reading ${row.reading}">${row.reading}</span></td>
      </tr>
    `).join('');
    $('#tableFoot').textContent = `${rows.length} of ${counterRows.length} counters shown`;
  }

  $('#filterChips').addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    $$('#filterChips button').forEach(item => item.classList.toggle('active', item === button));
    state.filter = button.dataset.filter;
    renderTable(state.filter);
  });

  $('#rangeTabs').addEventListener('click', event => {
    const button = event.target.closest('button[data-range]');
    if (!button) return;
    $$('#rangeTabs button').forEach(item => item.classList.toggle('active', item === button));
    state.range = button.dataset.range;
    drawOrders();
  });

  /* ---------- The what-if model ---------- */
  function calculate() {
    const base = 5900;
    const orders = Math.round(base * (1 - state.price * .014 + state.staff * .035 + state.weekend * .006));
    const wait = Math.max(4, 14 - state.staff * 2.2 + state.price * .18 + state.weekend * .06);
    const waste = Math.min(15, Math.max(2, 8 + state.price * .12 - state.staff * .6 - state.weekend * .04));
    return { orders, wait, waste };
  }

  function biggestLever() {
    const priceEffect = Math.abs(state.price * .014 * 5900);
    const staffEffect = state.staff * .035 * 5900;
    const weekendEffect = state.weekend * .006 * 5900;
    if (weekendEffect >= priceEffect && weekendEffect >= staffEffect) return 'The weekend lever moved the result most.';
    if (staffEffect >= priceEffect) return 'Extra staff at lunch moved the result most.';
    return 'Price moved the result most, which surprised me a little.';
  }

  function updateModel() {
    const prices = { priceInput: 'price', staffInput: 'staff', weekendInput: 'weekend' };
    Object.keys(prices).forEach(id => {
      const input = $('#' + id);
      const key = prices[id];
      const value = Number(input.value);
      const min = Number(input.min);
      const max = Number(input.max);
      input.style.setProperty('--fill', ((value - min) / (max - min)) * 100 + '%');
      state[key] = value;
    });

    $('#priceOut').textContent = state.price === 0 ? '0%' : (state.price > 0 ? '+' : '') + state.price + '%';
    $('#staffOut').textContent = state.staff === 0 ? 'none' : String(state.staff);
    $('#weekendOut').textContent = '+' + state.weekend + '%';

    const result = calculate();
    $('#resultOrders').textContent = result.orders.toLocaleString();
    $('#resultWait').textContent = result.wait.toFixed(1) + ' min';
    $('#resultWaste').textContent = result.waste.toFixed(1) + '%';
    $('#modelStamp').textContent = (state.price === 0 && state.staff === 1 && state.weekend === 10)
      ? 'CURRENT SETUP' : 'YOUR VERSION';

    const priceText = state.price === 0 ? 'no price change' : (state.price > 0 ? 'a +' : 'a ') + state.price + '% price change';
    const staffText = state.staff === 0 ? 'no extra staff' : state.staff + (state.staff === 1 ? ' extra person' : ' extra people');
    $('#briefText').textContent =
      `With ${priceText}, ${staffText} at lunch and a +${state.weekend}% weekend push, this simple model gives about ${result.orders.toLocaleString()} orders next month, a ${result.wait.toFixed(1)}-minute average wait and ${result.waste.toFixed(1)}% waste. ${biggestLever()} It is a rough model, not a promise.`;

    drawModel();
  }

  function drawModel() {
    const canvas = $('#modelChart');
    const factor = 1 - state.price * .014 + state.staff * .035 + state.weekend * .006;
    const scenario = baseMonths.map((value, i) => value * (1 + (factor - 1) * ((i + 1) / baseMonths.length)));

    drawAnimated('model', progress => {
      const { ctx, width, height } = surfaceFor(canvas);
      const pad = { left: 8, right: 8, top: 10, bottom: 22 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;
      const ceiling = Math.max.apply(null, scenario) * 1.1;
      const slot = plotW / baseMonths.length;
      const barWidth = Math.max(4, slot * .5);
      const muted = paint('--muted', '#6d7880');
      const accent = paint('--accent', '#cf5238');
      const gold = paint('--gold', '#b88935');

      baseMonths.forEach((value, i) => {
        const h = (value / ceiling) * plotH;
        ctx.globalAlpha = .35;
        ctx.fillStyle = muted;
        roundRect(ctx, pad.left + i * slot + (slot - barWidth) / 2, pad.top + plotH - h, barWidth, h, 3);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      scenario.forEach((value, i) => {
        const h = (value / ceiling) * plotH * progress;
        const x = pad.left + i * slot + (slot - barWidth) / 2;
        const y = pad.top + plotH - h;
        const gradient = ctx.createLinearGradient(0, y, 0, y + h);
        gradient.addColorStop(0, accent);
        gradient.addColorStop(1, gold);
        ctx.fillStyle = gradient;
        roundRect(ctx, x, y, barWidth, h, 3);
        ctx.fill();
      });

      ctx.fillStyle = muted;
      ctx.font = '10px ' + paint('--mono', 'monospace');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].forEach((label, i) => {
        ctx.fillText(label, pad.left + (i + .5) * (plotW / 6), height - pad.bottom + 5);
      });
    });
  }

  ['priceInput', 'staffInput', 'weekendInput'].forEach(id => {
    $('#' + id).addEventListener('input', updateModel);
  });

  $('#resetBtn').addEventListener('click', () => {
    $('#priceInput').value = 0;
    $('#staffInput').value = 1;
    $('#weekendInput').value = 10;
    updateModel();
    toast('Back to the original setup');
  });

  /* ---------- Copy button ---------- */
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
    toast('Copied');
  });

  /* ---------- Resize ---------- */
  function drawAll() { drawOrders(); drawStalls(); drawModel(); }
  let resizeFrame;
  const resizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(drawAll);
  });
  $$('canvas').forEach(canvas => resizeObserver.observe(canvas));

  /* ---------- Start ---------- */
  renderLegend();
  renderTable('All');
  updateModel();
  drawOrders();
  drawStalls();
})();
