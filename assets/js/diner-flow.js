/* =========================================================
   JomSplit diner app — Scan, Bills (bill → pay → receipt),
   corporate claim and Wallet screens. Everything is simulated:
   no camera, no real OCR, no real payments.
   ========================================================= */
(function () {
  'use strict';
  var D = window.JS_DATA, J = window.JSDiner, I = J.I, S = J.SCREENS, B = J.BINDERS;
  var esc = JS.esc, rm = JS.rm, store = JS.store, app = J.app;
  var LOCKING_STATUSES = ['paid', 'processing', 'retrying'];
  var DN = {}; D.diners.forEach(function (d) { DN[d.id] = d; });

  function rmS(sen) { return rm(sen / 100); }
  function av(id, extra) { var d = DN[id]; return '<span class="av ' + d.cls + (extra ? ' ' + extra : '') + '">' + d.initials + '</span>'; }
  function dname(id) { return id === 'you' ? 'You' : DN[id].name; }
  function $(sel) { return app.querySelector(sel); }
  function $$(sel) { return JS.els(sel, app); }
  function ref(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }

  // keep scroll position when a screen re-renders itself
  function refresh() {
    var sc = $('.app-scroll'); var y = sc ? sc.scrollTop : 0;
    J.render();
    var sc2 = $('.app-scroll'); if (sc2) sc2.scrollTop = y;
  }

  // ---------- Bill state (per bill: 'pos' = Table 8, 'ocr' = paper receipt) ----------
  function billDef(key) { return key === 'ocr' ? D.ocrBill : D.tableBill; }
  function activeKey() { return store.get('activeBill', 'pos'); }

  function equalPercents(ids) {
    var n = ids.length, base = Math.floor(10000 / n) / 100, out = {}, sum = 0;
    ids.forEach(function (id, i) {
      var v = i === n - 1 ? Math.round((100 - sum) * 100) / 100 : base;
      out[id] = v; sum = Math.round((sum + v) * 100) / 100;
    });
    return out;
  }
  function defaultState(key) {
    var b = billDef(key);
    var st = {
      mode: 'item', diners: b.diners.slice(), removed: {}, shares: {}, percents: equalPercents(b.diners),
      custom: {}, voucherOn: true, payer: 'you', phase: 'split', groupOk: {}, payments: {}, joined: true
    };
    b.items.forEach(function (it) { st.shares[it.id] = Object.assign({}, it.share); });
    syncCustom(key, st);
    return st;
  }
  // custom amounts start from an equal split of the CURRENT total so they already add up
  // (re-synced when the total changes, e.g. a duplicate is removed, until the user types)
  function syncCustom(key, st) {
    if (st.customEdited) return false;
    var eq = JSSplit.compute(billDef(key), Object.assign({}, st, { mode: 'equal' }));
    var changed = false;
    st.diners.forEach(function (id) {
      var v = (eq.per[id].total / 100).toFixed(2);
      if (st.custom[id] !== v) { st.custom[id] = v; changed = true; }
    });
    return changed;
  }
  function getState(key) { return store.get('bill:' + key, null); }
  function ensureState(key) { var s = getState(key); if (!s) { s = defaultState(key); saveState(key, s); } return s; }
  function saveState(key, st) { store.set('bill:' + key, st); }
  function hasLockingPayment(st) {
    var payments = st && st.payments || {};
    return (st && st.diners || []).some(function (id) {
      var payment = payments[id];
      return payment && LOCKING_STATUSES.indexOf(payment.status) !== -1;
    });
  }
  function calc(key, st) { return JSSplit.compute(billDef(key), st || ensureState(key)); }
  // always change the LATEST saved state (timers may fire after re-renders)
  function mutate(key, fn) { var s = getState(key); if (!s) return null; fn(s); saveState(key, s); return s; }
  // finish simulated payments that have been "processing" long enough
  function settle(key) {
    var s = getState(key); if (!s) return;
    var now = Date.now(), changed = false;
    Object.keys(s.payments || {}).forEach(function (id) {
      var p = s.payments[id];
      if ((p.status === 'processing' || p.status === 'retrying') && now - (p.at || 0) >= 1500) {
        changed = true;
        if (p.outcome === 'fail') s.payments[id] = { status: 'failed' };
        else {
          var np = { status: 'paid', method: p.method, ref: ref(p.prefix || 'PAY') };
          if (p.outcome === 'duplicate') np.duplicate = ref('PAY');
          s.payments[id] = np;
        }
      }
    });
    if (changed) saveState(key, s);
  }

  // tonight's meal shows up in "Recent meals" on Home once it is added to expenses
  function logMeal(key, st, amt, cat) {
    var meals = store.get('tonightMeals', []).filter(function (m) { return m.key !== key; });
    meals.unshift({ key: key, date: D.demoDate, place: key === 'ocr' ? D.ocrBill.restaurantName : D.tableBill.restaurantName + ' · ' + D.restaurant.outlets[0].short,
      amount: amt, type: cat, split: st.mode === 'full' ? 'You paid all' : st.diners.length + ' pax' + (cat === 'business' ? ' · claim' : '') });
    store.set('tonightMeals', meals);
  }

  function billTitle(key) {
    var b = billDef(key);
    return key === 'ocr' ? b.restaurantName : b.restaurantName + ' · ' + b.table;
  }

  // =========================================================
  // SCAN
  // =========================================================
  var RECEIPT_SVG = (function () {
    var b = D.ocrBill, y = 74, lines = '';
    b.items.forEach(function (it) {
      lines += '<text x="16" y="' + y + '">' + esc(it.name.replace(' (shared)', '')) + '</text><text x="184" y="' + y + '" text-anchor="end">' + it.price.toFixed(2) + '</text>';
      y += 17;
    });
    var tot = b.items.reduce(function (s, it) { return s + it.price; }, 0);
    return '<svg viewBox="0 0 200 ' + (y + 46) + '" style="width:72%;display:block;margin:0 auto;filter:drop-shadow(0 6px 14px rgba(0,0,0,.3))" role="img" aria-label="Sample paper receipt">' +
      '<rect width="200" height="' + (y + 46) + '" fill="#fffdf6"/><g font-family="Courier New, monospace" font-size="9.5" fill="#333">' +
      '<text x="100" y="20" text-anchor="middle" font-weight="700">KEDAI MAKAN AH SENG</text><text x="100" y="33" text-anchor="middle">(fictional) · Petaling Jaya</text>' +
      '<text x="16" y="52">08/12/2026 19:58   #118</text>' + lines +
      '<line x1="16" x2="184" y1="' + (y - 6) + '" y2="' + (y - 6) + '" stroke="#999" stroke-dasharray="3 2"/>' +
      '<text x="16" y="' + (y + 10) + '" font-weight="700">TOTAL</text><text x="184" y="' + (y + 10) + '" text-anchor="end" font-weight="700">RM' + tot.toFixed(2) + '</text>' +
      '<text x="100" y="' + (y + 32) + '" text-anchor="middle">TERIMA KASIH</text></g></svg>';
  })();

  S.scan = function (arg) {
    var receipt = arg === 'receipt';
    var head = '<h1 class="page-title">Scan</h1>' +
      '<div class="seg mb-2"><button class="' + (!receipt ? 'active' : '') + '" data-goto="scan">Table QR</button>' +
      '<button class="' + (receipt ? 'active' : '') + '" data-goto="scan/receipt">Paper receipt</button></div>';

    if (!receipt) {
      return J.tabScreen('scan', head +
        '<div class="scanner" id="qr-box"><span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>' +
        '<span class="scan-line"></span><div id="qr-msg" class="center" style="color:#cfe6f3;font-size:.82rem;padding:0 30px">Point your camera at the QR code on your table</div></div>' +
        '<button class="btn btn-primary btn-lg btn-block mt-2" data-scan-qr>Simulate scanning the Table 8 QR</button>' +
        '<p class="fine">Demo: no camera is used. In real life the table QR opens this bill in any phone browser, with <b>no app download</b>.</p>' +
        '<div class="card soft mt-2 row nowrap"><div class="icon">' + I.receipt + '</div><div class="grow small">Eating somewhere without JomSplit? <a href="#scan/receipt">Scan the paper receipt</a> and split it the same way.</div></div>');
    }

    var ocr = store.get('ocrScan', null);
    var body;
    if (!ocr) {
      body = '<label class="upload" for="ocr-file"><div class="icon" style="margin:0 auto 10px">' + I.camera + '</div>' +
        '<b>Take a photo or upload a receipt</b><div class="small muted">JPG or PNG · stays on your device</div>' +
        '<input id="ocr-file" type="file" accept="image/*" capture="environment" class="hidden"></label>' +
        '<button class="btn btn-outline btn-block mt-2" data-ocr-sample>Use the sample receipt</button>' +
        '<p class="fine">The MVP path supports manual receipt OCR and standalone table billing; direct POS integration is outside the launch cost case. OCR is <b>simulated</b> here and always returns the sample receipt’s items.</p>';
    } else {
      var rows = D.ocrBill.items.map(function (it) {
        var edited = (ocr.edits || {})[it.id] || {};
        var low = it.conf < 80;
        return '<div class="list-row" style="cursor:default"><div class="grow"><input type="text" data-ocr-name="' + it.id + '" value="' + esc(edited.name || it.name) + '" style="padding:8px 10px;font-size:.85rem">' +
          '<div class="sub mt-1">' + (low ? '<span class="badge warn">' + it.conf + '% sure, please check</span>' : '<span class="badge ok">' + it.conf + '% sure</span>') + '</div></div>' +
          '<div style="width:92px"><input type="number" step="0.01" min="0" data-ocr-price="' + it.id + '" value="' + (edited.price != null ? edited.price : it.price.toFixed(2)) + '" style="padding:8px 10px;font-size:.85rem;text-align:right"></div></div>';
      }).join('');
      body = '<div class="row between mb-1"><b>' + esc(D.ocrBill.restaurantName) + '</b><span class="badge sim">OCR simulated</span></div>' +
        '<p class="small muted">We read ' + D.ocrBill.items.length + ' items. Fix anything that looks wrong. Low-confidence lines are marked.</p>' +
        '<div class="list">' + rows + '</div>' +
        '<div class="row between mt-2"><span class="muted small">Receipt total</span><b class="num" id="ocr-total"></b></div>' +
        '<button class="btn btn-primary btn-lg btn-block mt-2" data-ocr-go>Looks right: split with friends</button>' +
        '<button class="btn btn-ghost btn-block" data-ocr-reset>Scan a different receipt</button>';
    }
    return J.tabScreen('scan', head + '<div id="ocr-area">' + body + '</div>');
  };

  function ocrTotal() {
    var t = 0;
    $$('[data-ocr-price]').forEach(function (i) { t += Number(i.value) || 0; });
    var el = $('#ocr-total'); if (el) el.textContent = rm(t);
  }

  B.scan = function (arg) {
    var qr = $('[data-scan-qr]');
    if (qr) qr.addEventListener('click', function () {
      qr.disabled = true; $('#qr-msg').textContent = 'Reading QR…';
      J.later(function () {
        var b = D.tableBill;
        J.sheet('<div class="row nowrap mb-2"><div class="icon ok">' + I.store + '</div><div><b>' + esc(b.restaurantName) + '</b><div class="small muted">' + esc(b.outletName) + ' · ' + esc(b.table) + ' · Bill ' + esc(b.billNo) + '</div></div></div>' +
          '<div class="row mb-2">' + b.diners.map(function (id) { return av(id); }).join('') + '<span class="small muted">Mei Ling, Jason and Arjun have joined</span></div>' +
          '<div class="alert info mb-2"><span class="alert-ico">🧾</span><div>' + b.items.length + ' items are in this sample JomSplit table bill (simulated; no live POS link). You can pay the whole bill or split it with the group.</div></div>' +
          '<button class="btn btn-primary btn-lg btn-block" data-sheet-go="split">Split with the group</button>' +
          '<button class="btn btn-outline btn-block mt-1" data-sheet-go="full">I’ll pay the full bill</button>');
        JS.els('[data-sheet-go]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var st = ensureState('pos');
            if (btn.getAttribute('data-sheet-go') === 'full' && st.phase === 'split') { st.mode = 'full'; saveState('pos', st); }
            store.set('activeBill', 'pos');
            J.go('bill');
          });
        });
      }, 1100);
    });

    // OCR
    function startOcr(previewUrl) {
      var area = $('#ocr-area');
      area.innerHTML = '<div class="scanner" style="aspect-ratio:3/4;background:#24323c">' +
        (previewUrl ? '<img src="' + previewUrl + '" alt="Your receipt photo" style="max-width:80%;max-height:90%;border-radius:6px">' : RECEIPT_SVG) +
        '<span class="scan-line"></span></div><p class="center small muted mt-1">Reading items, prices and totals… <span class="badge sim">simulated</span></p>';
      J.later(function () { store.set('ocrScan', { at: Date.now(), edits: {} }); refresh(); }, 1900);
    }
    var file = $('#ocr-file');
    if (file) file.addEventListener('change', function () {
      if (file.files && file.files[0]) startOcr(URL.createObjectURL(file.files[0]));
    });
    var smp = $('[data-ocr-sample]'); if (smp) smp.addEventListener('click', function () { startOcr(null); });

    if ($('[data-ocr-price]')) {
      ocrTotal();
      $$('[data-ocr-price],[data-ocr-name]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var o = store.get('ocrScan', { edits: {} }); o.edits = o.edits || {};
          var id = inp.getAttribute('data-ocr-price') || inp.getAttribute('data-ocr-name');
          o.edits[id] = o.edits[id] || {};
          if (inp.hasAttribute('data-ocr-price')) o.edits[id].price = inp.value; else o.edits[id].name = inp.value;
          store.set('ocrScan', o); ocrTotal();
        });
      });
      $('[data-ocr-go]').addEventListener('click', function () {
        // apply edits to the OCR bill used by the split engine
        var o = store.get('ocrScan', { edits: {} });
        D.ocrBill.items.forEach(function (it) {
          var e = (o.edits || {})[it.id] || {};
          if (e.name) it.name = e.name;
          if (e.price != null && e.price !== '' && !isNaN(Number(e.price))) it.price = Math.round(Number(e.price) * 100) / 100;
        });
        store.remove('bill:ocr'); ensureState('ocr');
        store.set('activeBill', 'ocr');
        J.go('bill');
      });
      $('[data-ocr-reset]').addEventListener('click', function () { store.remove('ocrScan'); store.remove('bill:ocr'); refresh(); });
    }
  };

  // re-apply OCR edits on page load so the OCR bill matches what the diner saw
  (function applyOcrEdits() {
    var o = store.get('ocrScan', null); if (!o) return;
    D.ocrBill.items.forEach(function (it) {
      var e = (o.edits || {})[it.id] || {};
      if (e.name) it.name = e.name;
      if (e.price != null && e.price !== '' && !isNaN(Number(e.price))) it.price = Math.round(Number(e.price) * 100) / 100;
    });
  })();

  // =========================================================
  // BILLS LIST
  // =========================================================
  function statusOf(key) {
    var st = getState(key);
    if (!st) return { label: 'Not joined', cls: 'grey' };
    var all = st.diners.every(function (id) { return st.payments[id] && st.payments[id].status === 'paid'; });
    if (all) return { label: 'Fully paid', cls: 'ok' };
    if (st.payments.you && st.payments.you.status === 'paid') return { label: 'You paid · others pending', cls: 'warn' };
    if (st.phase === 'confirmed') return { label: 'Ready to pay', cls: '' };
    return { label: 'Splitting', cls: '' };
  }
  S.bills = function () {
    var pos = statusOf('pos'), ocrSt = getState('ocr');
    var cur = '<a class="list-row" href="' + (getState('pos') ? '#bill' : '#scan') + '" data-active="pos"><div class="icon">' + I.store + '</div><div class="grow"><div class="title">Dragon One Dining · Table 8</div>' +
      '<div class="sub">SS15 Subang · tonight 7:42 pm · ' + rm(calc('pos', getState('pos') || defaultState('pos')).total / 100) + '</div></div><span class="badge ' + pos.cls + '">' + pos.label + '</span></a>';
    if (ocrSt) {
      var o = statusOf('ocr');
      cur += '<a class="list-row" href="#bill" data-active="ocr"><div class="icon">' + I.receipt + '</div><div class="grow"><div class="title">' + esc(D.ocrBill.restaurantName) + '</div>' +
        '<div class="sub">Paper receipt (OCR) · ' + rm(calc('ocr').total / 100) + '</div></div><span class="badge ' + o.cls + '">' + o.label + '</span></a>';
    }
    var past = D.dinerFinance.recentMeals.map(function (m) {
      return '<button class="list-row" data-toast="Past receipt for ' + esc(m.place) + ' (demo)"><div class="icon">' + I.bills + '</div><div class="grow"><div class="title">' + esc(m.place) + '</div>' +
        '<div class="sub">' + J.fmtDate(m.date) + ' · ' + esc(m.split) + '</div></div><div class="amt">' + rm(m.amount) + '</div></button>';
    }).join('');
    return J.tabScreen('bills',
      '<h1 class="page-title">Bills</h1><p class="muted small">Your shared bills, payments and receipts.</p>' +
      '<div class="section-title"><h3>Open now</h3></div><div class="list">' + cur + '</div>' +
      '<div class="row mt-2"><a class="btn btn-soft btn-sm" href="#scan">' + I.scan.replace('<svg', '<svg width="16" height="16"') + ' Scan table QR</a>' +
      '<a class="btn btn-soft btn-sm" href="#scan/receipt">' + I.camera.replace('<svg', '<svg width="16" height="16"') + ' Scan paper receipt</a></div>' +
      '<div class="section-title"><h3>Earlier this month</h3></div><div class="list">' + past + '</div>');
  };
  B.bills = function () {
    $$('[data-active]').forEach(function (a) {
      a.addEventListener('click', function () {
        var k = a.getAttribute('data-active');
        if (k === 'pos' && !getState('pos')) return; // goes to scan
        store.set('activeBill', k);
      });
    });
  };

  // =========================================================
  // BILL (split)
  // =========================================================
  var MODES = [['item', 'By item'], ['equal', 'Equal'], ['percent', '%'], ['custom', 'Custom']];

  function summaryHTML(key, st, r) {
    var b = billDef(key);
    var lines = '<div class="kv"><span>Subtotal (' + r.items.length + ' items)</span><span class="num">' + rmS(r.subtotal) + '</span></div>';
    if (r.charges.serviceChargePct) lines += '<div class="kv"><span>Service charge ' + r.charges.serviceChargePct + '%</span><span class="num">' + rmS(r.serviceCharge) + '</span></div>';
    if (r.charges.sstPct) lines += '<div class="kv"><span>SST ' + r.charges.sstPct + '%</span><span class="num">' + rmS(r.sst) + '</span></div>';
    if (b.voucher) lines += '<div class="kv"><span>Voucher ' + esc(b.voucher.code) + ' <span class="badge ok">restaurant-funded</span></span><span class="num">' + (r.discount ? '−' + rmS(r.discount) : rmS(0)) + '</span></div>';
    lines += '<div class="kv total"><span>' + (key === 'ocr' ? 'Receipt total' : 'Table total') + '</span><span class="num">' + rmS(r.total) + '</span></div>';

    var people = st.diners.map(function (id) {
      return '<div class="list-row" style="cursor:default">' + av(id) + '<div class="grow"><div class="title">' + dname(id) + '</div></div><div class="amt">' + rmS(r.per[id].total) + '</div></div>';
    }).join('');
    var status = r.ok
      ? '<div class="alert ok mt-1"><span class="alert-ico">✓</span><div>Shares add up exactly to <b>' + rmS(r.total) + '</b>.</div></div>'
      : '<div class="alert bad mt-1"><span class="alert-ico">!</span><div>' + esc(r.error || 'Shares don’t add up yet.') + '</div></div>';
    return '<div class="card flat" style="padding:14px 16px">' + lines + '</div>' +
      '<div class="section-title"><h3>Each person pays</h3><a href="#" data-breakdown>Breakdown</a></div>' +
      '<div class="list">' + people + '</div>' + status +
      '<p class="hint mt-1">Illustrative split calculation; figures are subject to pilot validation. Charges and the voucher are shared in proportion to what each person had.</p>';
  }

  S.bill = function () {
    var key = activeKey();
    var st = getState(key);
    if (!st) return J.stackScreen('Bill', 'bills', '<div class="placeholder">No bill open. <a href="#scan">Scan a table QR</a> first.</div>');
    if (st.phase === 'split' && syncCustom(key, st)) saveState(key, st);
    var b = billDef(key), r = calc(key, st);
    var locked = st.phase !== 'split';
    var paymentLocked = hasLockingPayment(st);
    var my = r.per.you.total;

    var head = '<div class="card flat row nowrap" style="padding:14px"><div class="icon">' + (key === 'ocr' ? I.receipt : I.store) + '</div><div class="grow">' +
      '<b>' + esc(b.restaurantName) + '</b><div class="small muted">' + (key === 'ocr' ? 'Paper receipt · OCR (simulated)' : esc(b.outletName) + ' · ' + esc(b.table) + ' · sample JomSplit bill') + '</div></div></div>' +
      '<div class="row mt-2 mb-2">' + st.diners.map(function (id) { return av(id); }).join('') + '<span class="small muted">' + st.diners.length + ' people at this bill</span></div>';

    var dup = r.duplicates.map(function (it) {
      return '<div class="alert warn mb-2"><span class="alert-ico">⚠️</span><div><b>Possible duplicate:</b> “' + esc(it.name) + '” appears twice (' + rm(it.price) + '). Nobody claimed the second one.' +
        '<div class="mt-1"><button class="btn btn-sm btn-outline" data-remove-dup="' + it.id + '">Ask staff to remove it</button></div></div></div>';
    }).join('');

    if (locked || paymentLocked) {
      return J.stackScreen(billTitle(key), 'bills', head +
        (paymentLocked
          ? '<div class="alert warn mb-2"><span class="alert-ico">⚠️</span><div>Split locked – a payment is in progress or has already been made.</div></div>'
          : '<div class="alert ok mb-2"><span class="alert-ico">✓</span><div>The group confirmed the split (' + esc(modeLabel(st.mode)) + '). Your share is <b>' + rmS(my) + '</b>.</div></div>') +
        summaryHTML(key, st, r) +
        (locked ? '<a class="btn btn-primary btn-lg btn-block mt-2" href="#pay">Go to payment</a>' : '') +
        (paymentLocked ? '<button class="btn btn-ghost btn-block" data-reopen disabled>Change the split</button>' : '<button class="btn btn-ghost btn-block" data-reopen>Change the split</button>'));
    }

    var seg = '<div class="seg mb-2">' + MODES.map(function (m) {
      return '<button class="' + (st.mode === m[0] ? 'active' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>';
    }).join('') + '</div>';

    var body = '';
    if (st.mode === 'full') {
      body = '<div class="alert info mb-2"><span class="alert-ico">🙋</span><div>You’re paying the <b>whole bill</b>. Your friends pay nothing through JomSplit. <a href="#" data-mode-link="item">Split it instead</a></div></div>';
    } else if (st.mode === 'equal') {
      body = '<div class="alert info mb-2"><span class="alert-ico">=</span><div>Everyone pays the same share of the total, including charges and the voucher.</div></div>';
    } else if (st.mode === 'item') {
      body = '<p class="small muted">Tap who shared each dish. Tap again for a bigger portion (×2, ×3). A fourth tap removes them.</p><div class="list mb-2">' +
        b.items.filter(function (it) { return !st.removed[it.id]; }).map(function (it) {
          var sh = st.shares[it.id] || {};
          var tot = st.diners.reduce(function (s, id) { return s + (sh[id] || 0); }, 0);
          return '<div class="item-row' + (tot ? '' : ' bad') + '"><div class="row between nowrap"><span class="title" style="font-weight:600;font-size:.88rem">' + esc(it.name) + '</span><span class="amt num">' + rm(it.price) + '</span></div>' +
            '<div class="row mt-1" style="gap:6px">' + st.diners.map(function (id) {
              var n = sh[id] || 0;
              return '<button class="pchip ' + (n ? 'on' : 'off') + '" data-portion="' + it.id + ':' + id + '">' + av(id) + (id === 'you' ? 'You' : DN[id].name.split(' ')[0]) + (n > 1 ? ' ×' + n : '') + '</button>';
            }).join('') + (tot ? '' : '<span class="badge bad">Unassigned</span>') + (it.duplicateOf ? '<span class="badge warn">Duplicate?</span>' : '') + '</div></div>';
        }).join('') + '</div>';
    } else if (st.mode === 'percent') {
      body = '<p class="small muted">Enter each person’s percentage of the total.</p><div class="list mb-2">' + st.diners.map(function (id) {
        return '<div class="list-row" style="cursor:default">' + av(id) + '<div class="grow title">' + dname(id) + '</div><div style="width:110px" class="row nowrap"><input type="number" step="0.01" min="0" max="100" data-pct="' + id + '" value="' + esc(st.percents[id]) + '" style="padding:8px 10px;text-align:right"><span>%</span></div></div>';
      }).join('') + '</div>';
    } else if (st.mode === 'custom') {
      body = '<p class="small muted">Type an amount for each person. They must add up to the table total.</p><div class="list mb-2">' + st.diners.map(function (id) {
        return '<div class="list-row" style="cursor:default">' + av(id) + '<div class="grow title">' + dname(id) + '</div><div style="width:120px" class="row nowrap"><span class="small">RM</span><input type="number" step="0.01" min="0" data-cust="' + id + '" value="' + esc(st.custom[id]) + '" style="padding:8px 10px;text-align:right"></div></div>';
      }).join('') + '</div>' +
        (st.customEdited ? '<button class="btn btn-sm btn-ghost mb-2" data-cust-reset>Reset to equal amounts</button>' : '');
    }

    return J.stackScreen(billTitle(key), 'bills', head + dup + seg + body +
      '<div id="bill-summary">' + summaryHTML(key, st, r) + '</div>' +
      '<button class="btn btn-primary btn-lg btn-block mt-2" data-confirm ' + (r.ok ? '' : 'disabled') + '>Confirm my share · <span data-my>' + rmS(my) + '</span></button>' +
      (st.mode !== 'full' ? '<button class="btn btn-ghost btn-block" data-mode-link="full">I’ll pay the full bill instead</button>' : ''),
      '<span class="badge sim">simulated</span>');
  };

  function modeLabel(m) { return { item: 'by item', equal: 'equal', percent: 'percentage', custom: 'custom amounts', full: 'you pay the full bill' }[m] || m; }

  B.bill = function () {
    var key = activeKey(), st = getState(key);
    if (!st) return;
    function save() { saveState(key, st); }
    function updateSummary() {
      var r = calc(key, st);
      $('#bill-summary').innerHTML = summaryHTML(key, st, r);
      var c = $('[data-confirm]'); if (c) { c.disabled = !r.ok; c.querySelector('[data-my]').textContent = rmS(r.per.you.total); }
      bindBreakdown();
    }
    function bindBreakdown() {
      var bd = $('[data-breakdown]');
      if (bd) bd.addEventListener('click', function (e) {
        e.preventDefault();
        var r = calc(key, st);
        J.sheet('<h3>Breakdown per person</h3><div class="table-wrap"><table class="table"><thead><tr><th></th><th class="num">Items</th><th class="num">SC</th><th class="num">SST</th><th class="num">Voucher</th><th class="num">Pays</th></tr></thead><tbody>' +
          st.diners.map(function (id) {
            var p = r.per[id];
            return '<tr><td>' + dname(id) + '</td><td class="num">' + (p.subtotal / 100).toFixed(2) + '</td><td class="num">' + (p.serviceCharge / 100).toFixed(2) + '</td><td class="num">' + (p.sst / 100).toFixed(2) + '</td><td class="num">−' + (p.discount / 100).toFixed(2) + '</td><td class="num"><b>' + (p.total / 100).toFixed(2) + '</b></td></tr>';
          }).join('') +
          '<tr class="total"><td>Total</td><td class="num">' + (r.subtotal / 100).toFixed(2) + '</td><td class="num">' + (r.serviceCharge / 100).toFixed(2) + '</td><td class="num">' + (r.sst / 100).toFixed(2) + '</td><td class="num">−' + (r.discount / 100).toFixed(2) + '</td><td class="num">' + (r.total / 100).toFixed(2) + '</td></tr></tbody></table></div>' +
          '<p class="hint mt-1">Rounded to the sen. Leftover sen go to the largest remainders so every column adds up exactly.</p>');
      });
    }
    bindBreakdown();

    $$('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { st.mode = b.getAttribute('data-mode'); save(); refresh(); });
    });
    $$('[data-mode-link]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); st.mode = a.getAttribute('data-mode-link'); save(); refresh(); });
    });
    $$('[data-portion]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-portion').split(':');
        var sh = st.shares[p[0]] = st.shares[p[0]] || {};
        sh[p[1]] = ((sh[p[1]] || 0) + 1) % 4;
        save(); refresh();
      });
    });
    $$('[data-pct]').forEach(function (inp) {
      inp.addEventListener('input', function () { st.percents[inp.getAttribute('data-pct')] = inp.value; save(); updateSummary(); });
    });
    $$('[data-cust]').forEach(function (inp) {
      inp.addEventListener('input', function () { st.custom[inp.getAttribute('data-cust')] = inp.value; st.customEdited = true; save(); updateSummary(); });
    });
    var cr = $('[data-cust-reset]');
    if (cr) cr.addEventListener('click', function () { st.customEdited = false; syncCustom(key, st); save(); refresh(); });
    $$('[data-remove-dup]').forEach(function (b) {
      b.addEventListener('click', function () {
        b.disabled = true; b.textContent = 'Waiting for staff…';
        var itemId = b.getAttribute('data-remove-dup');
        J.later(function () {
          mutate(key, function (s) { s.removed[itemId] = true; });
          JS.toast('Staff removed the duplicate item (simulated)');
          refresh();
        }, 1200);
      });
    });
    var re = $('[data-reopen]');
    if (re) re.addEventListener('click', function () {
      var latest = getState(key) || st;
      if (hasLockingPayment(latest)) { JS.toast('Split locked – a payment is in progress or has already been made.'); return; }
      latest.phase = 'split'; latest.groupOk = {};
      saveState(key, latest); refresh();
    });

    var c = $('[data-confirm]');
    if (c) c.addEventListener('click', function () {
      var r = calc(key, st); if (!r.ok) return;
      var others = st.mode === 'full' ? [] : st.diners.filter(function (id) { return id !== 'you'; });
      J.sheet('<h3>Group confirmation</h3><p class="small muted">Everyone checks their own share before anyone pays.</p><div class="list" id="gc-list">' +
        st.diners.map(function (id) {
          var waiting = id !== 'you' && others.indexOf(id) > -1;
          return '<div class="list-row" style="cursor:default">' + av(id) + '<div class="grow title">' + dname(id) + '</div><span class="amt">' + rmS(r.per[id].total) + '</span>' +
            '<span class="badge ' + (waiting ? 'grey' : 'ok') + '" data-gc="' + id + '">' + (waiting ? 'Checking…' : '✓ Confirmed') + '</span></div>';
        }).join('') + '</div><div id="gc-done" class="hidden"><div class="alert ok mt-2"><span class="alert-ico">✓</span><div>Everyone confirmed. Each person now pays their own share directly to the restaurant.</div></div>' +
        '<a class="btn btn-primary btn-lg btn-block mt-2" href="#pay">Pay my share · ' + rmS(r.per.you.total) + '</a></div>');
      others.forEach(function (id, i) {
        J.later(function () { var bdg = document.querySelector('[data-gc="' + id + '"]'); if (bdg) { bdg.className = 'badge ok'; bdg.textContent = '✓ Confirmed'; } }, 700 * (i + 1));
      });
      J.later(function () {
        mutate(key, function (s) { s.phase = 'confirmed'; s.groupOk = {}; });
        var d = document.getElementById('gc-done'); if (d) d.classList.remove('hidden');
      }, 700 * (others.length + 1));
    });
  };

  // =========================================================
  // PAY
  // =========================================================
  function initOthers(st) {
    if (st.othersInit) return;
    st.othersInit = true;
    st.payments = st.payments || {};
    if (st.mode === 'full') {
      st.diners.forEach(function (id) { if (id !== 'you' && !st.payments[id]) st.payments[id] = { status: 'paid', nothing: true }; });
      return;
    }
    var seq = ['paid', 'pending', 'failed'];
    st.diners.filter(function (id) { return id !== 'you'; }).forEach(function (id, i) {
      var s = seq[i % 3];
      if (!st.payments[id]) st.payments[id] = s === 'paid' ? { status: 'paid', method: 'DuitNow QR', ref: ref('DN') } : { status: s };
    });
  }

  S.pay = function () {
    var key = activeKey();
    settle(key);
    var st = getState(key);
    if (!st || st.phase === 'split') return J.stackScreen('Pay', 'bill', '<div class="placeholder">Confirm the split first. <a href="#bill">Back to the bill</a></div>');
    initOthers(st); saveState(key, st);
    var b = billDef(key), r = calc(key, st);
    var my = r.per.you.total;
    var me = st.payments.you || { status: 'none' };
    var method = st.method || 'duitnow';
    var outcome = st.demoOutcome || 'success';

    var hero = '<div class="hero-card"><div class="label">Your share · ' + esc(billTitle(key)) + '</div><div class="big num mt-1">' + rmS(my) + '</div>' +
      '<div class="sub">Paid directly to ' + esc(b.restaurantName) + (b.standalone ? ' via its DuitNow QR (standalone billing)' : '') + ', not to JomSplit</div></div>';

    var payBlock = '';
    if (me.status === 'paid') {
      payBlock = '<div class="alert ok mt-2"><span class="alert-ico">✓</span><div><b>Payment confirmed by your provider</b> (simulated)<br>' + esc(me.method) + ' · Ref ' + esc(me.ref) + '</div></div>' +
        (me.duplicate ? '<div class="alert warn mt-1"><span class="alert-ico">⚠️</span><div><b>Duplicate payment detected.</b> A second ' + rmS(my) + ' (ref ' + esc(me.duplicate) + ') was flagged. The restaurant counts only one, and your provider refunds the extra one (simulated).</div></div>' : '') +
        '<a class="btn btn-primary btn-block mt-2" href="#receipt">View my receipt</a>';
    } else if (me.status === 'processing') {
      payBlock = '<div class="card mt-2 center"><div class="spinner" style="margin:6px auto 10px"></div><b>Waiting for your bank or e-wallet…</b><div class="small muted">Authorised provider (simulated)</div></div>';
    } else {
      payBlock = (me.status === 'failed' ? '<div class="alert bad mt-2"><span class="alert-ico">✕</span><div><b>Payment failed:</b> declined by your bank (simulated). No money was taken. Try again or choose another method.</div></div>' : '') +
        '<div class="section-title"><h3>Pay with</h3><span class="badge sim">authorised provider · simulated</span></div>' +
        D.paymentMethods.map(function (m) {
          return '<button class="pick' + (method === m.id ? ' on' : '') + '" data-method="' + m.id + '"><span class="icon">' + I.wallet + '</span><span class="grow" style="text-align:left"><b style="font-size:.9rem">' + esc(m.name) + '</b><br><span class="small muted">' + esc(m.note) + '</span></span><span class="radio' + (method === m.id ? ' on' : '') + '"></span></button>';
        }).join('') +
        '<div class="card soft mt-1" style="padding:12px 14px"><div class="small" style="font-weight:600;margin-bottom:6px">Demo: choose what happens</div><div class="seg">' +
        [['success', 'Success'], ['fail', 'Fails'], ['duplicate', 'Paid twice']].map(function (o) { return '<button class="' + (outcome === o[0] ? 'active' : '') + '" data-outcome="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<button class="btn btn-primary btn-lg btn-block mt-2" data-pay>Pay ' + rmS(my) + '</button>' +
        '<p class="fine">JomSplit never holds your money. It only receives the payment status from the provider to match it to the bill. No JomSplit fee for diners.</p>';
    }

    // group board
    var paidSen = 0;
    var board = st.diners.map(function (id) {
      var p = st.payments[id] || { status: 'none' };
      var amt = r.per[id].total;
      if (p.status === 'paid') paidSen += amt;
      var badge = p.status === 'paid' ? (amt === 0 ? '<span class="badge grey">Nothing to pay</span>' : '<span class="badge ok">✓ Paid</span>')
        : p.status === 'failed' ? '<span class="badge bad">Failed</span>'
        : p.status === 'processing' ? '<span class="badge">Paying…</span>'
        : p.status === 'retrying' ? '<span class="badge">Retrying…</span>'
        : '<span class="badge warn">Pending</span>';
      var act = (id !== 'you' && (p.status === 'pending' || p.status === 'failed')) ? '<button class="btn btn-sm btn-outline" data-remind="' + id + '">Remind</button>' : '';
      return '<div class="list-row" style="cursor:default">' + av(id) + '<div class="grow"><div class="title">' + dname(id) + '</div>' +
        '<div class="sub">' + (p.ref ? esc(p.method) + ' · ' + esc(p.ref) : p.status === 'failed' ? 'Bank declined, not charged' : (amt === 0 && id !== 'you') ? 'Covered by you' : 'Waiting') + '</div></div>' +
        '<div class="right"><div class="amt">' + rmS(amt) + '</div>' + badge + '</div>' + act + '</div>';
    }).join('');
    var outstanding = r.total - paidSen;
    var allPaid = outstanding === 0;
    var pct = r.total ? Math.round(paidSen / r.total * 100) : 100;

    return J.stackScreen('Pay', 'bill', hero + payBlock +
      '<div class="section-title"><h3>Table payment status</h3><span class="badge sim">Simulated</span></div>' +
      '<div class="card flat" style="padding:12px 14px"><div class="row between"><span class="small">Paid ' + rmS(paidSen) + ' of ' + rmS(r.total) + '</span><b class="small" style="color:' + (allPaid ? 'var(--ok)' : 'var(--warn)') + '">' + (allPaid ? 'Nothing outstanding' : rmS(outstanding) + ' outstanding') + '</b></div>' +
      '<div class="progress mt-1"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="list mt-1">' + board + '</div>' +
      (allPaid ? '<div class="alert ok mt-2"><span class="alert-ico">✓</span><div><b>' + esc(billTitle(key)) + ' is fully paid and reconciled.</b> The restaurant’s dashboard shows RM0.00 outstanding for this bill.</div></div><a class="btn btn-primary btn-block mt-2" href="#home">OK</a>' : '<p class="hint mt-1">Reminders and payment requests go through the authorised provider. Restaurant staff can see unpaid shares too.</p>'));
  };

  B.pay = function () {
    var key = activeKey(), st = getState(key);
    if (!st) return;
    function save() { saveState(key, st); }
    $$('[data-method]').forEach(function (b) { b.addEventListener('click', function () { st.method = b.getAttribute('data-method'); save(); refresh(); }); });
    $$('[data-outcome]').forEach(function (b) { b.addEventListener('click', function () { st.demoOutcome = b.getAttribute('data-outcome'); save(); refresh(); }); });
    var pay = $('[data-pay]');
    if (pay) pay.addEventListener('click', function () {
      var m = D.paymentMethods.filter(function (x) { return x.id === (st.method || 'duitnow'); })[0];
      var outcome = st.demoOutcome || 'success';
      mutate(key, function (s) {
        s.payments.you = { status: 'processing', at: Date.now(), outcome: outcome, method: m.name, prefix: 'PAY' };
        s.demoOutcome = 'success';
      });
      refresh();
      J.later(function () {
        refresh();
        var p = (getState(key).payments || {}).you || {};
        JS.toast(p.status === 'failed' ? 'Payment failed (simulated)' : p.duplicate ? 'Paid, duplicate flagged (simulated)' : 'Payment confirmed (simulated)');
      }, 1650);
    });
    $$('[data-remind]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-remind');
        mutate(key, function (s) {
          var wasFailed = s.payments[id].status === 'failed';
          s.payments[id] = { status: wasFailed ? 'retrying' : 'processing', at: Date.now(), outcome: 'success',
            method: wasFailed ? 'Online banking' : 'E-wallet', prefix: wasFailed ? 'OB' : 'EW' };
        });
        JS.toast('Payment request sent to ' + DN[id].name + ' via their provider (simulated)');
        refresh();
        J.later(refresh, 1650);
      });
    });
  };

  // =========================================================
  // RECEIPT
  // =========================================================
  S.receipt = function (arg, user) {
    var key = activeKey(), st = getState(key);
    if (!st || !st.payments.you || st.payments.you.status !== 'paid') return J.stackScreen('Receipt', 'bills', '<div class="placeholder">No paid bill yet. <a href="#bills">Go to Bills</a></div>');
    var b = billDef(key), r = calc(key, st), me = r.per.you, p = st.payments.you;
    var cat = st.category || 'personal';
    var added = !!st.addedToExpenses;
    var claim = store.get('claim', null);
    var claimed = claim && claim.billNo === b.billNo;

    var mine = '';
    if (st.mode === 'item') {
      mine = r.items.filter(function (it) { return r.itemShares[it.id] && r.itemShares[it.id].you > 0; }).map(function (it) {
        var part = r.itemShares[it.id].you;
        var shared = Object.keys(r.itemShares[it.id]).filter(function (id) { return r.itemShares[it.id][id] > 0; }).length > 1;
        return '<div class="kv"><span>' + esc(it.name) + (shared ? ' <span class="hint">(your portion)</span>' : '') + '</span><span class="num">' + (part / 100).toFixed(2) + '</span></div>';
      }).join('');
    } else {
      mine = '<div class="kv"><span>Your share of the bill (' + esc(modeLabel(st.mode)) + ')</span><span class="num">' + (me.subtotal / 100).toFixed(2) + '</span></div>';
    }

    var points = Math.floor(me.total / 100);
    return J.stackScreen('Receipt', 'pay',
      '<div class="receipt">' +
      '<div class="center"><div class="icon ok" style="margin:0 auto 8px">' + I.shield + '</div><b>' + esc(b.restaurantName) + '</b><div class="small muted">' + esc(key === 'ocr' ? 'Paper receipt · standalone billing' : b.outletName + ' · ' + b.table) + '</div>' +
      '<div class="hint">Bill ' + esc(b.billNo) + ' · 8 Dec 2026</div></div><div class="rc-sep"></div>' +
      mine + '<div class="rc-sep"></div>' +
      '<div class="kv"><span>Items subtotal</span><span class="num">' + (me.subtotal / 100).toFixed(2) + '</span></div>' +
      (me.serviceCharge ? '<div class="kv"><span>Service charge</span><span class="num">' + (me.serviceCharge / 100).toFixed(2) + '</span></div>' : '') +
      (me.sst ? '<div class="kv"><span>SST</span><span class="num">' + (me.sst / 100).toFixed(2) + '</span></div>' : '') +
      (me.discount ? '<div class="kv"><span>Voucher (restaurant-funded)</span><span class="num">−' + (me.discount / 100).toFixed(2) + '</span></div>' : '') +
      '<div class="kv total"><span>You paid</span><span class="num">' + rmS(me.total) + '</span></div><div class="rc-sep"></div>' +
      '<div class="kv"><span>Method</span><span>' + esc(p.method) + '</span></div><div class="kv"><span>Reference</span><span>' + esc(p.ref) + '</span></div>' +
      '<div class="kv"><span>Status</span><span class="badge ok">Verified by provider (simulated)</span></div>' +
      '<p class="hint mt-1">Paid directly to the restaurant. This receipt is linked to the original table bill.</p></div>' +

      (b.voucher ? '<div class="card soft mt-2 row nowrap"><div class="icon ok">' + I.gift + '</div><div class="grow small">' +
        (user.role === 'guest' ? 'You saved ' + rmS(me.discount) + ' with the voucher. Members also earn <b>' + points + ' points</b> at ' + esc(b.restaurantName) + '.'
          : '<b>+' + points + ' points</b> at ' + esc(b.restaurantName) + '. You saved ' + rmS(me.discount) + ' with the voucher.') + '</div></div>' : '') +

      (user.role === 'guest'
        ? '<div class="alert info mt-2"><span class="alert-ico">👋</span><div>Guests get the receipt only. <a href="#register">Create a free account</a> to collect points, track expenses and make corporate claims.</div></div>'
        : '<div class="section-title"><h3>Track this expense</h3></div>' +
          '<div class="seg mb-1"><button class="' + (cat === 'personal' ? 'active' : '') + '" data-cat="personal">Personal</button><button class="' + (cat === 'business' ? 'active' : '') + '" data-cat="business">Business meal</button></div>' +
          '<button class="btn ' + (added ? 'btn-soft' : 'btn-primary') + ' btn-block" data-add-exp ' + (added ? 'disabled' : '') + '>' + (added ? '✓ Added to ' + (st.addedAs || cat) + ' expenses' : 'Add to my expenses') + '</button>' +
          (cat === 'business' ? (claimed ? '<a class="btn btn-outline btn-block mt-1" href="#wallet/claims">View claim status</a>' : '<a class="btn btn-outline btn-block mt-1" href="#claim">Create a corporate claim</a>') : '')));
  };

  B.receipt = function () {
    var key = activeKey(), st = getState(key);
    if (!st) return;
    $$('[data-cat]').forEach(function (b) { b.addEventListener('click', function () { st.category = b.getAttribute('data-cat'); saveState(key, st); refresh(); }); });
    var add = $('[data-add-exp]');
    if (add) add.addEventListener('click', function () {
      var r = calc(key, st), amt = r.per.you.total / 100, cat = st.category || 'personal';
      var k = cat === 'business' ? 'tonightBusiness' : 'tonightPersonal';
      store.set(k, Math.round((store.get(k, 0) + amt) * 100) / 100);
      if (billDef(key).voucher) store.set('tonightPoints', Math.floor(amt));
      store.set('tonightVoucher', r.per.you.discount / 100);
      st.addedToExpenses = true; st.addedAs = cat; saveState(key, st);
      logMeal(key, st, amt, cat);
      JS.toast('Added ' + rm(amt) + ' to ' + cat + ' expenses');
      refresh();
    });
  };

  // =========================================================
  // CORPORATE CLAIM
  // =========================================================
  S.claim = function (arg, user) {
    var key = activeKey(), st = getState(key);
    if (!st || !st.payments.you || st.payments.you.status !== 'paid') return J.stackScreen('Corporate claim', 'wallet/claims', '<div class="placeholder">Pay a bill first, then mark it as a business meal on the receipt.</div>');
    var b = billDef(key), r = calc(key, st), E = D.employer;
    var existing = store.get('claim', null);
    if (existing && existing.billNo === b.billNo) {
      return J.stackScreen('Corporate claim', 'receipt', claimStatusCard(existing) +
        '<div class="alert warn mt-2"><span class="alert-ico">⚠️</span><div>A claim for this bill already exists. Duplicate claims are blocked.</div></div>');
    }
    return J.stackScreen('Corporate claim', 'receipt',
      '<div class="hero-card"><div class="label">Claim amount (your share only)</div><div class="big num mt-1">' + rmS(r.per.you.total) + '</div><div class="sub">' + esc(billTitle(key)) + ' · Bill ' + esc(b.billNo) + '</div></div>' +
      '<div class="section-title"><h3>Verified evidence attached</h3></div><div class="list">' +
      '<div class="list-row" style="cursor:default"><span class="icon ok">' + I.shield + '</span><div class="grow"><div class="title">Payment confirmed by provider</div><div class="sub">' + esc(st.payments.you.method) + ' · ' + esc(st.payments.you.ref) + '</div></div></div>' +
      '<div class="list-row" style="cursor:default"><span class="icon ok">' + I.bills + '</span><div class="grow"><div class="title">Linked to the original table bill</div><div class="sub">Shows your items and share, not the whole table</div></div></div>' +
      '<div class="list-row" style="cursor:default"><span class="icon ok">' + I.receipt + '</span><div class="grow"><div class="title">Itemised e-receipt</div><div class="sub">e-Invoice can be requested where applicable</div></div></div></div>' +
      '<form data-form="claim" novalidate class="mt-2">' +
      '<label class="field"><span>Employer</span><select name="employer"><option>' + esc(E.name) + '</option></select></label>' +
      '<div class="alert info mb-2"><span class="alert-ico">🔒</span><div>Your employer was verified by an authorised representative (simulated). Company registration alone does not prove you work there.</div></div>' +
      '<label class="field"><span>Purpose</span><input type="text" name="purpose" value="Dinner with client team" autocomplete="off"></label>' +
      '<label class="check"><input type="checkbox" name="consent"> <span>I allow JomSplit to share <b>this receipt, my share and its payment status only</b> with ' + esc(E.approver) + ' at ' + esc(E.name) + '.</span></label>' +
      '<div class="form-error alert bad hidden mb-2"></div>' +
      '<button class="btn btn-primary btn-lg btn-block" type="submit">Send secure claim link</button></form>' +
      '<p class="fine">Your employer approves and reimburses through its own process. JomSplit only verifies the record.</p>');
  };

  function claimStatusCard(c) {
    var map = { submitted: ['Waiting for employer', 'warn'], approved: ['Approved', 'ok'], rejected: ['Rejected', 'bad'], info: ['More info requested', 'warn'], reimbursed: ['Reimbursed', 'ok'] };
    var s = map[c.status] || [c.status, 'grey'];
    return '<div class="card"><div class="row between nowrap"><div><b>' + esc(c.place) + '</b><div class="small muted">' + esc(c.purpose) + ' · ' + esc(c.id) + '</div></div><span class="badge ' + s[1] + '">' + s[0] + '</span></div>' +
      '<div class="row between mt-1"><span class="small muted">' + esc(c.employer || D.employer.name) + '</span><b class="num">' + rm(c.amount) + '</b></div>' +
      (c.note ? '<div class="alert info mt-1"><span class="alert-ico">💬</span><div>' + esc(c.note) + '</div></div>' : '') + '</div>';
  }

  B.claim = function () {
    var f = $('[data-form="claim"]');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('.form-error');
      if (!f.consent.checked) { err.textContent = 'Please give permission to share this receipt with your employer.'; err.classList.remove('hidden'); return; }
      var key = activeKey(), st = getState(key), b = billDef(key), r = calc(key, st);
      var user = JS.auth.user() || {};
      store.set('claim', {
        id: 'CLM-1208-01', billNo: b.billNo, place: billTitle(key), purpose: f.purpose.value || 'Business meal',
        amount: r.per.you.total / 100, employer: D.employer.name, employee: user.name || 'G16Sep26',
        payRef: st.payments.you.ref, payMethod: st.payments.you.method, mode: st.mode,
        items: r.items.filter(function (it) { return st.mode !== 'item' || (r.itemShares[it.id] && r.itemShares[it.id].you > 0); })
          .map(function (it) { return { name: it.name, part: st.mode === 'item' ? r.itemShares[it.id].you / 100 : null }; }),
        per: r.per.you, status: 'submitted', at: Date.now()
      });
      if (!st.addedToExpenses) {
        store.set('tonightBusiness', Math.round((store.get('tonightBusiness', 0) + r.per.you.total / 100) * 100) / 100);
        st.addedToExpenses = true; st.addedAs = 'business'; st.category = 'business'; saveState(key, st);
        logMeal(key, st, r.per.you.total / 100, 'business');
      }
      J.sheet('<div class="center"><div class="icon ok" style="margin:0 auto 10px">' + I.shield + '</div><h3>Secure link sent</h3>' +
        '<p class="small muted">' + esc(D.employer.approver) + ' at ' + esc(D.employer.name) + ' received a secure, limited-access link (simulated).</p></div>' +
        '<a class="btn btn-primary btn-block" href="employer/verify.html" target="_blank" rel="noopener">Open employer view (demo) ↗</a>' +
        '<a class="btn btn-outline btn-block mt-1" href="#wallet/claims">Track claim status</a>');
    });
  };

  // =========================================================
  // WALLET
  // =========================================================
  function weeklyTrendChart(weeks) {
    var chartWeeks = weeks.slice().reverse();
    var width = 360, left = 50, right = 50, top = 20, bottom = 132;
    var maxAmount = Math.max.apply(null, chartWeeks.map(function (w) { return w.amount; }).concat([1]));
    var chartMax = maxAmount * 1.2;
    var points = chartWeeks.map(function (w, i) {
      var x = left + (width - left - right) * i / Math.max(chartWeeks.length - 1, 1);
      var y = bottom - (w.amount / chartMax) * (bottom - top);
      return { x: x, y: y, week: w };
    });
    var path = points.map(function (p, i) { return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    var grid = [top, (top + bottom) / 2, bottom].map(function (y) {
      return '<line class="wallet-chart-grid" x1="' + left + '" y1="' + y + '" x2="' + (width - right) + '" y2="' + y + '"></line>';
    }).join('');
    var marks = points.map(function (p) {
      var shortLabel = p.week.label;
      return '<circle class="wallet-chart-point" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4"></circle>' +
        '<text class="wallet-chart-value" x="' + p.x.toFixed(1) + '" y="' + Math.max(top - 3, p.y - 9).toFixed(1) + '" text-anchor="middle">' + rm(p.week.amount) + '</text>' +
        '<text class="wallet-chart-label" x="' + p.x.toFixed(1) + '" y="153" text-anchor="middle">' + esc(shortLabel) + '</text>';
    }).join('');
    var values = chartWeeks.map(function (w) { return w.amount; });
    var ranges = chartWeeks.map(function (w) { return w.dateRange || w.label; });
    var summary = chartWeeks.map(function (w) { return (w.dateRange || w.label) + ': ' + rm(w.amount); }).join(', ');
    var interaction = '<line class="wallet-chart-crosshair" x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + bottom + '" visibility="hidden"></line>' +
      '<circle class="wallet-chart-hover-point" cx="' + left + '" cy="' + top + '" r="5" visibility="hidden"></circle>' +
      '<g class="wallet-chart-tooltip" pointer-events="none" visibility="hidden"><rect width="150" height="42" rx="7"></rect>' +
      '<text class="wallet-chart-tooltip-date" x="9" y="17"></text><text class="wallet-chart-tooltip-value" x="9" y="34"></text></g>' +
      '<rect class="wallet-chart-hit-area" x="' + left + '" y="' + top + '" width="' + (width - left - right) + '" height="' + (bottom - top) +
      '" tabindex="0" role="slider" aria-label="Explore weekly personal dining values with arrow keys" aria-valuemin="0" aria-valuemax="' + (chartWeeks.length - 1) + '" aria-valuenow="0" aria-valuetext="Use arrow keys to inspect weekly spending"' +
      '" data-left="' + left + '" data-right="' + (width - right) + '" data-top="' + top + '" data-bottom="' + bottom + '" data-max="' + chartMax +
      '" data-values="' + esc(JSON.stringify(values)) + '" data-ranges="' + esc(JSON.stringify(ranges)) + '"></rect>';
    return '<svg class="wallet-trend-chart" viewBox="0 0 ' + width + ' 164" role="img" aria-label="Weekly personal dining trend. ' + esc(summary) + '">' +
      grid + '<path class="wallet-chart-line" d="' + path + '"></path>' + marks + interaction + '</svg>';
  }

  function bindWeeklyTrendChart() {
    var chart = $('.wallet-trend-chart'), hit = chart && chart.querySelector('.wallet-chart-hit-area');
    if (!hit || hit.getAttribute('data-bound')) return;
    hit.setAttribute('data-bound', 'true');
    var viewWidth = chart.viewBox.baseVal.width;
    var values = JSON.parse(hit.getAttribute('data-values'));
    var ranges = JSON.parse(hit.getAttribute('data-ranges'));
    var left = +hit.getAttribute('data-left'), right = +hit.getAttribute('data-right');
    var top = +hit.getAttribute('data-top'), bottom = +hit.getAttribute('data-bottom');
    var max = +hit.getAttribute('data-max');
    var crosshair = chart.querySelector('.wallet-chart-crosshair');
    var point = chart.querySelector('.wallet-chart-hover-point');
    var tooltip = chart.querySelector('.wallet-chart-tooltip');
    var active = 0;

    function show(index) {
      active = Math.max(0, Math.min(values.length - 1, index));
      var x = left + (right - left) * (values.length === 1 ? 0.5 : active / (values.length - 1));
      var y = bottom - (values[active] / max) * (bottom - top);
      crosshair.setAttribute('x1', x);
      crosshair.setAttribute('x2', x);
      crosshair.setAttribute('visibility', 'visible');
      point.setAttribute('cx', x);
      point.setAttribute('cy', y);
      point.setAttribute('visibility', 'visible');
      tooltip.querySelector('.wallet-chart-tooltip-date').textContent = ranges[active];
      tooltip.querySelector('.wallet-chart-tooltip-value').textContent = 'Personal dining · ' + rm(values[active]);
      var tx = x + 8;
      if (tx + 150 > viewWidth - 4) tx = x - 158;
      tooltip.setAttribute('transform', 'translate(' + Math.max(4, tx) + ',' + (top + 4) + ')');
      tooltip.setAttribute('visibility', 'visible');
      hit.setAttribute('aria-valuenow', String(active));
      hit.setAttribute('aria-valuetext', ranges[active] + '; personal dining ' + rm(values[active]));
    }

    function move(event) {
      var screenPoint = chart.createSVGPoint();
      screenPoint.x = event.clientX;
      screenPoint.y = event.clientY;
      var matrix = chart.getScreenCTM();
      if (!matrix) return;
      var local = screenPoint.matrixTransform(matrix.inverse());
      show(Math.round((local.x - left) / (right - left) * (values.length - 1)));
    }

    function hide(event) {
      if (event && event.pointerType === 'touch') return;
      crosshair.setAttribute('visibility', 'hidden');
      point.setAttribute('visibility', 'hidden');
      tooltip.setAttribute('visibility', 'hidden');
    }

    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', function (event) { if (event.pointerType === 'touch') move(event); });
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('pointercancel', function () { hide(); });
    hit.addEventListener('focus', function () { show(active); });
    hit.addEventListener('blur', hide);
    hit.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        show(event.key === 'Home' ? 0 : event.key === 'End' ? values.length - 1 : active + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
  }

  function weeklyDetails(F, budget) {
    var latest = F.weekly[0];
    var previous = F.weekly[1];
    var change = latest.amount - previous.amount;
    var changePct = previous.amount ? Math.round(change / previous.amount * 1000) / 10 : null;
    var budgetPct = budget ? Math.round(latest.amount / budget * 1000) / 10 : 0;
    var average = F.weekly.reduce(function (sum, week) { return sum + week.amount; }, 0) / F.weekly.length;
    var meals = F.recentMeals.filter(function (meal) { return meal.type === 'personal'; });
    var visibleMealTotal = meals.reduce(function (sum, meal) { return sum + meal.amount; }, 0);
    var changeLabel = change >= 0 ? 'up ' : 'down ';
    var mealList = meals.map(function (meal) {
      return '<div class="row between nowrap"><span class="small">' + esc(meal.place) + '</span><span class="small num">' + rm(meal.amount) + '</span></div>';
    }).join('');

    return '<div class="card mt-2 wallet-weekly-details" id="weekly-details" data-weekly-details>' +
      '<h3>Weekly spend details</h3><p class="small muted">Completed weeks compared with your monthly dining budget of ' + rm(budget) + '.</p>' +
      '<div class="grid grid-2 wallet-weekly-stats">' +
      '<div class="card stat"><div class="label">Latest completed week</div><div class="value">' + rm(latest.amount) + '</div></div>' +
      '<div class="card stat"><div class="label">Monthly budget used</div><div class="value">' + budgetPct + '%</div></div>' +
      '<div class="card stat"><div class="label">Change vs prior week</div><div class="value">' + (change >= 0 ? '+' : '−') + Math.abs(changePct || 0) + '%</div><div class="small muted">' + changeLabel + rm(Math.abs(change)) + '</div></div>' +
      '<div class="card stat"><div class="label">4-week average</div><div class="value">' + rm(average) + '</div></div></div>' +
      '<h4 class="mt-2">Spend trend</h4>' + weeklyTrendChart(F.weekly) +
      '<div class="alert info mt-1"><span class="alert-ico">ℹ️</span><div><b>What may explain the change?</b><br>' +
      'Your latest completed week was ' + changeLabel + rm(Math.abs(change)) + ' (' + Math.abs(changePct || 0) + '%) compared with ' + esc(previous.label) + '. The recent meal history lists ' +
      meals.length + ' personal meals totaling <b>' + rm(visibleMealTotal) + '</b>' +
      (meals.length ? ' at ' + meals.map(function (meal) { return esc(meal.place); }).join(', ') : '') +
      '. Older weekly totals are aggregated, so this demo cannot reliably attribute the rest of the difference to specific meals or causes.</div></div>' +
      '<div class="small muted mt-1"><b>Visible meal entries</b>' + mealList + '</div></div>';
  }

  S.wallet = function (arg, user) {
    var tab = arg || 'overview';
    var head = '<h1 class="page-title">Wallet</h1><div class="seg mb-2">' +
      [['overview', 'Overview'], ['claims', 'Claims'], ['rewards', 'Rewards']].map(function (t) {
        return '<button class="' + (tab === t[0] ? 'active' : '') + '" data-goto="wallet' + (t[0] === 'overview' ? '' : '/' + t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>';
    if (user.role === 'guest') {
      return J.tabScreen('wallet', head + '<div class="placeholder"><b>Wallet needs a free account</b><br>Track dining expenses and budgets, collect restaurant rewards and send corporate claims.<div class="mt-2"><a class="btn btn-primary" href="#register">Create free account</a></div></div>');
    }
    var F = D.dinerFinance;
    var body = '';
    if (tab === 'overview') {
      var budget = store.get('budget', F.monthlyBudget);
      if (typeof budget !== 'number' || !isFinite(budget) || budget <= 0) budget = F.monthlyBudget;
      var tonightP = store.get('tonightPersonal', 0), tonightB = store.get('tonightBusiness', 0);
      var spent = F.spentBeforeTonight + tonightP, business = F.businessThisMonth + tonightB;
      var pct = Math.round(spent / budget * 100);
      var remaining = budget - spent;
      var savings = F.voucherSavings + store.get('tonightVoucher', 0);
      var weeks = [{ label: '8–14 Dec', dateRange: '8–14 Dec 2026', amount: tonightP }].concat(F.weekly);
      var maxW = Math.max.apply(null, weeks.map(function (w) { return w.amount; }).concat([1]));
      body = '<div class="hero-card"><div class="wallet-budget-head"><span class="label">Personal dining · ' + esc(F.monthLabel) + '</span><button class="btn btn-light btn-sm wallet-edit-budget" type="button" data-edit-budget>Edit budget</button></div>' +
        '<div class="big num mt-1">' + rm(spent) + '</div><div class="sub">of ' + rm(budget) + ' · ' + pct + '% used</div>' +
        '<div class="sub mb-1">' + (remaining >= 0 ? rm(remaining) + ' remaining' : rm(-remaining) + ' over budget') + '</div>' +
        '<div class="progress" role="progressbar" aria-label="Monthly dining budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.min(100, pct) + '" aria-valuetext="' + pct + '% used"><i style="width:' + Math.min(100, pct) + '%"></i></div></div>' +
        (pct >= 90 ? '<div class="alert warn mt-2"><span class="alert-ico">⚠️</span><div><b>Overspending alert:</b> ' + (pct >= 100 ? 'you’re over your budget by ' + rm(spent - budget) : 'only ' + rm(budget - spent) + ' left') + ' for this month.</div></div>' : '') +
        '<div class="grid grid-2 mt-2" style="gap:10px"><div class="card stat" style="padding:14px"><div class="label">Personal</div><div class="value" style="font-size:1.15rem">' + rm(spent) + '</div></div>' +
        '<div class="card stat" style="padding:14px"><div class="label">Business meals</div><div class="value" style="font-size:1.15rem">' + rm(business) + '</div></div></div>' +
        '<div class="card soft mt-1 row nowrap" style="padding:12px 14px"><div class="icon ok">' + I.gift + '</div><div class="grow small">You saved <b>' + rm(savings) + '</b> with restaurant vouchers this month.</div></div>' +
        '<div class="section-title"><h3>Weekly personal dining</h3></div><div class="card flat">' +
        weeks.map(function (w) {
          return '<button class="wallet-week-bar row nowrap mb-1" type="button" data-week-bar aria-expanded="false" aria-label="' + esc(w.dateRange || w.label) + ' · personal dining ' + esc(rm(w.amount)) + '">' +
            '<span class="small" style="width:70px">' + esc(w.label) + '</span><span class="grow progress" style="height:12px"><i style="width:' + Math.round(w.amount / maxW * 100) + '%"></i></span>' +
            '<span class="small num" style="width:70px;text-align:right">' + rm(w.amount) + '</span><span class="wallet-week-tooltip" role="tooltip">' + esc(w.dateRange || w.label) + ' · ' + rm(w.amount) + '</span></button>';
        }).join('') + '</div>' +
        '<button class="btn btn-outline btn-block mt-1" type="button" data-weekly-details-toggle aria-expanded="false" aria-controls="weekly-details">More details</button>' +
        '<div class="hidden" data-weekly-details-placeholder>' + weeklyDetails(F, budget) + '</div>';
    } else if (tab === 'claims') {
      var claim = store.get('claim', null);
      body = '<p class="small muted">Business meals sent to your employer through a secure link. Your employer decides and reimburses.</p>' +
        (claim ? claimStatusCard(claim) + '<a class="btn btn-outline btn-block mt-1" href="employer/verify.html" target="_blank" rel="noopener">Open employer view (demo) ↗</a>' :
          '<div class="placeholder">No new claims. On a receipt, choose <b>Business meal</b> → <b>Create a corporate claim</b>.</div>') +
        '<div class="section-title"><h3>Earlier</h3></div>' +
        F.claims.map(function (c) { return claimStatusCard(Object.assign({ employer: D.employer.name }, c)); }).join('');
    } else {
      var earned = store.get('tonightPoints', 0);
      body = F.points.map(function (p) {
        return '<div class="hero-card"><div class="label">' + esc(p.restaurant) + ' points</div><div class="big num mt-1">' + (p.balance + earned) + ' pts</div>' +
          '<div class="sub">' + (earned ? '+' + earned + ' from tonight · ' : '') + 'RM1 = 1 pt · 100 pts = RM5 off at this restaurant</div></div>' +
          '<p class="fine">' + esc(p.note) + '. Points are funded by the restaurant.</p>';
      }).join('') +
        '<div class="section-title"><h3>Vouchers</h3></div><div class="list">' + F.vouchers.map(function (v) {
          return '<div class="list-row" style="cursor:default"><div class="icon ok">' + I.gift + '</div><div class="grow"><div class="title">' + esc(v.title) + '</div><div class="sub">' + esc(v.restaurant) + ' · ' + esc(v.note) + '</div></div></div>';
        }).join('') + '</div>';
    }
    return J.tabScreen('wallet', head + body);
  };

  B.wallet = function () {
    $$('[data-week-bar]').forEach(function (bar) {
      bar.addEventListener('click', function () {
        var expanded = bar.getAttribute('aria-expanded') === 'true';
        $$('[data-week-bar]').forEach(function (other) {
          other.classList.remove('is-active');
          other.setAttribute('aria-expanded', 'false');
        });
        if (!expanded) {
          bar.classList.add('is-active');
          bar.setAttribute('aria-expanded', 'true');
        }
      });
    });
    bindWeeklyTrendChart();
    var detailsToggle = $('[data-weekly-details-toggle]');
    if (detailsToggle) detailsToggle.addEventListener('click', function () {
      var details = $('[data-weekly-details-placeholder]');
      var expanded = detailsToggle.getAttribute('aria-expanded') === 'true';
      details.classList.toggle('hidden', expanded);
      detailsToggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      detailsToggle.textContent = expanded ? 'More details' : 'Hide details';
    });

    var eb = $('[data-edit-budget]');
    if (eb) eb.addEventListener('click', function () {
      J.sheet('<h3>Monthly dining budget</h3><p class="small muted">Personal meals only. Business meals are tracked separately.</p>' +
        '<form id="budget-form" novalidate><label class="field"><span>Budget (RM)</span><input type="number" min="0.01" step="0.01" inputmode="decimal" required id="budget-in" value="' + store.get('budget', D.dinerFinance.monthlyBudget) + '"></label>' +
        '<button class="btn btn-primary btn-block" type="submit">Save budget</button></form>');
      var form = document.getElementById('budget-form');
      var input = document.getElementById('budget-in');
      input.focus();
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var v = Math.round(Number(input.value) * 100) / 100;
        if (!isFinite(v) || v <= 0) { JS.toast('Enter a budget above RM0'); input.focus(); return; }
        store.set('budget', v);
        J.closeSheet();
        JS.toast('Budget set to ' + rm(v));
        refresh();
      });
    });
  };
})();
