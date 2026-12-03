// Front end: sign in / register, then a habit list that talks to the protected API.
(function () {
  const $ = id => document.getElementById(id);
  const TOKEN_KEY = 'habit_token';

  let token = '';
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { /* storage blocked */ }
  let habits = [];
  let filter = 'all';
  let search = '';
  let editingId = null;

  const STATUS_TEXT = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized',
                        404: 'Not Found', 409: 'Conflict', 500: 'Server Error' };

  function saveToken(value) {
    token = value;
    try { value ? localStorage.setItem(TOKEN_KEY, value) : localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------ API helper
  // opts.auth: true for login/register (a 401 there just means "wrong password", not "session ended")
  // opts.token: send this token instead of the real one (null = send none). Used by the "blocked request" buttons.
  async function api(method, path, body, opts) {
    opts = opts || {};
    const url = '/api' + path;
    const headers = {};
    const useToken = opts.token !== undefined ? opts.token : token;
    if (useToken) headers.Authorization = 'Bearer ' + useToken;
    const init = { method, headers };
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }

    const started = performance.now();
    let res;
    try {
      res = await fetch(url, init);
    } catch (e) {
      logCall(method, url, body, !!useToken, 0, { error: 'Network error' }, 0);
      throw new Error('Cannot reach the server. Is it running?');
    }
    const ms = Math.round(performance.now() - started);

    let data = null;
    if (res.status !== 204) { try { data = await res.json(); } catch (e) { /* no JSON body */ } }
    logCall(method, url, body, !!useToken, res.status, data, ms);

    if (!res.ok) {
      const message = (data && data.error && data.error.message) || 'Request failed (' + res.status + ').';
      if (res.status === 401 && !opts.auth && !opts.keepSession) endSession(message);   // token expired or invalid
      throw new Error(message);
    }
    return data;
  }

  // ------------------------------------------------------------ call log
  function mask(value, isRequest) {
    if (!value || typeof value !== 'object') return value;
    const copy = Object.assign({}, value);
    if (typeof copy.token === 'string') copy.token = copy.token.slice(0, 12) + '\u2026';
    if (isRequest && 'password' in copy) copy.password = '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';
    return copy;
  }
  function pretty(value) {
    const s = JSON.stringify(value, null, 2);
    return s.length > 600 ? s.slice(0, 600) + '\n...' : s;
  }

  function logCall(method, url, reqBody, sentToken, status, resBody, ms) {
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

    const meta = document.createElement('div');
    meta.className = 'call-label';
    meta.textContent = sentToken ? 'Authorization: Bearer token sent' : 'No Authorization header';
    li.appendChild(meta);

    [['Request body', mask(reqBody, true)], ['Response body', mask(resBody, false)]].forEach(pair => {
      if (pair[1] === undefined || pair[1] === null) return;
      const label = document.createElement('div');
      label.className = 'call-label';
      label.textContent = pair[0];
      const pre = document.createElement('pre');
      pre.textContent = pretty(pair[1]);
      li.append(label, pre);
    });

    $('callLog').prepend(li);
    while ($('callLog').children.length > 8) $('callLog').lastElementChild.remove();
  }

  // ------------------------------------------------------------ views
  function showAuth(notice) {
    $('appView').hidden = true;
    $('userBox').hidden = true;
    $('authView').hidden = false;
    $('authError').hidden = true;
    $('authNotice').hidden = !notice;
    $('authNotice').textContent = notice || '';
  }

  function showApp(user) {
    $('authView').hidden = true;
    $('userName').textContent = user.name;
    $('userBox').hidden = false;
    $('appView').hidden = false;
    clearError();
    load();
  }

  function endSession(message) {
    saveToken('');
    habits = [];
    editingId = null;
    showAuth(message || 'You are signed out.');
  }

  // ------------------------------------------------------------ sign in / register
  function setTab(which) {
    const login = which === 'login';
    $('tabLogin').setAttribute('aria-selected', String(login));
    $('tabRegister').setAttribute('aria-selected', String(!login));
    $('loginForm').hidden = !login;
    $('registerForm').hidden = login;
    $('authError').hidden = true;
    $('authNotice').hidden = true;
  }
  $('tabLogin').addEventListener('click', () => setTab('login'));
  $('tabRegister').addEventListener('click', () => setTab('register'));

  function authFailed(message) {
    $('authNotice').hidden = true;
    $('authError').textContent = message;
    $('authError').hidden = false;
  }

  async function submitAuth(e, path, body, passwordField) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const data = await api('POST', path, body, { auth: true });
      saveToken(data.token);
      passwordField.value = '';
      showApp(data.user);
    } catch (err) {
      authFailed(err.message);
    } finally {
      btn.disabled = false;
    }
  }

  $('loginForm').addEventListener('submit', e =>
    submitAuth(e, '/auth/login', { email: $('loginEmail').value, password: $('loginPassword').value }, $('loginPassword')));

  $('registerForm').addEventListener('submit', e =>
    submitAuth(e, '/auth/register', { name: $('regName').value, email: $('regEmail').value, password: $('regPassword').value }, $('regPassword')));

  $('signOut').addEventListener('click', () => {
    // The server keeps no session, so signing out just means forgetting the token here
    endSession('You are signed out.');
  });

  // ------------------------------------------------------------ messages
  function showError(message) { $('bannerText').textContent = message; $('banner').hidden = false; }
  function clearError() { $('banner').hidden = true; }
  $('bannerClose').addEventListener('click', clearError);

  // ------------------------------------------------------------ habits
  async function load() {
    const q = new URLSearchParams();
    if (filter !== 'all') q.set('status', filter);
    if (search) q.set('search', search);
    const qs = q.toString();
    try {
      habits = await api('GET', '/habits' + (qs ? '?' + qs : ''));
      render();
    } catch (e) {
      if (!$('appView').hidden) showError(e.message);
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
          await api('PUT', '/habits/' + h.id, { text: input.value, done: h.done });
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
        await api('PATCH', '/habits/' + h.id, { done: cb.checked });
        await load();
      } catch (err) { cb.checked = !cb.checked; showError(err.message); }
    });
    const text = document.createElement('span');
    text.textContent = h.text;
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
      try { clearError(); await api('DELETE', '/habits/' + h.id); await load(); }
      catch (err) { showError(err.message); }
    });

    li.append(label, edit, del);
    return li;
  }

  function render() {
    $('list').replaceChildren(...habits.map(buildItem));
    if (habits.length === 0) {
      $('status').textContent = (filter !== 'all' || search) ? 'No habits match.' : 'No habits yet. Add your first one above.';
    } else {
      $('status').textContent = habits.length + ' shown, ' + habits.filter(h => h.done).length + ' done';
    }
  }

  $('addForm').addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('newText');
    $('addBtn').disabled = true;
    try {
      clearError();
      await api('POST', '/habits', { text: input.value });
      input.value = '';
      await load();
    } catch (err) {
      showError(err.message);
    } finally {
      $('addBtn').disabled = false;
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
    searchTimer = setTimeout(() => { search = e.target.value.trim(); load(); }, 250);
  });

  // Requests the server should refuse. They are sent without changing your real session.
  document.querySelectorAll('[data-try]').forEach(btn => btn.addEventListener('click', async () => {
    const override = btn.dataset.try === 'none' ? null : token.slice(0, -4) + 'xxxx';   // altered signature
    try { await api('GET', '/habits', undefined, { token: override, keepSession: true }); }
    catch (err) { showError(err.message); }
  }));

  // ------------------------------------------------------------ start
  (async function init() {
    if (!token) return showAuth();
    try {
      const data = await api('GET', '/auth/me', undefined, { keepSession: true });
      showApp(data.user);
    } catch (e) {
      saveToken('');
      showAuth('Sign in to continue.');
    }
  })();
})();
