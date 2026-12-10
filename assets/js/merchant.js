/* =========================================================
   JomSplit prototype — merchant web app shell
   Sidebar, fake merchant login, outlet picker, SVG chart helpers.
   Each merchant/*.html page sets <body data-page="..."> and the
   page itself is rendered by merchant-pages.js (window.MPAGES).
   ========================================================= */
(function () {
  'use strict';
  var store = JS.store, esc = JS.esc, rm = JS.rm;
  var M = window.JS_MDATA;

  // ---------- icons ----------
  function svg(p) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var IC = {
    dash: svg('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    ready: svg('<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M9 12l2 2 4-4"/>'),
    recon: svg('<path d="M4 7h13l-3-3M20 17H7l3 3"/>'),
    closing: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    forecast: svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
    scen: svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    budget: svg('<path d="M12 3v18M17 7.5C17 5.6 14.8 4.5 12 4.5S7 5.6 7 7.5 9.2 10.3 12 11s5 1.6 5 3.5-2.2 3-5 3-5-1.1-5-3"/>'),
    outlets: svg('<path d="M3 10l2-6h14l2 6M4 10v10h16V10M9 20v-6h6v6"/>'),
    rewards: svg('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8c3 0 6-1 6-1.5S14 4 12 8z"/>'),
    report: svg('<path d="M6 3h9l5 5v13H6z"/><path d="M14 3v6h6M9 17v-3M12 17v-6M15 17v-4"/>'),
    orders: svg('<path d="M5 4h14v16H5z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    labour: svg('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.8-4-5.6"/>'),
    feedback: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>'),
    setup: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    health: svg('<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
    sub: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'),
    logout: svg('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')
  };

  var NAV = [
    { group: 'Overview', items: [['dashboard', 'Dashboard', IC.dash, 'P1'], ['readiness', 'Data readiness', IC.ready, 'P2']] },
    { group: 'Payments', items: [['reconciliation', 'Reconciliation', IC.recon, 'P1'], ['daily-closing', 'Daily closing (OCR)', IC.closing, 'P2']] },
    { group: 'Financial Assistant', items: [['forecast', 'Cash-flow forecast', IC.forecast, 'P1'], ['scenarios', 'Scenarios', IC.scen, 'P1'], ['budget', 'Budget vs actual', IC.budget, 'P1']] },
    { group: 'Growth', items: [['outlets', 'Outlets', IC.outlets, 'P2'], ['rewards', 'Rewards & vouchers', IC.rewards, 'P2'], ['value-report', 'Value report', IC.report, 'P2']] },
    { group: 'Operations', items: [['orders', 'Order checks', IC.orders, 'P3'], ['labour', 'Labour cost', IC.labour, 'P3'], ['feedback', 'Verified feedback', IC.feedback, 'P3']] },
    { group: 'Account', items: [['setup', 'Setup', IC.setup, ''], ['health-check', 'Health Check', IC.health, ''], ['subscription', 'Subscription', IC.sub, '']] }
  ];

  // ---------- merchant state ----------
  var auth = {
    get: function () { return store.get('merchant', null); },
    set: function (m) { store.set('merchant', m); },
    logout: function () { store.remove('merchant'); location.href = 'login.html'; },
    demo: function () {
      return { name: M.owner.name, email: M.owner.email, business: 'Dragon One Dining', outlets: 2, pos: 'no', stage: 'trial', trialDay: M.trial.day, healthDone: true, setupDone: true, demo: true };
    }
  };
  // shared demo data toggles (uploads, decisions…)
  function st() { return store.get('mstate', {}); }
  function setSt(fn) { var s = st(); fn(s); store.set('mstate', s); return s; }

  function trialLeft(m) { return Math.max(0, M.trial.length - (m.trialDay || 1)); }

  // data readiness per outlet: Complete / Estimated / Incomplete
  function readiness(outletId) {
    var s = st();
    if (outletId === 'bangsar') return s.bangsarBank ? 'Estimated' : 'Incomplete';
    return 'Estimated';
  }
  function readyBadge(r) {
    var c = r === 'Complete' ? 'ok' : r === 'Estimated' ? 'warn' : 'bad';
    return '<span class="badge ' + c + '"><span class="dot"></span>' + r + '</span>';
  }

  function currentOutlet() { return store.get('moutlet', 'ss15'); }

  // ---------- SVG charts ----------
  // series: [{ values:[], color, dash, width, fill, name }]; opts: { labels:[], dates:[], ref:{value,label}, h, money, band:{lo:[],hi:[]} }
  function lineChart(series, opts) {
    opts = opts || {};
    var W = opts.w || 640, H = opts.h || 260, padL = 60, padR = 14, padT = 14, padB = 30;
    var all = [];
    series.forEach(function (s) { all = all.concat(s.values); });
    if (opts.band) all = all.concat(opts.band.lo, opts.band.hi);
    if (opts.ref) all.push(opts.ref.value);
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    var floor0 = min >= 0;
    if (floor0) min = 0;
    var span = (max - min) || 1; max += span * 0.06; if (!floor0) min -= span * 0.06; span = max - min;
    function money(v) { var k = Math.round(v / 1000); if (!k) return 'RM0'; return (k < 0 ? '−' : '') + 'RM' + Math.abs(k) + 'k'; }
    var n = series[0].values.length;
    function x(i) { return padL + (W - padL - padR) * (n === 1 ? 0.5 : i / (n - 1)); }
    function y(v) { return padT + (H - padT - padB) * (1 - (v - min) / span); }
    var g = '';
    // grid + y labels
    var ticks = 4;
    for (var t = 0; t <= ticks; t++) {
      var v = min + span * t / ticks, yy = y(v);
      g += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy + '" y2="' + yy + '" stroke="#e1eaf0"/>' +
        '<text x="' + (padL - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="12.5" fill="#8aa0ad">' + (opts.money === false ? Math.round(v) : money(v)) + '</text>';
    }
    if (min < 0) g += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#c0392b" stroke-width="1"/>';
    // band
    if (opts.band) {
      var top = opts.band.hi.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
      var bot = opts.band.lo.map(function (v, i) { return x(i) + ',' + y(v); }).reverse().join(' ');
      g += '<polygon points="' + top + ' ' + bot + '" fill="#89cff0" opacity=".22"/>';
    }
    // reserve line
    if (opts.ref) {
      g += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(opts.ref.value) + '" y2="' + y(opts.ref.value) + '" stroke="#93600f" stroke-dasharray="6 4" stroke-width="1.5"/>' +
        '<text x="' + (W - padR) + '" y="' + (y(opts.ref.value) - 6) + '" text-anchor="end" font-size="12.5" font-weight="600" fill="#93600f">' + esc(opts.ref.label) + '</text>';
    }
    series.forEach(function (s) {
      var pts = s.values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
      g += '<polyline points="' + pts + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 2.4) + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + ' stroke-linejoin="round"/>';
    });
    // reserve breaches
    if (opts.ref) {
      series.forEach(function (s, si) {
        s.values.forEach(function (v, i) {
          if (v >= opts.ref.value) return;
          var date = (opts.dates || [])[i] || (opts.labels || [])[i] || '';
          var title = (s.name || 'Series ' + (si + 1)) + ' · ' + date + ' · reserve shortfall ' + rm(opts.ref.value - v);
          g += '<circle class="chart-reserve-breach" cx="' + x(i) + '" cy="' + y(v) + '" r="3.5"><title>' + esc(title) + '</title></circle>';
        });
      });
    }
    // markers
    (opts.marks || []).forEach(function (mk) {
      g += '<circle cx="' + x(mk.i) + '" cy="' + y(mk.v) + '" r="5" fill="' + (mk.color || '#c0392b') + '" stroke="#fff" stroke-width="2"/>';
      if (mk.label) g += '<text x="' + Math.min(W - padR - 4, x(mk.i) + 8) + '" y="' + (y(mk.v) + 16) + '" font-size="12.5" font-weight="600" fill="' + (mk.color || '#c0392b') + '"' + (x(mk.i) > W - 160 ? ' text-anchor="end"' : '') + '>' + esc(mk.label) + '</text>';
    });
    // x labels
    var labels = opts.labels || [];
    var every = Math.max(1, Math.ceil(labels.length / (W > 800 ? 10 : 7)));
    labels.forEach(function (l, i) {
      var last = i === labels.length - 1;
      if (i % every && !last) return;
      if (last && i % every && i % every < every * 0.6) return; // too close to the previous label
      g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12.5" fill="#8aa0ad">' + esc(l) + '</text>';
    });
    var tooltipWidth = 250, tooltipHeight = 32 + series.length * 19 + (opts.ref ? 19 : 0);
    var dates = opts.dates || labels;
    var interaction = '<rect class="chart-hit-area" x="' + padL + '" y="' + padT + '" width="' + (W - padL - padR) + '" height="' + (H - padT - padB) +
      '" tabindex="0" role="slider" aria-label="Explore chart values with arrow keys" aria-valuemin="0" aria-valuemax="' + (n - 1) + '" aria-valuenow="0" aria-valuetext="Use arrow keys to inspect chart values"' +
      ' data-left="' + padL + '" data-right="' + (W - padR) + '" data-top="' + padT + '" data-bottom="' + (H - padB) + '" data-count="' + n +
      '" data-min="' + min + '" data-span="' + span +
      '" data-values="' + esc(JSON.stringify(series.map(function (s) { return s.values; }))) + '" data-dates="' + esc(JSON.stringify(dates)) + '"' +
      (opts.ref ? ' data-reserve="' + opts.ref.value + '"' : '') + '></rect>' +
      '<line class="chart-crosshair" x1="' + padL + '" x2="' + padL + '" y1="' + padT + '" y2="' + (H - padB) + '" visibility="hidden"></line>' +
      '<g class="chart-hover-dots" pointer-events="none" visibility="hidden">' + series.map(function (s, i) {
        return '<circle class="chart-hover-dot" data-hover-series="' + i + '" cx="' + padL + '" cy="' + padT + '" r="4" fill="' + esc(s.color || '#3e6a85') + '"></circle>';
      }).join('') + '</g>' +
      '<g class="chart-tooltip" pointer-events="none" visibility="hidden"><rect width="' + tooltipWidth + '" height="' + tooltipHeight + '" rx="7"></rect>' +
      '<text class="chart-tooltip-date" x="10" y="19"></text>' +
      series.map(function (s, i) {
        var yy = 38 + i * 19;
        return '<text class="chart-tooltip-series" x="10" y="' + yy + '">' + esc(s.name || 'Series ' + (i + 1)) + '</text>' +
          '<text class="chart-tooltip-value" x="' + (tooltipWidth - 10) + '" y="' + yy + '" text-anchor="end" data-tooltip-series="' + i + '"></text>';
      }).join('') +
      (opts.ref ? '<text class="chart-tooltip-shortfall" x="10" y="' + (38 + series.length * 19) + '"></text>' : '') + '</g>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart interactive-chart" role="img" aria-label="' + esc(opts.aria || 'Chart') + '">' + g + interaction + '</svg>';
  }

  function makeChartTouchTooltip(chart) {
    var tooltip = document.createElement('div');
    tooltip.className = 'chart-touch-tooltip';
    tooltip.setAttribute('role', 'status');
    tooltip.setAttribute('aria-live', 'polite');
    chart.parentNode.insertBefore(tooltip, chart.nextSibling);
    return tooltip;
  }
  function bindCharts(root) {
    (root || document).querySelectorAll('svg.interactive-chart').forEach(function (chart) {
      var hit = chart.querySelector('.chart-hit-area');
      if (hit && !hit.getAttribute('data-bound')) {
      hit.setAttribute('data-bound', 'true');
      var touchTooltip = makeChartTouchTooltip(chart);
      var values = JSON.parse(hit.getAttribute('data-values'));
      var dates = JSON.parse(hit.getAttribute('data-dates'));
      var count = +hit.getAttribute('data-count');
      var left = +hit.getAttribute('data-left'), right = +hit.getAttribute('data-right');
      var top = +hit.getAttribute('data-top'), bottom = +hit.getAttribute('data-bottom');
      var min = +hit.getAttribute('data-min'), span = +hit.getAttribute('data-span');
      var reserve = hit.hasAttribute('data-reserve') ? +hit.getAttribute('data-reserve') : null;
      var crosshair = chart.querySelector('.chart-crosshair');
      var dots = chart.querySelector('.chart-hover-dots');
      var tooltip = chart.querySelector('.chart-tooltip');
      var tooltipWidth = +tooltip.querySelector('rect').getAttribute('width');
      var activeIndex = 0;

      function show(index) {
        activeIndex = Math.max(0, Math.min(count - 1, index));
        var px = left + (right - left) * (count === 1 ? 0.5 : activeIndex / (count - 1));
        crosshair.setAttribute('x1', px);
        crosshair.setAttribute('x2', px);
        crosshair.setAttribute('visibility', 'visible');
        dots.setAttribute('visibility', 'visible');
        var shortfall = 0;
        values.forEach(function (line, i) {
          var dot = chart.querySelector('[data-hover-series="' + i + '"]');
          dot.setAttribute('cx', px);
          dot.setAttribute('cy', top + (bottom - top) * (1 - (line[activeIndex] - min) / span));
          var valueText = chart.querySelector('[data-tooltip-series="' + i + '"]');
          var balance = line[activeIndex];
          valueText.textContent = rm(balance);
          if (reserve !== null && balance < reserve) shortfall = Math.max(shortfall, reserve - balance);
        });
        var dateText = chartDateText(dates[activeIndex] || '');
        tooltip.querySelector('.chart-tooltip-date').textContent = dateText;
        var shortfallText = tooltip.querySelector('.chart-tooltip-shortfall');
        if (shortfallText) shortfallText.textContent = shortfall ? 'Max reserve shortfall: ' + rm(shortfall) : 'No reserve breach at this date';
        var tx = px + 12;
        if (tx + tooltipWidth > +chart.viewBox.baseVal.width - 6) tx = px - tooltipWidth - 12;
        tx = Math.max(4, tx);
        tooltip.setAttribute('transform', 'translate(' + tx + ',' + (top + 4) + ')');
        tooltip.setAttribute('visibility', 'visible');
        hit.setAttribute('aria-valuenow', String(activeIndex));
        hit.setAttribute('aria-valuetext', dateText + values.map(function (line, i) {
          return '; ' + (chart.querySelector('[data-tooltip-series="' + i + '"]').previousElementSibling.textContent) + ' ' + rm(line[activeIndex]);
        }).join(''));
        var touchLines = [dateText];
        values.forEach(function (line, i) {
          var seriesName = chart.querySelector('[data-tooltip-series="' + i + '"]').previousElementSibling.textContent;
          touchLines.push(seriesName + ': ' + rm(line[activeIndex]));
        });
        if (reserve !== null) touchLines.push(shortfall ? 'Reserve shortfall: ' + rm(shortfall) : 'No reserve breach');
        touchTooltip.textContent = touchLines.join(' · ');
      }

      function move(event) {
        var point = chart.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        var matrix = chart.getScreenCTM();
        if (!matrix) return;
        var local = point.matrixTransform(matrix.inverse());
        var index = Math.round((local.x - left) / (right - left) * (count - 1));
        show(index);
      }

      hit.addEventListener('pointermove', function (event) {
        move(event);
        if (event.pointerType === 'touch') {
          tooltip.setAttribute('visibility', 'hidden');
          touchTooltip.classList.add('is-visible');
        } else {
          touchTooltip.classList.remove('is-visible');
        }
      });
      hit.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'touch') {
          move(event);
          tooltip.setAttribute('visibility', 'hidden');
          touchTooltip.classList.add('is-visible');
        }
      });
      hit.addEventListener('pointerleave', function (event) {
        if (event.pointerType === 'touch') return;
        crosshair.setAttribute('visibility', 'hidden');
        dots.setAttribute('visibility', 'hidden');
        tooltip.setAttribute('visibility', 'hidden');
        touchTooltip.classList.remove('is-visible');
      });
      hit.addEventListener('pointercancel', function () {
        crosshair.setAttribute('visibility', 'hidden');
        dots.setAttribute('visibility', 'hidden');
        tooltip.setAttribute('visibility', 'hidden');
        touchTooltip.classList.remove('is-visible');
      });
      hit.addEventListener('focus', function () {
        show(activeIndex);
        tooltip.setAttribute('visibility', 'hidden');
        touchTooltip.classList.add('is-visible');
      });
      hit.addEventListener('blur', function () {
        crosshair.setAttribute('visibility', 'hidden');
        dots.setAttribute('visibility', 'hidden');
        tooltip.setAttribute('visibility', 'hidden');
        touchTooltip.classList.remove('is-visible');
      });
      hit.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          show(event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
        }
      });
      }

      var barHit = chart.querySelector('.bar-chart-hit-area');
      if (!barHit || barHit.getAttribute('data-bound')) return;
      barHit.setAttribute('data-bound', 'true');
      var barValues = JSON.parse(barHit.getAttribute('data-values'));
      var barNames = JSON.parse(barHit.getAttribute('data-series-names'));
      var barColors = JSON.parse(barHit.getAttribute('data-colors'));
      var barLabels = JSON.parse(barHit.getAttribute('data-labels'));
      var barDates = JSON.parse(barHit.getAttribute('data-dates'));
      var barCount = +barHit.getAttribute('data-count');
      var barLeft = +barHit.getAttribute('data-left'), barRight = +barHit.getAttribute('data-right');
      var barTop = +barHit.getAttribute('data-top'), barBottom = +barHit.getAttribute('data-bottom');
      var barMax = +barHit.getAttribute('data-max');
      var barMoney = barHit.getAttribute('data-money') === 'true';
      var barSuffix = barHit.getAttribute('data-suffix') || '';
      var barCrosshair = chart.querySelector('.chart-crosshair');
      var barDots = chart.querySelector('.chart-hover-dots');
      var barTooltip = chart.querySelector('.chart-tooltip');
      var barTooltipWidth = +barTooltip.querySelector('rect').getAttribute('width');
      var activeBar = 0;
      var barTouchTooltip = makeChartTouchTooltip(chart);

      function barValue(value) { return barMoney ? rm(value) : value + barSuffix; }
      function showBar(index) {
        activeBar = Math.max(0, Math.min(barCount - 1, index));
        var slot = (barRight - barLeft) / barCount;
        var px = barLeft + slot * (activeBar + 0.5);
        barCrosshair.setAttribute('x1', px);
        barCrosshair.setAttribute('x2', px);
        barCrosshair.setAttribute('visibility', 'visible');
        barDots.setAttribute('visibility', 'visible');
        barValues.forEach(function (values, i) {
          var dot = chart.querySelector('[data-bar-hover-series="' + i + '"]');
          dot.setAttribute('cx', px);
          dot.setAttribute('cy', barBottom - (barBottom - barTop) * values[activeBar] / barMax);
          dot.setAttribute('fill', i ? '#89cff0' : barColors[activeBar]);
          chart.querySelector('[data-tooltip-series="' + i + '"]').textContent = barNames[i] + ': ' + barValue(values[activeBar]);
        });
        var dateText = chartDateText(barDates[activeBar] || '');
        var labelText = barLabels[activeBar] || '';
        barTooltip.querySelector('.chart-tooltip-date').textContent = dateText || labelText;
        barTooltip.querySelector('.chart-tooltip-label').textContent = dateText ? labelText : '';
        var tx = px + 12;
        if (tx + barTooltipWidth > +chart.viewBox.baseVal.width - 6) tx = px - barTooltipWidth - 12;
        barTooltip.setAttribute('transform', 'translate(' + Math.max(4, tx) + ',' + (barTop + 4) + ')');
        barTooltip.setAttribute('visibility', 'visible');
        barHit.setAttribute('aria-valuenow', String(activeBar));
        barHit.setAttribute('aria-valuetext', [dateText, labelText].filter(Boolean).join(' · ') + barValues.map(function (values, i) {
          return '; ' + barNames[i] + ' ' + barValue(values[activeBar]);
        }).join(''));
        barTouchTooltip.textContent = [dateText, labelText].filter(Boolean).concat(barValues.map(function (values, i) {
          return barNames[i] + ': ' + barValue(values[activeBar]);
        })).join(' · ');
      }

      function moveBar(event) {
        var point = chart.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        var matrix = chart.getScreenCTM();
        if (!matrix) return;
        var local = point.matrixTransform(matrix.inverse());
        showBar(Math.floor((local.x - barLeft) / (barRight - barLeft) * barCount));
      }

      function hideBar(event) {
        if (event && event.pointerType === 'touch') return;
        barCrosshair.setAttribute('visibility', 'hidden');
        barDots.setAttribute('visibility', 'hidden');
        barTooltip.setAttribute('visibility', 'hidden');
        barTouchTooltip.classList.remove('is-visible');
      }

      barHit.addEventListener('pointermove', function (event) {
        moveBar(event);
        if (event.pointerType === 'touch') {
          barTooltip.setAttribute('visibility', 'hidden');
          barTouchTooltip.classList.add('is-visible');
        } else {
          barTouchTooltip.classList.remove('is-visible');
        }
      });
      barHit.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'touch') {
          moveBar(event);
          barTooltip.setAttribute('visibility', 'hidden');
          barTouchTooltip.classList.add('is-visible');
        }
      });
      barHit.addEventListener('pointerleave', hideBar);
      barHit.addEventListener('pointercancel', function () {
        hideBar();
        barTouchTooltip.classList.remove('is-visible');
      });
      barHit.addEventListener('focus', function () {
        showBar(activeBar);
        barTooltip.setAttribute('visibility', 'hidden');
        barTouchTooltip.classList.add('is-visible');
      });
      barHit.addEventListener('blur', hideBar);
      barHit.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          showBar(event.key === 'Home' ? 0 : event.key === 'End' ? barCount - 1 : activeBar + (event.key === 'ArrowRight' ? 1 : -1));
        }
      });
    });
  }

  // bars: [{label, value, color, date}]; opts: {h, money, compare:[values], dates, period}
  function barChart(bars, opts) {
    opts = opts || {};
    var W = opts.w || 640, H = opts.h || 220, padL = 56, padR = 10, padB = 30, padT = 14;
    var vals = bars.map(function (b) { return b.value; }).concat(opts.compare || []);
    var max = opts.yMax || Math.max.apply(null, vals) * 1.1 || 1;
    var plotWidth = W - padL - padR, bw = plotWidth / bars.length, plotBottom = H - padB;
    var seriesValues = [bars.map(function (b) { return b.value; })];
    var seriesNames = [opts.seriesName || 'Value'];
    if (opts.compare) {
      seriesValues.push(opts.compare);
      seriesNames.push((opts.compareNames || [])[1] || 'Comparison');
      seriesNames[0] = (opts.compareNames || [])[0] || 'Actual';
    }
    var g = '';
    for (var t = 0; t <= 4; t++) {
      var v = max * t / 4, yy = padT + (H - padT - padB) * (1 - t / 4);
      g += '<line x1="' + padL + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#e1eaf0"/><text x="' + (padL - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="12.5" fill="#8aa0ad">' + (opts.money === false ? Math.round(v) + (opts.suffix || '') : 'RM' + (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : Math.round(v))) + '</text>';
    }
    bars.forEach(function (b, i) {
      var h = (H - padT - padB) * b.value / max, x0 = padL + i * bw + bw * 0.18, w = bw * (opts.compare ? 0.32 : 0.64);
      g += '<rect x="' + x0 + '" y="' + (plotBottom - h) + '" width="' + w + '" height="' + h + '" rx="5" fill="' + (b.color || '#3e6a85') + '"><title>' + esc(b.detail || b.label) + ': ' + (opts.money === false ? b.value + (opts.suffix || '') : rm(b.value)) + '</title></rect>';
      if (opts.compare) {
        var h2 = (H - padT - padB) * opts.compare[i] / max;
        g += '<rect x="' + (x0 + w + 3) + '" y="' + (plotBottom - h2) + '" width="' + w + '" height="' + h2 + '" rx="5" fill="#89cff0"><title>' + esc(b.detail || b.label) + ': ' + (opts.money === false ? opts.compare[i] + (opts.suffix || '') : rm(opts.compare[i])) + '</title></rect>';
      }
      g += '<text x="' + (padL + i * bw + bw / 2) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="12.5" fill="#557080">' + esc(b.label) + '</text>';
    });
    var dates = opts.dates || bars.map(function (b) { return b.date || b.period || opts.period || ''; });
    var labels = bars.map(function (b) { return b.detail || b.label; });
    var colors = bars.map(function (b) { return b.color || '#3e6a85'; });
    var tooltipWidth = 250, tooltipHeight = 48 + seriesValues.length * 19;
    g += '<line class="chart-crosshair" x1="' + padL + '" x2="' + padL + '" y1="' + padT + '" y2="' + plotBottom + '" visibility="hidden"></line>' +
      '<g class="chart-hover-dots" pointer-events="none" visibility="hidden">' + seriesValues.map(function (line, i) {
        return '<circle class="chart-hover-dot" data-bar-hover-series="' + i + '" cx="' + padL + '" cy="' + plotBottom + '" r="4" fill="' + (i ? '#89cff0' : '#3e6a85') + '"></circle>';
      }).join('') + '</g>' +
      '<g class="chart-tooltip" pointer-events="none" visibility="hidden"><rect width="' + tooltipWidth + '" height="' + tooltipHeight + '" rx="7"></rect>' +
      '<text class="chart-tooltip-date" x="10" y="18"></text><text class="chart-tooltip-label chart-tooltip-series" x="10" y="37"></text>' +
      seriesNames.map(function (name, i) {
        return '<text class="chart-tooltip-series" x="10" y="' + (56 + i * 19) + '" data-tooltip-series="' + i + '"></text>';
      }).join('') + '</g>';
    g += '<rect class="bar-chart-hit-area" x="' + padL + '" y="' + padT + '" width="' + plotWidth + '" height="' + (plotBottom - padT) +
      '" tabindex="0" role="slider" aria-label="Explore chart values with arrow keys" aria-valuemin="0" aria-valuemax="' + (bars.length - 1) + '" aria-valuenow="0" aria-valuetext="Use arrow keys to inspect chart values"' +
      ' data-left="' + padL + '" data-right="' + (padL + plotWidth) + '" data-top="' + padT + '" data-bottom="' + plotBottom + '" data-count="' + bars.length +
      '" data-max="' + max + '" data-money="' + (opts.money !== false) + '" data-suffix="' + esc(opts.suffix || '') +
      '" data-values="' + esc(JSON.stringify(seriesValues)) + '" data-series-names="' + esc(JSON.stringify(seriesNames)) +
      '" data-colors="' + esc(JSON.stringify(colors)) + '" data-labels="' + esc(JSON.stringify(labels)) + '" data-dates="' + esc(JSON.stringify(dates)) + '"></rect>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart interactive-chart" role="img" aria-label="' + esc(opts.aria || 'Bar chart') + '">' + g + '</svg>';
  }

  function fmtD(s) {
    var d = JSForecast.parse(s);
    return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
  }
  function fmtDW(s) {
    var d = JSForecast.parse(s);
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + fmtD(s);
  }
  function chartDateText(s) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return fmtDW(s) + ' ' + JSForecast.parse(s).getFullYear();
    return s;
  }
  function rm0(n) { return rm(n, { dp: 0 }); }

  // ---------- layout ----------
  function sidebar(page, m) {
    var html = '<a class="logo" href="dashboard.html"><span class="logo-mark" aria-hidden="true"></span><span>Jom<span class="split">Split</span></span></a>' +
      '<div class="side-biz"><b>' + esc(m.business) + '</b><span>' + (m.outlets || 2) + ' outlets' + (m.demo ? ' · demo' : '') + '</span></div>';
    NAV.forEach(function (g, i) {
      html += '<div class="side-group' + (i ? ' divided' : '') + '"><span class="side-group-label">' + esc(g.group) + '</span>' +
        (g.group === 'Financial Assistant' ? '<span class="side-flagship"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.8 7.6 4.2 11.3 4.7 8.6 7.3 9.2 11 6 9.2 2.8 11 3.4 7.3 0.7 4.7 4.4 4.2z"/></svg>FLAGSHIP</span>' : '') + '</div>';
      g.items.forEach(function (it) {
        html += '<a class="side-link' + (it[0] === page ? ' active' : '') + '" href="' + it[0] + '.html">' + it[2] + '<span>' + it[1] + '</span>' + (it[3] ? '<span class="pri">' + it[3] + '</span>' : '') + '</a>';
      });
    });
    var trial = m.stage === 'subscribed'
      ? '<a class="trial-pill ok" href="subscription.html"><b>Subscribed</b><span>' + (m.outlets || 2) + ' outlets · RM' + (99 * (m.outlets || 2)) + '/month (illustrative)</span></a>'
      : '<a class="trial-pill" href="subscription.html"><b>Free trial · ' + trialLeft(m) + ' days left</b><span>Day ' + (m.trialDay || 1) + ' of ' + M.trial.length + '</span><span class="progress" style="margin-top:6px"><i style="width:' + Math.round((m.trialDay || 1) / M.trial.length * 100) + '%"></i></span></a>';
    html += '<div class="side-foot">' + trial +
      '<a class="side-link" href="../app.html" target="_blank" rel="noopener">' + svg('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>') + '<span>Open diner app ↗</span></a>' +
      '<a class="side-link" href="#" data-m-logout>' + IC.logout + '<span>Log out</span></a></div>';
    return html;
  }

  function outletPicker() {
    var cur = currentOutlet();
    return '<label class="outlet-pick"><span class="hint" style="margin:0">Outlet</span><select data-outlet>' +
      Object.keys(M.outlets).map(function (id) { return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + esc(M.outlets[id].name) + '</option>'; }).join('') +
      '</select></label>';
  }

  var PAGE, KEY, ctx;
  function renderMain() {
    var main = document.getElementById('m-main');
    if (!main) return;
    var y = window.scrollY;
    main.innerHTML = PAGE.html(ctx);
    bindCharts(main);
    if (PAGE.bind) PAGE.bind(ctx);
    window.scrollTo(0, y);
  }

  function boot() {
    KEY = document.body.getAttribute('data-page');
    var PAGES = window.MPAGES || {};
    PAGE = PAGES[KEY];
    var root = document.getElementById('m-root');
    if (!PAGE || !root) return;
    var m = auth.get();
    if (PAGE.auth !== false && !m) { location.replace('login.html?next=' + encodeURIComponent(KEY)); return; }
    ctx = { M: M, m: m, key: KEY, st: st, setSt: setSt, rerender: renderMain, outlet: currentOutlet(), auth: auth };
    document.title = 'JomSplit – ' + PAGE.title;

    if (PAGE.shell === false) { root.innerHTML = '<div id="m-main">' + PAGE.html(ctx) + '</div>'; if (PAGE.bind) PAGE.bind(ctx); return; }

    root.innerHTML = '<div class="app-shell"><aside class="sidebar" id="m-side">' + sidebar(KEY, m) + '</aside>' +
      '<div class="side-scrim" data-menu></div>' +
      '<main class="app-main"><div class="app-head"><div class="row nowrap" style="align-items:flex-start">' +
      '<button class="btn btn-outline btn-sm menu-toggle" data-menu aria-label="Open menu">' + IC.menu + '</button>' +
      '<div><h1>' + esc(PAGE.title) + '</h1>' + (PAGE.sub ? '<div class="muted small">' + PAGE.sub + '</div>' : '') + '</div></div>' +
      '<div class="row">' + (PAGE.outlet ? outletPicker() : '') + '<span class="badge sim">Simulated data</span></div></div>' +
      '<div id="m-main"></div></main></div>';
    renderMain();
  }

  // ---------- delegated events ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-mtoast]');
    if (t) { e.preventDefault(); JS.toast(t.getAttribute('data-mtoast')); return; }
    if (e.target.closest('[data-m-logout]')) { e.preventDefault(); auth.logout(); return; }
    if (e.target.closest('[data-menu]')) { document.getElementById('m-side').classList.toggle('open'); document.body.classList.toggle('menu-open'); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-outlet]')) { store.set('moutlet', e.target.value); ctx.outlet = e.target.value; renderMain(); }
  });

  window.JSM = { IC: IC, auth: auth, st: st, setSt: setSt, readiness: readiness, readyBadge: readyBadge, lineChart: lineChart, barChart: barChart, bindCharts: bindCharts,
    fmtD: fmtD, fmtDW: fmtDW, rm0: rm0, trialLeft: trialLeft, currentOutlet: currentOutlet, boot: boot, NAV: NAV };
})();
