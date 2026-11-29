/* Signal — one line, one lever, no clutter. */

(function () {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('#riskLine');
  const slider = $('#support');
  const base = [46, 48, 45, 50, 47, 52, 49, 54, 51, 56, 53, 58];
  let animationFrame = null;

  /* ---------- Counters ---------- */
  function countUp(element) {
    if (element.dataset.done) return;
    element.dataset.done = 'yes';
    const target = Number(element.dataset.count);
    if (reduced) { element.textContent = target.toLocaleString(); return; }
    const started = performance.now();
    function tick(now) {
      const t = Math.min((now - started) / 1100, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      element.textContent = Math.round(target * eased).toLocaleString();
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));

  /* ---------- Canvas ---------- */
  function surface() {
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

  function drawLine(progress) {
    const support = Number(slider.value);
    const scenario = base.map((value, i) => value - support * 10 * ((i + 1) / base.length));
    const { ctx, width, height } = surface();
    const pad = { left: 38, right: 14, top: 16, bottom: 28 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const min = 28;
    const max = 64;
    const muted = css('--muted', '#6f6a62');
    const accent = css('--accent', '#e0533a');
    const lineColour = css('--line', 'rgba(20,20,20,.12)');
    const x = i => pad.left + (i * plotW) / (base.length - 1);
    const y = value => pad.top + plotH - ((value - min) / (max - min)) * plotH;

    ctx.font = '10px ' + css('--mono', 'monospace');
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 3; i++) {
      const value = min + ((max - min) * i) / 3;
      const lineY = y(value);
      ctx.beginPath();
      ctx.moveTo(pad.left, lineY);
      ctx.lineTo(width - pad.right, lineY);
      ctx.strokeStyle = lineColour;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(String(Math.round(value)), pad.left - 9, lineY);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const step = width < 520 ? 3 : 2;
    base.forEach((_, i) => {
      if (i % step && i !== base.length - 1) return;
      ctx.fillText('W' + (i + 1), x(i), height - pad.bottom + 8);
    });

    // Baseline, faint and dashed
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x(0), y(base[0]));
    base.forEach((value, i) => i && ctx.lineTo(x(i), y(value)));
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = muted;
    ctx.globalAlpha = .45;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Scenario line, revealed by progress
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left - 2, 0, plotW * progress + 4, height);
    ctx.clip();

    const fill = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
    fill.addColorStop(0, accent + '38');
    fill.addColorStop(1, accent + '00');
    ctx.beginPath();
    ctx.moveTo(x(0), y(scenario[0]));
    scenario.forEach((value, i) => i && ctx.lineTo(x(i), y(value)));
    ctx.lineTo(x(scenario.length - 1), pad.top + plotH);
    ctx.lineTo(x(0), pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x(0), y(scenario[0]));
    scenario.forEach((value, i) => i && ctx.lineTo(x(i), y(value)));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    const last = scenario.length - 1;
    ctx.beginPath();
    ctx.arc(x(last), y(scenario[last]), 5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();
  }

  function animate() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    if (reduced) { drawLine(1); return; }
    const started = performance.now();
    function frame(now) {
      const t = Math.min((now - started) / 850, 1);
      drawLine(1 - Math.pow(1 - t, 3));
      if (t < 1) animationFrame = requestAnimationFrame(frame);
      else animationFrame = null;
    }
    animationFrame = requestAnimationFrame(frame);
  }

  /* ---------- The lever ---------- */
  function update() {
    const support = Number(slider.value);
    const min = Number(slider.min);
    const max = Number(slider.max);
    slider.style.setProperty('--fill', ((support - min) / (max - min)) * 100 + '%');
    $('#supportOut').textContent = String(support);
    $('#badge').textContent = support === 2 ? 'CURRENT SETUP' : 'SCENARIO';

    const flagged = 58 - support * 10;
    const dropped = 58 - flagged;
    $('#readout').textContent = support === 0
      ? 'With no support, the flagged count keeps climbing to 58 by week twelve.'
      : `At support level ${support}, the flagged count settles at ${flagged} — ${dropped} fewer than doing nothing. It is a simple model, but the trade-off is visible.`;

    animate();
  }

  slider.addEventListener('input', update);

  let resizeFrame;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => drawLine(1));
  });
  observer.observe(canvas);

  update();
})();
