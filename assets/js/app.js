/* =========================================================
   JomSplit prototype — shared helpers (no backend)
   Everything is stored in this browser's localStorage only.
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'jomsplit-demo:';

  // Path back to the site root, e.g. "" on index.html, "../" inside /diner/
  var ROOT = document.documentElement.getAttribute('data-root') || '';

  var store = {
    get: function (k, fallback) {
      try {
        var v = localStorage.getItem(KEY + k);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (k, v) {
      try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* private mode */ }
    },
    remove: function (k) {
      try { localStorage.removeItem(KEY + k); } catch (e) {}
    },
    clearAll: function () {
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf(KEY) === 0) localStorage.removeItem(k); });
      } catch (e) {}
    }
  };

  // RM formatting: 1234.5 -> "RM1,234.50"
  function rm(n, opts) {
    opts = opts || {};
    var neg = n < 0;
    var v = Math.abs(n);
    var dp = opts.dp === undefined ? 2 : opts.dp;
    var s = v.toLocaleString('en-MY', { minimumFractionDigits: dp, maximumFractionDigits: dp });
    return (neg ? '−' : '') + 'RM' + s;
  }
  // Integer sen helpers to avoid floating-point errors
  function toSen(n) { return Math.round(n * 100); }
  function fromSen(s) { return s / 100; }

  function el(sel, root) { return (root || document).querySelector(sel); }
  function els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg, ms) {
    var host = el('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      // Inside the phone frame, keep toasts on the phone screen
      var phone = el('.screen-clip');
      if (phone) { host.style.position = 'absolute'; host.style.bottom = '92px'; phone.appendChild(host); }
      else document.body.appendChild(host);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 2800);
  }

  // ---- Fake auth (demo only — nothing is sent anywhere) ----
  var auth = {
    user: function () {
      var user = store.get('user', null);
      if (user && user.role === 'diner' && user.name === 'Aiman' && user.email === 'aiman@example.com') {
        user.name = 'G16Sep26';
        user.email = 'G16Sep26@example.com';
        store.set('user', user);
      }
      return user;
    },
    login: function (user) { store.set('user', user); },
    logout: function () { store.remove('user'); location.href = ROOT + 'index.html'; }
  };

  // ---- Senior-friendly mode (larger text) ----
  function applySenior() {
    var on = store.get('senior', false);
    document.body.classList.toggle('senior', !!on);
    document.documentElement.classList.toggle('senior-mode', !!on);
    els('[data-senior-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function toggleSenior() { store.set('senior', !store.get('senior', false)); applySenior(); }

  function applyDarkMode() {
    var on = store.get('darkMode', false);
    document.body.classList.toggle('dark-mode', !!on);
    document.documentElement.style.colorScheme = on ? 'dark' : 'light';
  }
  function toggleDarkMode() {
    store.set('darkMode', !store.get('darkMode', false));
    applyDarkMode();
  }

  function resetDemo() {
    if (!confirm('Reset all demo data in this browser (logins, splits, payments, uploads)?')) return;
    store.clearAll();
    toast('Demo data reset');
    setTimeout(function () { location.reload(); }, 600);
  }

  // ---- Prototype ribbon on every page ----
  function ribbon() {
    if (el('.ribbon')) return;
    var r = document.createElement('div');
    r.className = 'ribbon';
    r.innerHTML = '<b>Prototype</b> · <span class="rb-long">all restaurants, people, payments, bank/POS integrations and AI outputs are simulated · no real money moves</span><span class="rb-short">simulated data · no real money</span> · ' +
      '<a href="' + ROOT + 'demo.html">Demo guide</a>';
    document.body.insertBefore(r, document.body.firstChild);
  }

  var EMBEDDED = false;
  try { EMBEDDED = window.self !== window.top; } catch (e) { EMBEDDED = true; }

  document.addEventListener('DOMContentLoaded', function () {
    if (EMBEDDED) document.body.classList.add('embedded');
    ribbon();
    applySenior();
    applyDarkMode();
    els('[data-senior-toggle]').forEach(function (b) { b.addEventListener('click', toggleSenior); });
    els('[data-reset-demo]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); resetDemo(); }); });
    els('[data-logout]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); auth.logout(); }); });
    els('[data-toast]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); toast(b.getAttribute('data-toast')); });
    });
  });

  window.JS = {
    ROOT: ROOT, EMBEDDED: EMBEDDED, store: store, rm: rm, toSen: toSen, fromSen: fromSen,
    el: el, els: els, esc: esc, toast: toast, auth: auth,
    toggleSenior: toggleSenior, toggleDarkMode: toggleDarkMode, resetDemo: resetDemo
  };
})();
