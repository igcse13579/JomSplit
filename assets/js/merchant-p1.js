/* =========================================================
   JomSplit prototype — merchant pages, part 1
   Login, Register, Health Check (funnel) and the P1 screens:
   Dashboard, Reconciliation, Forecast, Scenarios, Budget.
   ========================================================= */
(function () {
  'use strict';
  var P = window.MPAGES = window.MPAGES || {};
  var store = JS.store, esc = JS.esc, rm = JS.rm;
  var M = window.JS_MDATA, D = window.JS_DATA;
  var F = JSForecast;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function qs(k) { var m = new RegExp('[?&]' + k + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; }
  var ILLUS = '<p class="hint mt-2">Illustrative calculation – pending Member 4 validation. All figures are fictional.</p>';

  // =========================================================
  // AUTH: login / register (standalone layout)
  // =========================================================
  function authSide() {
    return '<div class="auth-side"><div>' +
      '<a class="logo" href="../index.html"><span class="logo-mark" aria-hidden="true"></span><span>Jom<span class="split">Split</span></span></a>' +
      '<h2 class="mt-3" style="color:#fff">The Financial Assistant for shared-dining restaurants</h2>' +
      '<p>See tomorrow’s cash today. Match every table bill to every payment. Know when you’ll dip below your reserve, before it happens.</p>' +
      '<ul style="padding-left:18px;line-height:1.9"><li>Free Financial Health Check</li><li>30-day free trial, no card needed</li><li>Monthly Merchant Value Report</li><li><b style="color:#fff">RM99 / outlet / month</b> (illustrative), all core features</li></ul></div>' +
      '<p class="small" style="margin:0">JomSplit never holds customer funds. Diners pay you directly through authorised providers.</p></div>';
  }

  P.login = {
    title: 'Restaurant log in', auth: false, shell: false,
    html: function () {
      return '<div class="auth-wrap">' + authSide() + '<div class="auth-form"><div>' +
        '<h1 style="font-size:1.6rem">Restaurant log in</h1><p class="muted">Demo only. Nothing is sent anywhere.</p>' +
        '<form data-form="login" novalidate>' +
        '<label class="field"><span>Work email</span><input type="email" name="email" autocomplete="off" placeholder="you@restaurant.com"></label>' +
        '<label class="field"><span>Password</span><input type="password" name="pw" autocomplete="off" placeholder="Any text (demo). Don’t use a real password."></label>' +
        '<div class="form-error alert bad hidden mb-2"></div>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Log in</button></form>' +
        '<button class="btn btn-soft btn-lg btn-block mt-1" data-demo>Log in as demo restaurant (Dragon One Dining)</button>' +
        '<p class="small center mt-2">New restaurant? <a href="register.html">Create an account</a> · or start with the <a href="health-check.html">free Health Check</a></p>' +
        '<p class="small center"><a href="../index.html">← Back to JomSplit</a></p></div></div></div>';
    },
    bind: function (c) {
      var next = qs('next') || 'dashboard';
      function go() { location.href = next.replace(/[^a-z-]/g, '') + '.html'; }
      $('[data-demo]').addEventListener('click', function () { c.auth.set(c.auth.demo()); go(); });
      $('[data-form="login"]').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, err = $('.form-error');
        if (!/^\S+@\S+\.\S+$/.test(f.email.value) || !f.pw.value) { err.textContent = 'Enter an email and any password (demo).'; err.classList.remove('hidden'); return; }
        var existing = store.get('merchant-reg', null);
        var m = existing && existing.email === f.email.value ? existing : Object.assign(c.auth.demo(), { email: f.email.value, demo: false });
        c.auth.set(m); go();
      });
    }
  };

  P.register = {
    title: 'Register your restaurant', auth: false, shell: false,
    html: function () {
      var fromHealth = !!store.get('mhealth', null);
      return '<div class="auth-wrap">' + authSide() + '<div class="auth-form"><div>' +
        '<h1 style="font-size:1.6rem">Register your restaurant</h1>' +
        (fromHealth ? '<div class="alert ok mb-2"><span class="alert-ico">✓</span><div>Health Check done. Register to start your <b>30-day free trial</b>.</div></div>'
          : '<p class="muted">Free to register. Next: a 5-minute Financial Health Check.</p>') +
        '<form data-form="reg" novalidate>' +
        '<label class="field"><span>Restaurant name</span><input type="text" name="biz" autocomplete="off" placeholder="e.g. Dragon One Dining"></label>' +
        '<label class="field"><span>Your name</span><input type="text" name="name" autocomplete="off"></label>' +
        '<label class="field"><span>Work email</span><input type="email" name="email" autocomplete="off"></label>' +
        '<div class="grid grid-2" style="gap:12px"><label class="field"><span>Number of outlets</span><input type="number" name="outlets" min="1" max="50" value="2"></label>' +
        '<label class="field"><span>Do you use a POS?</span><select name="pos"><option value="yes">Yes, a cloud POS</option><option value="old">Yes, an older POS</option><option value="no">No, paper bills</option></select></label></div>' +
        '<label class="check"><input type="checkbox" name="terms"> <span>I agree to the demo terms. This is a student prototype; no account is really created.</span></label>' +
        '<div class="form-error alert bad hidden mb-2"></div>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">' + (fromHealth ? 'Register & start free trial' : 'Register & take the Health Check') + '</button></form>' +
        '<p class="small center mt-2">Already registered? <a href="login.html">Log in</a></p></div></div></div>';
    },
    bind: function (c) {
      $('[data-form="reg"]').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, err = $('.form-error');
        var msg = !f.biz.value.trim() ? 'Enter your restaurant name.' : !f.name.value.trim() ? 'Enter your name.' :
          !/^\S+@\S+\.\S+$/.test(f.email.value) ? 'Enter a valid email.' : !f.terms.checked ? 'Please agree to the demo terms.' : '';
        if (msg) { err.textContent = msg; err.classList.remove('hidden'); return; }
        var health = store.get('mhealth', null);
        var m = { name: f.name.value.trim(), email: f.email.value.trim(), business: f.biz.value.trim(), outlets: Math.max(1, +f.outlets.value || 1), pos: f.pos.value,
          stage: health ? 'trial' : 'new', trialDay: 1, healthDone: !!health, setupDone: false, demo: false };
        store.set('merchant-reg', m);
        c.auth.set(m);
        location.href = health ? 'setup.html' : 'health-check.html';
      });
    }
  };

  // =========================================================
  // HEALTH CHECK (free, top of the funnel)
  // =========================================================
  var QS = [
    { k: 'cash', area: 'Cash visibility', q: 'How do you know today’s cash position?', o: ['Bank app and guesswork', 'Spreadsheet, updated weekly', 'Software, updated daily'] },
    { k: 'ahead', area: 'Cash visibility', q: 'Do you know your cash position 30 days ahead?', o: ['No', 'A rough idea', 'Yes, with a forecast'] },
    { k: 'match', area: 'Reconciliation', q: 'How do you match card and e-wallet settlements to sales?', o: ['We don’t', 'Once a month', 'Every day'] },
    { k: 'group', area: 'Reconciliation', q: 'How often are group bills unpaid, short or paid twice?', o: ['Often', 'Sometimes', 'Rarely'] },
    { k: 'reserve', area: 'Resilience', q: 'Your cash reserve covers how many weeks of fixed costs?', o: ['Under 2 weeks', '2 to 4 weeks', 'Over 4 weeks'] },
    { k: 'budget', area: 'Resilience', q: 'Do you compare spending against a budget?', o: ['No', 'Sometimes', 'Every month'] },
    { k: 'promo', area: 'Growth', q: 'Do you measure whether vouchers and promotions pay off?', o: ['No', 'Roughly', 'Yes, with ROI'] },
    { k: 'pos', area: 'Data', q: 'How are bills produced?', o: ['Paper bills', 'An older POS', 'A cloud POS'] }
  ];
  var TIPS = {
    'Cash visibility': 'Turn on the 30-day cash-flow forecast with a reserve alert, so payroll and rent never surprise you.',
    'Reconciliation': 'Match every table bill to each diner’s payment automatically, and flag failed, partial and duplicate payments.',
    'Resilience': 'Set a reserve target (e.g. RM15,000) and track budget vs actual monthly.',
    'Growth': 'Measure voucher redemptions and incremental profit before running the next promotion.',
    'Data': 'Use JomSplit standalone billing with DuitNow QR, or the daily closing OCR, so your data is complete.'
  };

  P['health-check'] = {
    title: 'Financial Health Check', auth: false, shell: false,
    html: function (c) {
      var res = store.get('mhealth', null);
      var top = '<div class="verify-top" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px">' +
        '<a class="logo" href="../index.html"><span class="logo-mark" aria-hidden="true"></span><span>Jom<span class="split">Split</span></span></a>' +
        '<div class="row">' + (c.m ? '<a class="btn btn-outline btn-sm" href="dashboard.html">Back to dashboard</a>' : '<a class="btn btn-ghost btn-sm" href="login.html">Restaurant log in</a>') + '</div></div>';
      var funnel = '<div class="funnel-mini" style="margin:0 0 16px"><span class="step" style="background:var(--niagara-700);color:#fff">1 · Free Health Check</span><span class="arr">→</span><span class="step">2 · 30-day free trial</span><span class="arr">→</span><span class="step">3 · Value Report</span><span class="arr">→</span><span class="step">4 · Subscribe</span></div>';
      var body;
      if (!res || qs('retake')) {
        body = '<div class="card"><h2>Free Financial Health Check</h2><p class="muted">8 quick questions, about 5 minutes. You get a sample report straight away. No account needed.</p>' +
          '<form data-form="hc">' + QS.map(function (q, i) {
            return '<div class="q"><b>' + (i + 1) + '. ' + esc(q.q) + '</b><div class="opts">' + q.o.map(function (o, j) {
              return '<label><input type="radio" name="' + q.k + '" value="' + j + '"> ' + esc(o) + '</label>';
            }).join('') + '</div></div>';
          }).join('') +
          '<div class="form-error alert bad hidden mt-2"></div>' +
          '<button class="btn btn-primary btn-lg mt-2" type="submit">See my report</button> <button class="btn btn-ghost" type="button" data-fill>Fill with sample answers</button></form></div>';
      } else {
        var areas = {};
        QS.forEach(function (q) { var a = areas[q.area] = areas[q.area] || { got: 0, max: 0 }; a.got += res.answers[q.k]; a.max += 2; });
        var total = Math.round(Object.keys(areas).reduce(function (s, k) { return s + areas[k].got; }, 0) / (QS.length * 2) * 100);
        var weak = Object.keys(areas).sort(function (a, b) { return areas[a].got / areas[a].max - areas[b].got / areas[b].max; }).slice(0, 3);
        var col = total >= 70 ? 'var(--ok)' : total >= 45 ? '#e0a33a' : 'var(--bad)';
        body = '<div class="card"><div class="row" style="gap:24px;align-items:center">' +
          '<div class="score-ring" style="background:conic-gradient(' + col + ' ' + total * 3.6 + 'deg, var(--baby-100) 0)"><div style="width:92px;height:92px;border-radius:50%;background:#fff;display:grid;place-items:center">' + total + '</div></div>' +
          '<div class="grow"><span class="badge sim">Sample report · simulated</span><h2 class="mt-1">Your financial health: ' + (total >= 70 ? 'Good' : total >= 45 ? 'Needs attention' : 'At risk') + '</h2>' +
          '<p class="muted" style="margin:0">A self-assessment to show where JomSplit can help. <b>It is not a credit score</b> and is not shared with anyone.</p></div></div>' +
          '<div class="grid grid-2 mt-3">' + Object.keys(areas).map(function (k) {
            var p = Math.round(areas[k].got / areas[k].max * 100);
            return '<div><div class="row between"><b class="small">' + esc(k) + '</b><span class="small muted">' + p + '/100</span></div><div class="progress ' + (p < 45 ? 'bad' : p < 70 ? 'warn' : '') + ' mt-1"><i style="width:' + Math.max(4, p) + '%"></i></div></div>';
          }).join('') + '</div></div>' +
          '<div class="card mt-2"><h3>Top 3 things to fix</h3><ol style="margin:8px 0 0;padding-left:20px">' + weak.map(function (k) { return '<li class="mb-1"><b>' + esc(k) + ':</b> ' + esc(TIPS[k]) + '</li>'; }).join('') + '</ol></div>' +
          '<div class="hero-card mt-2"><div class="row between"><div><div class="label">Next step</div><div style="font-size:1.25rem;font-weight:700">Start your 30-day free trial</div>' +
          '<div class="sub">All core features. No card needed. At day 30 you get your Monthly Merchant Value Report, then decide.</div></div>' +
          '<button class="btn btn-light btn-lg" data-trial>Start free trial →</button></div></div>' +
          '<p class="small mt-2"><a href="health-check.html?retake=1">Retake the Health Check</a></p>';
      }
      return '<div class="verify-page"><div class="verify-wrap" style="max-width:820px">' + top + funnel + body + '</div></div>';
    },
    bind: function (c) {
      var f = $('[data-form="hc"]');
      if (f) {
        $('[data-fill]').addEventListener('click', function () {
          var sample = { cash: 0, ahead: 0, match: 1, group: 1, reserve: 1, budget: 1, promo: 0, pos: 2 };
          Object.keys(sample).forEach(function (k) { f.querySelector('input[name="' + k + '"][value="' + sample[k] + '"]').checked = true; });
        });
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var ans = {}, missing = 0;
          QS.forEach(function (q) { var x = f.querySelector('input[name="' + q.k + '"]:checked'); if (!x) missing++; else ans[q.k] = +x.value; });
          if (missing) { var err = $('.form-error'); err.textContent = 'Please answer all questions (' + missing + ' left).'; err.classList.remove('hidden'); return; }
          store.set('mhealth', { answers: ans, at: Date.now() });
          if (c.m) { c.m.healthDone = true; c.auth.set(c.m); }
          location.href = 'health-check.html';
        });
      }
      var t = $('[data-trial]');
      if (t) t.addEventListener('click', function () {
        if (!c.m) { location.href = 'register.html'; return; }
        if (c.m.stage !== 'subscribed') { c.m.stage = 'trial'; c.m.trialDay = c.m.trialDay || 1; }
        c.m.healthDone = true; c.auth.set(c.m);
        location.href = c.m.setupDone ? 'dashboard.html' : 'setup.html';
      });
    }
  };

  // =========================================================
  // shared helpers for P1
  // =========================================================
  function outletScale(id) { return M.outlets[id].salesScale; }
  function forecastOutlet(c) {
    var outlet = M.outlets[c.outlet], setup = c.st().setup;
    if (c.outlet !== 'ss15' || !setup || setup.reserve == null) return outlet;
    var reserve = setup.reserve;
    return typeof reserve === 'number' && isFinite(reserve) && reserve >= 0
      ? Object.assign({}, outlet, { reserve: reserve }) : outlet;
  }
  function tableEightRow() {
    var s = store.get('bill:pos', null), T = D.tableBill;
    var paid = 0, statuses = [];
    var names = { you: 'G16Sep26', meiling: 'Mei Ling', jason: 'Jason', arjun: 'Arjun' };
    var initial = { mode: 'item', diners: T.diners.slice(), removed: {}, shares: {}, percents: {}, custom: {}, voucherOn: true, payer: 'you' };
    T.items.forEach(function (item) {
      initial.shares[item.id] = Object.assign({}, item.share);
      if (item.duplicateOf) initial.removed[item.id] = true;
    });
    var split = JSSplit.compute(T, s || initial), total = split.total / 100, per = {};
    Object.keys(split.per).forEach(function (id) { per[id] = split.per[id].total / 100; });
    var pays = s && s.payments && Object.keys(s.payments).length ? s.payments : { meiling: { status: 'paid' }, arjun: { status: 'failed' } };
    var dup = false, failed = [];
    Object.keys(per).forEach(function (id) {
      var p = pays[id];
      if (p && p.status === 'paid') { paid += per[id]; if (p.duplicate) dup = true; }
      else if (p && p.status === 'failed' && per[id] > 0) failed.push(names[id]);
    });
    paid = Math.round(paid * 100) / 100;
    var out = Math.round((total - paid) * 100) / 100;
    var status = out <= 0.004 ? (dup ? 'duplicate' : 'matched') : paid > 0 ? 'partial' : 'open';
    var note = out <= 0.004 ? (dup ? 'All paid · one diner paid twice, provider refund pending' : 'Fully paid · matched')
      : (paid > 0 ? rm(paid) + ' paid · ' + rm(out) + ' outstanding' : 'Waiting for payments') + (failed.length ? ' · ' + failed.join(', ') + ' failed' : '');
    return { table: 'Table 8', bill: T.billNo, total: total, payers: 4, paid: paid, status: status, note: note, live: true, outstanding: out };
  }
  function allBills() {
    var rows = M.tableBills.slice();
    rows.splice(3, 0, tableEightRow());
    return rows;
  }
  function billBadge(s) {
    return { matched: '<span class="badge ok">Matched</span>', partial: '<span class="badge warn">Partly paid</span>', duplicate: '<span class="badge bad">Duplicate</span>',
      refunded: '<span class="badge grey">Refund matched</span>', open: '<span class="badge warn">Unpaid</span>', resolved: '<span class="badge ok">Resolved</span>', reminded: '<span class="badge warn">Reminder sent</span>' }[s] || s;
  }
  function settlementRows(source) {
    return (source || M.settlements).map(function (s) {
      var exp = Math.round(s.gross * (1 - s.mdrPct / 100) * 100) / 100;
      var diff = s.received == null ? null : Math.round((s.received - exp) * 100) / 100;
      return Object.assign({}, s, { mdr: Math.round(s.gross * s.mdrPct) / 100, expected: exp, diff: diff,
        status: s.received == null ? 'pending' : Math.abs(diff) < 0.02 ? 'ok' : 'short' });
    });
  }

  // =========================================================
  // DASHBOARD
  // =========================================================
  P.dashboard = {
    title: 'Dashboard', sub: 'Sample snapshot · Tuesday 8 December 2026 · simulated feeds (not live)', outlet: true,
    html: function (c) {
      var o = forecastOutlet(c), k = outletScale(c.outlet), ready = JSM.readiness(c.outlet);
      var t = M.today_ss15, s = c.st();
      var bills = allBills(), outstanding = 0, issues = 0;
      bills.forEach(function (b) {
        var h = (s.recon || {})[b.bill];
        if (b.status === 'partial' || b.status === 'open') outstanding += (b.outstanding != null ? b.outstanding : b.total - b.paid);
        if (!h && b.status !== 'matched' && b.status !== 'refunded') issues++;
      });
      if (c.outlet !== 'ss15') outstanding = 64.30;
      var short = settlementRows().filter(function (r) { return r.status === 'short'; });
      var R = ready === 'Incomplete' ? null : F.ranges(o, { days: 30 });
      var welcome = c.m.demo ? '' : '<div class="alert info mb-2"><span class="alert-ico">👋</span><div>Welcome, ' + esc(c.m.name) + '! We loaded <b>sample data from a fictional restaurant (Dragon One Dining)</b> so you can explore every feature during your trial.</div></div>';
      var trial = c.m.stage === 'trial' ? '<div class="card soft row between mb-2"><div><b>Free trial · day ' + c.m.trialDay + ' of 30</b><div class="small muted">' + JSM.trialLeft(c.m) + ' days left. Your Monthly Merchant Value Report is ready to preview.</div></div><div class="row"><a class="btn btn-outline btn-sm" href="value-report.html">View value report</a><a class="btn btn-primary btn-sm" href="subscription.html">Subscribe</a></div></div>' : '';

      var alert = !R ? '<div class="alert bad"><span class="alert-ico">⛔</span><div><b>Forecast paused for ' + esc(o.name) + ':</b> essential data is Incomplete. <a href="readiness.html">Fix data readiness</a></div></div>'
        : R.base.firstBelow ? '<div class="alert warn"><span class="alert-ico">⚠️</span><div><b>Reserve alert:</b> the base forecast drops to <b>' + JSM.rm0(R.base.low.balance) + '</b> on <b>' + JSM.fmtDW(R.base.low.date) + '</b> (week ' + F.weekOf(R.base.low.date) + '), below your ' + JSM.rm0(o.reserve) + ' reserve. Payroll and the year-end bonus land in the same week. <a href="scenarios.html">Try scenarios</a></div></div>'
        : '<div class="alert ok"><span class="alert-ico">✓</span><div>No reserve alerts in the next 30 days (base case). Lowest balance ' + JSM.rm0(R.base.low.balance) + ' on ' + JSM.fmtD(R.base.low.date) + '.</div></div>';

      var kpi = function (label, value, sub, cls) { return '<div class="card stat"><div class="label">' + label + '</div><div class="value' + (cls ? ' ' + cls : '') + '">' + value + '</div><div class="delta muted">' + sub + '</div></div>'; };
      var salesWeeks = (M.week_sales_history || []).concat([{ label: '2–8 Dec 2026', aria: 'Sales 2 to 8 December 2026', days: M.week_sales }]);
      var salesWeekIndex = Number(s.dashboardSalesWeekIndex);
      if (!isFinite(salesWeekIndex) || Math.floor(salesWeekIndex) !== salesWeekIndex || salesWeekIndex < 0 || salesWeekIndex >= salesWeeks.length) salesWeekIndex = salesWeeks.length - 1;
      var selectedSalesWeek = salesWeeks[salesWeekIndex];
      var week = selectedSalesWeek.days.map(function (d) { return { label: d.d, date: d.date, value: Math.round(d.v * k * 100) / 100 }; });

      var todo = [];
      if (issues && c.outlet === 'ss15') todo.push(['bad', issues + ' table bill issue(s) to check', 'reconciliation.html', 'Failed, partial or duplicate payments']);
      if (short.length && c.outlet === 'ss15' && !(s.settleRaised)) todo.push(['warn', 'Short settlement: ' + rm(-short[0].diff), 'reconciliation.html#settlements', short[0].date + ' · ' + short[0].channel]);
      if (!s.bangsarBank) todo.push(['bad', 'Upload Bangsar bank statement (Nov)', 'readiness.html', 'Bangsar forecast is paused until then']);
      if (!(s.closings || []).some(function (d) { return (d.outlet || 'ss15') === c.outlet; })) todo.push(['warn', 'Upload yesterday’s closing report', 'daily-closing.html', 'Z-report for 7 Dec · OCR (simulated)']);
      todo.push(['', 'Review promotion ROI', 'rewards.html', 'DRAGON10 voucher is running']);

      return welcome + trial +
        '<div class="kpi-grid">' +
        kpi('Sales today', rm(t.sales * k), Math.round(t.covers * k) + ' covers · avg ' + rm(t.sales / t.covers)) +
        kpi('Pending settlements', rm(t.pendingSettlement * k), 'Card T+2 · e-wallet/QR T+1, net of MDR') +
        kpi('Outstanding table bills', rm(outstanding), (c.outlet === 'ss15' ? 'Demo table activity · simulated' : '1 sample table'), outstanding > 0 ? 'warn-t' : '') +
        '<div class="card stat"><div class="label">Data readiness</div><div class="value" style="font-size:1.1rem;margin:10px 0 6px">' + JSM.readyBadge(ready) + '</div><div class="delta muted"><a href="readiness.html">See data sources</a> · not a credit score</div></div>' +
        '</div>' +
        '<div class="mt-2">' + alert + '</div>' +
        '<div class="split-2 mt-2"><div class="card"><div class="row between"><div class="row sales-week-controls">' +
        '<button class="btn btn-outline btn-sm sales-week-nav" type="button" data-sales-week-step="-1" aria-label="Previous 7 days"' + (salesWeekIndex === 0 ? ' disabled' : '') + '>&lt;</button>' +
        '<h3 class="sales-week-title">Sales, ' + esc(selectedSalesWeek.label) + '</h3>' +
        '<button class="btn btn-outline btn-sm sales-week-nav" type="button" data-sales-week-step="1" aria-label="Next 7 days"' + (salesWeekIndex === salesWeeks.length - 1 ? ' disabled' : '') + '>&gt;</button>' +
        '</div><span class="small muted">' + esc(o.name) + '</span></div><div class="sales-week-chart" data-sales-week-index="' + salesWeekIndex + '">' +
        JSM.barChart(week, { seriesName: 'Sales', yMax: 11000, aria: selectedSalesWeek.aria }) + '</div></div>' +
        '<div class="card"><h3>To do today</h3><div class="list mt-1">' + todo.map(function (x) {
          return '<a class="list-row" href="' + x[2] + '"><span class="icon ' + x[0] + '" style="width:34px;height:34px">' + (x[0] === 'bad' ? '!' : x[0] === 'warn' ? '•' : '✓') + '</span><div class="grow"><div class="title" style="font-size:.86rem">' + esc(x[1]) + '</div><div class="sub">' + esc(x[3]) + '</div></div><span class="chev">›</span></a>';
        }).join('') + '</div></div></div>' +
        '<div class="card mt-2"><div class="row between"><div><span class="badge">Financial Assistant</span><h3 class="mt-1">Next 30 days at a glance</h3></div><a class="btn btn-outline btn-sm" href="forecast.html">Open forecast</a></div>' +
        (R ? JSM.lineChart([{ name: 'Base', values: R.base.days.map(function (d) { return d.balance; }), color: '#3e6a85' }], { labels: R.base.days.map(function (d) { return JSM.fmtD(d.date); }), dates: R.base.days.map(function (d) { return d.date; }), ref: { value: o.reserve, label: 'Reserve ' + JSM.rm0(o.reserve) }, h: 230, w: 1000, band: { lo: R.pessimistic.days.map(function (d) { return d.balance; }), hi: R.optimistic.days.map(function (d) { return d.balance; }) }, aria: '30-day cash forecast' })
          : '<div class="placeholder">Forecast paused: data Incomplete.</div>') +
        '<p class="hint mt-1">Forecasts do not yet include expected points redemptions.</p></div>' + ILLUS;
    },
    bind: function (c) {
      document.querySelectorAll('[data-sales-week-step]').forEach(function (button) {
        button.addEventListener('click', function () {
          var chart = document.querySelector('[data-sales-week-index]');
          if (!chart) return;
          var current = Number(chart.getAttribute('data-sales-week-index'));
          var next = current + Number(button.getAttribute('data-sales-week-step'));
          c.setSt(function (state) { state.dashboardSalesWeekIndex = next; });
          c.rerender();
        });
      });
    }
  };

  // =========================================================
  // RECONCILIATION
  // =========================================================
  P.reconciliation = {
    title: 'Reconciliation', sub: 'Every table bill matched to every diner payment, and every settlement matched to sales', outlet: true,
    html: function (c) {
      var s = c.st(), handled = s.recon || {};
      var outletName = M.outlets[c.outlet].name;
      var tab = location.hash === '#settlements' ? 'settlements' : 'bills';
      var seg = '<div class="seg inline mb-2"><button class="' + (tab === 'bills' ? 'active' : '') + '" data-tab="bills">Table bills (today)</button><button class="' + (tab === 'settlements' ? 'active' : '') + '" data-tab="settlements">Settlements</button></div>';
      var body;
      if (tab === 'bills') {
        var rows = c.outlet === 'ss15' ? allBills() : M.tableBillsBangsar.slice(), cnt = { matched: 0, issue: 0 };
        var trs = rows.map(function (b) {
          var h = handled[b.bill];
          var st = h || b.status;
          if (st === 'matched' || st === 'refunded' || st === 'resolved') cnt.matched++; else cnt.issue++;
          var act = '';
          if (!h && b.status === 'duplicate' && !b.live) act = '<button class="btn btn-sm btn-outline" data-handle="' + b.bill + '" data-to="resolved">Confirm refund done</button>';
          else if (!h && (b.status === 'partial' || b.status === 'open')) act = '<button class="btn btn-sm btn-outline" data-handle="' + b.bill + '" data-to="reminded">Send reminder</button>';
          return '<tr' + (b.live ? ' style="background:var(--baby-50)"' : '') + '><td><b>' + esc(b.table) + '</b>' + (b.live ? ' <span class="badge sim">Diner app · simulated</span>' : '') + '<div class="small muted">' + esc(b.bill) + '</div></td>' +
            '<td class="num">' + rm(b.total) + '</td><td class="num">' + rm(b.paid) + '</td><td>' + billBadge(st) + '<div class="small muted mt-1">' + esc(b.note) + '</div></td><td>' + act + '</td></tr>';
        }).join('');
        body = '<div class="kpi-grid mb-2"><div class="card stat"><div class="label">Bills today (' + esc(outletName) + ')</div><div class="value">' + rows.length + '</div><div class="delta muted">sample bill records · not a live feed</div></div>' +
          '<div class="card stat"><div class="label">Matched</div><div class="value" style="color:var(--ok)">' + cnt.matched + '</div><div class="delta muted">payments = bill total</div></div>' +
          '<div class="card stat"><div class="label">Need attention</div><div class="value" style="color:var(--bad)">' + cnt.issue + '</div><div class="delta muted">failed, partial or duplicate</div></div>' +
          '<div class="card stat" title="Illustrative only. Actual time saved will be measured during the 30-day merchant pilot."><div class="label">Reconciliation time</div><div class="value">~2 min</div><div class="delta muted">vs ~45 min manual · illustrative estimate, to be measured in pilot</div></div></div>' +
          '<div class="card" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>Table / bill</th><th class="num">Bill total</th><th class="num">Paid</th><th>Status</th><th></th></tr></thead><tbody>' + trs + '</tbody></table></div></div>' +
          '<p class="hint mt-1">Table 8 is linked to the simulated diner app: try a successful, failed or duplicate payment to update this row. Reminders are simulated and no provider is contacted.</p>';
      } else {
        var sr = settlementRows(c.outlet === 'ss15' ? M.settlements : M.settlementsBangsar);
        var raisedByOutlet = s.settleRaisedByOutlet || {};
        body = '<div class="alert info mb-2"><span class="alert-ico">ℹ️</span><div>Expected settlement = gross sales − processing fee (MDR). Card settles T+2, e-wallet/QR T+1. JomSplit only reads the status; money goes from the provider straight to your bank.</div></div>' +
          '<div class="card" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>Sales date</th><th>Channel</th><th class="num">Gross</th><th class="num">MDR</th><th class="num">Expected</th><th class="num">Received</th><th class="num">Difference</th><th>Status</th></tr></thead><tbody>' +
          sr.map(function (r) {
            var raised = r.status === 'short' && (raisedByOutlet[c.outlet] || (c.outlet === 'ss15' && s.settleRaised));
            return '<tr><td>' + r.date + '</td><td>' + r.channel + '</td><td class="num">' + rm(r.gross) + '</td><td class="num">' + rm(-r.mdr) + ' <span class="hint">(' + r.mdrPct + '%)</span></td><td class="num">' + rm(r.expected) + '</td>' +
              '<td class="num">' + (r.received == null ? '–' : rm(r.received)) + '</td><td class="num"' + (r.status === 'short' ? ' style="color:var(--bad);font-weight:600"' : '') + '>' + (r.diff == null ? '–' : rm(r.diff)) + '</td>' +
              '<td>' + (r.status === 'ok' ? '<span class="badge ok">Matched</span>' : r.status === 'pending' ? '<span class="badge grey">' + esc(r.due || 'Pending') + '</span>' :
                raised ? '<span class="badge warn">Raised with provider</span>' : '<span class="badge bad">Short</span> <button class="btn btn-sm btn-outline" data-raise>Raise with provider</button>') + '</td></tr>';
          }).join('') + '</tbody></table></div></div>' +
          '<p class="hint mt-1">MDR rates are illustrative. In a live version, settlement files come from the restaurant’s own payment provider with the restaurant’s permission.</p>';
      }
      return seg + body + ILLUS;
    },
    bind: function (c) {
      $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { history.replaceState(null, '', b.getAttribute('data-tab') === 'settlements' ? '#settlements' : location.pathname); c.rerender(); }); });
      $$('[data-handle]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-handle'), to = b.getAttribute('data-to');
          c.setSt(function (s) { s.recon = s.recon || {}; s.recon[id] = to; });
          JS.toast(to === 'reminded' ? 'Reminder emailed (simulated)' : 'Confirmed');
          c.rerender();
        });
      });
      var r = $('[data-raise]');
      if (r) r.addEventListener('click', function () { c.setSt(function (s) { s.settleRaisedByOutlet = s.settleRaisedByOutlet || {}; s.settleRaisedByOutlet[c.outlet] = true; if (c.outlet === 'ss15') s.settleRaised = true; }); JS.toast('Case raised with the payment provider (simulated)'); c.rerender(); });
    }
  };

  // =========================================================
  // FORECAST
  // =========================================================
  P.forecast = {
    title: 'Cash-flow forecast', sub: 'Financial Assistant · static sample snapshot as of 8 Dec 2026 · no live feeds', outlet: true,
    html: function (c) {
      var o = forecastOutlet(c), ready = JSM.readiness(c.outlet);
      var hz = store.get('mhorizon', 30);
      var seg = '<div class="row between mb-2"><div class="seg inline">' + [7, 30, 90].map(function (n) { return '<button class="' + (hz === n ? 'active' : '') + '" data-hz="' + n + '">' + n + ' days</button>'; }).join('') + '</div>' +
        '<div class="row"><span class="small muted">Data:</span>' + JSM.readyBadge(ready) + '</div></div>';
      var R = F.ranges(o, { days: hz });
      var labels = R.base.days.map(function (d) { return JSM.fmtD(d.date); });
      var marks = [];
      if (R.base.firstBelow) marks.push({ i: R.base.low.i, v: R.base.low.balance, label: 'Base shortfall ' + JSM.rm0(o.reserve - R.base.low.balance), color: '#c0392b' });
      if (R.pessimistic.firstBelow) marks.push({ i: R.pessimistic.low.i, v: R.pessimistic.low.balance, label: 'Pess. shortfall ' + JSM.rm0(o.reserve - R.pessimistic.low.balance), color: '#c0392b' });
      if (R.pessimistic.firstNegative) marks.push({ i: R.pessimistic.firstNegative.i, v: R.pessimistic.firstNegative.balance, label: 'Pessimistic < RM0', color: '#c0392b' });
      var chart = JSM.lineChart([
        { name: 'Pessimistic', values: R.pessimistic.days.map(function (d) { return d.balance; }), color: '#c0392b', dash: '4 4', width: 1.6 },
        { name: 'Optimistic', values: R.optimistic.days.map(function (d) { return d.balance; }), color: '#1e8a4c', dash: '4 4', width: 1.6 },
        { name: 'Base', values: R.base.days.map(function (d) { return d.balance; }), color: '#3e6a85', width: 3 }
      ], { labels: labels, dates: R.base.days.map(function (d) { return d.date; }), ref: { value: o.reserve, label: 'Reserve ' + JSM.rm0(o.reserve) }, band: { lo: R.pessimistic.days.map(function (d) { return d.balance; }), hi: R.optimistic.days.map(function (d) { return d.balance; }) }, marks: marks, h: 320, w: 1000, aria: 'Cash-flow forecast' });
      var legend = '<div class="legend"><span><i style="background:#3e6a85"></i>Base</span><span><i style="background:#1e8a4c"></i>Optimistic sensitivity (+8% sales, −3% costs)</span><span><i style="background:#c0392b"></i>Pessimistic sensitivity (−12% sales, +5% costs)</span><span><i style="background:#93600f"></i>Reserve</span></div>';

      var alerts = [];
      if (R.base.firstBelow) alerts.push('<div class="alert warn"><span class="alert-ico">⚠️</span><div><b>Base case:</b> balance falls below your ' + JSM.rm0(o.reserve) + ' reserve on <b>' + JSM.fmtDW(R.base.firstBelow.date) + '</b> (week ' + F.weekOf(R.base.firstBelow.date) + '), with a maximum shortfall of <b>' + JSM.rm0(o.reserve - R.base.low.balance) + '</b> at its lowest balance of <b>' + JSM.rm0(R.base.low.balance) + '</b>. Cause: ' + esc(R.base.low.events.map(function (e) { return e.label; }).join(' + ') || 'several payments together') + '.</div></div>');
      if (R.pessimistic.firstBelow && !R.pessimistic.firstNegative) alerts.push('<div class="alert warn"><span class="alert-ico">⚠️</span><div><b>Pessimistic case:</b> ' + (!R.base.firstBelow ? 'the base case stays above your reserve, but ' : '') + 'the projected balance falls below the ' + JSM.rm0(o.reserve) + ' reserve on ' + JSM.fmtDW(R.pessimistic.firstBelow.date) + ', with a maximum shortfall of <b>' + JSM.rm0(o.reserve - R.pessimistic.low.balance) + '</b> at a low of ' + JSM.rm0(R.pessimistic.low.balance) + ' on ' + JSM.fmtDW(R.pessimistic.low.date) + '.</div></div>');
      if (R.pessimistic.firstNegative) alerts.push('<div class="alert bad"><span class="alert-ico">⛔</span><div><b>Pessimistic case:</b> balance goes <b>below RM0</b> on ' + JSM.fmtDW(R.pessimistic.firstNegative.date) + ', with a maximum reserve shortfall of <b>' + JSM.rm0(Math.max(0, o.reserve - R.pessimistic.low.balance)) + '</b>. Consider the scenarios before then.</div></div>');
      if (!alerts.length) alerts.push('<div class="alert ok"><span class="alert-ico">✓</span><div>No reserve alerts in the next ' + hz + ' days for the base case.</div></div>');

      var big = [];
      R.base.days.forEach(function (d) { d.events.forEach(function (e) { if (e.amount >= 2500) big.push({ date: d.date, label: e.label, amount: e.amount, bal: d.balance }); }); });
      var upcoming = '<div class="card"><h3>Large payments coming up</h3><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Payment</th><th class="num">Amount</th><th class="num">Balance after (base)</th></tr></thead><tbody>' +
        (big.slice(0, 10).map(function (b) { return '<tr><td style="white-space:nowrap">' + JSM.fmtDW(b.date) + '</td><td>' + esc(b.label) + '</td><td class="num">' + rm(-b.amount) + '</td><td class="num"' + (b.bal < o.reserve ? ' style="color:var(--bad);font-weight:600"' : '') + '>' + JSM.rm0(b.bal) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">None in this period.</td></tr>') +
        '</tbody></table></div></div>';

      var H = M.forecast.history, w = F.wape(H.actual, H.forecast, H.dates, H.dates);
      var wapeText = typeof w === 'number' ? w.toFixed(2) + '%' : w;
      var acc = '<div class="card"><h3>Forecast vs actual</h3><p class="small muted">Illustrative weekly sales, SS15. Error measure: WAPE = Σ|actual − forecast| ÷ Σ|actual|.</p>' +
        JSM.barChart(H.labels.map(function (l, i) { return { label: l, value: H.actual[i] }; }), { compare: H.forecast, dates: H.dates, compareNames: ['Actual', 'Forecast'], h: 220, w: 440, aria: 'Forecast vs actual' }) +
        '<div class="legend"><span><i style="background:#3e6a85"></i>Actual</span><span><i style="background:#89cff0"></i>Forecast</span></div>' +
        '<div class="row between mt-2"><span>Illustrative weekly sales WAPE, last 4 weeks</span><b style="font-size:1.3rem">' + wapeText + '</b></div><p class="hint" style="margin:0">This sample result is not the cash-flow pilot metric. Pilot target: 30-day net cash flow WAPE ≤20%, pending validation.</p></div>';
      var pending = R.base.afterHorizonTotal;
      var cashAfterSupplierLiabilities = R.base.end.balance - pending;
      var horizonNote = '<div class="card soft mt-2"><h3>Forecast summary</h3>' +
        '<div class="row between"><span>Cash balance on the last forecast day</span><b>' + rm(R.base.end.balance) + '</b></div>' +
        '<div class="row between mt-1"><span>Supplier liabilities due after forecast horizon</span><b>' + rm(pending) + '</b></div>' +
        '<div class="row between mt-1"><span>Cash after setting aside those liabilities</span><b>' + rm(cashAfterSupplierLiabilities) + '</b></div>' +
        '<p class="hint mt-1" style="margin-bottom:0">Supplier liabilities due after the horizon are shown separately and are not included in the daily cash-flow line or its reserve alerts.</p></div>';

      var how = '<details class="card mt-2"><summary><b>How this forecast is calculated</b></summary><ul class="small mt-1" style="line-height:1.8">' +
        '<li>Starting balance: sample bank balance of ' + JSM.rm0(o.opening) + ' as of 8 Dec 2026; source feeds in this prototype are simulated and do not refresh.</li>' +
        '<li>Inflows: cash sales the same day; card sales 2 days later less ' + (M.forecast.mdr.card * 100) + '% MDR; e-wallet/QR sales the next day less ' + (M.forecast.mdr.ewallet * 100) + '% MDR.</li>' +
        '<li>Daily sales: fixed sample weekday pattern, with season factors (Christmas ×1.15, January dip ×0.9, Chinese New Year ×1.25); not a live POS projection.</li>' +
        '<li>Outflows: supplier payments every Monday (' + (M.forecast.supplierPct * 100) + '% of last week’s sales), daily variable costs (' + (M.forecast.variablePct * 100) + '%), rent, loan, utilities, payroll, year-end bonus and SST remittance on their due dates.</li>' +
        '<li>Optimistic and pessimistic lines are fixed sensitivity cases, not probabilities or statistical confidence bounds. They do not measure all possible uncertainty.</li></ul></details>';

      var main = seg + alerts.join('<div class="mt-1"></div>') + '<div class="card mt-2">' + chart + legend + '</div>' + horizonNote +
        '<p class="hint mt-1">Forecasts do not yet include expected points redemptions.</p>' +
        '<div class="split-2 mt-2">' + upcoming + acc + '</div>' + how;

      if (ready === 'Incomplete') {
        return '<div class="blocked"><div class="blocked-msg"><div style="max-width:440px"><div class="icon bad" style="margin:0 auto 12px;width:52px;height:52px;font-size:1.4rem">⛔</div>' +
          '<h2>Forecast paused for ' + esc(o.name) + '</h2><p class="muted">Essential data is <b>Incomplete</b>: the bank statement for November is missing, so the starting balance can’t be trusted. We don’t show a forecast we can’t stand behind.</p>' +
          '<a class="btn btn-primary" href="readiness.html">Fix data readiness</a> <button class="btn btn-ghost" data-outlet-switch="ss15">View SS15 instead</button></div></div>' +
          '<div class="blocked-inner">' + main + '</div></div>';
      }
      return (ready === 'Estimated' ? '<div class="alert warn mb-2"><span class="alert-ico">≈</span><div><b>Estimated inputs:</b> supplier payments use an assumed ' + (M.forecast.supplierPct * 100) + '% of prior-week sales, not uploaded invoices. The chart shows fixed sensitivity cases, not a probability range; actual uncertainty may be wider than shown.</div></div>' : '') + main + ILLUS;
    },
    bind: function (c) {
      $$('[data-hz]').forEach(function (b) { b.addEventListener('click', function () { store.set('mhorizon', +b.getAttribute('data-hz')); c.rerender(); }); });
      var sw = $('[data-outlet-switch]');
      if (sw) sw.addEventListener('click', function () { store.set('moutlet', 'ss15'); location.reload(); });
    }
  };

  // =========================================================
  // SCENARIOS (+ simulated AI explanation)
  // =========================================================
  var PRESETS = [
    ['Delay suppliers 14 days', { supplierDelay: 14 }],
    ['Run year-end promotion', { promo: true }],
    ['Hire 2 staff for CNY', { extraStaff: 2 }],
    ['Sales drop 10%', { salesPct: -10 }],
    ['Food costs up 5%', { costPct: 5 }]
  ];
  function scenOpts() { return Object.assign({ salesPct: 0, costPct: 0, extraStaff: 0, supplierDelay: 0, promo: false }, store.get('mscen', {})); }

  function explain(o, base, sc, opts) {
    var ben = [], risk = [], cond = [];
    var dLow = sc.low.balance - base.low.balance, dEnd = sc.end.balance - base.end.balance;
    if (opts.supplierDelay) {
      ben.push('Paying suppliers ' + opts.supplierDelay + ' days later keeps about ' + JSM.rm0(Math.max(0, dLow)) + ' more cash in the bank at the lowest point.');
      risk.push('Suppliers may refuse, charge more or lower your priority for fresh seafood during the festive rush.');
      risk.push('The higher day-90 balance is timing only: the delayed bills are still owed, it is not extra profit.');
      cond.push('Agree the new terms in writing before ' + JSM.fmtD(base.firstBelow ? base.firstBelow.date : M.today) + '. Don’t delay without agreement.');
    }
    if (sc.afterHorizonTotal > 0) {
      risk.push('Day-90 cash excludes ' + JSM.rm0(sc.afterHorizonTotal) + ' in supplier payments scheduled after the horizon. Cash after setting these bills aside is ' + JSM.rm0(sc.end.balance - sc.afterHorizonTotal) + '.');
    }
    if (opts.promo) {
      ben.push('The promotion is expected to lift sales about ' + Math.round(M.forecast.promo.lift * 100) + '% from 15 Dec to 15 Jan.');
      risk.push('Voucher costs and set-up (' + JSM.rm0(M.forecast.promo.setup) + ') come before the extra sales, so the lowest balance ' + (dLow < 0 ? 'gets worse by ' + JSM.rm0(-dLow) : 'barely changes') + '.');
      cond.push('Only worth it if more than about 35% of redemptions are genuinely new visits. Check this in Rewards after 2 weeks.');
    }
    if (opts.extraStaff) {
      ben.push(opts.extraStaff + ' more staff could shorten waiting times on peak festive days.');
      risk.push('Adds ' + JSM.rm0(opts.extraStaff * M.forecast.staffCost) + ' to every payroll; the 24 Dec payroll is already the tightest day.');
      cond.push('Consider part-time staff for the Chinese New Year weeks only, starting after the January payroll.');
    }
    if (opts.salesPct < 0) { risk.push('A ' + (-opts.salesPct) + '% sales drop changes the 90-day closing balance by ' + JSM.rm0(dEnd) + ' versus base.'); cond.push('Review assumptions against actuals. The pilot target is 30-day net cash flow WAPE ≤20%, pending validation.'); }
    if (opts.salesPct > 0) { ben.push('Higher sales of ' + opts.salesPct + '% change the 90-day closing balance by ' + JSM.rm0(dEnd) + ' versus base.'); cond.push('Make sure kitchen capacity and staffing can handle the extra covers.'); }
    if (opts.costPct > 0) { risk.push('Costs ' + opts.costPct + '% higher change the lowest balance by ' + JSM.rm0(dLow) + ' versus base.'); cond.push('Review menu prices for the dishes with the highest food cost.'); }
    if (opts.costPct < 0) { ben.push('Saving ' + (-opts.costPct) + '% on costs changes the 90-day closing balance by ' + JSM.rm0(dEnd) + ' versus base.'); cond.push('Keep quality the same; check feedback for complaints after changing suppliers.'); }
    if (!ben.length && !risk.length) { ben.push('This is the base case: no changes.'); cond.push('Move a slider or pick a preset to compare a decision.'); }
    var verdict = sc.daysBelow === 0 ? 'With these changes the balance stays above your reserve for the whole period.' :
      sc.firstNegative ? 'With these changes the balance goes below RM0 on ' + JSM.fmtDW(sc.firstNegative.date) + '. Not recommended without extra funding.' :
      'With these changes the balance is still below the reserve for ' + sc.daysBelow + ' day(s), lowest ' + JSM.rm0(sc.low.balance) + ' on ' + JSM.fmtD(sc.low.date) + '.';
    return '<div class="ai-box"><div class="row between"><b>' + JSM.IC.spark.replace('width="18"', 'width="16"') + ' Financial Assistant explains</b><span class="badge sim">AI output simulated</span></div>' +
      '<p class="mt-1" style="margin-bottom:0">' + esc(verdict) + '</p>' +
      '<h4>Benefits</h4><ul>' + (ben.length ? ben : ['None expected for cash flow.']).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>Risks</h4><ul>' + (risk.length ? risk : ['No major cash-flow risk from this change.']).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>Conditions to check</h4><ul>' + cond.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint mt-2" style="margin-bottom:0">Decision support only, not financial advice. The numbers come from the rule-based forecast above; the wording is generated (simulated here). You decide.</p></div>';
  }

  function scenarioChartHtml(base, sc, o) {
    var marks = [];
    var sameLow = base.low.i === sc.low.i && Math.abs(base.low.balance - sc.low.balance) < 0.5;
    if (base.low.balance < o.reserve) marks.push({ i: base.low.i, v: base.low.balance, label: (sameLow ? 'Base / scenario' : 'Base') + ' shortfall ' + JSM.rm0(o.reserve - base.low.balance), color: '#c0392b' });
    if (sc.low.balance < o.reserve && !sameLow) marks.push({ i: sc.low.i, v: sc.low.balance, label: 'Scenario shortfall ' + JSM.rm0(o.reserve - sc.low.balance), color: '#c0392b' });
    if (sc.firstNegative) marks.push({ i: sc.firstNegative.i, v: sc.firstNegative.balance, label: 'Scenario < RM0', color: '#c0392b' });
    return JSM.lineChart([
      { name: 'Base', values: base.days.map(function (d) { return d.balance; }), color: '#8aa0ad', width: 2, dash: '5 4' },
      { name: 'Scenario', values: sc.days.map(function (d) { return d.balance; }), color: '#3e6a85', width: 3 }
    ], { labels: sc.days.map(function (d) { return JSM.fmtD(d.date); }), dates: sc.days.map(function (d) { return d.date; }), ref: { value: o.reserve, label: 'Reserve ' + JSM.rm0(o.reserve) }, marks: marks, h: 260, aria: 'Scenario vs base' }) +
      '<div class="legend"><span><i style="background:#8aa0ad"></i>Base</span><span><i style="background:#3e6a85"></i>Scenario</span><span><i style="background:#93600f"></i>Reserve</span><span><i style="background:#c0392b"></i>Reserve breach / shortfall</span></div>';
  }

  function scenarioTableHtml(base, sc, o) {
    function cmp(label, a, b, fmt, goodUp) {
      var d = b - a, cls = Math.abs(d) < 0.5 ? 'muted' : (d > 0) === goodUp ? 'ok-t' : 'bad-t';
      return '<tr><td>' + label + '</td><td class="num">' + fmt(a) + '</td><td class="num"><b>' + fmt(b) + '</b></td><td class="num ' + cls + '">' + (Math.abs(d) < 0.5 ? '–' : (d > 0 ? '+' : '−') + fmt(Math.abs(d))) + '</td></tr>';
    }
    return '<div class="table-wrap"><table class="table"><thead><tr><th>90 days</th><th class="num">Base</th><th class="num">Scenario</th><th class="num">Change</th></tr></thead><tbody>' +
      cmp('Lowest balance', base.low.balance, sc.low.balance, JSM.rm0, true) +
      '<tr><td>Lowest on</td><td class="num">' + JSM.fmtD(base.low.date) + '</td><td class="num"><b>' + JSM.fmtD(sc.low.date) + '</b></td><td></td></tr>' +
      cmp('Maximum reserve shortfall', Math.max(0, o.reserve - base.low.balance), Math.max(0, o.reserve - sc.low.balance), JSM.rm0, false) +
      cmp('Days below reserve', base.daysBelow, sc.daysBelow, function (v) { return String(Math.round(v)); }, false) +
      cmp('Cash balance on day 90', base.end.balance, sc.end.balance, JSM.rm0, true) +
      cmp('Supplier liabilities due after forecast horizon', base.afterHorizonTotal, sc.afterHorizonTotal, JSM.rm0, false) +
      cmp('Cash after setting aside those payments', base.end.balance - base.afterHorizonTotal, sc.end.balance - sc.afterHorizonTotal, JSM.rm0, true) +
      '</tbody></table></div>';
  }

  P.scenarios = {
    title: 'Scenarios', sub: 'Financial Assistant · test a decision before you make it (90 days)', outlet: true,
    html: function (c) {
      var o = forecastOutlet(c);
      if (JSM.readiness(c.outlet) === 'Incomplete') return '<div class="alert bad"><span class="alert-ico">⛔</span><div><b>Scenarios paused for ' + esc(o.name) + ':</b> essential data is Incomplete. <a href="readiness.html">Fix data readiness</a> or switch to SS15.</div></div>';
      var opts = scenOpts();
      var base = F.run(o, { days: 90 }), sc = F.run(o, Object.assign({ days: 90 }, opts));
      var slider = function (k, label, min, max, step, fmt) {
        return '<div class="slider-row"><span>' + label + '</span><b data-out="' + k + '">' + fmt(opts[k]) + '</b><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + opts[k] + '" data-sl="' + k + '"></div>';
      };
      var pct = function (v) { return (v > 0 ? '+' : '') + v + '%'; };
      return '<div class="row mb-2"><span class="small muted">Presets:</span>' + PRESETS.map(function (p, i) { return '<button class="chip" data-preset="' + i + '">' + p[0] + '</button>'; }).join('') + '<button class="btn btn-ghost btn-sm" data-reset>Reset</button></div>' +
        '<div class="split-2"><div>' +
        '<div class="card"><div class="row between"><h3>Base vs scenario</h3><span class="small muted">' + esc(o.name) + '</span></div>' +
        '<div data-scenario-chart>' + scenarioChartHtml(base, sc, o) + '</div></div>' +
        '<div class="card mt-2" style="padding:0" data-scenario-metrics>' + scenarioTableHtml(base, sc, o) + '</div>' +
        '<div id="ai-out" class="mt-2">' + (store.get('mscenExplained', false) ? explain(o, base, sc, opts) : '') + '</div></div>' +
        '<div class="card"><h3>Change the assumptions</h3>' +
        slider('salesPct', 'Sales volume', -20, 20, 1, pct) +
        slider('costPct', 'Food & running costs', -10, 10, 1, pct) +
        slider('extraStaff', 'Extra full-time staff', 0, 4, 1, function (v) { return v + ' (' + JSM.rm0(v * M.forecast.staffCost) + '/mo)'; }) +
        '<label class="field"><span>Supplier payment delay</span><select data-delay>' + [0, 7, 14].map(function (d) { return '<option value="' + d + '"' + (+opts.supplierDelay === d ? ' selected' : '') + '>' + (d ? d + ' days later (needs supplier agreement)' : 'Pay on time') + '</option>'; }).join('') + '</select></label>' +
        '<label class="check"><input type="checkbox" data-promo' + (opts.promo ? ' checked' : '') + '> <span>Run the year-end voucher promotion (15 Dec – 15 Jan)</span></label>' +
        '<button class="btn btn-primary btn-block mt-1" data-explain>' + JSM.IC.spark + ' Explain this scenario</button>' +
        '<p class="hint mt-1">Rule-based recalculation. The explanation is a simulated AI output.</p></div></div>' + ILLUS;
    },
    bind: function (c) {
      function save(patch) { store.set('mscen', Object.assign(scenOpts(), patch)); store.set('mscenExplained', false); c.rerender(); }
      var previewPending = false;
      function preview() {
        if (previewPending) return;
        previewPending = true;
        window.requestAnimationFrame(function () {
          previewPending = false;
          var current = scenOpts();
          $$('[data-sl]').forEach(function (slider) { current[slider.getAttribute('data-sl')] = +slider.value; });
          var delay = $('[data-delay]'), promo = $('[data-promo]');
          if (delay) current.supplierDelay = +delay.value;
          if (promo) current.promo = promo.checked;
          var o = forecastOutlet(c);
          var base = F.run(o, { days: 90 }), sc = F.run(o, Object.assign({ days: 90 }, current));
          var chart = $('[data-scenario-chart]'), metrics = $('[data-scenario-metrics]');
          if (chart) { chart.innerHTML = scenarioChartHtml(base, sc, o); JSM.bindCharts(chart); }
          if (metrics) metrics.innerHTML = scenarioTableHtml(base, sc, o);
          var explanation = $('#ai-out'); if (explanation) explanation.innerHTML = '';
        });
      }
      $$('[data-sl]').forEach(function (s) {
        s.addEventListener('input', function () {
          var key = s.getAttribute('data-sl'), output = $('[data-out="' + key + '"]'), value = +s.value;
          if (output) output.textContent = key === 'extraStaff' ? value + ' (' + JSM.rm0(value * M.forecast.staffCost) + '/mo)' : (value > 0 ? '+' : '') + value + '%';
          preview();
        });
        s.addEventListener('change', function () { var p = {}; p[s.getAttribute('data-sl')] = +s.value; save(p); });
      });
      var d = $('[data-delay]'); if (d) d.addEventListener('change', function () { save({ supplierDelay: +d.value }); });
      var pr = $('[data-promo]'); if (pr) pr.addEventListener('change', function () { save({ promo: pr.checked }); });
      $$('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { store.set('mscen', Object.assign({ salesPct: 0, costPct: 0, extraStaff: 0, supplierDelay: 0, promo: false }, PRESETS[+b.getAttribute('data-preset')][1])); store.set('mscenExplained', false); c.rerender(); }); });
      var r = $('[data-reset]'); if (r) r.addEventListener('click', function () { store.remove('mscen'); store.set('mscenExplained', false); c.rerender(); });
      var e = $('[data-explain]');
      if (e) e.addEventListener('click', function () {
        $('#ai-out').innerHTML = '<div class="ai-box row"><span class="spinner" style="width:22px;height:22px;border-width:3px"></span><span class="muted">Financial Assistant is reading the forecast… (simulated)</span></div>';
        setTimeout(function () { store.set('mscenExplained', true); c.rerender(); }, 1200);
      });
    }
  };

  // =========================================================
  // BUDGET
  // =========================================================
  P.budget = {
    title: 'Budget vs actual', sub: 'Compare outlet costs with plan · Bangsar cost figures are modelled where actuals are unavailable', outlet: true,
    html: function (c) {
      var s = c.st(), edits = s.budget || {};
      var month = store.get('mbmonth', 'november');
      var isBangsar = c.outlet === 'bangsar';
      var outlet = M.outlets[c.outlet];
      var outletSales = M.outletStats.filter(function (stat) { return stat.id === c.outlet; })[0];
      var rows = M.budget.november.map(function (r) {
        var fixedCost = r.cat === 'Staff & payroll' || r.cat === 'Rent' || r.cat === 'Loan instalment';
        var scale = isBangsar ? (fixedCost ? outlet.fixedScale : outlet.salesScale) : 1;
        var editKey = c.outlet + ':' + r.cat;
        var savedBudget = edits[editKey];
        if (savedBudget == null && !isBangsar) savedBudget = edits[r.cat];
        var budget = savedBudget != null ? savedBudget : Math.round(r.budget * scale);
        var actual = Math.round(r.actual * scale);
        if (month === 'december') {
          if (r.due) {            // fixed-date payments: budget only once the due date has passed
            budget = r.due <= 7 ? budget : 0; actual = r.due <= 7 ? Math.round(r.actual * scale) : 0;
          } else {                // day-to-day costs: pro-rate 7 of 31 days
            budget = Math.round(budget * 7 / 31);
            actual = Math.round(r.actual * 7 / 30 * ({ 'Utilities': 1.12, 'Marketing & vouchers': 1.3, 'Food & beverage': 1.03 }[r.cat] || 1));
          }
        }
        return { cat: r.cat, budget: budget, actual: actual, due: r.due };
      });
      var tb = 0, ta = 0;
      rows.forEach(function (r) { tb += r.budget; ta += r.actual; });
      var isDecember = month === 'december';
      var estimateCosts = isDecember || isBangsar;
      var monthLabel = isBangsar ? 'November 2026 (cost estimate)' : 'November 2026 (closed)';
      var seg = '<div class="row between mb-2 budget-period"><div class="seg inline"><button class="' + (month === 'november' ? 'active' : '') + '" data-m="november">' + monthLabel + '</button><button class="' + (isDecember ? 'active' : '') + '" data-m="december">December estimate (1–7 Dec)</button></div>' +
        '<span class="small muted">' + esc(outlet.name) + ' · costs</span></div>';
      var table = '<div class="card" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>Category</th><th class="num">Budget' + (isDecember ? ' (pro-rated)' : '') + '</th><th class="num">' + (estimateCosts ? 'Estimated spend' : 'Actual') + '</th><th class="num">' + (estimateCosts ? 'Estimate variance' : 'Variance') + '</th><th class="num">%</th><th>Status</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var v = r.actual - r.budget, p = r.budget ? v / r.budget * 100 : 0;
          if (isDecember && r.due && r.due > 7) return '<tr><td>' + esc(r.cat) + '</td><td class="num muted" colspan="4">Due ' + r.due + ' Dec, outside this estimate</td><td><span class="badge grey">Upcoming</span></td></tr>';
          var st = p > 5 ? '<span class="badge bad">Over</span>' : p > 0.5 ? '<span class="badge warn">Slightly over</span>' : p < -0.5 ? '<span class="badge ok">Under</span>' : '<span class="badge grey">On budget</span>';
          return '<tr><td>' + esc(r.cat) + '</td><td class="num">' + (month === 'november' ? '<input type="number" data-bud="' + esc(r.cat) + '" value="' + r.budget + '" style="width:110px;padding:6px 8px;text-align:right">' : rm(r.budget, { dp: 0 })) + '</td>' +
            '<td class="num">' + rm(r.actual, { dp: 0 }) + '</td><td class="num"' + (v > 0 ? ' style="color:var(--bad)"' : '') + '>' + (v > 0 ? '+' : '') + rm(v, { dp: 0 }) + '</td><td class="num">' + (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toFixed(1) + '%</td><td>' + st + '</td></tr>';
        }).join('') +
        '<tr class="total"><td>' + (estimateCosts ? 'Total estimated costs' : 'Total costs') + '</td><td class="num">' + rm(tb, { dp: 0 }) + '</td><td class="num">' + rm(ta, { dp: 0 }) + '</td><td class="num">' + (ta - tb > 0 ? '+' : '') + rm(ta - tb, { dp: 0 }) + '</td><td class="num">' + ((ta - tb) / tb * 100).toFixed(1) + '%</td><td></td></tr>' +
        '</tbody></table></div></div>';
      var revBase = M.budget.revenue.november;
      var revBudget = isBangsar ? Math.round(revBase.budget * outlet.salesScale) : revBase.budget;
      var revActual = isBangsar ? outletSales.sales : revBase.actual;
      var decRevenueBudget = Math.round(revBudget * 7 / 31);
      var decRevenueEstimate = Math.round(decRevenueBudget * 1.04);
      var side = '<div class="card"><h3>Revenue</h3>' + (!isDecember ? '<div class="row between"><span class="muted">' + (isBangsar ? 'Scaled target' : 'Budget') + '</span><b>' + rm(revBudget, { dp: 0 }) + '</b></div><div class="row between"><span class="muted">' + (isBangsar ? 'Sample sales' : 'Actual') + '</span><b>' + rm(revActual, { dp: 0 }) + '</b></div><div class="row between"><span class="muted">Variance</span><b style="color:var(--bad)">' + rm(revActual - revBudget, { dp: 0 }) + ' (' + ((revActual - revBudget) / revBudget * 100).toFixed(1) + '%)</b></div>' :
        '<div class="row between"><span class="muted">Pro-rated budget</span><b>' + rm(decRevenueBudget, { dp: 0 }) + '</b></div><div class="row between"><span class="muted">Illustrative estimate</span><b>' + rm(decRevenueEstimate, { dp: 0 }) + '</b></div><div class="row between"><span class="muted">Assumed variance</span><b>+4.0%</b></div><p class="small muted mt-1">Modelled as pro-rated budget × 1.04; no December revenue actuals are loaded.</p>') + '</div>' +
        '<div class="ai-box mt-2"><div class="row between"><b>' + JSM.IC.spark.replace('width="18"', 'width="16"') + (isDecember ? ' Estimated signals' : ' What stands out') + '</b><span class="badge sim">simulated</span></div><ul class="mt-1">' +
        (!isDecember && !isBangsar ? '<li><b>Food & beverage</b> is 4.5% over budget while sales were under. Prawn and fish prices rose; check the 3 dishes with the highest food cost.</li><li><b>Marketing & vouchers</b> overspent, but the DRAGON10 voucher shows a positive ROI in Rewards.</li><li><b>Utilities</b> above plan: longer opening hours in the festive season.</li>' :
        !isDecember ? '<li>Bangsar expenses are modelled from SS15 figures using outlet scaling assumptions; they are not posted cost actuals.</li><li>Bangsar sample sales are ' + rm(revActual, { dp: 0 }) + ', but no expense actuals are loaded, so cost variance is not verified.</li><li>Upload Bangsar invoices and payroll records before making spending decisions.</li>' :
        '<li><b>Food & beverage and utilities</b> are estimated above their pro-rated budgets using November run rates and seasonal factors.</li><li><b>Marketing & vouchers</b> estimate includes a 30% seasonal uplift; it is not a posted December spend.</li><li><b>Revenue</b> is a 4% planning uplift, not observed sales.</li>') + '</ul>' +
        '<p class="hint" style="margin:6px 0 0">Decision support only, not financial advice.</p></div>';
      var crow = rows.filter(function (r) { return r.budget || r.actual; });
      var chartLabel = estimateCosts ? 'estimate' : 'actual';
      var chart = '<div class="card mt-2"><h3>Budget vs ' + chartLabel + ' by category</h3>' + JSM.barChart(crow.map(function (r) { return { label: r.cat.split(' ')[0], detail: r.cat, value: r.actual, color: r.actual > r.budget * 1.005 ? '#c0392b' : '#3e6a85' }; }), { compare: crow.map(function (r) { return r.budget; }), compareNames: [estimateCosts ? 'Estimate' : 'Actual', 'Budget'], period: isDecember ? '1–7 Dec 2026 estimate' : (isBangsar ? 'November 2026 cost estimate' : 'November 2026'), h: 220, aria: 'Budget vs ' + chartLabel }) +
        '<div class="legend"><span><i style="background:#3e6a85"></i>' + (estimateCosts ? 'Estimate' : 'Actual') + ' (red = over)</span><span><i style="background:#89cff0"></i>Budget</span></div></div>';
      var note = isDecember
        ? '<p class="hint mt-1">No December cost actuals are supplied. Daily-cost estimates = November baseline ÷ 30 × 7, with food +3%, utilities +12% and marketing +30% factors. Fixed costs use the November amount when due by 7 Dec; December budgets are prorated by 7/31.' + (isBangsar ? ' Bangsar uses modelled November costs, scaled from SS15 using 0.76× sales and 0.74× fixed-cost assumptions.' : '') + '</p>'
        : isBangsar
          ? '<p class="hint mt-1">Bangsar expense actuals are not supplied. These illustrative estimates scale SS15 variable-cost categories by 0.76× sales and staff, rent and loan categories by 0.74× fixed costs; the budget is scaled using the same assumptions. Bangsar sample sales are shown separately. Upload actual expenses to validate.</p>'
          : '<p class="hint mt-1">Tip: edit a budget figure and the variance updates. Saved in this browser only.</p>';
      return seg + table + note +
        '<div class="split-2">' + chart + '<div class="mt-2">' + side + '</div></div>' + ILLUS;
    },
    bind: function (c) {
      $$('[data-m]').forEach(function (b) { b.addEventListener('click', function () { store.set('mbmonth', b.getAttribute('data-m')); c.rerender(); }); });
      $$('[data-bud]').forEach(function (i) {
        i.addEventListener('change', function () { var v = Math.max(0, +i.value || 0), key = c.outlet + ':' + i.getAttribute('data-bud'); c.setSt(function (s) { s.budget = s.budget || {}; s.budget[key] = v; }); c.rerender(); });
      });
    }
  };

  window.MP1 = { allBills: allBills, settlementRows: settlementRows, tableEightRow: tableEightRow };
})();
