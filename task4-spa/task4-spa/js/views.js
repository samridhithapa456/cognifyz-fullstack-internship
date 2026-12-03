// What happens inside each view after the router has put its template on the page.
// All the dynamic DOM work is here: building list items, updating the meter and the progress bar.
(function (App) {
  const V = window.Validators;

  // ---------------------------------------------------------------- Home
  function mountHome(root) {
    if (App.store.getUser()) {
      const cta = root.querySelector('#homeCta');
      cta.href = '#/habits';
      cta.textContent = 'Open my habits';
    }
  }

  // ---------------------------------------------------------------- Sign up
  function mountSignup(root) {
    const form = root.querySelector('#signupForm');
    const summary = root.querySelector('#formSummary');
    const f = {
      fullName: form.elements.fullName, username: form.elements.username,
      email: form.elements.email, dob: form.elements.dob,
      password: form.elements.password, confirm: form.elements.confirm,
      terms: form.elements.terms
    };
    f.dob.max = new Date().toISOString().slice(0, 10);   // block future dates in the picker too

    const touched = {};
    const ctx = () => ({ username: f.username.value, email: f.email.value });

    const checks = {
      fullName: () => V.checkName(f.fullName.value),
      username: () => V.checkUsername(f.username.value),
      email:    () => V.checkEmail(f.email.value),
      dob:      () => V.checkDob(f.dob.value),
      password: () => V.checkPassword(f.password.value, ctx()),
      confirm:  () => V.checkConfirm(f.password.value, f.confirm.value),
      terms:    () => (f.terms.checked ? '' : 'Accept the terms to continue.')
    };

    function show(field, msg) {
      root.querySelector('#err-' + field).textContent = msg;
      const input = f[field];
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (input.type !== 'checkbox') {
        input.classList.toggle('is-invalid', !!msg);
        input.classList.toggle('is-valid', !msg && input.value.trim() !== '');
      }
    }
    function check(field) {
      const msg = checks[field]();
      show(field, msg);
      return msg;
    }

    // Validate a field after the first time the user leaves it, then keep it live
    Object.keys(checks).forEach(field => {
      f[field].addEventListener('blur', () => { touched[field] = true; check(field); });
      f[field].addEventListener('input', () => { if (touched[field]) check(field); });
    });
    f.terms.addEventListener('change', () => { touched.terms = true; check('terms'); });

    // Fields that depend on each other re-check one another
    f.password.addEventListener('input', () => { if (touched.confirm) check('confirm'); });
    [f.username, f.email].forEach(el => el.addEventListener('input', () => {
      updateMeter();
      if (touched.password) check('password');
    }));

    // ----- Password strength meter + live checklist (built with the DOM API) -----
    const bar = root.querySelector('#meterBar');
    const label = root.querySelector('#meterLabel');
    const rulesList = root.querySelector('#rules');

    V.passwordRules('').forEach(rule => {
      const li = document.createElement('li');
      li.dataset.rule = rule.id;
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.textContent = rule.label;
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      li.append(mark, text, sr);
      rulesList.appendChild(li);
    });

    function updateMeter() {
      const pw = f.password.value;
      const s = V.passwordStrength(pw, ctx());
      bar.style.width = pw ? (s.score + 1) * 20 + '%' : '0%';
      bar.dataset.score = s.score;
      label.textContent = pw ? 'Strength: ' + s.label : 'Strength: not set';

      V.passwordRules(pw).forEach(rule => {
        const li = rulesList.querySelector('[data-rule="' + rule.id + '"]');
        li.classList.toggle('ok', rule.ok);
        li.querySelector('.mark').textContent = rule.ok ? '\u2713' : '\u2022';
        li.querySelector('.sr-only').textContent = rule.ok ? ' (met)' : ' (not met)';
      });
    }
    f.password.addEventListener('input', updateMeter);
    updateMeter();

    // Show / hide password
    const toggle = root.querySelector('#togglePw');
    toggle.addEventListener('click', () => {
      const show = f.password.type === 'password';
      f.password.type = f.confirm.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Hide' : 'Show';
      toggle.setAttribute('aria-pressed', String(show));
    });

    // ----- Submit -----
    form.addEventListener('submit', e => {
      e.preventDefault();
      let firstBad = null;
      let count = 0;
      Object.keys(checks).forEach(field => {
        touched[field] = true;
        if (check(field)) { count++; if (!firstBad) firstBad = field; }
      });

      if (firstBad) {
        summary.textContent = count === 1 ? 'Fix 1 field to continue.' : 'Fix ' + count + ' fields to continue.';
        summary.hidden = false;
        f[firstBad].focus();
        return;
      }

      summary.hidden = true;
      // Only profile details are saved. The password is never stored.
      App.store.setUser({
        name: f.fullName.value.trim(),
        username: f.username.value.trim(),
        email: f.email.value.trim().toLowerCase(),
        dob: f.dob.value
      });
      App.toast('Account created. Welcome, ' + f.fullName.value.trim().split(' ')[0] + '.');
      App.updateNav();
      App.go('/habits');
    });
  }

  // ---------------------------------------------------------------- Habits
  function mountHabits(root) {
    const user = App.store.getUser();
    root.querySelector('#greet').textContent = 'Hi ' + user.name.split(' ')[0] + ', here is today.';

    let habits = App.store.getHabits();
    let filter = 'all';

    const list = root.querySelector('#habitList');
    const empty = root.querySelector('#emptyState');
    const input = root.querySelector('#habitInput');
    const errorBox = root.querySelector('#habitError');
    const clearBtn = root.querySelector('#clearDone');
    const track = root.querySelector('.track');
    const fill = root.querySelector('#progressFill');
    const filterBtns = root.querySelectorAll('[data-filter]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const save = () => App.store.setHabits(habits);

    function updateProgress() {
      const total = habits.length;
      const done = habits.filter(h => h.done).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      root.querySelector('#progressText').textContent = total ? done + ' of ' + total + ' done today' : 'No habits yet';
      root.querySelector('#progressPct').textContent = pct + '%';
      fill.style.width = pct + '%';
      track.setAttribute('aria-valuenow', String(pct));
    }

    function buildItem(h) {
      const li = document.createElement('li');
      li.className = 'habit' + (h.done ? ' done' : '');
      li.dataset.id = h.id;

      const label = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = h.done;
      cb.addEventListener('change', () => toggle(h.id));
      const text = document.createElement('span');
      text.textContent = h.text;          // textContent (not innerHTML) so typed text can never run as HTML
      label.append(cb, text);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', 'Delete ' + h.text);
      del.addEventListener('click', () => remove(h.id, li));

      li.append(label, del);
      return li;
    }

    function renderList(focusId) {
      const items = habits.filter(h => filter === 'all' || (filter === 'done' ? h.done : !h.done));
      list.replaceChildren(...items.map(buildItem));

      if (items.length === 0) {
        empty.hidden = false;
        empty.textContent = habits.length === 0
          ? 'Nothing here yet. Add your first habit above.'
          : (filter === 'done' ? 'No habits are done yet.' : 'All habits are done. Nice work.');
      } else {
        empty.hidden = true;
      }
      clearBtn.disabled = !habits.some(h => h.done);

      if (focusId) {
        const cb = list.querySelector('[data-id="' + focusId + '"] input');
        if (cb) cb.focus();
      }
    }

    function toggle(id) {
      const h = habits.find(x => x.id === id);
      h.done = !h.done;
      save();
      renderList(id);
      updateProgress();
    }

    function remove(id, li) {
      li.classList.add('leaving');                         // CSS fades it out first
      setTimeout(() => {
        habits = habits.filter(h => h.id !== id);
        save();
        renderList();
        updateProgress();
        input.focus();
      }, reduceMotion ? 0 : 220);
    }

    function addHabit(raw) {
      const text = raw.trim();
      let msg = '';
      if (!text) msg = 'Enter a habit name.';
      else if (text.length < 2) msg = 'Use at least 2 characters.';
      else if (habits.some(h => h.text.toLowerCase() === text.toLowerCase())) msg = 'You already track that habit.';

      errorBox.textContent = msg;
      input.classList.toggle('is-invalid', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) { input.focus(); return false; }

      habits.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: text, done: false });
      save();
      renderList();
      updateProgress();
      return true;
    }

    root.querySelector('#habitForm').addEventListener('submit', e => {
      e.preventDefault();
      if (addHabit(input.value)) { input.value = ''; }
      input.focus();
    });
    input.addEventListener('input', () => {
      if (errorBox.textContent) { errorBox.textContent = ''; input.classList.remove('is-invalid'); }
    });
    root.querySelectorAll('.chip').forEach(chip =>
      chip.addEventListener('click', () => addHabit(chip.dataset.habit)));

    filterBtns.forEach(btn => btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderList();
    }));

    clearBtn.addEventListener('click', () => {
      habits = habits.filter(h => !h.done);
      save();
      renderList();
      updateProgress();
    });

    renderList();
    updateProgress();
  }

  App.views = { mountHome, mountSignup, mountHabits };
})(window.App);
