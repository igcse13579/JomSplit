/* =========================================================
   JomSplit diner app — screens + hash router (no backend)
   Routes: #welcome #login #register #home #bills #scan #wallet #me
   ========================================================= */
(function () {
  'use strict';
  var D = window.JS_DATA;
  var esc = JS.esc, rm = JS.rm;

  // ---------- Icons (inline SVG, stroke = currentColor) ----------
  function svg(path, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '>' + path + '</svg>';
  }
  var I = {
    home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    bills: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    scan: svg('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="8" height="8" rx="1"/>'),
    wallet: svg('<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 7l11-3v3"/><circle cx="16" cy="13.5" r="1.3"/>'),
    me: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
    back: svg('<path d="M15 18l-6-6 6-6"/>'),
    bell: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    receipt: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
    camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    brief: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'),
    gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9M12 8S11 3 8 3.5 8.5 8 12 8zM12 8s1-5 4-4.5S15.5 8 12 8z"/>'),
    shield: svg('<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M9 12l2 2 4-4"/>'),
    text: svg('<path d="M4 7V5h11v2M9.5 5v14M7 19h5M14 12h7M17.5 12v7M16 19h3"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7M12 17h.01"/>'),
    staff: svg('<path d="M18 8a3 3 0 1 0-6 0 3 3 0 0 0 6 0zM3 20a6 6 0 0 1 12 0"/><path d="M17 14l2 2 3-3"/>'),
    lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'),
    reset: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    logout: svg('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>'),
    store: svg('<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9a3 3 0 0 0 5.3 1.9A3 3 0 0 0 12 12a3 3 0 0 0 2.7-1.1A3 3 0 0 0 20 9"/>'),
    chevron: '<span class="chev">›</span>'
  };

  // ---------- Router ----------
  var app = document.getElementById('app');
  var TAB_ROUTES = { home: 1, bills: 1, scan: 1, wallet: 1, me: 1 };

  function route() {
    var h = (location.hash || '').replace(/^#/, '');
    var parts = h.split('/');
    return { name: parts[0] || '', arg: parts[1] || '' };
  }
  function go(r) { location.hash = r; }

  function render() {
    var r = route();
    var user = JS.auth.user();
    if (!r.name) { go(user ? (user.role === 'guest' ? 'scan' : 'home') : 'welcome'); return; }
    var screen = SCREENS[r.name] || SCREENS.welcome;
    // Tab screens need a diner session (registered or guest)
    if (TAB_ROUTES[r.name] && !user) { go('welcome'); return; }
    app.innerHTML = screen(r.arg, user);
    app.scrollTop = 0;
    var sc = app.querySelector('.app-scroll'); if (sc) sc.scrollTop = 0;
    // light status bar text on dark screens
    var sb = document.querySelector('.statusbar');
    if (sb) sb.classList.toggle('dark', !!app.querySelector('[data-dark-top]'));
    bind(r.name);
    if (BINDERS[r.name]) BINDERS[r.name](r.arg, user);
  }
  var BINDERS = {};
  window.addEventListener('hashchange', function () { closeSheet(); clearTimers(); render(); });
  // the employer page (another tab) updates the claim status: refresh the claim views live
  window.addEventListener('storage', function (e) {
    if (e.key && /claim$/.test(e.key) && /^#(wallet|claim)/.test(location.hash) && !document.querySelector('.sheet')) render();
  });

  // timers started by a screen are cancelled when you leave it
  var TIMERS = [];
  function later(fn, ms) { TIMERS.push(setTimeout(fn, ms)); }
  function clearTimers() { TIMERS.forEach(clearTimeout); TIMERS = []; }

  // ---------- Layout helpers ----------
  function tabbar(active) {
    function t(id, label, icon) {
      return '<a class="tab' + (active === id ? ' active' : '') + '" href="#' + id + '" aria-label="' + label + '">' + icon + '<span>' + label + '</span></a>';
    }
    return '<nav class="tabbar" aria-label="App tabs">' +
      t('home', 'Home', I.home) + t('bills', 'Bills', I.bills) +
      '<a class="tab' + (active === 'scan' ? ' active' : '') + '" href="#scan" aria-label="Scan"><span class="scan-btn">' + I.scan + '</span><span>Scan</span></a>' +
      t('wallet', 'Wallet', I.wallet) + t('me', 'Me', I.me) +
      '</nav>';
  }
  function tabScreen(active, inner) {
    return '<div class="app-scroll">' + inner + '</div>' + tabbar(active);
  }
  function stackScreen(title, backTo, inner, right) {
    return '<div class="appbar"><a class="back-btn" href="#' + backTo + '" aria-label="Back">' + I.back + '</a>' +
      '<div class="ab-title">' + esc(title) + '</div>' + (right || '') + '</div>' +
      '<div class="app-scroll">' + inner + '</div>';
  }
  function initials(name) {
    return (name || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
  }
  function fmtDate(iso) {
    var d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' });
  }
  function nowHello() { return 'Good evening'; } // demo time is 7:42 pm

  // ---------- Welcome illustration ----------
  var ART = '<svg viewBox="0 0 340 250" role="img" aria-label="Four friends around a shared table with a QR code and a split receipt">' +
    '<circle cx="170" cy="128" r="112" fill="#e2f3fc"/>' +
    '<circle cx="170" cy="128" r="76" fill="#fff" stroke="#c4e7f8" stroke-width="3"/>' +
    '<circle cx="170" cy="128" r="34" fill="#f1f9fe" stroke="#c4e7f8" stroke-width="2"/>' +
    '<circle cx="158" cy="118" r="12" fill="#f2b47e"/><circle cx="183" cy="122" r="11" fill="#8cc9a0"/><circle cx="168" cy="142" r="11" fill="#e48a7a"/>' +
    '<circle cx="170" cy="70" r="13" fill="#fff" stroke="#d5e3ec" stroke-width="2"/><circle cx="228" cy="128" r="13" fill="#fff" stroke="#d5e3ec" stroke-width="2"/>' +
    '<circle cx="170" cy="186" r="13" fill="#fff" stroke="#d5e3ec" stroke-width="2"/><circle cx="112" cy="128" r="13" fill="#fff" stroke="#d5e3ec" stroke-width="2"/>' +
    '<g font-family="Poppins, sans-serif" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">' +
    '<circle cx="170" cy="34" r="15" fill="#5487a4"/><text x="170" y="38">AI</text>' +
    '<circle cx="266" cy="128" r="15" fill="#df8d57"/><text x="266" y="132">ML</text>' +
    '<circle cx="170" cy="222" r="15" fill="#5ea67a"/><text x="170" y="226">JS</text>' +
    '<circle cx="74" cy="128" r="15" fill="#9479c2"/><text x="74" y="132">AR</text></g>' +
    // QR stand
    '<g transform="translate(262 18)"><rect width="58" height="70" rx="10" fill="#fff" stroke="#c4e7f8" stroke-width="2"/>' +
    '<g fill="#1f3a4d"><rect x="9" y="9" width="12" height="12" rx="2"/><rect x="37" y="9" width="12" height="12" rx="2"/><rect x="9" y="37" width="12" height="12" rx="2"/>' +
    '<rect x="26" y="12" width="5" height="5"/><rect x="26" y="26" width="5" height="5"/><rect x="33" y="30" width="5" height="5"/><rect x="40" y="40" width="7" height="7"/><rect x="26" y="40" width="5" height="5"/><rect x="15" y="27" width="5" height="5"/></g>' +
    '<text x="29" y="63" font-family="Poppins, sans-serif" font-size="8" font-weight="600" fill="#3e6a85" text-anchor="middle">Table 8</text></g>' +
    // receipt
    '<g transform="translate(14 150)"><rect width="96" height="88" rx="12" fill="#fff" stroke="#c4e7f8" stroke-width="2"/>' +
    '<g font-family="Poppins, sans-serif" font-size="8" fill="#1f3a4d"><text x="10" y="17" font-weight="700">Split ✓</text>' +
    '<circle cx="14" cy="31" r="4" fill="#5487a4"/><text x="22" y="34">RM42.61</text>' +
    '<circle cx="14" cy="45" r="4" fill="#df8d57"/><text x="22" y="48">RM51.24</text>' +
    '<circle cx="14" cy="59" r="4" fill="#5ea67a"/><text x="22" y="62">RM49.77</text>' +
    '<circle cx="14" cy="73" r="4" fill="#9479c2"/><text x="22" y="76">RM56.93</text></g>' +
    '<path d="M70 30l3 3 6-6M70 44l3 3 6-6M70 58l3 3 6-6" stroke="#1e8a4c" stroke-width="2" fill="none" stroke-linecap="round"/></g>' +
    // mini chart
    '<g transform="translate(244 176)"><rect width="84" height="58" rx="12" fill="#1f3a4d"/>' +
    '<path d="M10 40 L26 30 L40 34 L56 20 L74 14" stroke="#89cff0" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<text x="10" y="16" font-family="Poppins, sans-serif" font-size="7.5" fill="#cfe6f3">Cash forecast</text></g>' +
    '</svg>';

  // ---------- Screens ----------
  var SCREENS = {};

  SCREENS.welcome = function () {
    return '<div class="app-scroll"><div class="welcome">' +
      '<div class="art">' + ART + '</div>' +
      '<div class="brand"><span class="logo"><span class="logo-mark" aria-hidden="true"></span><span>Jom<span class="split">Split</span></span></span></div>' +
      '<div class="tag">Split Smarter, Manage Better.<br><span class="small">Scan the table QR, split fairly, pay your own share.</span></div>' +
      '<div class="actions">' +
      '<a class="btn btn-primary btn-lg btn-block" href="#register">Let’s get started</a>' +
      '<a class="btn btn-ghost btn-block" href="#login">I already have an account</a>' +
      '<button class="btn btn-outline btn-block" data-act="guest">' + I.scan.replace('<svg', '<svg width="18" height="18"') + ' Scan table QR as guest</button>' +
      '<a class="btn btn-ghost btn-sm btn-block" href="merchant/login.html" target="_top">I’m a restaurant → merchant dashboard</a>' +
      '</div>' +
      '<p class="fine">Free for diners. JomSplit never holds your money: you pay the restaurant directly through authorised payment providers.</p>' +
      '</div></div>';
  };

  function authScreen(mode) {
    var isLogin = mode === 'login';
    var form = isLogin
      ? '<form data-form="login" novalidate>' +
        '<label class="field"><span>Email</span><input type="email" name="email" placeholder="you@example.com" autocomplete="off"></label>' +
        '<label class="field"><span>Password</span><input type="password" name="pw" placeholder="••••••••" autocomplete="off"></label>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Log in</button>' +
        '</form>' +
        '<button class="btn btn-outline btn-block mt-1" data-act="demo-login">Use demo diner (G16Sep26)</button>'
      : '<form data-form="register" novalidate>' +
        '<label class="field"><span>Full name</span><input type="text" name="name" placeholder="e.g. G16Sep26" autocomplete="off"></label>' +
        '<label class="field"><span>Email</span><input type="email" name="email" placeholder="you@example.com" autocomplete="off"></label>' +
        '<label class="field"><span>Mobile (optional)</span><input type="tel" name="phone" placeholder="01x-xxx xxxx" autocomplete="off"></label>' +
        '<label class="check"><input type="checkbox" name="agree"> <span>I agree to the Terms and Privacy Notice (PDPA 2010). <span class="hint">Demo only.</span></span></label>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Create free account</button>' +
        '</form>';
    return stackScreen('', 'welcome',
      '<h1 class="page-title">' + (isLogin ? 'Welcome back' : 'Create your free account') + '</h1>' +
      '<p class="muted small mb-2">' + (isLogin ? 'Log in to see your bills, budgets and claims.' : 'Free for diners, with no JomSplit fees. An account adds expense tracking, budgets, rewards and corporate claims.') + '</p>' +
      '<div class="seg mb-2" role="tablist">' +
      '<button class="' + (isLogin ? 'active' : '') + '" data-goto="login" role="tab">Login</button>' +
      '<button class="' + (!isLogin ? 'active' : '') + '" data-goto="register" role="tab">Register</button></div>' +
      '<div class="form-error alert bad hidden mb-2"></div>' +
      form +
      '<p class="fine mt-2">Prototype: nothing you type leaves this browser. No account is really created.</p>' +
      '<button class="btn btn-ghost btn-sm btn-block" data-act="guest">Skip, scan table QR as guest</button>');
  }
  SCREENS.login = function () { return authScreen('login'); };
  SCREENS.register = function () { return authScreen('register'); };

  SCREENS.home = function (arg, user) {
    var F = D.dinerFinance;
    var guest = user.role === 'guest';
    var budget = JS.store.get('budget', F.monthlyBudget);
    var spent = F.spentBeforeTonight + JS.store.get('tonightPersonal', 0);
    var business = F.businessThisMonth + JS.store.get('tonightBusiness', 0);
    var pct = Math.min(100, Math.round(spent / budget * 100));
    var left = budget - spent;
    var name = guest ? 'Guest' : (user.name || 'G16Sep26');
    var meals = JS.store.get('tonightMeals', []).concat(F.recentMeals).slice(0, 5).map(function (m) {
      return '<div class="list-row"><div class="icon">' + I.store + '</div><div class="grow"><div class="title">' + esc(m.place) + '</div>' +
        '<div class="sub">' + fmtDate(m.date) + ' · ' + esc(m.split) + '</div></div>' +
        '<div class="right"><div class="amt">' + rm(m.amount) + '</div>' +
        (m.type === 'business' ? '<span class="badge">Business</span>' : '<span class="badge grey">Personal</span>') + '</div></div>';
    }).join('');
    var vouchers = F.vouchers.map(function (v) {
      return '<div class="list-row"><div class="icon ok">' + I.gift + '</div><div class="grow"><div class="title">' + esc(v.title) + '</div>' +
        '<div class="sub">' + esc(v.restaurant) + ' · ' + esc(v.note) + '</div></div></div>';
    }).join('');

    return tabScreen('home',
      '<div class="row between nowrap mb-2"><div class="row nowrap"><span class="av lg">' + esc(initials(name)) + '</span>' +
      '<div><div class="hint" style="margin:0">' + nowHello() + '</div><div style="font-weight:600">' + esc(name) + '</div></div></div>' +
      '<button class="back-btn" data-toast="No new notifications (demo)" aria-label="Notifications">' + I.bell + '</button></div>' +

      (guest ? '<div class="alert info mb-2"><span class="alert-ico">👋</span><div>You’re using JomSplit as a <b>guest</b>. <a href="#register">Create a free account</a> to track expenses, budgets and claims.</div></div>' : '') +

      '<div class="hero-card">' +
      '<div class="row between nowrap"><span class="label">Personal dining · ' + esc(F.monthLabel) + '</span><span class="badge on-dark">Budget</span></div>' +
      '<div class="big num mt-1">' + rm(spent) + '</div>' +
      '<div class="sub mb-1">of ' + rm(budget) + ' monthly budget · ' + (left >= 0 ? rm(left) + ' left' : rm(-left) + ' over') + '</div>' +
      '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      '<div class="row between mt-2 nowrap"><span class="sub">Business meals this month: ' + rm(business) + '</span>' +
      '<a class="btn btn-light btn-sm" href="#wallet">Details</a></div></div>' +
      (pct >= 90 ? '<div class="alert warn mt-2"><span class="alert-ico">⚠️</span><div><b>Overspending alert:</b> you’ve used ' + pct + '% of your dining budget for ' + esc(F.monthLabel) + '.</div></div>' : '') +

      '<div class="quick mt-2">' +
      '<a href="#scan">' + '<span class="icon">' + I.scan + '</span>Scan table</a>' +
      '<a href="#scan/receipt">' + '<span class="icon">' + I.camera + '</span>Scan receipt</a>' +
      '<a href="#bills">' + '<span class="icon">' + I.bills + '</span>My bills</a>' +
      '<a href="#wallet/claims">' + '<span class="icon">' + I.brief + '</span>Claims</a></div>' +

      '<a class="card soft mt-2 row nowrap" href="#scan" style="text-decoration:none;color:inherit">' +
      '<div class="icon">' + I.scan + '</div><div class="grow"><b style="font-size:.9rem">At Dragon One Dining?</b>' +
      '<div class="small muted">Scan the QR on Table 8 to join your group’s bill. No download needed.</div></div>' + I.chevron + '</a>' +

      '<div class="section-title"><h3>Recent meals</h3><a href="#bills">See all</a></div>' +
      '<div class="list">' + meals + '</div>' +

      '<div class="section-title"><h3>Your restaurant vouchers</h3><a href="#wallet">Wallet</a></div>' +
      '<div class="list">' + vouchers + '</div>' +
      '<p class="fine mt-2">Vouchers and points are funded by the restaurant and only usable there. They are not cash.</p>');
  };

  // Bills, Scan, Wallet and the bill/pay/receipt/claim screens live in diner-flow.js

  SCREENS.me = function (arg, user) {
    var guest = user.role === 'guest';
    var senior = JS.store.get('senior', false);
    var darkMode = JS.store.get('darkMode', false);
    function row(icon, title, sub, attrs, right) {
      return '<button class="list-row" ' + (attrs || '') + '><span class="icon">' + icon + '</span><span class="grow"><span class="title" style="display:block">' + title + '</span>' +
        (sub ? '<span class="sub">' + sub + '</span>' : '') + '</span>' + (right === undefined ? I.chevron : right) + '</button>';
    }
    return tabScreen('me',
      '<h1 class="page-title">Me</h1>' +
      '<div class="card row nowrap mt-1"><span class="av lg">' + esc(initials(guest ? 'Guest' : user.name)) + '</span><div class="grow">' +
      '<div style="font-weight:600">' + esc(guest ? 'Guest diner' : user.name) + '</div>' +
      '<div class="small muted">' + esc(guest ? 'No account, QR access only' : (user.email || 'G16Sep26@example.com')) + '</div></div>' +
      (guest ? '<a class="btn btn-primary btn-sm" href="#register">Sign up</a>' : '<span class="badge ok">Free</span>') + '</div>' +

      '<div class="group-title">Accessibility</div><div class="list">' +
      '<label class="list-row"><span class="icon">' + I.info + '</span><span class="grow"><span class="title" style="display:block">Dark mode</span><span class="sub">Use a darker app appearance</span></span>' +
      '<span class="switch"><input type="checkbox" data-act="dark-mode" ' + (darkMode ? 'checked' : '') + '><span></span></span></label>' +
      '<label class="list-row"><span class="icon">' + I.text + '</span><span class="grow"><span class="title" style="display:block">Senior-friendly mode</span><span class="sub">Larger text and buttons</span></span>' +
      '<span class="switch"><input type="checkbox" data-act="senior" ' + (senior ? 'checked' : '') + '><span></span></span></label>' +
      row(I.staff, 'Ask staff for help', 'Notify restaurant staff at your table', 'data-toast="Staff at Table 8 have been notified (simulated)"') +
      '</div>' +

      '<div class="group-title">Payments & claims</div><div class="list">' +
      row(I.wallet, 'Payment methods', 'You pay restaurants directly via authorised providers', 'data-toast="Payment methods are handled by your bank or e-wallet app (simulated)"') +
      row(I.brief, 'Employer for claims', 'Not linked · add a secure claim link', 'data-goto="wallet/claims"') +
      '</div>' +

      '<div class="group-title">Privacy & data</div><div class="list">' +
      row(I.lock, 'Data permissions', 'Choose what you share with restaurants & employers', 'data-toast="Permission settings (simulated)"') +
      row(I.shield, 'How JomSplit handles money', 'We never hold your funds', 'data-act="money-info"') +
      '</div>' +

      '<div class="group-title">Help</div><div class="list">' +
      row(I.help, 'Help centre', '', 'data-toast="Help centre (simulated)"') +
      row(I.info, 'About this prototype', 'Student FinTech concept · simulated data', 'data-act="about"') +
      '</div>' +

      '<div class="group-title">Demo</div><div class="list">' +
      row(I.reset, 'Reset demo data', 'Clears logins, splits and payments in this browser', 'data-reset-demo', '') +
      row(I.logout, guest ? 'Exit guest mode' : 'Log out', '', 'data-act="logout"', '') +
      '</div><p class="fine mt-2">JomSplit prototype · v0.2</p>');
  };

  // ---------- Bottom sheet ----------
  function sheet(html) {
    closeSheet();
    var b = document.createElement('div'); b.className = 'sheet-backdrop';
    var s = document.createElement('div'); s.className = 'sheet'; s.setAttribute('role', 'dialog');
    s.innerHTML = '<div class="grab"></div>' + html + '<button class="btn btn-soft btn-block mt-2" data-close-sheet>Close</button>';
    b.addEventListener('click', closeSheet);
    app.appendChild(b); app.appendChild(s);
    s.querySelector('[data-close-sheet]').addEventListener('click', closeSheet);
  }
  function closeSheet() {
    JS.els('.sheet, .sheet-backdrop', app).forEach(function (n) { n.remove(); });
  }

  // ---------- Event binding ----------
  function showError(msg) {
    var e = app.querySelector('.form-error');
    if (e) { e.textContent = msg; e.classList.remove('hidden'); }
  }

  function bind() {
    JS.els('[data-goto]', app).forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); go(b.getAttribute('data-goto')); });
    });
    JS.els('[data-toast]', app).forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); JS.toast(b.getAttribute('data-toast')); });
    });
    JS.els('[data-reset-demo]', app).forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); JS.resetDemo(); });
    });

    JS.els('[data-act]', app).forEach(function (b) {
      var act = b.getAttribute('data-act');
      var evt = b.tagName === 'INPUT' ? 'change' : 'click';
      b.addEventListener(evt, function (e) {
        if (b.tagName !== 'INPUT') e.preventDefault();
        if (act === 'guest') { JS.auth.login({ role: 'guest', name: 'Guest' }); go('scan'); }
        else if (act === 'demo-login') { JS.auth.login({ role: 'diner', name: 'G16Sep26', email: 'G16Sep26@example.com' }); JS.toast('Logged in as demo diner'); go('home'); }
        else if (act === 'dark-mode') { JS.toggleDarkMode(); JS.toast(JS.store.get('darkMode') ? 'Dark mode on' : 'Dark mode off'); }
        else if (act === 'senior') { JS.toggleSenior(); JS.toast(JS.store.get('senior') ? 'Senior-friendly mode on' : 'Senior-friendly mode off'); }
        else if (act === 'logout') { JS.store.remove('user'); go('welcome'); }
        else if (act === 'money-info') {
          sheet('<h3>We never hold your money</h3><p class="small muted">When you pay your share, the money goes <b>straight to the restaurant</b> through an authorised Malaysian payment provider (bank, e-wallet or DuitNow QR).</p>' +
            '<p class="small muted">JomSplit only receives the <b>payment status</b> (paid, failed, refunded) so the bill can be matched. We keep no stored balance and never settle funds.</p>' +
            '<div class="alert info"><span class="alert-ico">ℹ️</span><div>Processing fees are between the restaurant and its provider. Diners pay no JomSplit fee.</div></div>');
        }
        else if (act === 'about') {
          sheet('<h3>About this prototype</h3><p class="small muted">JomSplit is a student FinTech concept: free QR bill splitting for diners, and cash-flow forecasting, reconciliation and decision support for restaurant SMEs (one subscription per outlet, RM99/month illustrative).</p>' +
            '<p class="small muted">Dragon One Dining, all people, figures, payments, POS/bank integrations and AI outputs are <b>fictional or simulated</b>.</p>');
        }
      });
    });

    var lf = app.querySelector('[data-form="login"]');
    if (lf) lf.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = lf.email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return showError('Enter a valid email address.');
      if (!lf.pw.value) return showError('Enter your password (any text works in this demo).');
      var nm = email.split('@')[0].replace(/[._-]+/g, ' ');
      JS.auth.login({ role: 'diner', name: nm.charAt(0).toUpperCase() + nm.slice(1), email: email });
      JS.toast('Logged in (demo)');
      go('home');
    });
    var rf = app.querySelector('[data-form="register"]');
    if (rf) rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = rf.name.value.trim(), email = rf.email.value.trim();
      if (name.length < 2) return showError('Enter your name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return showError('Enter a valid email address.');
      if (!rf.agree.checked) return showError('Please agree to the Terms and Privacy Notice to continue.');
      JS.auth.login({ role: 'diner', name: name, email: email });
      JS.toast('Account created (demo): welcome, ' + name.split(' ')[0] + '!');
      go('home');
    });
  }

  document.addEventListener('DOMContentLoaded', render);
  window.JSDiner = {
    go: go, render: render, sheet: sheet, closeSheet: closeSheet, I: I, SCREENS: SCREENS, BINDERS: BINDERS,
    tabScreen: tabScreen, stackScreen: stackScreen, initials: initials, fmtDate: fmtDate, later: later, bind: bind, app: app
  };
})();
