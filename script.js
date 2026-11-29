/* clean.check — a tiny CSV quality checker. Everything runs in the browser. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const csv = $('csv');
  const file = $('file');
  const status = $('status');
  const scoreEl = $('score');
  const ring = $('ring');
  const sections = ['result', 'metrics', 'columnsSection', 'issuesSection'].map($);
  const CIRCUMFERENCE = 2 * Math.PI * 52;
  ring.style.strokeDasharray = String(CIRCUMFERENCE);

  let debounce;
  let toastTimer;

  /* ---------- Helpers ---------- */
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function delimiterName(char) {
    return ({ ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' })[char] || char;
  }

  function show(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  /* ---------- CSV parsing ---------- */
  function detectDelimiter(text) {
    const line = text.split(/\r?\n/).find(row => row.trim()) || '';
    let best = { char: ',', count: -1 };

    [',', ';', '\t', '|'].forEach(char => {
      let count = 0;
      let quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i + 1] === '"') i++;
          else quoted = !quoted;
        } else if (!quoted && ch === char) {
          count++;
        }
      }
      if (count > best.count) best = { char, count };
    });

    return best.count > 0 ? best.char : ',';
  }

  function parseCSV(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else quoted = false;
        } else {
          field += ch;
        }
        continue;
      }

      if (ch === '"') { quoted = true; continue; }
      if (ch === delimiter) { row.push(field.trim()); field = ''; continue; }

      if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field.trim());
        if (row.some(cell => cell !== '')) rows.push(row);
        row = [];
        field = '';
        continue;
      }

      field += ch;
    }

    row.push(field.trim());
    if (row.some(cell => cell !== '')) rows.push(row);
    return rows;
  }

  /* ---------- Analysis ---------- */
  function analyse(value) {
    const text = value.replace(/^\uFEFF/, '').trim();
    if (!text) return null;

    const delimiter = detectDelimiter(text);
    const rows = parseCSV(text, delimiter);
    if (rows.length < 2) return { tooShort: true };

    const width = Math.max.apply(null, rows.map(row => row.length));
    const counts = {};
    const headers = Array.from({ length: width }, (_, i) => {
      const base = rows[0][i] || 'Column ' + (i + 1);
      counts[base] = (counts[base] || 0) + 1;
      return counts[base] > 1 ? base + ' (' + counts[base] + ')' : base;
    });
    const data = rows.slice(1).map(row =>
      Array.from({ length: width }, (_, i) => (row[i] || '').trim())
    );

    let missing = 0;
    const seenRows = new Set();
    let dupes = 0;

    data.forEach(row => {
      row.forEach(cell => { if (!cell) missing++; });
      const key = JSON.stringify(row);
      if (seenRows.has(key)) dupes++;
      else seenRows.add(key);
    });

    const columns = headers.map((name, index) => {
      const values = data.map(row => row[index]).filter(Boolean);
      const completeness = data.length ? Math.round((values.length / data.length) * 100) : 0;
      const numericCount = values.filter(v =>
        Number.isFinite(Number(v.replace(/,/g, '')))
      ).length;
      const isNumber = values.length > 0 && numericCount / values.length >= 0.8;
      const unique = new Set(values.map(v => v.toLowerCase())).size;
      let type = 'text';
      if (!values.length) type = 'empty';
      else if (isNumber) type = 'number';
      else if (unique <= Math.min(8, Math.max(1, values.length * 0.4))) type = 'category';

      return { name, completeness, type };
    });

    const totalCells = data.length * width;
    const missingRate = totalCells ? missing / totalCells : 1;
    const dupeRate = data.length ? dupes / data.length : 0;
    const weakPenalty = columns.filter(col => col.completeness < 60).length * 4;
    const raw = 100 - missingRate * 60 - dupeRate * 40 - weakPenalty;
    const score = Math.max(0, Math.min(100, Math.round(raw)));

    return { delimiter, headers, data, width, missing, dupes, columns, score };
  }

  function verdictFor(score) {
    if (score >= 92) return ['Ready to chart.', 'Only tiny gaps. You can move straight to the visual.'];
    if (score >= 75) return ['Usable, with gaps.', 'A few holes to close first — nothing a short cleanup cannot fix.'];
    if (score >= 50) return ['Fix it before charts.', 'Missing values and repeats will distort anything you build on top.'];
    return ['Too noisy.', 'Start again from the source. This file needs structural cleanup.'];
  }

  function issueList(report) {
    const list = [];
    if (report.missing) list.push('<strong>' + report.missing + '</strong> empty cells. Fill them or drop the affected rows.');
    if (report.dupes) list.push('<strong>' + report.dupes + '</strong> duplicate row' + (report.dupes > 1 ? 's' : '') + '. Remove them before aggregating.');
    report.columns.filter(col => col.completeness < 80).slice(0, 2).forEach(col =>
      list.push('Column <strong>' + escapeHtml(col.name) + '</strong> is only ' + col.completeness + '% complete.')
    );
    if (report.columns.length && report.columns.every(col => col.type !== 'number'))
      list.push('No numeric column found. Charts will be limited until you add one.');
    if (!list.length) list.push('Nothing major. This data is ready for a chart.');
    return list;
  }

  /* ---------- Rendering ---------- */
  function hideAll() {
    sections.forEach(section => { section.hidden = true; });
  }

  function render(report) {
    hideAll();

    if (!report) {
      status.textContent = 'Waiting for data';
      return;
    }
    if (report.tooShort) {
      status.textContent = 'Add a header and one data row';
      return;
    }

    status.textContent = 'Analysed ' + report.data.length + ' rows · ' +
      report.width + ' columns · ' + delimiterName(report.delimiter) + ' separated';

    $('result').hidden = false;
    $('metrics').hidden = false;
    $('columnsSection').hidden = false;
    $('issuesSection').hidden = false;

    scoreEl.textContent = String(report.score);
    ring.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - report.score / 100));
    ring.style.stroke = report.score >= 85 ? 'var(--good)' : report.score >= 60 ? 'var(--accent)' : '#b23a2a';

    const verdict = verdictFor(report.score);
    $('verdictTitle').textContent = verdict[0];
    $('verdictText').textContent = verdict[1];

    $('rows').textContent = report.data.length.toLocaleString();
    $('cols').textContent = String(report.width);
    $('missing').textContent = report.missing.toLocaleString();
    $('dupes').textContent = report.dupes.toLocaleString();

    const columnBox = $('columns');
    columnBox.replaceChildren();
    report.columns.forEach(col => {
      const row = document.createElement('div');
      row.className = 'col';

      const name = document.createElement('span');
      name.className = 'col-name';
      name.textContent = col.name;
      name.title = col.name;

      const bar = document.createElement('div');
      bar.className = 'col-bar';
      const fill = document.createElement('i');
      fill.style.width = col.completeness + '%';
      if (col.completeness >= 80) fill.classList.add('ok');
      bar.appendChild(fill);

      const type = document.createElement('span');
      type.className = 'col-type';
      type.textContent = col.type + ' · ' + col.completeness + '%';

      row.append(name, bar, type);
      columnBox.appendChild(row);
    });

    const issueBox = $('issues');
    issueBox.replaceChildren();
    issueList(report).forEach(text => {
      const li = document.createElement('li');
      li.innerHTML = text;
      issueBox.appendChild(li);
    });
  }

  function run(value) {
    render(analyse(value));
  }

  /* ---------- Events ---------- */
  const EXAMPLE = [
    'student;attendance;grade;submitted',
    'ST-01;92;14;yes',
    'ST-02;78;;yes',
    'ST-03;64;11;no',
    'ST-04;88;13;yes',
    'ST-04;88;13;yes',
    'ST-05;;9;no',
    'ST-06;71;12;yes',
    'ST-07;95;15;yes',
    'ST-08;59;;no'
  ].join('\n');

  csv.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => run(csv.value), 180);
  });

  $('example').addEventListener('click', () => {
    csv.value = EXAMPLE;
    run(csv.value);
    show('Example loaded — semicolon separated');
  });

  $('clear').addEventListener('click', () => {
    csv.value = '';
    file.value = '';
    run('');
    show('Cleared');
    csv.focus();
  });

  file.addEventListener('change', event => {
    const chosen = event.target.files[0];
    if (!chosen) return;
    const reader = new FileReader();
    reader.onload = () => {
      csv.value = String(reader.result || '');
      run(csv.value);
      show(chosen.name + ' loaded');
    };
    reader.onerror = () => show('Could not read that file');
    reader.readAsText(chosen);
  });

  run('');
})();
