// A tiny hash router. The part of the address after # decides which view to show,
// so the page never reloads and the back and forward buttons keep working.
//   #/         -> home
//   #/signup   -> sign-up form (only when signed out)
//   #/habits   -> habit list (only when signed in)
window.App = window.App || {};

(function (App) {
  const routes = {};
  let notFound = null;

  function currentPath() {
    const p = location.hash.replace(/^#/, '');
    return p === '' ? '/' : p;
  }

  // config: { template, title, mount(root), guard() }
  // guard() returns a path to redirect to, or '' to allow the view
  function define(path, config) { routes[path] = config; }
  function setNotFound(config) { notFound = config; }
  function go(path) { location.hash = '#' + path; }

  function render() {
    const path = currentPath();
    const route = routes[path] || notFound;

    if (route.guard) {
      const redirect = route.guard();
      if (redirect) {
        // replace() so the blocked address does not stay in the history
        location.replace('#' + redirect);
        return;
      }
    }

    const app = document.getElementById('app');
    app.replaceChildren(document.getElementById(route.template).content.cloneNode(true));
    if (app.firstElementChild) app.firstElementChild.classList.add('view-enter');
    if (route.mount) route.mount(app);

    document.title = route.title + ' | Streakly';
    if (App.updateNav) App.updateNav(path);

    // Move keyboard and screen-reader focus to the new page heading
    const h1 = app.querySelector('h1');
    if (h1) h1.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function start() {
    window.addEventListener('hashchange', render);
    render();
  }

  App.router = { define, setNotFound, go, start, render };
  App.go = go;
})(window.App);
