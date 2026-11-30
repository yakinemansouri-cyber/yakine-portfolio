/* focusline. — stats page. */

(function () {
  'use strict';

  const F = window.Focusline;
  const W = window.FocuslineWidgets;
  if (!F || !W) return;

  const $ = id => document.getElementById(id);
  const boot = F.init({ page: 'stats', guard: true });
  if (!boot || boot.redirected) return;

  const account = boot.account;
  const historyLimit = 500;

  function paint() {
    W.renderAll(account, { historyLimit: historyLimit, historyTable: true });
  }

  paint();
  document.addEventListener('focusline:lang', paint);

  const filter = $('historyFilter');
  if (filter) {
    filter.addEventListener('change', () => {
      W.renderHistory(account, { limit: historyLimit, table: true });
    });
  }

  const exportButton = $('exportCsv');
  if (exportButton) {
    exportButton.addEventListener('click', () => F.exportCsv(account));
  }

  const chart = $('chart');
  if (chart && 'ResizeObserver' in window) {
    new ResizeObserver(() => W.drawChart(account)).observe(chart);
  }
})();
