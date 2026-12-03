// Task 3 - small bits of JavaScript. Layout, styling and motion are handled by CSS and Bootstrap.

// 1. Reveal elements as they scroll into view
(function () {
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(function (el, i) {
    el.style.transitionDelay = (i % 4) * 80 + 'ms';   // small stagger
    observer.observe(el);
  });
})();

// 2. Close the mobile menu after a link is tapped
(function () {
  var menu = document.getElementById('mainNav');
  document.querySelectorAll('#mainNav .nav-link').forEach(function (link) {
    link.addEventListener('click', function () {
      if (menu.classList.contains('show')) {
        bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });
})();

// 3. Bootstrap form validation styles (no backend yet, so we just confirm on screen)
(function () {
  var form = document.getElementById('contactForm');
  var alertBox = document.getElementById('formAlert');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alertBox.classList.add('d-none');
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }
    form.reset();
    form.classList.remove('was-validated');
    alertBox.classList.remove('d-none');
  });
})();

// 4. Footer year
document.getElementById('year').textContent = new Date().getFullYear();
