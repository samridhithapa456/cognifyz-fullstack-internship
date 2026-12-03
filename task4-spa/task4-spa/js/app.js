// Boot file: storage helpers, navigation state, route table.
(function (App) {
  // ---------------- Storage (localStorage, wrapped so a blocked browser doesn't crash the app)
  const USER_KEY = 'streakly_user';
  const HABITS_KEY = 'streakly_habits';

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  App.store = {
    getUser: () => read(USER_KEY, null),
    setUser: u => write(USER_KEY, u),
    getHabits: () => read(HABITS_KEY, []),
    setHabits: h => write(HABITS_KEY, h),
    clearAll: () => { try { localStorage.removeItem(USER_KEY); localStorage.removeItem(HABITS_KEY); } catch (e) { /* ignore */ } }
  };

  // ---------------- Toast message
  let toastTimer;
  App.toast = function (message) {
    const t = document.getElementById('toast');
    t.textContent = message;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  };

  // ---------------- Navigation: show the right links and mark the current page
  App.updateNav = function (path) {
    const signedIn = !!App.store.getUser();
    document.querySelectorAll('[data-auth="in"]').forEach(li => { li.hidden = !signedIn; });
    document.querySelectorAll('[data-auth="out"]').forEach(li => { li.hidden = signedIn; });
    if (path !== undefined) {
      document.querySelectorAll('[data-route]').forEach(a => {
        if (a.dataset.route === path) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
  };

  // ---------------- Routes
  const R = App.router;
  R.define('/', { template: 'tpl-home', title: 'Home', mount: App.views.mountHome });

  R.define('/signup', {
    template: 'tpl-signup', title: 'Sign up', mount: App.views.mountSignup,
    guard: () => (App.store.getUser() ? '/habits' : '')          // already signed up? go to habits
  });

  R.define('/habits', {
    template: 'tpl-habits', title: 'My habits', mount: App.views.mountHabits,
    guard: () => {
      if (App.store.getUser()) return '';
      App.toast('Create an account to see your habits.');
      return '/signup';                                          // not signed up? go to the form
    }
  });

  R.setNotFound({ template: 'tpl-notfound', title: 'Not found' });

  // ---------------- Sign out and skip link
  document.getElementById('signOut').addEventListener('click', () => {
    if (confirm('Sign out? This demo keeps data only in your browser, so your habits will be cleared.')) {
      App.store.clearAll();
      App.updateNav();
      App.toast('You are signed out.');
      App.go('/');
    }
  });
  document.getElementById('skipLink').addEventListener('click', () => document.getElementById('app').focus());

  App.updateNav();
  R.start();
})(window.App);
