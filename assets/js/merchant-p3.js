/* =========================================================
   JomSplit prototype — merchant pages, part 3 (P3)
   Order checks, Labour cost, Verified feedback.
   ========================================================= */
(function () {
  'use strict';
  var P = window.MPAGES = window.MPAGES || {};
  var esc = JS.esc, rm = JS.rm;
  var M = window.JS_MDATA;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var ILLUS = '<p class="hint mt-2">Illustrative figures, subject to pilot validation. All figures are fictional.</p>';

  // =========================================================
  // ORDER CHECKS (kitchen tickets vs bills)
  // =========================================================
  P.orders = {
    title: 'Order checks', sub: 'Kitchen order tickets compared with what was billed · SS15 Subang · today (simulated)',
    html: function (c) {
      var outletFilter = c.orderOutletFilter || 'ss15';
      if (['ss15', 'bangsar'].indexOf(outletFilter) === -1) outletFilter = c.orderOutletFilter = 'ss15';
      var outlet = outletFilter === 'ss15' ? 'SS15 Subang' : 'Bangsar';
      var done = c.st().orders || {};
      var orders = M.orders.filter(function (o) { return o.outlet === outlet; });
      var open = orders.filter(function (o) { return !done[o.id]; });
      var leak = open.reduce(function (a, o) { return a + o.value; }, 0);
      return '<div class="orders-outlet-filter row mb-2" role="group" aria-label="Filter order checks by outlet">' +
        [['ss15', 'SS15 Subang'], ['bangsar', 'Bangsar']].map(function (item) {
          var active = outletFilter === item[0];
          return '<button class="btn btn-outline btn-sm' + (active ? ' active' : '') + '" type="button" data-order-outlet="' + item[0] + '" aria-pressed="' + active + '">' + item[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="kpi-grid mb-2"><div class="card stat"><div class="label">Tickets checked today</div><div class="value">' + M.orderTicketCounts[outlet] + '</div><div class="delta muted">sample tickets vs billed sales</div></div>' +
        '<div class="card stat"><div class="label">Open alerts</div><div class="value" style="color:' + (open.length ? 'var(--bad)' : 'var(--ok)') + '">' + open.length + '</div><div class="delta muted">of ' + orders.length + ' today</div></div>' +
        '<div class="card stat"><div class="label">Possible revenue leak</div><div class="value">' + rm(leak) + '</div><div class="delta muted">open alerts only</div></div>' +
        '<div class="card stat"><div class="label">Last 30 days</div><div class="value">' + rm(M.orderThirtyDayTotals[outlet]) + '</div><div class="delta muted">found and fixed (est.)</div></div></div>' +
        '<div class="list">' + orders.map(function (o) {
          var d = done[o.id];
          return '<div class="list-row" style="cursor:default;align-items:flex-start"><span class="icon ' + (d ? 'ok' : o.sev === 'grey' ? '' : o.sev) + '" style="width:34px;height:34px">' + (d ? '✓' : '!') + '</span>' +
            '<div class="grow"><div class="title">' + esc(o.type) + ' · ' + esc(o.table) + '</div><div class="small muted">' + esc(o.outlet) + '</div><div class="sub">' + esc(o.detail) + '</div>' +
            (d ? '<div class="small mt-1"><span class="badge ok">' + esc(d) + '</span></div>' : '') + '</div>' +
            '<div class="right" style="text-align:right"><div class="amt">' + rm(o.value) + '</div>' +
            (d ? '' : '<div class="row mt-1" style="justify-content:flex-end"><button class="btn btn-sm btn-outline" data-order="' + o.id + '" data-res="Added to bill">Add to bill</button><button class="btn btn-sm btn-ghost" data-order="' + o.id + '" data-res="Reviewed, no action">Dismiss</button></div>') + '</div></div>';
        }).join('') + '</div>' +
        '<p class="hint mt-1">Ticket data is simulated. A live upload or connector needs separate scoping and is not included in the launch cost case. Alerts are for the manager, not staff payroll.</p>' + ILLUS;
    },
    bind: function (c) {
      var outletFilter = c.orderOutletFilter || 'ss15';
      var subtitle = $('.app-head .muted.small');
      if (subtitle) subtitle.textContent = 'Kitchen order tickets compared with what was billed · ' + (outletFilter === 'bangsar' ? 'Bangsar' : 'SS15 Subang') + ' · today (simulated)';
      $$('[data-order-outlet]').forEach(function (b) {
        b.addEventListener('click', function () {
          c.orderOutletFilter = b.getAttribute('data-order-outlet');
          c.rerender();
        });
      });
      $$('[data-order]').forEach(function (b) {
        b.addEventListener('click', function () {
          c.setSt(function (s) { s.orders = s.orders || {}; s.orders[b.getAttribute('data-order')] = b.getAttribute('data-res'); });
          JS.toast(b.getAttribute('data-res') + ' (simulated)');
          c.rerender();
        });
      });
    }
  };

  // =========================================================
  // LABOUR COST
  // =========================================================
  P.labour = {
    title: 'Labour cost', sub: 'Wages-only labour cost against sales · 30 Nov–6 Dec 2026',
    html: function (c) {
      var outletFilter = c.labourOutletFilter || 'all';
      if (['all', 'ss15', 'bangsar'].indexOf(outletFilter) === -1) outletFilter = c.labourOutletFilter = 'all';
      var outlet = outletFilter === 'ss15' ? 'SS15 Subang' : outletFilter === 'bangsar' ? 'Bangsar' : null;
      var grouped = {};
      M.labour.filter(function (d) { return !outlet || d.outlet === outlet; }).forEach(function (d) {
        var row = grouped[d.date] || (grouped[d.date] = { day: d.day, date: d.date, sales: 0, hours: 0, cost: 0 });
        row.sales += d.sales;
        row.hours += d.hours;
        row.cost += d.cost;
      });
      var L = Object.keys(grouped).sort().map(function (date) { return grouped[date]; });
      var overtimeAlerts = M.labourOvertime.filter(function (d) {
        return d.hours > 45 && (!outlet || d.outlet === outlet);
      });
      var ts = 0, tc = 0, th = 0;
      L.forEach(function (d) { ts += d.sales; tc += d.cost; th += d.hours; });
      var TARGET = 30;
      var labourPct = ts ? tc / ts * 100 : 0, salesPerHour = th ? ts / th : 0;
      var overTargetDays = L.filter(function (d) { return d.cost / d.sales * 100 > TARGET; }).map(function (d) {
        return d.day + ' (' + (d.cost / d.sales * 100).toFixed(1) + '%)';
      });
      var suggestion = (outlet ? outlet + ' weekly labour is ' : 'Both outlets have a combined weekly labour rate of ') + labourPct.toFixed(1) + '%. ' +
        (overTargetDays.length ? 'Daily labour exceeds ' + TARGET + '% on ' + overTargetDays.join(', ') + '.' : 'Daily labour is within the ' + TARGET + '% target.') +
        ' ' + overtimeAlerts.length + ' staff exceeded 45 hours this week.';
      return '<div class="labour-outlet-filter row mb-2" role="group" aria-label="Filter labour data by outlet">' +
        [['all', 'All'], ['ss15', 'SS15 Subang'], ['bangsar', 'Bangsar']].map(function (item) {
          var active = outletFilter === item[0];
          return '<button class="btn btn-outline btn-sm' + (active ? ' active' : '') + '" type="button" data-labour-outlet="' + item[0] + '" aria-pressed="' + active + '">' + item[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="kpi-grid mb-2"><div class="card stat"><div class="label">Labour cost (7 days)</div><div class="value">' + JSM.rm0(tc) + '</div><div class="delta muted">' + th + ' staff hours</div></div>' +
        '<div class="card stat"><div class="label">Labour cost %</div><div class="value">' + labourPct.toFixed(1) + '%</div><div class="delta muted">target under ' + TARGET + '%</div></div>' +
        '<div class="card stat"><div class="label">Sales per labour hour</div><div class="value">' + rm(salesPerHour) + '</div><div class="delta muted">higher is better</div></div>' +
        '<div class="card stat"><div class="label">Overtime alerts</div><div class="value" style="color:var(--warn)">' + overtimeAlerts.length + '</div><div class="delta muted">staff above 45 hours this week</div></div></div>' +
        '<div class="split-2"><div class="card"><h3>Labour cost % by day</h3>' +
        JSM.barChart(L.map(function (d) { var p = d.cost / d.sales * 100; return { label: d.day, date: d.date, value: Math.round(p * 10) / 10, color: p > TARGET ? '#c0392b' : '#3e6a85' }; }), { money: false, suffix: '%', seriesName: 'Labour cost', h: 220, aria: 'Labour cost percent by day' }) +
        '<div class="legend"><span><i style="background:#3e6a85"></i>At or under ' + TARGET + '%</span><span><i style="background:#c0392b"></i>Over ' + TARGET + '%</span></div></div>' +
        '<div class="ai-box"><div class="row between"><b>' + JSM.IC.spark.replace('width="18"', 'width="16"') + ' Suggestion</b><span class="badge sim">simulated</span></div>' +
        '<p class="small mt-1">' + esc(suggestion) + '</p><ul><li>' + (overTargetDays.length ? 'Review staffing on ' + esc(overTargetDays.map(function (d) { return d.split(' (')[0]; }).join(', ')) + ' and align planned hours with sales demand.' : 'Maintain current staffing while monitoring daily labour against the target.') + '</li>' +
        '<li>Confirm overtime hours and rotate shifts where practical.</li><li>Sales per labour hour is ' + rm(salesPerHour) + (salesPerHour < 70 ? ', below' : ', at or above') + ' the RM70 benchmark.</li></ul>' +
        '<p class="hint" style="margin:6px 0 0">Decision support only. Follow employment law on hours and overtime.</p></div></div>' +
        '<div class="card mt-2" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr><th>Day</th><th class="num">Sales</th><th class="num">Staff hours</th><th class="num">Labour cost</th><th class="num">Labour %</th><th class="num">Sales / labour hour</th></tr></thead><tbody>' +
        L.map(function (d) { var p = d.cost / d.sales * 100; return '<tr><td>' + d.day + '</td><td class="num">' + JSM.rm0(d.sales) + '</td><td class="num">' + d.hours + '</td><td class="num">' + JSM.rm0(d.cost) + '</td><td class="num ' + (p > TARGET ? 'bad-t' : '') + '"><b>' + p.toFixed(1) + '%</b></td><td class="num">' + rm(d.sales / d.hours) + '</td></tr>'; }).join('') +
        '<tr class="total"><td>Week total</td><td class="num">' + JSM.rm0(ts) + '</td><td class="num">' + th + '</td><td class="num">' + JSM.rm0(tc) + '</td><td class="num">' + labourPct.toFixed(1) + '%</td><td class="num">' + rm(salesPerHour) + '</td></tr></tbody></table></div></div>' +
        '<p class="hint mt-1">Labour cost here is <b>wages only, before EPF, SOCSO and EIS</b>. The Outlets page uses full monthly payroll including these contributions, so its labour cost % is higher.</p>' + ILLUS;
    },
    bind: function (c) {
      $$('[data-labour-outlet]').forEach(function (b) {
        b.addEventListener('click', function () {
          c.labourOutletFilter = b.getAttribute('data-labour-outlet');
          c.rerender();
        });
      });
    }
  };

  // =========================================================
  // VERIFIED FEEDBACK
  // =========================================================
  P.feedback = {
    title: 'Verified feedback', sub: 'Only diners whose payment was verified can leave feedback, so reviews can’t be faked',
    html: function (c) {
      var replies = c.st().replies || {};
      var outletFilter = c.feedbackOutletFilter || 'all';
      if (['all', 'ss15', 'bangsar'].indexOf(outletFilter) === -1) outletFilter = c.feedbackOutletFilter = 'all';
      var selectedOutlet = outletFilter === 'ss15' ? 'SS15 Subang' : outletFilter === 'bangsar' ? 'Bangsar' : null;
      var reviews = M.feedback.map(function (f, index) {
        return { review: f, index: index, outlet: f.outlet === 'SS15' ? 'SS15 Subang' : f.outlet };
      }).filter(function (row) { return !selectedOutlet || row.outlet === selectedOutlet; });
      var F = reviews.map(function (row) { return row.review; });
      var avg = F.length ? F.reduce(function (a, f) { return a + f.rating; }, 0) / F.length : 0;
      var responseCount = reviews.filter(function (row) { return !!replies[row.index]; }).length;
      var responseRate = F.length ? Math.round(responseCount / F.length * 100) : 0;
      var tags = {};
      F.forEach(function (f) { f.tags.forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
      var tagNames = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; });
      var stars = function (n) { return '<span class="stars">' + '★★★★★'.slice(0, n) + '<span style="color:#d8e2e8">' + '★★★★★'.slice(0, 5 - n) + '</span></span>'; };
      return '<div class="feedback-outlet-filter row mb-2" role="group" aria-label="Filter feedback by outlet">' +
        [['all', 'All'], ['ss15', 'SS15 Subang'], ['bangsar', 'Bangsar']].map(function (item) {
          var active = outletFilter === item[0];
          return '<button class="btn btn-outline btn-sm' + (active ? ' active' : '') + '" type="button" data-feedback-outlet="' + item[0] + '" aria-pressed="' + active + '">' + item[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="kpi-grid mb-2"><div class="card stat"><div class="label">Average rating (7 days)</div><div class="value">' + avg.toFixed(1) + ' / 5</div><div class="delta">' + stars(Math.round(avg)) + '</div></div>' +
        '<div class="card stat"><div class="label">Verified reviews</div><div class="value">' + F.length + '</div><div class="delta muted">100% linked to a paid bill</div></div>' +
        '<div class="card stat"><div class="label">Response rate</div><div class="value">' + responseRate + '%</div><div class="delta muted">reply to build loyalty</div></div>' +
        '<div class="card stat"><div class="label">Most mentioned</div><div class="value" style="font-size:1.1rem;margin-top:10px">' + (tagNames[0] || '—') + '</div><div class="delta muted">' + tagNames.map(function (t) { return t + ' ' + tags[t]; }).join(' · ') + '</div></div></div>' +
        reviews.map(function (row) {
          var f = row.review, i = row.index, r = replies[i];
          return '<div class="card mb-2"><div class="row between"><div class="row nowrap"><span class="av b" style="width:36px;height:36px">' + esc(f.name.split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2)) + '</span><div><b>' + esc(f.name) + '</b><div class="small muted">' + esc(f.date) + ' · ' + esc(row.outlet) + '</div></div></div>' +
            '<div class="row">' + stars(f.rating) + '<span class="badge ok">✓ Verified payment</span></div></div>' +
            '<p style="margin:10px 0 6px">' + esc(f.text) + '</p><div class="row">' + f.tags.map(function (t) { return '<span class="chip" style="padding:3px 10px;font-size:.72rem">' + esc(t) + '</span>'; }).join('') + '</div>' +
            (r ? '<div class="alert info mt-2"><span class="alert-ico">↩</span><div><b>Your reply:</b> ' + esc(r) + '</div></div>'
              : '<div class="row mt-2 nowrap"><input type="text" data-reply-in="' + i + '" placeholder="Write a public reply…" style="padding:9px 12px"><button class="btn btn-sm btn-outline" data-reply="' + i + '">Reply</button></div>') + '</div>';
        }).join('') +
        '<p class="hint">Diners choose whether to leave feedback after paying. Names are shortened for privacy. Replies are simulated and not posted anywhere.</p>';
    },
    bind: function (c) {
      $$('[data-feedback-outlet]').forEach(function (b) {
        b.addEventListener('click', function () {
          c.feedbackOutletFilter = b.getAttribute('data-feedback-outlet');
          c.rerender();
        });
      });
      $$('[data-reply]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = b.getAttribute('data-reply'), v = $('[data-reply-in="' + i + '"]').value.trim();
          if (!v) { JS.toast('Write a reply first'); return; }
          c.setSt(function (s) { s.replies = s.replies || {}; s.replies[i] = v; });
          c.rerender();
        });
      });
    }
  };
})();
