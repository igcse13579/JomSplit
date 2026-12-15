(function (global) {
  'use strict';

  function runTestCases() {
    var results = [];

    function test(name, fn) {
      try {
        fn();
        results.push({ name: name, passed: true });
      } catch (error) {
        results.push({ name: name, passed: false, error: error.message });
      }
    }

    function assertEqual(actual, expected, message) {
      if (actual !== expected) {
        throw new Error(message + ' (expected ' + expected + ', got ' + actual + ')');
      }
    }

    function assertClose(actual, expected, message) {
      if (Math.abs(actual - expected) > 0.000001) {
        throw new Error(message + ' (expected ' + expected + ', got ' + actual + ')');
      }
    }

    var split = global.JSSplit;
    var merchant = global.JSMerchant;
    if (!split || !merchant) {
      throw new Error('Load the split and merchant business functions before running tests.');
    }

    test('Table 8 applies voucher before service charge and SST', function () {
      var bill = global.JS_DATA.tableBill;
      var state = {
        mode: 'item',
        diners: bill.diners.slice(),
        removed: { i11: true },
        shares: {},
        voucherOn: true
      };
      bill.items.forEach(function (item) { state.shares[item.id] = item.share; });
      var result = split.compute(bill, state);

      assertEqual(result.subtotal, 18200, 'Table 8 subtotal');
      assertEqual(result.discount, 1000, 'Table 8 voucher');
      assertEqual(result.serviceCharge, 1720, 'Service charge after voucher');
      assertEqual(result.sst, 1135, 'SST after voucher and service charge');
      assertEqual(result.total, 20055, 'Excel-aligned Table 8 total');
      assertEqual(result.sumOfShares, result.total, 'Table 8 shares balance');
      assertEqual(result.per.you.total, 4261, 'Excel-aligned first diner share');
      assertEqual(result.per.meiling.total, 5124, 'Excel-aligned second diner share');
      assertEqual(result.per.jason.total, 4977, 'Excel-aligned third diner share');
      assertEqual(result.per.arjun.total, 5693, 'Excel-aligned fourth diner share');
    });

    test('Equal split allocates remaining cents deterministically', function () {
      var result = split.compute({
        items: [{ id: 'bill', price: 116.60 }],
        charges: { serviceChargePct: 0, sstPct: 0 },
        voucher: null
      }, { mode: 'equal', diners: ['one', 'two', 'three'] });

      assertEqual(result.per.one.total, 3887, 'First share in sen');
      assertEqual(result.per.two.total, 3887, 'Second share in sen');
      assertEqual(result.per.three.total, 3886, 'Third share in sen');
      assertEqual(result.sumOfShares, 11660, 'Equal split sum in sen');
    });

    test('Full voucher redemption leaves every split method at zero', function () {
      var bill = {
        items: [{ id: 'meal', price: 100, share: { one: 1, two: 1 } }],
        voucher: { amount: 100, minSpend: 100 },
        charges: { serviceChargePct: 10, sstPct: 6 }
      };
      var methods = [
        { mode: 'equal' },
        { mode: 'item', shares: { meal: { one: 1, two: 1 } } },
        { mode: 'percent', percents: { one: 50, two: 50 } },
        { mode: 'custom', custom: { one: '0.00', two: '0.00' } },
        { mode: 'full', payer: 'one' }
      ];

      methods.forEach(function (method) {
        var result = split.compute(bill, Object.assign({
          diners: ['one', 'two'],
          voucherOn: true
        }, method));
        assertEqual(result.total, 0, method.mode + ' bill total');
        assertEqual(result.sumOfShares, 0, method.mode + ' allocated total');
        assertEqual(result.per.one.total + result.per.two.total, 0, method.mode + ' diner totals');
        assertEqual(result.ok, true, method.mode + ' split validity');
      });
    });

    test('Net Merchant Financial Value matches the Excel formula, separate from ROI costs', function () {
      var campaign = global.JS_MDATA.campaigns[0];
      var roi = merchant.roi(campaign);
      var value = merchant.netMerchantFinancialValue(campaign);

      assertClose(roi.gross, 5655.65, 'Incremental gross profit');
      assertClose(value, 4275.65, 'Net Merchant Financial Value');
      assertClose(roi.net, 4075.65, 'Rewards ROI includes all campaign costs');
    });

    return {
      passed: results.filter(function (result) { return result.passed; }).length,
      failed: results.filter(function (result) { return !result.passed; }).length,
      results: results
    };
  }

  global.runTestCases = runTestCases;
})(window);
