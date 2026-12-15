(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  function runTestCases() {
    var split = global.JSSplit;
    var merchant = global.JSMerchant;
    var forecast = global.JSForecast;
    if (!split || !merchant || !forecast) {
      throw new Error('Load the split, merchant and forecast business functions before running tests.');
    }

    var excelTests = [], splitTests = [], forecastTests = [];
    function equal(actual, expected) {
      return actual === expected;
    }
    function close(actual, expected) {
      return typeof actual === 'number' && Math.abs(actual - expected) < 0.000001;
    }
    function record(target, feature, testCase, expected, run, comparator) {
      var actual, passed = false, error = null;
      try {
        actual = run();
        passed = comparator ? comparator(actual, expected) : equal(actual, expected);
      } catch (e) {
        actual = 'Error';
        error = e.message;
      }
      target.push({
        feature: feature, testCase: testCase, expected: expected,
        actual: actual, status: passed ? 'Pass' : 'Fail', error: error
      });
    }
    function cashInput(overrides) {
      return Object.assign({
        openingCash: 5000,
        expectedReceipts: 8000,
        otherInflows: 0,
        delayedReceipts: 0,
        variableExpenses: 6000,
        fixedExpenses: 3000,
        receiptChange: 0,
        variableChange: 0
      }, overrides || {});
    }
    function splitBill(mode, state) {
      var bill = {
        items: [{ id: 'food', price: 100, share: { A: 30, B: 45, C: 25 } }],
        voucher: { amount: 6, minSpend: 100 },
        charges: { serviceChargePct: 10, sstPct: 6 }
      };
      return split.compute(bill, Object.assign({ mode: mode, diners: ['A', 'B', 'C'] }, state || {}));
    }
    function splitResult(mode, state) {
      var result = splitBill(mode, state);
      return {
        total: result.total / 100,
        shares: ['A', 'B', 'C'].map(function (id) { return result.per[id].total / 100; }),
        balanced: result.ok
      };
    }

    var roiBase = { incrementalRevenue: 500, margin: 0.4, totalCampaignCosts: 100 };
    var roiLoss = { incrementalRevenue: 100, margin: 0.4, totalCampaignCosts: 100 };
    var roiFree = { incrementalRevenue: 500, margin: 0.4, totalCampaignCosts: 0 };
    var roiIncomplete = { incrementalRevenue: null, margin: 0.4, totalCampaignCosts: 100 };
    var roiCases = [
      ['Base case', roiBase, 1],
      ['Loss case', roiLoss, -0.6],
      ['No campaign cost', roiFree, 'N/A'],
      ['Incomplete Data Test', roiIncomplete, 'Incomplete']
    ];
    roiCases.forEach(function (item) {
      record(excelTests, 'Voucher ROI', item[0], item[2], function () {
        var result = merchant.roi(item[1]);
        return result.status === 'Incomplete' ? 'Incomplete' : result.roi === null ? 'N/A' : result.roi;
      }, typeof item[2] === 'number' ? close : equal);
    });

    var merchantCases = [
      ['Base case', { verifiedPaymentRecovery: 100, actualLabourSavings: 50, netIncrementalProfit: 100, subscriptionFee: 99, otherCosts: 0 }, 151],
      ['Loss case', { verifiedPaymentRecovery: 0, actualLabourSavings: 0, netIncrementalProfit: -60, subscriptionFee: 99, otherCosts: 20 }, -179],
      ['Free trial', { verifiedPaymentRecovery: 100, actualLabourSavings: 0, netIncrementalProfit: 100, subscriptionFee: 0, otherCosts: 0 }, 200],
      ['Incomplete Data Test', { verifiedPaymentRecovery: 100, actualLabourSavings: 50, netIncrementalProfit: 100, subscriptionFee: 99 }, 'Incomplete']
    ];
    merchantCases.forEach(function (item) {
      record(excelTests, 'Merchant Value Report', item[0], item[2], function () {
        return merchant.netMerchantFinancialValue(item[1]);
      }, typeof item[2] === 'number' ? close : equal);
    });

    var forecastCases = [
      ['Cash flow forecast', 'Base case', cashInput(), 4000],
      ['Scenario analysis', 'Downside', cashInput({ receiptChange: -0.2, variableChange: 0.1 }), 1800],
      ['Scenario analysis', 'Settlement delay', cashInput({ delayedReceipts: 2000 }), 2000],
      ['Cash flow forecast', 'Incomplete Data Test', cashInput({ expectedReceipts: undefined }), 'Incomplete']
    ];
    forecastCases.forEach(function (item) {
      record(excelTests, item[0], item[1], item[3], function () {
        return forecast.calculateClosingCash(item[2]);
      }, typeof item[3] === 'number' ? close : equal);
    });

    [
      ['Downside', cashInput({ receiptChange: -0.2, variableChange: 0.1 }), 'Below reserve'],
      ['Settlement delay', cashInput({ delayedReceipts: 2000 }), 'Below reserve']
    ].forEach(function (item) {
      record(excelTests, 'Liquidity alert', item[0], item[2], function () {
        return forecast.liquidityStatus(forecast.calculateClosingCash(item[1]), 2500);
      });
    });

    record(excelTests, 'Data completeness', 'Incomplete Data Test', 'Incomplete', function () {
      var missingInput = cashInput({ expectedReceipts: undefined });
      var invalidInputs = [
        cashInput({ expectedReceipts: -1 }),
        cashInput({ expectedReceipts: 100, receiptChange: -0.5, delayedReceipts: 51 }),
        cashInput({ receiptChange: -1.01 }),
        cashInput({ variableChange: -1.01 })
      ];
      return forecast.dataCompleteness(missingInput) === 'Incomplete' &&
        invalidInputs.every(function (input) {
          return forecast.dataCompleteness(input) === 'Incomplete' &&
            forecast.calculateClosingCash(input) === 'Incomplete';
        })
        ? 'Incomplete' : 'Complete';
    });

    record(forecastTests, 'Negative cash alert', 'Negative closing cash', 'Negative cash', function () {
      var balance = forecast.calculateClosingCash(cashInput({
        openingCash: 0, expectedReceipts: 1000, variableExpenses: 500, fixedExpenses: 1000
      }));
      return forecast.liquidityStatus(balance, 0);
    });

    record(splitTests, 'Split', 'Excel equal split formula', {
      total: 110, shares: [36.67, 36.67, 36.66], balanced: true
    }, function () {
      return splitResult('equal');
    }, function (actual, expected) {
      return actual.balanced === expected.balanced && close(actual.total, expected.total) &&
        actual.shares.every(function (share, i) { return close(share, expected.shares[i]); });
    });
    record(splitTests, 'Split', 'Excel itemised split formula', {
      total: 110, shares: [33, 49.5, 27.5], balanced: true
    }, function () {
      return splitResult('item');
    }, function (actual, expected) {
      return actual.balanced === expected.balanced && close(actual.total, expected.total) &&
        actual.shares.every(function (share, i) { return close(share, expected.shares[i]); });
    });
    record(splitTests, 'Split', 'Excel percentage split formula', {
      total: 110, shares: [55, 33, 22], balanced: true
    }, function () {
      return splitResult('percent', { percents: { A: 50, B: 30, C: 20 } });
    }, function (actual, expected) {
      return actual.balanced === expected.balanced && close(actual.total, expected.total) &&
        actual.shares.every(function (share, i) { return close(share, expected.shares[i]); });
    });
    record(splitTests, 'Split', 'RM116.60 equal split rounding', [38.87, 38.87, 38.86], function () {
      var result = split.compute({
        items: [{ id: 'bill', price: 116.60 }],
        charges: { serviceChargePct: 0, sstPct: 0 },
        voucher: null
      }, { mode: 'equal', diners: ['A', 'B', 'C'] });
      return ['A', 'B', 'C'].map(function (id) { return result.per[id].total / 100; });
    }, function (actual, expected) {
      return actual.every(function (share, i) { return close(share, expected[i]); });
    });
    record(splitTests, 'Split', 'Full voucher redemption across all split modes', [0, 0, 0, 0, 0], function () {
      var bill = {
        items: [{ id: 'food', price: 100, share: { A: 1, B: 1, C: 1 } }],
        voucher: { amount: 116, minSpend: 100 },
        charges: { serviceChargePct: 10, sstPct: 6 }
      };
      var methods = [
        { mode: 'equal' },
        { mode: 'item', shares: { food: { A: 1, B: 1, C: 1 } } },
        { mode: 'percent', percents: { A: 34, B: 33, C: 33 } },
        { mode: 'custom', custom: { A: '0.00', B: '0.00', C: '0.00' } },
        { mode: 'full', payer: 'A' }
      ];
      return methods.map(function (method) {
        var result = split.compute(bill, Object.assign({ diners: ['A', 'B', 'C'] }, method));
        if (!result.ok) throw new Error(method.mode + ' split was invalid: ' + result.error);
        return result.total / 100;
      });
    }, function (actual, expected) {
      return actual.every(function (total, i) { return close(total, expected[i]); });
    });
    record(splitTests, 'Split', 'Table 8 bill balance', {
      total: 201.12, shares: [42.73, 51.38, 49.92, 57.09], balanced: true
    }, function () {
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
      return {
        total: result.total / 100,
        shares: bill.diners.map(function (id) { return result.per[id].total / 100; }),
        balanced: result.ok && result.sumOfShares === result.total
      };
    }, function (actual, expected) {
      return actual.balanced === expected.balanced && close(actual.total, expected.total) &&
        actual.shares.every(function (share, i) { return close(share, expected.shares[i]); });
    });

    var results = excelTests.concat(splitTests, forecastTests);
    return {
      version: VERSION,
      exportedAt: new Date().toISOString().slice(0, 10),
      excelTestCount: excelTests.length,
      excelPassed: excelTests.filter(function (result) { return result.status === 'Pass'; }).length,
      excelFailed: excelTests.filter(function (result) { return result.status !== 'Pass'; }).length,
      splitTestCount: splitTests.length,
      splitPassed: splitTests.filter(function (result) { return result.status === 'Pass'; }).length,
      splitFailed: splitTests.filter(function (result) { return result.status !== 'Pass'; }).length,
      forecastTestCount: forecastTests.length,
      forecastPassed: forecastTests.filter(function (result) { return result.status === 'Pass'; }).length,
      forecastFailed: forecastTests.filter(function (result) { return result.status !== 'Pass'; }).length,
      results: results
    };
  }

  function exportTestResults() {
    var report = runTestCases();
    var rows = [['Version', 'Export date', 'Suite', 'Feature', 'Test case', 'Expected', 'Actual', 'Status']];
    report.results.forEach(function (result, index) {
      var suite = index < report.excelTestCount ? 'Prototype Validation'
        : index < report.excelTestCount + report.splitTestCount ? 'Additional split tests'
          : 'Additional forecast tests';
      rows.push([
        report.version,
        report.exportedAt,
        suite,
        result.feature,
        result.testCase,
        JSON.stringify(result.expected),
        JSON.stringify(result.actual),
        result.status
      ]);
    });
    function csvCell(value) { return '"' + String(value).replace(/"/g, '""') + '"'; }
    var csv = rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = 'JomSplit-validation-' + report.exportedAt + '.csv';
    link.click();
    URL.revokeObjectURL(url);
    return report;
  }

  global.runTestCases = runTestCases;
  global.exportTestResults = exportTestResults;
})(window);
