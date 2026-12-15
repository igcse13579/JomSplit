/* =========================================================
   JomSplit split engine (illustrative — pending Member 4 validation)
   All money is handled in integer sen to avoid rounding errors.

   Order of charges:
     subtotal → minus voucher (if min. spend met) → + service charge
     → + SST on (discounted subtotal + service charge) → table total
   Each component is split in sen with largest remainder; diner totals
   are the sums of their components.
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

  // Split `amount` (sen) across weights, optionally respecting per-diner caps.
  function largestRemainder(amount, ids, weights, caps) {
    var out = {};
    ids.forEach(function (id) { out[id] = 0; });
    if (!isFinite(amount) || amount < 0 || !ids.length) return out;
    var left = amount;
    var active = ids.filter(function (id) {
      return isFinite(weights[id]) && weights[id] > 0 && (!caps || caps[id] > 0);
    });
    if (!caps && active.length === ids.length && active.every(function (id) { return weights[id] === weights[ids[0]]; })) {
      var each = Math.floor(amount / ids.length), extra = amount - each * ids.length;
      ids.forEach(function (id, i) { out[id] = each + (i < extra ? 1 : 0); });
      return out;
    }
    while (left > 0 && active.length) {
      var W = active.reduce(function (s, id) { return s + weights[id]; }, 0);
      if (W <= 0 || !isFinite(W)) break;
      var rows = active.map(function (id, i) {
        var exact = left * weights[id] / W;
        var capLeft = caps ? caps[id] - out[id] : Infinity;
        return { id: id, exact: exact, rem: exact - Math.floor(exact), capLeft: capLeft, i: i };
      });
      var capped = rows.filter(function (r) { return r.exact >= r.capLeft - 1e-9; });
      if (capped.length) {
        capped.forEach(function (r) { out[r.id] += r.capLeft; left -= r.capLeft; });
        active = active.filter(function (id) { return !capped.some(function (r) { return r.id === id; }); });
        continue;
      }
      rows.forEach(function (r) {
        var fl = Math.floor(r.exact + 1e-9);
        out[r.id] += fl;
        left -= fl;
      });
      rows.sort(function (a, b) { return (b.rem - a.rem) || (a.i - b.i); })
        .forEach(function (r) {
          if (left > 0 && out[r.id] < (caps ? caps[r.id] : Infinity)) {
            out[r.id] += 1;
            left -= 1;
          }
        });
      active = active.filter(function (id) { return !caps || out[id] < caps[id]; });
    }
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
    var D = (v && state.voucherOn !== false && S >= sen(v.minSpend || 0))
      ? Math.min(sen(v.amount), S) : 0;
    var netSubtotal = S - D;
    var SC = Math.round(netSubtotal * (ch.serviceChargePct || 0) / 100);
    var SST = Math.round((netSubtotal + SC) * (ch.sstPct || 0) / 100);
    var T = netSubtotal + SC + SST;

    var res = {
      items: items, subtotal: S, discount: D, serviceCharge: SC, sst: SST, total: T,
      charges: ch, per: {}, unassigned: [], duplicates: [], error: null, itemShares: {}
    };

    items.forEach(function (it) {
      if (it.duplicateOf && !removed[it.id]) res.duplicates.push(it);
    });

    // ---- weights per diner ----
    var w = {}, customValid = false;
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
        var itemPer = largestRemainder(sen(it.price), ids, sh);
        res.itemShares[it.id] = itemPer;
        ids.forEach(function (id) {
          var part = itemPer[id];
          w[id] += part;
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
      customValid = !invalidCustom && !negativeCustom && sumC === T;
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
    var subPer, discPer, scPer, sstPer;
    if (mode === 'custom' && customValid) {
      var allocationWeights = Object.assign({}, w), weightTotal = ids.reduce(function (sum, id) { return sum + allocationWeights[id]; }, 0);
      if (!weightTotal) ids.forEach(function (id) { allocationWeights[id] = 1; });
      discPer = largestRemainder(D, ids, allocationWeights);
      var grossPer = {}, scCaps = {}, sstCaps = {};
      ids.forEach(function (id) {
        grossPer[id] = w[id] + discPer[id];
        scCaps[id] = grossPer[id];
      });
      scPer = largestRemainder(SC, ids, allocationWeights, scCaps);
      ids.forEach(function (id) { sstCaps[id] = grossPer[id] - scPer[id]; });
      sstPer = largestRemainder(SST, ids, allocationWeights, sstCaps);
      subPer = {};
      ids.forEach(function (id) { subPer[id] = grossPer[id] - scPer[id] - sstPer[id]; });
    } else {
      subPer = largestRemainder(S, ids, w);
      discPer = largestRemainder(D, ids, w, subPer);
      var netPer = {};
      ids.forEach(function (id) { netPer[id] = subPer[id] - discPer[id]; });
      scPer = largestRemainder(SC, ids, netPer);
      var taxablePer = {};
      ids.forEach(function (id) { taxablePer[id] = netPer[id] + scPer[id]; });
      sstPer = largestRemainder(SST, ids, taxablePer);
    }
    if (mode !== 'custom' || customValid) {
      var targetPer = largestRemainder(T, ids, w);
      var receivers = [], donors = [];
      ids.forEach(function (id) {
        var current = subPer[id] - discPer[id] + scPer[id] + sstPer[id];
        var adjustment = targetPer[id] - current;
        if (adjustment > 0) receivers.push({ id: id, remaining: adjustment });
        else if (adjustment < 0) donors.push({ id: id, remaining: -adjustment });
      });
      while (receivers.length && donors.length) {
        var receiver = receivers[0], donor = donors[0];
        var transfer = Math.min(receiver.remaining, donor.remaining), leftToTransfer = transfer;
        var serviceTransfer = Math.min(leftToTransfer, scPer[donor.id]);
        scPer[donor.id] -= serviceTransfer;
        scPer[receiver.id] += serviceTransfer;
        leftToTransfer -= serviceTransfer;
        var sstTransfer = Math.min(leftToTransfer, sstPer[donor.id]);
        sstPer[donor.id] -= sstTransfer;
        sstPer[receiver.id] += sstTransfer;
        leftToTransfer -= sstTransfer;
        var discountTransfer = Math.min(leftToTransfer, discPer[receiver.id], subPer[donor.id] - discPer[donor.id]);
        discPer[receiver.id] -= discountTransfer;
        discPer[donor.id] += discountTransfer;
        leftToTransfer -= discountTransfer;
        if (leftToTransfer > 0) {
          res.error = 'Split rounding adjustment exceeds the allocated charges and discount.';
          break;
        }
        receiver.remaining -= transfer;
        donor.remaining -= transfer;
        if (!receiver.remaining) receivers.shift();
        if (!donor.remaining) donors.shift();
      }
      if ((receivers.length || donors.length) && !res.error) {
        res.error = 'Split rounding adjustment could not be balanced.';
      }
    }
    ids.forEach(function (id) {
      var t = subPer[id] - discPer[id] + scPer[id] + sstPer[id];
      res.per[id] = {
        subtotal: subPer[id], discount: discPer[id], serviceCharge: scPer[id], sst: sstPer[id], total: t
      };
    });
    res.sumOfShares = ids.reduce(function (s, id) { return s + res.per[id].total; }, 0);
    var partsBalanced = [
      [subPer, S], [discPer, D], [scPer, SC], [sstPer, SST]
    ].every(function (part) {
      return ids.reduce(function (s, id) { return s + part[0][id]; }, 0) === part[1];
    });
    var nonNegative = ids.every(function (id) {
      var p = res.per[id];
      return p.subtotal >= 0 && p.discount >= 0 && p.serviceCharge >= 0 && p.sst >= 0 && p.total >= 0;
    });
    var breakdownBalanced = ids.every(function (id) {
      var p = res.per[id];
      return p.total === p.subtotal - p.discount + p.serviceCharge + p.sst;
    });
    res.balanced = res.sumOfShares === T && partsBalanced && breakdownBalanced;
    if ((!nonNegative || !res.balanced) && !res.error) res.error = 'Split amounts do not balance. Please review the shares.';
    res.ok = !res.error && nonNegative && res.balanced;
    return res;
  }

  window.JSSplit = { compute: compute, largestRemainder: largestRemainder, sen: sen };
})();
