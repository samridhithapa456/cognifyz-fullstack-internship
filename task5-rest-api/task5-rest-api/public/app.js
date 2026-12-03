// Front end for the Habit API. Everything the page shows comes from fetch() calls to /api/habits.
(function () {
  const $ = id => document.getElementById(id);
  const list = $('list');
  const statusLine = $('status');
  const callLog = $('callLog');
  const banner = $('banner');

  let habits = [];       // the latest list returned by the server
  let filter = 'all';
  let search = '';
  let editingId = null;

  const STATUS_TEXT = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request',
                        404: 'Not Found', 409: 'Conflict', 500: 'Server Error' };

  // ------------------------------------------------------------ API helper
  // Sends one request, logs it in the side panel, and throws an Error with the server's message on failure.
  async function api(method, path, body) {
    const url = '/api' + path;
    const options = { method, headers: {} };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    const started = performance.now();
    let res;
    try {
      res = await fetch(url, options);
    } catch (e) {
      logCall(method, url, body, 0, { error: 'Network error' }, 0);
      throw new Error('Cannot reach the server. Is it running?');
    }
    const ms = Math.round(performance.now() - started);

    let data = null;
    if (res.status !== 204) {
      try { data = await res.json(); } catch (e) { /* no JSON body */ }
    }
    logCall(method, url, body, res.status, data, ms);

    if (!res.ok) throw new Error((data && data.error && data.error.message) || 'Request failed (' + res.status + ').');
    return data;
  }

  // ------------------------------------------------------------ API call log (side panel)
  function pretty(value) {
    const s = JSON.stringify(value, null, 2);
    return s.length > 650 ? s.slice(0, 650) + '\n...' : s;
  }

  function logCall(method, url, reqBody, status, resBody, ms) {
    const li = document.createElement('li');
    li.className = 'call';

    const head = document.createElement('div');
    head.className = 'call-head';
    const m = document.createElement('span');
    m.className = 'method m-' + method;
    m.textContent = method;
    const u = document.createElement('code');
    u.textContent = url;
    const s = document.createElement('span');
    s.className = 'status ' + (status === 0 || status >= 400 ? 'bad' : 'good');
    s.textContent = status ? status + ' ' + (STATUS_TEXT[status] || '') + ' \u00b7 ' + ms + ' ms' : 'No response';
    head.append(m, u, s);
    li.appendChild(head);

    [['Request body', reqBody], ['Response body', resBody]].forEach(pair => {
      if (pair[1] === undefined || pair[1] === null) return;
      const label = document.createElement('div');
      label.className = 'call-label';
      label.textContent = pair[0];
      const pre = document.createElement('pre');
      pre.textContent = pretty(pair[1]);
      li.append(label, pre);
    });

    callLog.prepend(li);
    while (callLog.children.length > 8) callLog.lastElementChild.remove();
  }

  // ------------------------------------------------------------ messages
  function showError(message) {
    $('bannerText').textContent = message;
    banner.hidden = false;
  }
  function clearError() { banner.hidden = true; }
  $('bannerClose').addEventListener('click', clearError);

  // ------------------------------------------------------------ load + display
  async function load() {
    const q = new URLSearchParams();
    if (filter !== 'all') q.set('status', filter);
    if (search) q.set('search', search);
    const qs = q.toString();
    try {
      habits = await api('GET', '/habits' + (qs ? '?' + qs : ''));
      render();
    } catch (e) {
      showError(e.message);
      statusLine.textContent = '';
    }
  }

  function buildItem(h) {
    const li = document.createElement('li');
    li.className = 'item' + (h.done ? ' done' : '');

    if (h.id === editingId) {
      const form = document.createElement('form');
      form.className = 'edit-form';
      const input = document.createElement('input');
      input.type = 'text';
      input.value = h.text;
      input.maxLength = 40;
      input.setAttribute('aria-label', 'Habit name');
      const save = document.createElement('button');
      save.type = 'submit';
      save.className = 'btn small';
      save.textContent = 'Save';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'ghost';
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', () => { editingId = null; render(); });
      input.addEventListener('keydown', e => { if (e.key === 'Escape') { editingId = null; render(); } });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        try {
          clearError();
          await api('PUT', '/habits/' + h.id, { text: input.value, done: h.done });   // PUT = replace the whole habit
          editingId = null;
          await load();
        } catch (err) { showError(err.message); input.focus(); }
      });
      form.append(input, save, cancel);
      li.appendChild(form);
      setTimeout(() => { input.focus(); input.select(); }, 0);
      return li;
    }

    const label = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = h.done;
    cb.addEventListener('change', async () => {
      try {
        clearError();
        await api('PATCH', '/habits/' + h.id, { done: cb.checked });   // PATCH = change one field
        await load();
      } catch (err) { cb.checked = !cb.checked; showError(err.message); }
    });
    const text = document.createElement('span');
    text.textContent = h.text;                 // textContent, never innerHTML
    label.append(cb, text);

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'ghost';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', 'Edit ' + h.text);
    edit.addEventListener('click', () => { editingId = h.id; render(); });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'ghost danger';
    del.textContent = 'Delete';
    del.setAttribute('aria-label', 'Delete ' + h.text);
    del.addEventListener('click', async () => {
      try {
        clearError();
        await api('DELETE', '/habits/' + h.id);
        await load();
      } catch (err) { showError(err.message); }
    });

    li.append(label, edit, del);
    return li;
  }

  function render() {
    list.replaceChildren(...habits.map(buildItem));
    if (habits.length === 0) {
      statusLine.textContent = (filter !== 'all' || search) ? 'No habits match.' : 'No habits yet. Add one above.';
    } else {
      const done = habits.filter(h => h.done).length;
      statusLine.textContent = habits.length + ' shown, ' + done + ' done';
    }
  }

  // ------------------------------------------------------------ events
  $('addForm').addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('newText');
    const btn = $('addBtn');
    btn.disabled = true;
    try {
      clearError();
      await api('POST', '/habits', { text: input.value });
      input.value = '';
      await load();
    } catch (err) {
      showError(err.message);               // the server's validation message (400 or 409)
    } finally {
      btn.disabled = false;
      input.focus();
    }
  });

  document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    clearError();
    load();
  }));

  let searchTimer;
  $('search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { search = e.target.value.trim(); load(); }, 250);   // wait until typing pauses
  });

  // Buttons that deliberately send a bad request, to show how the API reports errors
  document.querySelectorAll('[data-try]').forEach(btn => btn.addEventListener('click', async () => {
    const kind = btn.dataset.try;
    try {
      if (kind === '404') await api('GET', '/habits/9999');
      if (kind === '400') await api('POST', '/habits', { text: 'x' });
      if (kind === '409') {
        const existing = habits[0] ? habits[0].text : 'Drink water';
        await api('POST', '/habits', { text: existing });
      }
    } catch (err) { showError(err.message); }
  }));

  load();
})();
