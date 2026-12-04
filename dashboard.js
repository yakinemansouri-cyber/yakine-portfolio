/* focusline. — dashboard page. */

(function () {
  'use strict';

  const F = window.Focusline;
  const W = window.FocuslineWidgets;
  if (!F || !W) return;

  const $ = id => document.getElementById(id);
  const boot = F.init({ page: 'dashboard', guard: true });
  if (!boot || boot.redirected) return;

  const account = boot.account;

  function paintGreeting() {
    const hello = $('hello');
    if (!hello) return;
    const first = String(account.firstName || '').trim();
    const raw = (account.email.split('@')[0] || '').replace(/[._-]+/g, ' ').trim();
    const fallback = raw
      ? raw.split(/\s+/).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
      : F.t('hello.friend');
    const name = first
      ? first.charAt(0).toUpperCase() + first.slice(1)
      : fallback;
    const hour = new Date().getHours();
    const key = hour < 12 ? 'welcome.morning' : hour < 18 ? 'welcome.afternoon' : 'welcome.evening';
    hello.textContent = F.t(key, { name: name });
  }

  function paint() {
    paintGreeting();
    W.renderAll(account, { historyLimit: 7 });
  }

  paint();
  document.addEventListener('focusline:lang', paint);

  const taskForm = $('taskForm');
  if (taskForm) {
    taskForm.addEventListener('submit', event => {
      event.preventDefault();
      const title = $('taskTitle').value.trim();
      if (!title) return;
      account.tasks = Array.isArray(account.tasks) ? account.tasks : [];
      account.tasks.unshift({
        id: F.makeId(),
        title: title,
        subject: $('taskSubject').value,
        done: false,
        createdAt: new Date().toISOString()
      });
      $('taskTitle').value = '';
      F.persistAccount(account);
      W.renderTasks(account);
      F.toast(F.t('task.added'));
      $('taskTitle').focus();
    });
  }

  const taskList = $('taskList');
  if (taskList) {
    taskList.addEventListener('change', event => {
      const box = event.target.closest('.task-check');
      if (!box) return;
      const task = (account.tasks || []).find(item => item && item.id === box.dataset.id);
      if (!task) return;
      task.done = box.checked;
      F.persistAccount(account);
      W.renderTasks(account);
    });

    taskList.addEventListener('click', event => {
      const button = event.target.closest('button[data-remove-task]');
      if (!button) return;
      account.tasks = (account.tasks || []).filter(task => task && task.id !== button.dataset.removeTask);
      F.persistAccount(account);
      W.renderTasks(account);
      F.toast(F.t('task.removed'));
    });
  }

  const deadlineForm = $('deadlineForm');
  if (deadlineForm) {
    deadlineForm.addEventListener('submit', event => {
      event.preventDefault();
      const title = $('deadlineTitle').value.trim();
      const date = $('deadlineDate').value;
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      account.deadlines = Array.isArray(account.deadlines) ? account.deadlines : [];
      account.deadlines.push({
        id: F.makeId(),
        title: title,
        date: date,
        createdAt: new Date().toISOString()
      });
      $('deadlineTitle').value = '';
      $('deadlineDate').value = '';
      F.persistAccount(account);
      W.renderDeadlines(account);
      F.toast(F.t('deadline.added'));
      $('deadlineTitle').focus();
    });
  }

  const deadlineList = $('deadlineList');
  if (deadlineList) {
    deadlineList.addEventListener('click', event => {
      const button = event.target.closest('button[data-remove-deadline]');
      if (!button) return;
      account.deadlines = (account.deadlines || []).filter(item => item && item.id !== button.dataset.removeDeadline);
      F.persistAccount(account);
      W.renderDeadlines(account);
      F.toast(F.t('deadline.removed'));
    });
  }
})();
