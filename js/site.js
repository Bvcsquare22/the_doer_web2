// Doer site script, shared by index.html, organizations.html and brands.html
(function () {
  // NAV: solid background after scrolling, menu toggle on phones
  var nav = document.querySelector('.nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 30); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    var toggle = nav.querySelector('.nav-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.querySelectorAll('.nav-menu a').forEach(function (a) {
        a.addEventListener('click', function () {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  // REVEAL ON SCROLL
  // A plain position check on scroll, so nothing can stay hidden if an observer never fires
  var pending = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reveal = function () {
    var limit = window.innerHeight * 0.94;
    pending = pending.filter(function (el) {
      if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false; }
      return true;
    });
    if (!pending.length) {
      window.removeEventListener('scroll', reveal);
      window.removeEventListener('resize', reveal);
    }
  };
  window.addEventListener('scroll', reveal, { passive: true });
  window.addEventListener('resize', reveal);
  window.addEventListener('load', reveal);
  window.addEventListener('hashchange', reveal);
  reveal();

  // LIVE STATS: figures come from /stats.json; the HTML already holds the same values as a fallback
  if (document.querySelector('[data-stat]')) {
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var fmt = {
      int: function (n) { return Math.round(n).toLocaleString('en-NG'); },
      percent: function (n) { return Math.round(n) + '%'; },
      million: function (n) { return (n / 1e6).toFixed(1) + ' million'; },
      date: function (s) { var d = String(s).split('-'); return parseInt(d[2], 10) + ' ' + months[parseInt(d[1], 10) - 1] + ' ' + d[0]; }
    };
    fetch('/stats.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        document.querySelectorAll('[data-stat]').forEach(function (el) {
          var v = el.getAttribute('data-stat').split('.').reduce(function (o, k) { return o && o[k]; }, data);
          var f = fmt[el.getAttribute('data-format') || 'int'];
          if (v !== undefined && v !== null && f) el.textContent = f(v);
        });
      })
      .catch(function () {});
  }

  // INQUIRY FORMS: sent to Formspree, checked before sending
  document.querySelectorAll('form[data-inquiry]').forEach(function (form) {
    var btn = form.querySelector('button[type="submit"]');
    var msg = form.querySelector('.form-msg');
    var label = btn ? btn.textContent : '';

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (input) {
        var field = input.closest('.field');
        var val = input.value.trim();
        var bad = !val || (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val));
        if (field) field.classList.toggle('bad', bad);
        if (bad && ok) { input.focus(); ok = false; }
      });
      if (!ok) return;

      btn.disabled = true;
      btn.textContent = 'Sending...';
      if (msg) { msg.textContent = ''; msg.classList.remove('bad'); }

      var data = new FormData(form);
      var email = data.get('email');
      if (email) data.append('_replyto', email);

      fetch(form.action, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('send failed');
          form.closest('.form').classList.add('sent');
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = label;
          if (msg) {
            msg.classList.add('bad');
            msg.innerHTML = 'That did not send. Please try again, or email <a href="mailto:partnerships@dedoer.com">partnerships@dedoer.com</a>.';
          }
        });
    });

    form.querySelectorAll('input, select, textarea').forEach(function (input) {
      input.addEventListener('input', function () {
        var field = input.closest('.field');
        if (field) field.classList.remove('bad');
      });
    });
  });
})();
