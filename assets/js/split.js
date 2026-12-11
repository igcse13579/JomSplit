/* =========================================================
   JomSplit split engine (illustrative — pending Member 4 validation)
   All money is handled in integer sen to avoid rounding errors.

   Order of charges:
     subtotal → minus voucher (if min. spend met) → + service charge
     → + SST on (net + service charge) → table total
   Each diner's total = table total × their weight, rounded with the
   largest-remainder method so shares always add up exactly.
   ========================================================= */
(function () {
  'use strict';

  function sen(rm) { return Math.round(rm * 100); }

  function parseSplitInput(raw) {
    if (typeof raw !== 'number' && typeof raw !== 'string') return null;
    var text = String(raw).trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
    var value = Number(text);
    if (!isFinite(value) || Math.abs(value * 100) > 9007199254740991 ||
        Math.abs(value * 100 - Math.round(value * 100)) > 1e-7) return null;
    return value;
  }

  // Split `amount` (sen) across weights so the parts add up exactly.
  function largestRemainder(amount, ids, weights) {
    var W = ids.reduce(function (s, id) { return s + (weights[id] || 0); }, 0);
    var out = {};
    if (W <= 0) { ids.forEach(function (id) { out[id] = 0; }); return out; }
    var rows = ids.map(function (id, i) {
      var exact = amount * (weights[id] || 0) / W;
      var fl = Math.floor(exact + 1e-9);
      return { id: id, fl: fl, rem: exact - fl, i: i };
    });
    var left = amount - rows.reduce(function (s, r) { return s + r.fl; }, 0);
    rows.slice().sort(function (a, b) { return (b.rem - a.rem) || (a.i - b.i); })
      .forEach(function (r) { if (left > 0 && r.rem > 1e-9) { r.fl += 1; left -= 1; } });
    // any remaining sen (all remainders zero) go to the first diners
    for (var k = 0; left > 0; k = (k + 1) % rows.length) { rows[k].fl += 1; left -= 1; }
    rows.forEach(function (r) { out[r.id] = r.fl; });
    return out;
  }

  /*
   * bill:  { items:[{id,name,price,share:{dinerId:weight}, duplicateOf}], voucher, charges }
   * state: { mode:'equal'|'item'|'percent'|'custom'|'full', diners:[ids], removed:{itemId:true},
   *          shares:{itemId:{dinerId:weight}}, percents:{id:%}, custom:{id:RM}, payer:'you' }
   */
  function compute(bill, state, charges) {
    var ch = bill.charges || charges || { serviceChargePct: 0, sstPct: 0 };
    var removed = state.removed || {};
    var items = bill.items.filter(function (it) { return !removed[it.id]; });
    var ids = state.diners.slice();

    var S = items.reduce(function (s, it) { return s + sen(it.price); }, 0);
    var v = bill.voucher;
    var D = (v && state.voucherOn !== false && S >= sen(v.minSpend || 0)) ? Math.min(sen(v.amount), S) : 0;
    var N = S - D;
    var SC = Math.round(N * (ch.serviceChargePct || 0) / 100);
    var SST = Math.round((N + SC) * (ch.sstPct || 0) / 100);
    var T = N + SC + SST;

    var res = {
      items: items, subtotal: S, discount: D, serviceCharge: SC, sst: SST, total: T,
      charges: ch, per: {}, unassigned: [], duplicates: [], error: null, itemShares: {}
    };

    items.forEach(function (it) {
      if (it.duplicateOf && !removed[it.id]) res.duplicates.push(it);
    });

    // ---- weights per diner ----
    var w = {};
    ids.forEach(function (id) { w[id] = 0; });
    var mode = state.mode || 'equal';

    if (mode === 'full') {
      var payer = state.payer || ids[0];
      w[payer] = 1;
    } else if (mode === 'equal') {
      ids.forEach(function (id) { w[id] = 1; });
    } else if (mode === 'item') {
      items.forEach(function (it) {
        var sh = (state.shares && state.shares[it.id]) || it.share || {};
        var tot = ids.reduce(function (s, id) { return s + (sh[id] || 0); }, 0);
        if (tot <= 0) { res.unassigned.push(it); return; }
        res.itemShares[it.id] = {};
        ids.forEach(function (id) {
          var part = sen(it.price) * (sh[id] || 0) / tot;
          w[id] += part;
          res.itemShares[it.id][id] = part;
        });
      });
    } else if (mode === 'percent') {
      var sumPct = 0;
      var invalidPct = false, outOfRangePct = false;
      ids.forEach(function (id) {
        var p = parseSplitInput((state.percents || {})[id]);
        if (p === null) { invalidPct = true; w[id] = 0; return; }
        if (p < 0 || p > 100) { outOfRangePct = true; w[id] = 0; return; }
        w[id] = p;
        sumPct += p;
      });
      res.percentTotal = Math.round(sumPct * 100) / 100;
      if (invalidPct) res.error = 'Enter a valid percentage (up to 2 decimal places) for each person.';
      else if (outOfRangePct) res.error = 'Percentages must be between 0% and 100%.';
      else if (Math.abs(sumPct - 100) > 0.001) res.error = 'Percentages add up to ' + res.percentTotal + '%. They must add up to 100%.';
    } else if (mode === 'custom') {
      var sumC = 0, invalidCustom = false, negativeCustom = false;
      ids.forEach(function (id) {
        var amount = parseSplitInput((state.custom || {})[id]);
        if (amount === null) { invalidCustom = true; w[id] = 0; return; }
        if (amount < 0) { negativeCustom = true; w[id] = 0; return; }
        var a = sen(amount);
        w[id] = a;
        sumC += a;
      });
      res.customTotal = sumC;
      if (invalidCustom) res.error = 'Enter a valid custom amount (up to 2 decimal places) for each person.';
      else if (negativeCustom) res.error = 'Custom amounts cannot be negative.';
      else if (sumC !== T) {
        var diff = T - sumC;
        res.error = (diff > 0 ? 'RM' + (diff / 100).toFixed(2) + ' still unassigned.' : 'RM' + (-diff / 100).toFixed(2) + ' too much assigned.') + ' Amounts must add up to the bill total.';
      }
    }

    if (res.unassigned.length && !res.error) res.error = res.unassigned.length + ' item(s) not assigned to anyone yet.';
    if (res.duplicates.length && !res.error) res.error = 'Possible duplicate on the bill. Ask staff to check it first.';

    // ---- allocate each component so every column adds up exactly ----
    var totalPer = (mode === 'custom' && !res.error) ? w : largestRemainder(T, ids, w);
    var subPer = largestRemainder(S, ids, w);
    var discPer = largestRemainder(D, ids, w);
    var scPer = largestRemainder(SC, ids, w);
    ids.forEach(function (id) {
      var t = totalPer[id];
      res.per[id] = {
        subtotal: subPer[id], discount: discPer[id], serviceCharge: scPer[id],
        sst: t - (subPer[id] - discPer[id] + scPer[id]), total: t
      };
    });
    res.sumOfShares = ids.reduce(function (s, id) { return s + res.per[id].total; }, 0);
    res.balanced = res.sumOfShares === T;
    res.ok = !res.error && res.balanced;
    return res;
  }

  window.JSSplit = { compute: compute, largestRemainder: largestRemainder, sen: sen };
})();
