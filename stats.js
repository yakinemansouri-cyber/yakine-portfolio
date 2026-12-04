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

  const historyBox = $('history');
  if (historyBox && account.entries) {
    historyBox.addEventListener('click', event => {
      const button = event.target.closest('[data-delete-entry]');
      if (!button) return;
      const key = button.dataset.deleteEntry;
      if (!key || !account.entries[key]) return;
      if (!window.confirm(F.t('hist.confirmDelete'))) return;
      delete account.entries[key];
      F.persistAccount(account);
      paint();
      F.toast(F.t('hist.deleted'));
    });
  }

  const chart = $('chart');
  if (chart && 'ResizeObserver' in window) {
    new ResizeObserver(() => W.drawChart(account)).observe(chart);
  }
})();
