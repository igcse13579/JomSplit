/* =========================================================
   JomSplit prototype — cash-flow forecast engine (illustrative)
   Rule-based, deterministic. Illustrative figures, subject to pilot validation.

   Each day:  balance = previous balance
                        + cash sales (same day)
                        + card sales from 2 days ago, less card MDR
                        + e-wallet / QR sales from yesterday, less MDR
                        - supplier payments (Mondays, for last week's food cost)
                        - day-to-day variable costs
                        - scheduled fixed payments (rent, payroll, loan, utilities, SST)
   ========================================================= */
(function () {
  'use strict';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }

  function seasonFactor(F, d) {
    var s = iso(d);
    for (var i = 0; i < F.season.length; i++) {
      if (s >= F.season[i].from && s <= F.season[i].to) return F.season[i].factor;
    }
    return 1;
  }

  function dataCompleteness(input) {
    var required = ['openingCash', 'expectedReceipts', 'otherInflows', 'delayedReceipts',
      'variableExpenses', 'fixedExpenses', 'receiptChange', 'variableChange'];
    if (!input) return 'Incomplete';
    var complete = required.every(function (key) {
      return typeof input[key] === 'number' && isFinite(input[key]);
    });
    if (!complete) return 'Incomplete';
    var nonNegative = ['expectedReceipts', 'otherInflows', 'delayedReceipts',
      'variableExpenses', 'fixedExpenses'];
    if (!nonNegative.every(function (key) { return input[key] >= 0; }) ||
        input.receiptChange < -1 || input.variableChange < -1) return 'Incomplete';
    var adjustedReceipts = input.expectedReceipts * (1 + input.receiptChange);
    if (!isFinite(adjustedReceipts) || input.delayedReceipts > adjustedReceipts) return 'Incomplete';
    return 'Complete';
  }

  function calculateClosingCash(input) {
    if (dataCompleteness(input) !== 'Complete') return 'Incomplete';
    var adjustedReceipts = input.expectedReceipts * (1 + input.receiptChange);
    var adjustedVariableExpenses = input.variableExpenses * (1 + input.variableChange);
    var closingCash = input.openingCash + adjustedReceipts + input.otherInflows -
      input.delayedReceipts - adjustedVariableExpenses - input.fixedExpenses;
    return isFinite(closingCash) ? Math.round(closingCash * 100) / 100 : 'Incomplete';
  }

  function liquidityStatus(balance, reserve) {
    if (typeof balance !== 'number' || !isFinite(balance) ||
        typeof reserve !== 'number' || !isFinite(reserve)) return 'Incomplete';
    if (balance < 0) return 'Negative cash';
    return balance < reserve ? 'Below reserve' : 'At / above reserve';
  }

  /**
   * outlet: JS_MDATA.outlets[id]
   * opts: { days, salesPct, costPct, extraStaff, supplierDelay, promo, label }
   */
  function run(outlet, opts) {
    opts = opts || {};
    var M = window.JS_MDATA, F = M.forecast;
    var N = opts.days || 90, PRE = 21;
    var start = parse(M.today);
    var salesMul = 1 + (opts.salesPct || 0) / 100;
    var costMul = 1 + (opts.costPct || 0) / 100;
    var delay = opts.supplierDelay || 0;

    // sales for day index i (negative = history, used for settlements and supplier bills)
    var sales = {};
    for (var i = -PRE; i < N; i++) {
      var d = addDays(start, i);
      var s = F.weekday[d.getDay()] * outlet.salesScale * seasonFactor(F, d);
      if (i >= 0) {
        s *= salesMul;
        if (opts.promo && iso(d) >= F.promo.from && iso(d) <= F.promo.to) s *= 1 + F.promo.lift;
      }
      sales[i] = s;
    }

    var out = [], ev = [], afterHorizon = [];
    for (i = 0; i < N; i++) { out[i] = 0; ev[i] = []; }
    function pay(day, amt, label) {
      if (day < 0) return;
      if (day >= N) {
        afterHorizon.push({ date: iso(addDays(start, day)), amount: amt, label: label });
        return;
      }
      out[day] += amt;
      ev[day].push({ label: label, amount: amt });
    }

    // Include the first supplier due date after the horizon so known in-horizon
    // sales are represented even when their payment falls just outside it.
    for (i = -14; i <= N + 6; i++) {
      if (addDays(start, i).getDay() !== 1) continue;
      var wk = 0;
      for (var k = i - 7; k < i; k++) wk += sales[k] || 0;
      // costs move with sales volume; cost-change % applies to forecast days
      var amt = wk * F.supplierPct * (i >= 0 ? costMul : 1);
      // a new payment delay only applies to bills due from today onwards
      var dl = i >= 0 ? delay : 0;
      pay(i + dl, amt, dl ? 'Supplier payment (delayed ' + dl + ' days)' : 'Supplier payment');
    }

    // scheduled fixed payments
    for (i = 0; i < N; i++) {
      var day = addDays(start, i), ds = iso(day);
      F.fixed.forEach(function (f) {
        if (f.dom && day.getDate() === f.dom) {
          var a = f.amount * outlet.fixedScale;
          if (f.payroll && opts.extraStaff) a += opts.extraStaff * F.staffCost;
          pay(i, a, f.label);
        }
        if (f.date && ds === f.date) pay(i, f.amount * outlet.fixedScale, f.label);
      });
      if (opts.promo && ds === F.promo.from) pay(i, F.promo.setup, 'Promotion set-up');
    }

    // run the balance
    var bal = outlet.opening, days = [];
    var low = { balance: Infinity }, firstBelow = null, firstNegative = null, below = 0;
    for (i = 0; i < N; i++) {
      var dd = addDays(start, i);
      var inflow = sales[i] * F.mix.cash +
        (sales[i - 2] || 0) * F.mix.card * (1 - F.mdr.card) +
        (sales[i - 1] || 0) * F.mix.ewallet * (1 - F.mdr.ewallet);
      var variable = sales[i] * F.variablePct * costMul;
      if (opts.promo && iso(dd) >= F.promo.from && iso(dd) <= F.promo.to) variable += sales[i] * F.promo.costPct;
      var outflow = out[i] + variable;
      bal = calculateClosingCash({
        openingCash: bal, expectedReceipts: inflow, otherInflows: 0, delayedReceipts: 0,
        variableExpenses: variable, fixedExpenses: out[i], receiptChange: 0, variableChange: 0
      });
      if (bal === 'Incomplete') throw new Error('Forecast cash inputs are incomplete.');
      var reserveStatus = liquidityStatus(bal, outlet.reserve);
      if (reserveStatus === 'Incomplete') throw new Error('Forecast reserve inputs are incomplete.');
      var row = { i: i, date: iso(dd), sales: sales[i], inflow: inflow, outflow: outflow,
        balance: bal, reserveStatus: reserveStatus, events: ev[i] };
      days.push(row);
      if (bal < low.balance) low = row;
      if (bal < outlet.reserve) { below++; if (!firstBelow) firstBelow = row; }
      if (bal < 0 && !firstNegative) firstNegative = row;
    }
    var afterHorizonTotal = afterHorizon.reduce(function (sum, payment) { return sum + payment.amount; }, 0);
    return { days: days, low: low, firstBelow: firstBelow, firstNegative: firstNegative, daysBelow: below, end: days[N - 1], reserve: outlet.reserve, opening: outlet.opening, afterHorizon: afterHorizon, afterHorizonTotal: afterHorizonTotal };
  }

  // base + optimistic + pessimistic ranges
  function ranges(outlet, opts) {
    var R = window.JS_MDATA.forecast.ranges;
    opts = opts || {};
    function v(o) { return Object.assign({}, opts, { salesPct: (opts.salesPct || 0) + o.salesPct, costPct: (opts.costPct || 0) + o.costPct }); }
    return { base: run(outlet, opts), optimistic: run(outlet, v(R.optimistic)), pessimistic: run(outlet, v(R.pessimistic)) };
  }

  // Returns a percentage; optional period arrays let callers verify alignment.
  function wape(actual, forecast, actualPeriods, forecastPeriods) {
    if (!Array.isArray(actual) || !Array.isArray(forecast) || actual.length !== forecast.length) return 'Incomplete';
    if (actualPeriods !== undefined || forecastPeriods !== undefined) {
      if (!Array.isArray(actualPeriods) || !Array.isArray(forecastPeriods) ||
          actualPeriods.length !== actual.length || forecastPeriods.length !== forecast.length) return 'Incomplete';
      for (var i = 0; i < actual.length; i++) {
        if (actualPeriods[i] == null || forecastPeriods[i] == null || actualPeriods[i] !== forecastPeriods[i]) return 'Incomplete';
      }
    }

    var num = 0, den = 0;
    for (var j = 0; j < actual.length; j++) {
      var a = actual[j], f = forecast[j];
      if (typeof a !== 'number' || !isFinite(a) || typeof f !== 'number' || !isFinite(f)) return 'Incomplete';
      num += Math.abs(a - f);
      den += Math.abs(a);
    }
    if (den === 0) return 'N/A';
    var percentage = num / den * 100;
    return isFinite(percentage) ? Math.round(percentage * 100) / 100 : 'Incomplete';
  }

  function weekOf(dateStr) {
    var start = parse(window.JS_MDATA.today), d = parse(dateStr);
    return Math.floor((d - start) / 86400000 / 7) + 1;
  }

  window.JSForecast = {
    run: run, ranges: ranges, wape: wape, iso: iso, parse: parse, addDays: addDays, weekOf: weekOf,
    calculateClosingCash: calculateClosingCash, dataCompleteness: dataCompleteness, liquidityStatus: liquidityStatus
  };
})();
