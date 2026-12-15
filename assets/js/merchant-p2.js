/* =========================================================
   JomSplit prototype — merchant pages, part 2 (P2)
   Setup wizard, Daily closing OCR, Outlets, Data readiness,
   Monthly Merchant Value Report, Rewards, Subscription.
   ========================================================= */
(function () {
  'use strict';
  var P = window.MPAGES = window.MPAGES || {};
  var store = JS.store, esc = JS.esc, rm = JS.rm;
  var M = window.JS_MDATA;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var ILLUS = '<p class="hint mt-2">Illustrative figures, subject to pilot validation. All figures are fictional.</p>';
  function spin(msg) { return '<div class="row" style="padding:10px 0"><span class="spinner" style="width:24px;height:24px;border-width:3px"></span><span class="muted">' + msg + '</span></div>'; }

  // =========================================================
  // SETUP WIZARD
  // =========================================================
  var STEPS = ['Business', 'Sales data', 'Payment status', 'Bank balance', 'Reserve & alerts'];
  P.setup = {
    title: 'Setup', sub: 'Connect your data once; the Financial Assistant does the rest. Takes about 10 minutes.',
    html: function (c) {
      var s = c.st().setup || { step: 0 };
      var m = c.m, step = s.step || 0;
      if (m.setupDone && !s.redo) {
        return '<div class="card"><div class="row"><div class="icon ok">✓</div><div class="grow"><h3 style="margin:0">Sample setup loaded</h3><div class="small muted">Demo records only; no live POS, payment-status or bank connection is active.</div></div>' +
          '<button class="btn btn-outline btn-sm" data-redo>Run setup again</button></div></div>' +
          '<div class="grid grid-3 mt-2">' + [['Sales data', 'Sample import · no POS link', 'ok'], ['Payment status', 'Simulated · no live feed', 'warn'], ['Bank balance', 'SS15 sample · Bangsar ' + (c.st().bangsarBank ? 'uploaded' : 'missing'), c.st().bangsarBank ? 'ok' : 'warn']].map(function (x) {
            return '<div class="card"><span class="badge ' + x[2] + '">' + x[1] + '</span><h3 class="mt-1">' + x[0] + '</h3></div>';
          }).join('') + '</div>' + '<p class="mt-2"><a class="btn btn-primary" href="dashboard.html">Go to dashboard</a></p>';
      }
      var bar = '<div class="steps">' + STEPS.map(function (t, i) { return '<span class="' + (i < step ? 'done' : i === step ? 'on' : '') + '">' + (i + 1) + '. ' + t + '</span>'; }).join('') + '</div>';
      var body = '';
      if (step === 0) {
        body = '<h3>Business details</h3><div class="grid grid-2" style="gap:12px">' +
          '<label class="field"><span>Restaurant name</span><input type="text" name="biz" value="' + esc(m.business) + '"></label>' +
          '<label class="field"><span>Number of outlets</span><input type="number" name="outlets" min="1" value="' + (m.outlets || 2) + '"></label>' +
          '<label class="field"><span>Cuisine / format</span><select><option>Chinese shared dishes</option><option>Malay / mamak</option><option>Western / café</option><option>Other</option></select></label>' +
          '<label class="field"><span>SST registered?</span><select><option>Yes</option><option>No</option></select></label></div>';
      } else if (step === 1) {
        var noPos = m.pos === 'no';
        body = '<h3>Where do your sales come from?</h3>' +
          (s.pos ? '<div class="alert ok"><span class="alert-ico">✓</span><div><b>' + (s.pos === 'standalone' ? 'MVP standalone billing selected' : 'Cloud POS demo option selected') + '.</b> ' + (s.pos === 'standalone' ? 'Create JomSplit table bills, use DuitNow QR and upload daily sales/closing files.' : 'This simulated connector is future scope and excluded from the current launch cost case.') + '</div></div>'
            : '<div class="grid grid-2"><button class="pick' + (noPos ? '' : ' on') + '" data-pos="pos" style="display:block;text-align:left"><b>Cloud POS integration (future scope)</b><div class="small muted">Demo only; excluded from the launch cost case until partner access, fees and maintenance are confirmed.</div></button>' +
              '<button class="pick' + (noPos ? ' on' : '') + '" data-pos="standalone" style="display:block;text-align:left"><b>MVP: no direct POS connection</b><div class="small muted">Use JomSplit standalone table bills, uploaded sales/closing files and DuitNow QR.</div></button></div><div id="pos-msg"></div>');
      } else if (step === 2) {
        body = '<h3>Payment status feed</h3><p class="muted small">JomSplit reads whether each diner payment succeeded, failed or was refunded, so it can match payments to bills. <b>It cannot move money.</b> Money goes from the payment provider straight to your bank. This demo feed is simulated; the RM3 Billplz assumption covers subscription collection, not merchant payment-status integration or MDR.</p>' +
          (s.feed ? '<div class="alert ok"><span class="alert-ico">✓</span><div><b>Sample payment statuses loaded (simulated).</b> Card, e-wallet and DuitNow QR statuses for both outlets; no live provider connection.</div></div>'
          : '<label class="check"><input type="checkbox" name="feedok"> <span>I understand payment statuses and settlement reports are simulated here; a live provider connection needs separate approval and costing.</span></label><button class="btn btn-outline" data-feed>Load sample status feed</button><div id="feed-msg"></div>');
      } else if (step === 3) {
        body = '<h3>Starting bank balance</h3><p class="muted small">This prototype uses a sample opening balance. For the MVP, upload a bank statement; a live bank feed is not included in the stated cost base and needs separate validation.</p>' +
          '<div class="list">' + Object.keys(M.outlets).map(function (id) {
            var ok = id === 'ss15' ? !!s.bank : !!c.st().bangsarBank;
            return '<div class="list-row" style="cursor:default"><div class="grow"><div class="title">' + esc(M.outlets[id].name) + '</div><div class="sub">' + (ok ? 'Statement uploaded · balance ' + JSM.rm0(M.outlets[id].opening) + ' (sample)' : 'November statement needed') + '</div></div>' +
              (ok ? '<span class="badge ok">Done</span>' : '<button class="btn btn-sm btn-outline" data-bank="' + id + '">Upload statement (simulated)</button>') + '</div>';
          }).join('') + '</div><p class="hint mt-1">You can skip an outlet. Its forecast stays paused (Incomplete) until the statement is uploaded.</p>';
      } else {
        body = '<h3>Reserve and alerts</h3><div class="grid grid-2" style="gap:12px">' +
          '<label class="field"><span>Minimum cash reserve, SS15 (RM)</span><input type="number" name="reserve" min="0" step="0.01" value="' + (s.reserve == null ? 15000 : s.reserve) + '" required></label>' +
          '<label class="field"><span>Alert me by</span><select><option>In-app and email</option><option>In-app only</option></select></label></div>' +
          '<p class="small muted">We alert you when a forecast case falls below this reserve. Email uses the budgeted Resend service; SMS is not in the current cost assumptions.</p>';
      }
      return '<div class="card">' + bar + body +
        '<div class="row between mt-3"><button class="btn btn-ghost" data-back' + (step === 0 ? ' disabled' : '') + '>Back</button>' +
        '<button class="btn btn-primary" data-next>' + (step === STEPS.length - 1 ? 'Finish setup' : 'Continue') + '</button></div></div>' +
        '<p class="hint mt-1">All integrations shown are simulated. The launch base case uses uploads and standalone billing; live connectors require partner permission and separately validated costs.</p>';
    },
    bind: function (c) {
      function s() { return c.st().setup || { step: 0 }; }
      function save(fn) { c.setSt(function (x) { x.setup = x.setup || { step: 0 }; fn(x.setup, x); }); }
      var redo = $('[data-redo]'); if (redo) redo.addEventListener('click', function () { save(function (x) { x.redo = true; x.step = 0; }); c.rerender(); });
      $$('[data-pos]').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-pos');
          $('#pos-msg').innerHTML = spin(v === 'pos' ? 'Selecting the future-scope POS demo option…' : 'Selecting MVP standalone billing…');
          setTimeout(function () { save(function (x) { x.pos = v; }); c.rerender(); }, 1200);
        });
      });
      var feed = $('[data-feed]');
      if (feed) feed.addEventListener('click', function () {
        if (!$('[name="feedok"]').checked) { JS.toast('Please confirm the sample-data note first'); return; }
        $('#feed-msg').innerHTML = spin('Loading sample status records…');
        setTimeout(function () { save(function (x) { x.feed = true; }); c.rerender(); }, 1200);
      });
      $$('[data-bank]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-bank');
          b.outerHTML = '<span class="spinner" style="width:20px;height:20px;border-width:3px"></span>';
          setTimeout(function () { save(function (x, all) { if (id === 'ss15') x.bank = true; else all.bangsarBank = true; }); c.rerender(); }, 1100);
        });
      });
      if (!$('[data-next]')) return;
      $('[data-back]').addEventListener('click', function () { save(function (x) { x.step = Math.max(0, (x.step || 0) - 1); }); c.rerender(); });
      $('[data-next]').addEventListener('click', function () {
        var cur = s();
        if (cur.step === 0) { var biz = $('[name="biz"]'); if (biz && biz.value.trim()) { c.m.business = biz.value.trim(); c.m.outlets = Math.max(1, +$('[name="outlets"]').value || 1); c.auth.set(c.m); } }
        if (cur.step === 1 && !cur.pos) { JS.toast('Choose how your sales come in'); return; }
        if (cur.step === 2 && !cur.feed) { JS.toast('Connect the status feed to continue'); return; }
        if (cur.step === 3 && !cur.bank) { JS.toast('Upload at least the SS15 statement'); return; }
        if (cur.step === STEPS.length - 1) {
          var r = $('[name="reserve"]');
          var reserve = Number(r.value);
          if (!r.value.trim() || !isFinite(reserve) || reserve < 0 || !r.validity.valid) {
            JS.toast('Enter a valid non-negative cash reserve.');
            return;
          }
          save(function (x) { x.reserve = reserve; x.redo = false; x.step = 0; });
          c.m.setupDone = true; c.auth.set(c.m);
          JS.toast('Setup complete');
          setTimeout(function () { location.href = 'dashboard.html'; }, 500);
          return;
        }
        save(function (x) { x.step = (x.step || 0) + 1; });
        c.rerender();
      });
    }
  };

  // =========================================================
  // DAILY CLOSING (OCR)
  // =========================================================
  function closingData(outletId) {
    return outletId === 'bangsar' ? M.closingBangsar : M.closing;
  }
  function closingRows(state, outletId) {
    return (state.closings || []).filter(function (d) { return (d.outlet || 'ss15') === outletId; });
  }
  function closingPhase(outletId) {
    return outletId === 'ss15' ? store.get('mclosePhase', 'upload') : (store.get('mclosePhaseByOutlet', {})[outletId] || 'upload');
  }
  function setClosingPhase(outletId, phase) {
    if (outletId === 'ss15') { store.set('mclosePhase', phase); return; }
    var phases = store.get('mclosePhaseByOutlet', {});
    phases[outletId] = phase;
    store.set('mclosePhaseByOutlet', phases);
  }
  function closingCash(outletId, report) {
    if (outletId === 'ss15') return store.get('mcloseCash', report.lines[3].v);
    var cashByOutlet = store.get('mcloseCashByOutlet', {});
    return Object.prototype.hasOwnProperty.call(cashByOutlet, outletId) ? cashByOutlet[outletId] : report.lines[3].v;
  }
  function setClosingCash(outletId, value) {
    if (outletId === 'ss15') { store.set('mcloseCash', value); return; }
    var cashByOutlet = store.get('mcloseCashByOutlet', {});
    cashByOutlet[outletId] = value;
    store.set('mcloseCashByOutlet', cashByOutlet);
  }
  function clearClosingCash(outletId) {
    if (outletId === 'ss15') { store.remove('mcloseCash'); return; }
    var cashByOutlet = store.get('mcloseCashByOutlet', {});
    delete cashByOutlet[outletId];
    store.set('mcloseCashByOutlet', cashByOutlet);
  }
  function closingDateLabel(date) {
    var p = date.split('-'), months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return parseInt(p[2], 10) + ' ' + months[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function closingDateSlash(date) {
    return date.split('-').reverse().join('/');
  }
  function zReportSVG(C) {
    var y = 96, rows = '';
    C.lines.forEach(function (l) {
      rows += '<text x="18" y="' + y + '">' + esc(l.k.toUpperCase()) + '</text><text x="222" y="' + y + '" text-anchor="end">' + (l.count ? l.v : l.v.toFixed(2)) + '</text>';
      y += 18;
    });
    return '<svg viewBox="0 0 240 ' + (y + 40) + '" style="width:100%;max-width:260px;display:block;margin:0 auto;filter:drop-shadow(0 8px 18px rgba(0,0,0,.25))" role="img" aria-label="Sample daily closing report">' +
      '<rect width="240" height="' + (y + 40) + '" fill="#fffdf6"/><g font-family="Courier New, monospace" font-size="10" fill="#333">' +
      '<text x="120" y="22" text-anchor="middle" font-weight="700">DRAGON ONE DINING</text><text x="120" y="36" text-anchor="middle">' + esc(C.outlet.toUpperCase()) + ' (fictional)</text>' +
      '<text x="18" y="58">Z-REPORT ' + esc(C.reportNo) + '</text><text x="222" y="58" text-anchor="end">' + closingDateSlash(C.date) + '</text>' +
      '<line x1="18" x2="222" y1="70" y2="70" stroke="#999" stroke-dasharray="3 2"/>' + rows +
      '<line x1="18" x2="222" y1="' + (y - 8) + '" y2="' + (y - 8) + '" stroke="#999" stroke-dasharray="3 2"/>' +
      '<text x="120" y="' + (y + 12) + '" text-anchor="middle">*** END OF DAY ***</text></g></svg>';
  }
  P['daily-closing'] = {
    title: 'Daily closing (OCR)', sub: 'Sample data as of 8 Dec 2026 · upload an end-of-day report to compare reported sales and payments',
    outlet: true,
    html: function (c) {
      var s = c.st(), outletId = c.outlet, C = closingData(outletId);
      var phase = closingPhase(outletId);
      var done = closingRows(s, outletId);
      var past = outletId === 'ss15' ? [
        { date: '2026-12-06', reportNo: 'Z-0340', time: '6 Dec, 11:48 pm', cashDiff: 0 },
        { date: '2026-12-05', reportNo: 'Z-0339', time: '6 Dec, 12:05 am', cashDiff: 0 }
      ] : M.closingHistoryBangsar;
      var history = '<div class="card mt-2"><h3>Uploaded reports · ' + esc(C.outlet) + '</h3><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Report</th><th>Uploaded</th><th>Check</th></tr></thead><tbody>' +
        done.map(function (d) { return '<tr><td>' + closingDateLabel(d.date || C.date) + '</td><td>' + esc(d.reportNo) + '</td><td>' + esc(d.time) + '</td><td>' + (d.cashDiff ? '<span class="badge warn">Cash ' + rm(d.cashDiff) + '</span>' : '<span class="badge ok">Matched</span>') + '</td></tr>'; }).join('') +
        past.map(function (d) { return '<tr><td>' + closingDateLabel(d.date) + '</td><td>' + esc(d.reportNo) + '</td><td>' + esc(d.time) + '</td><td>' + (d.cashDiff ? '<span class="badge warn">Cash ' + rm(d.cashDiff) + '</span>' : '<span class="badge ok">Matched</span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div>';

      if (phase === 'upload') {
        return '<div class="split-2"><div class="card"><h3>Upload yesterday’s closing report</h3>' +
          '<label class="upload" for="z-file"><div class="icon" style="margin:0 auto 10px">' + JSM.IC.closing + '</div><b>Take a photo or upload the Z-report</b><div class="small muted">JPG, PNG or PDF · stays in this browser</div>' +
          '<input id="z-file" type="file" accept="image/*,.pdf" class="hidden"></label>' +
          '<button class="btn btn-primary btn-block mt-2" data-sample>Use the sample report (' + esc(C.outlet) + ' · ' + closingDateLabel(C.date) + ' · ' + esc(C.reportNo) + ')</button>' +
          '<p class="hint mt-1">Text recognition (OCR) is simulated: any upload returns the sample report’s figures.</p></div>' +
          '<div class="card soft"><h3>Why upload it?</h3><ul class="small" style="padding-left:18px;line-height:1.8;margin:0"><li>Adds an observed daily datapoint when sales are entered from files or standalone billing</li><li>Catches cash shortages and missing sales the same morning</li><li>Reduces uncertainty for that day; estimated supplier costs may still keep readiness at Estimated</li><li>Blocks double uploads so sales are never counted twice</li></ul></div></div>' + history;
      }
      if (phase === 'scanning') {
        return '<div class="split-2"><div class="card"><div style="position:relative">' + zReportSVG(C) + '<div class="scan-line" style="position:absolute;left:10%;right:10%;height:3px;background:var(--baby);box-shadow:0 0 18px var(--baby);animation:scan 1.2s ease-in-out infinite alternate"></div></div>' +
          spin('Reading totals and payment breakdown… (simulated)') + '</div><div></div></div>';
      }
      if (phase === 'dup') {
        var prev = done.filter(function (d) { return d.reportNo === C.reportNo; })[0];
        return '<div class="alert bad"><span class="alert-ico">⛔</span><div><b>Duplicate upload blocked.</b> Report ' + esc(C.reportNo) + ' for ' + esc(C.outlet) + ' on ' + closingDateLabel(C.date) + ' was already uploaded at ' + esc(prev ? prev.time : 'earlier') + '. Uploading it again would count ' + rm(C.lines[2].v) + ' of sales twice.' +
          '<div class="row mt-1"><button class="btn btn-sm btn-outline" data-cancel>Keep the original</button><button class="btn btn-sm btn-ghost" data-replace>Replace the original (re-check)</button></div></div></div>' + history;
      }
      // review
      var cash = closingCash(outletId, C);
      var rowsH = C.lines.map(function (l, i) {
        var val = l.k === 'Cash' ? cash : l.v;
        var low = l.conf < 90;
        var check = l.pos == null ? '' : Math.abs(val - l.pos) < 0.005 ? '<span class="badge ok">= source</span>' : '<span class="badge bad">Source ' + rm(l.pos) + ' · diff ' + rm(val - l.pos) + '</span>';
        return '<tr' + (low ? ' style="background:var(--warn-bg)"' : '') + '><td>' + esc(l.k) + '</td><td class="num">' + (l.k === 'Cash' ? '<input type="number" step="0.01" data-cash value="' + val.toFixed(2) + '" style="width:120px;padding:6px 8px;text-align:right">' : (l.count ? l.v : rm(l.v))) + '</td>' +
          '<td><span class="badge ' + (low ? 'warn' : 'ok') + '">' + l.conf + '%' + (low ? ' · please check' : '') + '</span></td><td>' + check + '</td></tr>';
      }).join('');
      var diff = Math.round((cash - C.lines[3].pos) * 100) / 100;
      return '<div class="split-2"><div class="card" style="padding:0"><div style="padding:16px 18px 0"><h3>Extracted figures · ' + esc(C.reportNo) + ' · ' + esc(C.outlet) + ' · ' + closingDateLabel(C.date) + '</h3><p class="small muted"><span class="badge sim">OCR simulated</span> Low-confidence lines are highlighted. Fix anything that looks wrong.</p></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Line</th><th class="num">Value</th><th>OCR confidence</th><th>Check vs source</th></tr></thead><tbody>' + rowsH + '</tbody></table></div>' +
        '<div style="padding:14px 18px">' + (Math.abs(diff) >= 0.005 ? '<div class="alert warn mb-2"><span class="alert-ico">⚠️</span><div><b>Cash ' + (diff < 0 ? 'short' : 'over') + ' by ' + rm(Math.abs(diff)) + '</b> compared with the source cash figure. Check the till count and any cash refunds before confirming.</div></div>' : '<div class="alert ok mb-2"><span class="alert-ico">✓</span><div>All payment totals match the source report.</div></div>') +
        '<div class="row"><button class="btn btn-primary" data-confirm-close>Confirm and save</button><button class="btn btn-ghost" data-cancel>Cancel</button></div></div></div>' +
        '<div class="card">' + zReportSVG(C) + '<p class="hint center mt-1">Sample report (fictional)</p></div></div>';
    },
    bind: function (c) {
      var outletId = c.outlet, C = closingData(outletId);
      function startScan() {
        if (closingRows(c.st(), outletId).some(function (d) { return d.reportNo === C.reportNo; })) { setClosingPhase(outletId, 'dup'); c.rerender(); return; }
        setClosingPhase(outletId, 'scanning'); c.rerender();
      }
      // the scanning screen moves on by itself (also after a page reload)
      if (closingPhase(outletId) === 'scanning') setTimeout(function () { if (closingPhase(outletId) === 'scanning') { setClosingPhase(outletId, 'review'); c.rerender(); } }, 1900);
      var smp = $('[data-sample]'); if (smp) smp.addEventListener('click', startScan);
      var f = $('#z-file'); if (f) f.addEventListener('change', function () { if (f.files && f.files[0]) startScan(); });
      $$('[data-cancel]').forEach(function (b) { b.addEventListener('click', function () { setClosingPhase(outletId, 'upload'); clearClosingCash(outletId); c.rerender(); }); });
      var rp = $('[data-replace]');
      if (rp) rp.addEventListener('click', function () {
        c.setSt(function (s) { s.closings = (s.closings || []).filter(function (d) { return (d.outlet || 'ss15') !== outletId || d.reportNo !== C.reportNo; }); });
        setClosingPhase(outletId, 'scanning'); c.rerender();
      });
      var cash = $('[data-cash]');
      if (cash) cash.addEventListener('change', function () { setClosingCash(outletId, +cash.value || 0); c.rerender(); });
      var ok = $('[data-confirm-close]');
      if (ok) ok.addEventListener('click', function () {
        var v = closingCash(outletId, C), diff = Math.round((v - C.lines[3].pos) * 100) / 100;
        var t = new Date(), time = '8 Dec, ' + ((t.getHours() % 12) || 12) + ':' + ('0' + t.getMinutes()).slice(-2) + (t.getHours() < 12 ? ' am' : ' pm');
        c.setSt(function (s) { s.closings = (s.closings || []).concat([{ outlet: outletId, date: C.date, reportNo: C.reportNo, time: time, cashDiff: Math.abs(diff) >= 0.005 ? diff : 0 }]); });
        setClosingPhase(outletId, 'upload'); clearClosingCash(outletId);
        JS.toast('Closing report saved' + (Math.abs(diff) >= 0.005 ? ' · cash difference flagged' : ''));
        c.rerender();
      });
    }
  };

  // =========================================================
  // OUTLETS
  // =========================================================
  P.outlets = {
    title: 'Outlets', sub: 'Compare outlets side by side (November 2026). One subscription per outlet.',
    html: function (c) {
      var S = M.outletStats;
      var row = function (label, f, better) {
        var a = f(S[0]), b = f(S[1]);
        return '<tr><td>' + label + '</td><td class="num">' + a.t + '</td><td class="num">' + b.t + '</td><td>' + (better ? better(a.v, b.v) : '') + '</td></tr>';
      };
      var lower = function (a, b) { return a === b ? '' : '<span class="badge ' + (a < b ? 'ok' : 'warn') + '">' + (a < b ? 'SS15 better' : 'Bangsar better') + '</span>'; };
      var higher = function (a, b) { return a === b ? '' : '<span class="badge ' + (a > b ? 'ok' : 'warn') + '">' + (a > b ? 'SS15 better' : 'Bangsar better') + '</span>'; };
      return '<div class="card" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>November 2026</th><th class="num">SS15 Subang</th><th class="num">Bangsar</th><th></th></tr></thead><tbody>' +
        row('Sales', function (s) { return { v: s.sales, t: JSM.rm0(s.sales) }; }, higher) +
        row('Covers', function (s) { return { v: s.covers, t: s.covers.toLocaleString() }; }, higher) +
        row('Average spend per cover', function (s) { return { v: s.avgBill, t: rm(s.avgBill) }; }, higher) +
        row('Food cost %', function (s) { return { v: s.foodPct, t: s.foodPct + '%' }; }, lower) +
        row('Labour cost %', function (s) { return { v: s.labourPct, t: s.labourPct + '%' }; }, lower) +
        row('Failed payments (share of bills)', function (s) { return { v: s.failedPay, t: s.failedPay + '%' }; }, lower) +
        '<tr><td>Data readiness</td><td class="num">' + JSM.readyBadge(JSM.readiness('ss15')) + '</td><td class="num">' + JSM.readyBadge(JSM.readiness('bangsar')) + '</td><td><a href="readiness.html">Details</a></td></tr>' +
        '<tr><td>Subscription</td><td class="num">RM99 / month</td><td class="num">RM99 / month</td><td class="small muted">illustrative · all core features</td></tr>' +
        '</tbody></table></div></div>' +
        '<div class="split-2 mt-2"><div class="card"><h3>Sales by outlet</h3>' + JSM.barChart(S.map(function (s) { return { label: M.outlets[s.id].name, value: s.sales }; }), { period: 'November 2026', seriesName: 'Sales', h: 220, aria: 'Sales by outlet' }) + '</div>' +
        '<div class="ai-box"><div class="row between"><b>' + JSM.IC.spark.replace('width="18"', 'width="16"') + ' What stands out</b><span class="badge sim">simulated</span></div><ul class="mt-1">' +
        '<li>Bangsar’s <b>food cost is 2.7 points higher</b>. Compare portion sizes and wastage for the top 5 dishes.</li>' +
        '<li>Bangsar has <b>more failed payments</b>; most are e-wallet timeouts at peak hours. Suggest DuitNow QR at the table.</li>' +
        '<li>Bangsar’s forecast is ' + (JSM.readiness('bangsar') === 'Incomplete' ? '<b>paused</b> until its bank statement is uploaded.' : 'running with <b>estimated</b> supplier costs.') + '</li></ul>' +
        '<p class="hint" style="margin:6px 0 0">Decision support only, not financial advice.</p></div></div>' +
        '<div class="card soft mt-2 row between"><div><b>Opening a third outlet?</b><div class="small muted">Each outlet is a separate subscription of RM99/month (illustrative). Volume discounts may be evaluated for larger groups.</div></div><button class="btn btn-outline" data-mtoast="Adding outlets is not part of this prototype">Add an outlet</button></div>' + ILLUS;
    }
  };

  // =========================================================
  // DATA READINESS
  // =========================================================
  function sources(id, s) {
    var b = id === 'bangsar';
    var hasClosing = (s.closings || []).some(function (d) { return (d.outlet || 'ss15') === id; });
    return [
      { k: 'Sales & bill data', ess: true, st: 'Complete', note: 'Sample records through 8 Dec 2026; no live POS sync' },
      { k: 'Payment status feed', ess: true, st: 'Complete', note: 'Simulated statuses; live provider feed and fees not confirmed' },
      { k: 'Bank statement / balance', ess: true, st: b && !s.bangsarBank ? 'Incomplete' : 'Complete', note: b ? (s.bangsarBank ? 'November sample statement uploaded; balance is illustrative' : 'November statement missing') : 'Sample opening balance as of 8 Dec; no live bank feed', upload: b && !s.bangsarBank },
      { k: 'Supplier invoices', ess: false, st: 'Estimated', note: b ? 'Estimated from a 3-month average' : 'Forecast uses 34% of prior-week sales; invoices not imported' },
      { k: 'Payroll schedule', ess: false, st: 'Complete', note: 'Paid on the 24th' },
      { k: 'Daily closing reports', ess: false, st: hasClosing ? 'Complete' : 'Estimated', note: hasClosing ? 'Sample 7 Dec report uploaded' : 'No closing report loaded; sample sales remain in use', link: id === 'ss15' && !hasClosing }
    ];
  }
  P.readiness = {
    title: 'Data readiness', sub: 'Static sample snapshot as of 8 Dec 2026 · no live feeds; Complete, Estimated or Incomplete.',
    html: function (c) {
      var s = c.st();
      return '<div class="alert info mb-2"><span class="alert-ico">ℹ️</span><div><b>Data readiness is not a credit score.</b> It only tells you how complete your data is for the Financial Assistant. It is not shared with banks or lenders.</div></div>' +
        '<div class="grid grid-2" style="align-items:start">' + Object.keys(M.outlets).map(function (id) {
          var list = sources(id, s), overall = JSM.readiness(id);
          return '<div class="card" style="padding:0"><div class="row between" style="padding:16px 18px"><div><h3 style="margin:0">' + esc(M.outlets[id].name) + '</h3><div class="small muted">Overall</div></div>' + JSM.readyBadge(overall) + '</div>' +
            '<div class="list" style="border-radius:0;border-left:0;border-right:0;border-bottom:0">' + list.map(function (x) {
              var cls = x.st === 'Complete' ? 'ok' : x.st === 'Estimated' ? 'warn' : 'bad';
              return '<div class="list-row" style="cursor:default"><span class="icon ' + cls + '" style="width:30px;height:30px;font-size:.8rem">' + (cls === 'ok' ? '✓' : cls === 'warn' ? '≈' : '!') + '</span><div class="grow"><div class="title" style="font-size:.86rem">' + esc(x.k) + (x.ess ? ' <span class="hint">· essential</span>' : '') + '</div><div class="sub">' + esc(x.note) + '</div></div>' +
                (x.upload ? '<button class="btn btn-sm btn-primary" data-upload-bank>Upload (simulated)</button>' : x.link ? '<a class="btn btn-sm btn-outline" href="daily-closing.html">Upload</a>' : '<span class="badge ' + cls + '">' + x.st + '</span>') + '</div>';
            }).join('') + '</div>' +
            '<div style="padding:12px 18px" class="small muted">' + (overall === 'Incomplete' ? '⛔ Forecast and scenarios are <b>paused</b> for this outlet.' : overall === 'Estimated' ? '≈ Forecast runs, marked as Estimated.' : '✓ Forecast runs normally.') + '</div></div>';
        }).join('') + '</div>' +
        '<div class="card mt-2"><h3>The rules</h3><ul class="small" style="padding-left:18px;line-height:1.8;margin:0"><li><b>Complete</b>: all essential and supporting data is up to date.</li><li><b>Estimated</b>: essential data is there, but some supporting data is estimated. The forecast shows a warning.</li><li><b>Incomplete</b>: essential data is missing. The forecast is <b>blocked</b> rather than shown with false confidence.</li></ul></div>';
    },
    bind: function (c) {
      var b = $('[data-upload-bank]');
      if (b) b.addEventListener('click', function () {
        b.outerHTML = '<span class="spinner" style="width:20px;height:20px;border-width:3px"></span>';
        setTimeout(function () { c.setSt(function (s) { s.bangsarBank = true; }); JS.toast('Bangsar bank statement uploaded (simulated). Forecast unlocked.'); c.rerender(); }, 1300);
      });
    }
  };

  // =========================================================
  // MONTHLY MERCHANT VALUE REPORT
  // =========================================================
  P['value-report'] = {
    title: 'Monthly Merchant Value Report', sub: 'Illustrative report for Dragon One Dining · sample data at trial day 18 of 30',
    html: function (c) {
      var short = (window.MP1 ? MP1.settlementRows() : []).filter(function (r) { return r.status === 'short'; }).reduce(function (a, r) { return a - r.diff; }, 0);
      var camp = M.campaigns[0], voucher = roi(camp);
      var actual = [{ k: 'Unpaid shares recovered', v: 742.30, d: '9 reminders for failed or partial group payments' }];
      var actualTotal = actual.reduce(function (sum, item) { return sum + item.v; }, 0);
      var timeSavedValue = 12.5 * 30;
      var outlets = c.m.outlets || 2, cost = 99 * outlets;
      var verifiedPaymentRecovery = null;
      var actualLabourSavings = 0;
      var subscriptionFee = c.m.stage === 'subscribed' ? cost : 0;
      var otherIncrementalCosts = 0;
      var merchantFinancialValue = netMerchantFinancialValue({
        verifiedPaymentRecovery: verifiedPaymentRecovery,
        actualLabourSavings: actualLabourSavings,
        netIncrementalProfit: voucher.net,
        subscriptionFee: subscriptionFee,
        otherCosts: otherIncrementalCosts
      });
      var reportOutlet = M.outlets[c.outlet] || M.outlets.ss15, reportState = c.st();
      var reportReserve = c.outlet === 'ss15' && reportState.setup && reportState.setup.reserve != null
        ? reportState.setup.reserve : reportOutlet.reserve;
      var reportReady = JSM.readiness(c.outlet);
      var forecastInputsComplete = reportReady !== 'Incomplete' &&
        typeof reportOutlet.opening === 'number' && isFinite(reportOutlet.opening) &&
        typeof reportReserve === 'number' && isFinite(reportReserve) && reportReserve >= 0 &&
        typeof M.forecast.supplierPct === 'number' && isFinite(M.forecast.supplierPct);
      var reserveAlerts = !forecastInputsComplete ? null : JSForecast.ranges(
        Object.assign({}, reportOutlet, { reserve: reportReserve }), { days: 30 });
      function reserveAlert(label, result) {
        if (result.firstNegative) {
          var negativeShortfall = Math.max(0, result.reserve - result.firstNegative.balance);
          var maxNegativeShortfall = Math.max(0, result.reserve - result.low.balance);
          return '<div class="alert bad mb-1"><span class="alert-ico">⛔</span><div><b>' + label + ' negative cash alert:</b> projected cash falls below RM0 on <b>' + JSM.fmtDW(result.firstNegative.date) + '</b>; reserve shortfall at alert ' + rm(negativeShortfall) + ' (maximum ' + rm(maxNegativeShortfall) + ' on ' + JSM.fmtDW(result.low.date) + ').</div></div>';
        }
        if (!result.firstBelow) return '<div class="alert ok mb-1"><span class="alert-ico">✓</span><div><b>' + label + ':</b> no reserve breach in the 30-day forecast.</div></div>';
        var shortfall = Math.max(0, result.reserve - result.firstBelow.balance);
        var maxShortfall = Math.max(0, result.reserve - result.low.balance);
        return '<div class="alert warn mb-1"><span class="alert-ico">⚠️</span><div><b>' + label + ' reserve alert:</b> projected cash falls below ' + JSM.rm0(result.reserve) + ' on <b>' + JSM.fmtDW(result.firstBelow.date) + '</b>; shortfall at alert ' + rm(shortfall) + ' (maximum ' + rm(maxShortfall) + ' on ' + JSM.fmtDW(result.low.date) + ').</div></div>';
      }
      var reserveAlertHtml = reserveAlerts
        ? reserveAlert('Base case', reserveAlerts.base) + reserveAlert('Optimistic case', reserveAlerts.optimistic) + reserveAlert('Pessimistic case', reserveAlerts.pessimistic)
        : '<div class="alert bad"><span class="alert-ico">⛔</span><div><b>Reserve alerts: Incomplete</b> · required bank or forecast data is unavailable for this outlet.</div></div>';
      var H = M.forecast.history, wape = JSForecast.wape(H.actual, H.forecast, H.dates, H.dates);
      var wapeText = typeof wape === 'number' ? wape.toFixed(2) + '%' : wape;
      return '<div class="hero-card"><div class="row between"><div><div class="label">Reported recoveries · simulated sample · 21 Nov–8 Dec 2026</div><div class="big">' + JSM.rm0(actualTotal) + '</div>' +
        '<div class="sub">Demo-recorded recoveries only; not independently verified. Estimated benefits and operational improvements are separate. Duplicate-payment refunds are excluded.</div></div>' +
        '<div class="row"><button class="btn btn-light" onclick="window.print()">Print / save as PDF</button><a class="btn btn-light" href="subscription.html">Subscribe</a></div></div></div>' +
        '<div class="grid grid-2 mt-2" style="align-items:start">' +
        '<div class="card"><h3>Reported financial recoveries (sample)</h3><div class="table-wrap"><table class="table"><thead><tr><th>Recovered value</th><th class="num">Amount</th></tr></thead><tbody>' +
        actual.map(function (i) { return '<tr><td><b>' + esc(i.k) + '</b><div class="small muted">' + esc(i.d) + '</div></td><td class="num">' + rm(i.v) + '</td></tr>'; }).join('') +
        '<tr class="total"><td>Total reported recoveries</td><td class="num">' + rm(actualTotal) + '</td></tr></tbody></table></div></div>' +
        '<div class="card"><h3>Net Merchant Financial Value (estimated, not realized cash)</h3><div class="table-wrap"><table class="table"><thead><tr><th>Financial value component</th><th class="num">Amount</th></tr></thead><tbody>' +
        '<tr><td><b>Verified payment recovery</b></td><td class="num">' + roiProfitAmount(verifiedPaymentRecovery) + '</td></tr>' +
        '<tr><td><b>Actual labour cost savings</b></td><td class="num">' + rm(actualLabourSavings) + '</td></tr>' +
        '<tr><td><b>Net incremental profit from DRAGON10</b><div class="small muted">After voucher and other campaign costs</div></td><td class="num">' + roiProfitAmount(voucher.net) + '</td></tr>' +
        '<tr><td><b>Subscription fee</b></td><td class="num">−' + rm(subscriptionFee) + '</td></tr>' +
        '<tr><td><b>Other incremental merchant costs</b></td><td class="num">−' + rm(otherIncrementalCosts) + '</td></tr>' +
        '<tr class="total"><td>Net Merchant Financial Value</td><td class="num">' + roiProfitAmount(merchantFinancialValue) + '</td></tr></tbody></table></div>' +
        '<p class="small muted mt-1">The RM742.30 reported recovery above is not independently verified and is excluded; financial value is Incomplete until verified recovery is supplied. Productivity is excluded. Promotion costs are already deducted from net incremental profit. Subscription is ' + (c.m.stage === 'subscribed' ? JSM.rm0(cost) + '/month' : 'RM0 during the free trial') + '.</p></div>' +
        '<div class="card"><h3>Estimated productivity value (separate; not financial value)</h3><div class="value">' + rm(timeSavedValue) + '</div><p class="small muted mt-1">12.5 hours × RM30/hour of non-cash reconciliation capacity. Not realized savings unless payroll cost is reduced; excluded from Net Merchant Financial Value.</p></div></div>' +
        '<div class="card mt-2"><h3>Operational improvements (not counted as financial gains)</h3><ul class="small" style="padding-left:18px;line-height:1.9;margin:0">' +
        '<li><b>Duplicate payment:</b> one RM64.10 bill was charged twice (RM128.20 paid); the RM64.10 duplicate excess is pending refund and is not a financial gain.</li>' +
        '<li><b>Short settlement:</b> ' + rm(short) + ' identified on the 6 Dec e-wallet batch and raised with the provider; not counted as recovered until resolved.</li>' +
        '<li>Illustrative weekly sales WAPE: <b>' + wapeText + '</b> over 4 weeks. Pilot target: 30-day net cash flow WAPE ≤20%, pending validation.</li>' +
        '<li>1,284 group bills split and matched automatically</li><li>Average time to settle a group bill: <b>3 min</b> (was ~11 min, est.)</li><li>4 verified diner reviews received</li></ul></div>' +
        '<div class="card mt-2"><h3>Reserve alerts and supplier lead time</h3><p class="small muted">Illustrative 30-day forecast using the selected outlet’s reserve setting and forecast inputs.</p>' + reserveAlertHtml +
        '<div class="alert warn mt-1"><span class="alert-ico">≈</span><div><b>Supplier lead time: Incomplete</b> · no supplier order dates, delivery dates or supplier-set lead-time data is available.</div></div></div>' +
        '<div class="card soft mt-2"><b>How we estimate value</b><p class="small muted" style="margin:6px 0 0">Net Merchant Financial Value = verified payment recovery + actual labour savings + net incremental profit − subscription fee − other costs. Estimated productivity, refunds and settlement-timing improvements are excluded. Voucher ROI is calculated separately; its net incremental profit already includes campaign costs. Campaign attribution and margin are assumptions.</p></div>' +
        '<div class="card mt-2 row between"><div><b>Your trial ends in ' + JSM.trialLeft(c.m) + ' days.</b><div class="small muted">The full report arrives on day 30. Then choose to subscribe, or simply stop. No card was taken.</div></div><a class="btn btn-primary" href="subscription.html">See plan</a></div>' + ILLUS;
    }
  };

  // =========================================================
  // REWARDS (restaurant-funded vouchers & points)
  // =========================================================
  function roiNumber(value) {
    if (value === undefined || value === null || (typeof value !== 'number' && typeof value !== 'string')) return null;
    if (typeof value === 'string') {
      value = value.trim();
      if (!value) return null;
      value = Number(value);
    }
    return isFinite(value) && value >= 0 ? value : null;
  }
  function roiAmount(value, opts) {
    var number = roiNumber(value);
    return number === null ? 'Incomplete' : rm(number, opts);
  }
  function roiProfitAmount(value) {
    if (value === undefined || value === null || (typeof value !== 'number' && typeof value !== 'string')) return 'Incomplete';
    if (typeof value === 'string') {
      value = value.trim();
      if (!value) return 'Incomplete';
      value = Number(value);
    }
    return isFinite(value) ? rm(value) : 'Incomplete';
  }
  function roiPercent(value) {
    var number = roiNumber(value);
    return number === null ? 'Incomplete' : (number <= 1 ? number * 100 : number) + '%';
  }
  function roi(cp) {
    cp = cp || {};
    var sales = roiNumber(cp.sales), incrementalPct = roiNumber(cp.incrementalPct);
    if (incrementalPct !== null && incrementalPct > 100) incrementalPct = null;
    var hasIncrementalRevenue = cp.incrementalRevenue != null;
    var incrementalRevenue = hasIncrementalRevenue ? roiNumber(cp.incrementalRevenue)
      : sales !== null && incrementalPct !== null ? sales * incrementalPct / 100 : null;
    var margin = roiNumber(cp.margin);
    if (margin !== null && margin > 100) margin = null;
    var marginRate = margin === null ? null : margin <= 1 ? margin : margin / 100;
    var voucherCost = roiNumber(cp.cost), otherCost = roiNumber(cp.otherCost);
    var totalCost = cp.totalCampaignCosts == null
      ? voucherCost === null || otherCost === null ? null : voucherCost + otherCost
      : roiNumber(cp.totalCampaignCosts);
    var missing = [];
    if (incrementalRevenue === null) missing.push('incrementalRevenue');
    if (totalCost === null) missing.push('costs');
    if (margin === null) missing.push('margin');
    var result = { status: 'Incomplete', missing: missing, sales: sales, incrementalPct: incrementalPct,
      incrementalRevenue: incrementalRevenue, margin: margin,
      gross: null, net: null, voucherCost: voucherCost, otherCost: otherCost,
      totalCost: null, roi: null };
    if (missing.length) return result;
    result.totalCost = totalCost;
    result.gross = incrementalRevenue * marginRate;
    result.net = result.gross - result.totalCost;
    result.roi = result.totalCost ? result.net / result.totalCost : null;
    if (!isFinite(result.gross) || !isFinite(result.totalCost) || !isFinite(result.net) || (result.roi !== null && !isFinite(result.roi))) {
      result.status = 'Incomplete';
      result.missing = ['calculation'];
      result.gross = result.net = result.totalCost = result.roi = null;
      return result;
    }
    result.status = 'Complete';
    return result;
  }
  function financialInput(value, allowNegative) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (typeof value === 'string') {
      value = value.trim();
      if (!value) return null;
      value = Number(value);
    }
    return isFinite(value) && (allowNegative || value >= 0) ? value : null;
  }
  function netMerchantFinancialValue(input) {
    if (!input) return 'Incomplete';
    var recovery = financialInput(input.verifiedPaymentRecovery, false);
    var labourSavings = financialInput(input.actualLabourSavings, false);
    var netProfit = financialInput(input.netIncrementalProfit, true);
    var subscription = financialInput(input.subscriptionFee, false);
    var otherCosts = financialInput(input.otherCosts, false);
    if (recovery === null || labourSavings === null || netProfit === null ||
        subscription === null || otherCosts === null) return 'Incomplete';
    var value = recovery + labourSavings + netProfit - subscription - otherCosts;
    return isFinite(value) ? value : 'Incomplete';
  }
  window.JSMerchant = window.JSMerchant || {};
  window.JSMerchant.roi = roi;
  window.JSMerchant.netMerchantFinancialValue = netMerchantFinancialValue;
  function roiLabel(result) { return result.status === 'Incomplete' ? 'Incomplete' : result.roi === null ? 'N/A' : (result.roi >= 0 ? '+' : '') + Math.round(result.roi * 100) + '%'; }
  function roiClass(result) { return result.status === 'Incomplete' || result.roi === null ? 'muted' : result.roi >= 0 ? 'ok-t' : 'bad-t'; }
  P.rewards = {
    title: 'Rewards & vouchers', sub: 'Restaurant-funded vouchers and points, with ROI. JomSplit does not fund or hold any value.',
    html: function (c) {
      var s = c.st(), list = M.campaigns.concat(s.campaigns || []);
      var pts = M.points;
      return '<div class="card" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>Campaign</th><th class="num">Issued</th><th class="num">Redeemed</th><th class="num">Voucher cost</th><th class="num">Other campaign costs</th><th class="num">Total campaign cost</th><th class="num">Sales with voucher</th><th class="num">Incremental gross profit</th><th class="num">Net incremental profit</th><th class="num">Net ROI</th><th>Status</th></tr></thead><tbody>' +
        list.map(function (cp) {
          var r = roi(cp);
          return '<tr><td><b>' + esc(cp.name) + '</b><div class="small muted">assumes ' + roiPercent(r.incrementalPct) + ' illustrative incremental revenue share, ' + roiPercent(r.margin) + ' margin</div></td><td class="num">' + cp.issued + '</td><td class="num">' + cp.redeemed + '</td><td class="num">' + roiAmount(r.voucherCost) + '</td><td class="num">' + roiAmount(r.otherCost) + '</td><td class="num">' + roiAmount(r.totalCost) + '</td><td class="num">' + roiAmount(r.sales, { dp: 0 }) + '</td>' +
            '<td class="num">' + roiAmount(r.gross) + '</td><td class="num">' + roiProfitAmount(r.net) + '</td><td class="num"><b class="' + roiClass(r) + '">' + roiLabel(r) + '</b></td><td><span class="badge ' + (cp.status === 'Running' ? 'ok' : 'grey') + '">' + esc(cp.status) + '</span></td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<p class="hint mt-1">Incremental gross profit = sales with voucher × illustrative incremental revenue share × gross margin. Total campaign cost = voucher cost + other campaign costs. Net incremental profit = gross profit − total campaign cost. Net ROI = net incremental profit ÷ total campaign cost; N/A when total campaign cost is zero.</p>' +
        '<div class="split-2 mt-2"><div class="card"><h3>Create a campaign</h3><form data-form="camp" class="grid grid-2" style="gap:0 12px">' +
        '<label class="field"><span>Offer</span><select name="type"><option value="rm">RM off the bill</option><option value="free">Free item</option></select></label>' +
        '<label class="field"><span>Value (RM)</span><input type="number" name="val" value="15" min="1"></label>' +
        '<label class="field"><span>Minimum spend (RM)</span><input type="number" name="min" value="200" min="0"></label>' +
        '<label class="field"><span>Vouchers to issue</span><input type="number" name="issued" value="300" min="1"></label>' +
        '<label class="field"><span>Expected redemption %</span><input type="number" name="red" value="30" min="1" max="100"></label>' +
        '<label class="field"><span>Illustrative incremental revenue share (%)</span><input type="number" name="inc" value="30" min="0" max="100"></label>' +
        '<label class="field"><span>Other campaign costs (RM)</span><input type="number" name="otherCost" value="0" min="0" step="0.01" required></label>' +
        '<div style="grid-column:1/-1" id="camp-est"></div>' +
        '<div style="grid-column:1/-1" class="row"><button class="btn btn-primary" type="submit">Schedule campaign (simulated)</button></div></form></div>' +
        '<div><div class="card"><h3>Points programme</h3><div class="row between"><span class="muted">Earn</span><b>' + esc(pts.earnRate) + '</b></div><div class="row between"><span class="muted">Redeem</span><b>' + esc(pts.redeem) + '</b></div>' +
        '<div class="row between"><span class="muted">Points outstanding</span><b>' + pts.outstanding.toLocaleString() + '</b></div><div class="row between"><span class="muted">Value owed to diners</span><b>' + rm(pts.liabilityRM) + '</b></div>' +
        '<p class="hint mt-1" style="margin-bottom:0">The RM value is an estimated redemption liability; expected redemptions are not yet included in cash-flow forecasts. Points are usable only at Dragon One Dining, not cash, not transferable.</p></div>' +
        '<div class="card soft mt-2 small"><b>Rewards notes</b><ul style="padding-left:18px;margin:6px 0 0;line-height:1.7"><li>Funded by the restaurant, not by JomSplit</li><li>Sample vouchers may be applied automatically on the table bill</li><li>Not cash, not transferable, no cash-out</li><li>New scheduled campaigns do not yet appear in the diner Wallet; Wallet integration is planned</li></ul></div></div></div>' + ILLUS;
    },
    bind: function (c) {
      var f = $('[data-form="camp"]');
      if (!f) return;
      function est() {
        var fields = [[f.val, 'offer value'], [f.min, 'minimum spend'], [f.issued, 'vouchers to issue'],
          [f.red, 'expected redemption'], [f.inc, 'incremental revenue share'], [f.otherCost, 'other campaign costs']];
        var invalid = fields.filter(function (field) {
          return roiNumber(field[0].value) === null || !field[0].validity.valid;
        }).map(function (field) { return field[1]; });
        if (invalid.length) {
          $('#camp-est').innerHTML = '<div class="alert bad mb-2"><b>Incomplete</b> · enter valid ' + esc(invalid.join(', ')) + '.</div>';
          return null;
        }
        var val = roiNumber(f.val.value), min = roiNumber(f.min.value), issued = roiNumber(f.issued.value);
        var red = roiNumber(f.red.value) / 100, inc = roiNumber(f.inc.value), otherCost = roiNumber(f.otherCost.value);
        var redeemed = Math.round(issued * red), cost = redeemed * val, sales = redeemed * Math.max(min, 1) * 1.12;
        if (!isFinite(redeemed) || !isFinite(cost) || !isFinite(sales)) {
          $('#camp-est').innerHTML = '<div class="alert bad mb-2"><b>Incomplete</b> · campaign inputs exceed the supported range.</div>';
          return null;
        }
        var cp = { sales: sales, incrementalPct: inc, margin: 65, cost: cost, otherCost: otherCost }, r = roi(cp);
        $('#camp-est').innerHTML = '<div class="alert ' + (r.status === 'Incomplete' ? 'warn' : r.roi === null ? 'info' : r.roi >= 0 ? 'ok' : 'warn') + ' mb-2"><span class="alert-ico">' + (r.status === 'Incomplete' ? '⚠️' : r.roi === null ? 'ℹ️' : r.roi >= 0 ? '✓' : '⚠️') + '</span><div><b>Projected results (illustrative; not actual campaign performance)</b> · about <b>' + redeemed + '</b> redemptions · voucher cost <b>' + roiAmount(r.voucherCost) + '</b> · other campaign costs <b>' + roiAmount(r.otherCost) + '</b> · total campaign cost <b>' + roiAmount(r.totalCost) + '</b> · incremental gross profit <b>' + roiAmount(r.gross) + '</b> · net incremental profit <b>' + roiProfitAmount(r.net) + '</b> · estimated net ROI <b>' + roiLabel(r) + '</b>.' + (r.roi !== null && r.roi < 0 ? ' Raise the minimum spend or lower the value.' : '') + '</div></div>';
        return { cp: cp, redeemed: redeemed, val: val, min: min, issued: issued, incrementalPct: inc, otherCost: otherCost };
      }
      f.addEventListener('input', est); est();
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var x = est();
        if (!x) return;
        var name = (f.type.value === 'free' ? 'Free item worth RM' + x.val : 'RM' + x.val + ' off') + ' (min. spend RM' + x.min + ')';
        c.setSt(function (s) { s.campaigns = (s.campaigns || []).concat([{ name: name, issued: x.issued, redeemed: 0, cost: 0, otherCost: x.otherCost, sales: 0, incrementalPct: x.incrementalPct, margin: 65, status: 'Scheduled' }]); });
        JS.toast('Campaign scheduled (simulated). Wallet integration is planned; this campaign will not appear in the diner Wallet yet.');
        c.rerender();
      });
    }
  };

  // =========================================================
  // SUBSCRIPTION
  // =========================================================
  P.subscription = {
    title: 'Subscription', sub: 'One simple price per outlet. Diners always use JomSplit free.',
    html: function (c) {
      var m = c.m, n = m.outlets || 2, sub = m.stage === 'subscribed';
      var steps = [['Health Check', m.healthDone !== false], ['30-day free trial', sub || m.stage === 'trial'], ['Value Report', sub], ['Subscribe', sub]];
      return '<div class="funnel-mini" style="margin:0 0 16px">' + steps.map(function (s, i) {
        return (i ? '<span class="arr">→</span>' : '') + '<span class="step"' + (s[1] ? ' style="background:var(--ok-bg);color:var(--ok)"' : '') + '>' + (s[1] ? '✓ ' : '') + s[0] + '</span>';
      }).join('') + '</div>' +
        '<div class="split-2"><div class="card">' +
        (sub ? '<span class="badge ok">Active subscription (simulated)</span>' : '<span class="badge">Free trial · day ' + (m.trialDay || 1) + ' of 30 · ' + JSM.trialLeft(m) + ' days left</span>') +
        '<h2 class="mt-2" style="margin-bottom:4px">JomSplit for restaurants</h2><div class="price-big">RM99 <small class="muted" style="font-size:1rem;font-weight:500">/ outlet / month</small></div>' +
        '<p class="small muted" style="margin-top:0">Illustrative price, pending validation. All core features included. No tiers, no setup fee.</p>' +
        '<div class="row between card soft" style="margin:14px 0"><span>' + n + ' outlet' + (n > 1 ? 's' : '') + ' × RM99</span><b style="font-size:1.2rem">' + rm(99 * n, { dp: 0 }) + ' / month</b></div>' +
        '<ul style="padding-left:18px;line-height:1.9;margin:0" class="small"><li>Group bill splitting by QR, no app download for diners</li><li>Payment reconciliation and settlement matching</li><li><b>Financial Assistant</b>: cash-flow forecast, reserve alerts, scenarios, budget</li><li>Daily closing OCR and data readiness</li><li>Restaurant-funded rewards with ROI, Monthly Merchant Value Report</li><li>Corporate claim verification for diners</li></ul>' +
        '<div class="mt-2">' + (sub ? '<button class="btn btn-ghost" data-cancel-sub>Cancel subscription (demo)</button>' : '<button class="btn btn-primary btn-lg" data-subscribe>Subscribe ' + n + ' outlet' + (n > 1 ? 's' : '') + '</button> <a class="btn btn-ghost" href="value-report.html">See my value report first</a>') + '</div></div>' +
        '<div><div class="card"><h3>What you never pay</h3><ul class="small" style="padding-left:18px;line-height:1.9;margin:0"><li>No fee for your diners</li><li>No commission on your sales or payments</li><li>No money held by JomSplit: payments go from the provider straight to your bank</li></ul></div>' +
        '<div class="card soft mt-2 small"><b>Groups with many outlets</b><p class="muted" style="margin:6px 0 0">Volume discounts may be evaluated for larger groups.</p></div>' +
        '<div class="card soft mt-2 small"><b>Billing in this prototype</b><p class="muted" style="margin:6px 0 0">Simulated. No card is asked for and nothing is charged.</p></div></div></div>';
    },
    bind: function (c) {
      var s = $('[data-subscribe]');
      if (s) s.addEventListener('click', function () {
        var n = c.m.outlets || 2;
        s.parentNode.innerHTML = '<div class="alert info"><span class="alert-ico">🧾</span><div><b>Confirm: ' + n + ' outlet' + (n > 1 ? 's' : '') + ' × RM99 = RM' + 99 * n + '/month (illustrative).</b><br>This is a simulation: no payment details are collected and nothing is charged.' +
          '<div class="row mt-1"><button class="btn btn-sm btn-primary" data-sub-yes>Confirm subscription</button><button class="btn btn-sm btn-ghost" data-sub-no>Cancel</button></div></div></div>';
        $('[data-sub-yes]').addEventListener('click', function () {
          c.m.stage = 'subscribed'; c.auth.set(c.m);
          JS.toast('Subscribed (simulated). Thank you!');
          setTimeout(function () { location.reload(); }, 600);
        });
        $('[data-sub-no]').addEventListener('click', function () { c.rerender(); });
      });
      var x = $('[data-cancel-sub]');
      if (x) x.addEventListener('click', function () { c.m.stage = 'trial'; c.auth.set(c.m); location.reload(); });
    }
  };
})();
