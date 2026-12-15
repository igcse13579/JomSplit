/* =========================================================
   JomSplit prototype — fictional MERCHANT demo data
   Dragon One Dining is fictional. All figures are invented and
   illustrative figures, subject to pilot validation.
   ========================================================= */
window.JS_MDATA = {
  today: '2026-12-08',            // Tuesday
  owner: { name: 'Alex Wong', role: 'Owner', email: 'owner@dragonone.example' },
  trial: { day: 18, length: 30 },

  outlets: {
    ss15:    { id: 'ss15',    name: 'SS15 Subang', short: 'SS15',    opening: 21000, reserve: 15000, salesScale: 1.00, fixedScale: 1.00 },
    bangsar: { id: 'bangsar', name: 'Bangsar',     short: 'Bangsar', opening: 21800, reserve: 11000, salesScale: 0.76, fixedScale: 0.74 }
  },

  // ---- forecast assumptions (illustrative) ----
  forecast: {
    // average daily sales by weekday, Sun..Sat (RM, incl. SST and service charge)
    weekday: [8300, 5100, 5300, 5500, 6000, 8500, 9700],
    season: [
      { from: '2026-12-19', to: '2026-12-31', factor: 1.15, label: 'Christmas & year-end' },
      { from: '2027-01-01', to: '2027-01-12', factor: 0.90, label: 'Post-holiday dip' },
      { from: '2027-01-30', to: '2027-02-14', factor: 1.25, label: 'Chinese New Year' }
    ],
    mix: { cash: 0.22, card: 0.33, ewallet: 0.45 },       // payment mix
    mdr: { card: 0.015, ewallet: 0.008 },                  // processing fees (MDR)
    settlement: { card: 'T+2', ewallet: 'T+1' },
    supplierPct: 0.34,      // food & beverage cost, paid every Monday for last week
    variablePct: 0.14,      // daily variable costs (gas, part-timers, packaging, marketing, misc.)
    staffCost: 2600,        // monthly cost of one extra full-time staff
    fixed: [
      { dom: 1,  label: 'Rent', amount: 16500 },
      { dom: 15, label: 'Equipment loan instalment', amount: 2800 },
      { dom: 18, label: 'Utilities', amount: 4600 },
      { dom: 24, label: 'Payroll & statutory contributions', amount: 62000, payroll: true },
      { date: '2026-12-23', label: 'Year-end staff bonus', amount: 9000 },
      { date: '2027-01-31', label: 'SST remittance (Nov–Dec)', amount: 24100 }   // ~5.66% of Nov–Dec sales (6% SST on food + service charge)
    ],
    promo: { from: '2026-12-15', to: '2027-01-15', lift: 0.06, costPct: 0.025, setup: 1500, label: 'Year-end voucher promotion' },
    ranges: {
      optimistic:  { salesPct: 8,   costPct: -3 },
      pessimistic: { salesPct: -12, costPct: 5 }
    },
    // Past four Monday-Sunday weeks; the latest actual matches the Labour page.
    history: {
      labels: ['9–15 Nov', '16–22 Nov', '23–29 Nov', '30 Nov–6 Dec'],
      dates: ['9–15 Nov 2026', '16–22 Nov 2026', '23–29 Nov 2026', '30 Nov–6 Dec 2026'],
      forecast: [46200, 45400, 47100, 48300],
      actual:   [44830, 46910, 45020, 48850]   // Last week = Labour page, Mon 30 Nov–Sun 6 Dec.
    }
  },

  // ---- today's numbers (SS15) ----
  today_ss15: { sales: 6842.30, covers: 196, pendingSettlement: 9812.40, openBills: 3 },
  week_sales: [
    { d: 'Wed 2', date: '2026-12-02', v: 5480 }, { d: 'Thu 3', date: '2026-12-03', v: 6120 },
    { d: 'Fri 4', date: '2026-12-04', v: 8730 }, { d: 'Sat 5', date: '2026-12-05', v: 9910 },
    { d: 'Sun 6', date: '2026-12-06', v: 8240 }, { d: 'Mon 7', date: '2026-12-07', v: 5020 },
    { d: 'Tue 8', date: '2026-12-08', v: 6842.30 }
  ],
  week_sales_history: [
    { label: '18–24 Nov 2026', aria: 'Sales 18 to 24 November 2026', days: [
      { d: 'Wed 18', date: '2026-11-18', v: 5250 }, { d: 'Thu 19', date: '2026-11-19', v: 5830 },
      { d: 'Fri 20', date: '2026-11-20', v: 8420 }, { d: 'Sat 21', date: '2026-11-21', v: 9720 },
      { d: 'Sun 22', date: '2026-11-22', v: 8130 }, { d: 'Mon 23', date: '2026-11-23', v: 4870 },
      { d: 'Tue 24', date: '2026-11-24', v: 5420 }
    ] },
    { label: '25 Nov–1 Dec 2026', aria: 'Sales 25 November to 1 December 2026', days: [
      { d: 'Wed 25', date: '2026-11-25', v: 5360 }, { d: 'Thu 26', date: '2026-11-26', v: 5970 },
      { d: 'Fri 27', date: '2026-11-27', v: 8590 }, { d: 'Sat 28', date: '2026-11-28', v: 9780 },
      { d: 'Sun 29', date: '2026-11-29', v: 8310 }, { d: 'Mon 30', date: '2026-11-30', v: 5020 },
      { d: 'Tue 1', date: '2026-12-01', v: 5350 }
    ] }
  ],

  // ---- reconciliation: today's table bills at SS15 ----
  tableBills: [
    { table: 'Table 3',  bill: 'D1-SS15-T03-0405', total: 128.40, payers: 2, paid: 128.40, status: 'matched', note: '2 of 2 paid · matched' },
    { table: 'Table 5',  bill: 'D1-SS15-T05-0407', total: 64.10,  payers: 1, paid: 128.20, status: 'duplicate', note: 'Paid twice · provider refund of RM64.10 pending' },
    { table: 'Table 9',  bill: 'D1-SS15-T09-0409', total: 96.80,  payers: 3, paid: 96.80,  status: 'matched', note: '1 failed, then paid by another method' },
    { table: 'Table 12', bill: 'D1-SS15-T12-0410', total: 114.60, payers: 3, paid: 76.40,  status: 'partial', note: '2 of 3 paid · RM38.20 outstanding' },
    { table: 'Table 15', bill: 'D1-SS15-T15-0411', total: 87.20,  payers: 2, paid: 87.20,  status: 'refunded', note: 'RM18.00 item refunded by staff · matched' }
  ],
  tableBillsBangsar: [
    { table: 'Table 3',  bill: 'D1-BGS-T03-0501', total: 153.80, payers: 2, paid: 153.80, status: 'matched', note: '2 of 2 paid · matched' },
    { table: 'Table 5',  bill: 'D1-BGS-T05-0502', total: 82.40,  payers: 2, paid: 164.80, status: 'duplicate', note: 'Paid twice · provider refund of RM82.40 pending' },
    { table: 'Table 9',  bill: 'D1-BGS-T09-0503', total: 116.20, payers: 3, paid: 77.47, status: 'partial', note: '2 of 3 paid · RM38.73 outstanding' },
    { table: 'Table 12', bill: 'D1-BGS-T12-0504', total: 94.50,  payers: 2, paid: 94.50, status: 'matched', note: '2 of 2 paid · matched' },
    { table: 'Table 15', bill: 'D1-BGS-T15-0505', total: 142.60, payers: 3, paid: 142.60, status: 'matched', note: '3 of 3 paid · matched' }
  ],
  settlements: [
    { date: '5 Dec', channel: 'Card',              gross: 2911.40, mdrPct: 1.5, received: 2867.73 },
    { date: '5 Dec', channel: 'E-wallet / QR',     gross: 4012.90, mdrPct: 0.8, received: 3980.80 },
    { date: '6 Dec', channel: 'Card',              gross: 3270.50, mdrPct: 1.5, received: 3221.44 },
    { date: '6 Dec', channel: 'E-wallet / QR',     gross: 3708.20, mdrPct: 0.8, received: 3654.07 },
    { date: '7 Dec', channel: 'Card',              gross: 1698.60, mdrPct: 1.5, received: null, due: 'Expected 9 Dec' },
    { date: '7 Dec', channel: 'E-wallet / QR',     gross: 2259.00, mdrPct: 0.8, received: null, due: 'Expected today' }
  ],
  settlementsBangsar: [
    { date: '5 Dec', channel: 'Card',              gross: 3450.80, mdrPct: 1.5, received: 3399.04 },
    { date: '5 Dec', channel: 'E-wallet / QR',     gross: 3824.50, mdrPct: 0.8, received: 3793.90 },
    { date: '6 Dec', channel: 'Card',              gross: 2980.40, mdrPct: 1.5, received: 2935.69 },
    { date: '6 Dec', channel: 'E-wallet / QR',     gross: 4280.00, mdrPct: 0.8, received: 4233.26 },
    { date: '7 Dec', channel: 'Card',              gross: 1875.20, mdrPct: 1.5, received: null, due: 'Expected 9 Dec' },
    { date: '7 Dec', channel: 'E-wallet / QR',     gross: 2410.60, mdrPct: 0.8, received: null, due: 'Expected today' }
  ],

  // ---- daily closing report used by the OCR demo (SS15, 7 Dec) ----
  closing: {
    reportNo: 'Z-0341', date: '2026-12-07', outlet: 'SS15 Subang',
    lines: [
      { k: 'Gross sales',  v: 5208.60, conf: 98 },
      { k: 'Discounts & vouchers', v: 188.60, conf: 95 },
      { k: 'Net sales',    v: 5020.00, conf: 97 },
      { k: 'Cash',         v: 1062.40, conf: 84, pos: 1104.40 },
      { k: 'Card',         v: 1698.60, conf: 96, pos: 1698.60 },
      { k: 'E-wallet / QR', v: 2259.00, conf: 93, pos: 2259.00 },
      { k: 'Covers',       v: 151, conf: 90, count: true }
    ]
  },
  closingBangsar: {
    reportNo: 'BGS-Z-0505', date: '2026-12-07', outlet: 'Bangsar',
    lines: [
      { k: 'Gross sales', v: 6125.80, conf: 97 },
      { k: 'Discounts & vouchers', v: 245.80, conf: 94 },
      { k: 'Net sales', v: 5880.00, conf: 98 },
      { k: 'Cash', v: 1250.40, conf: 83, pos: 1270.40 },
      { k: 'Card', v: 2010.60, conf: 96, pos: 2010.60 },
      { k: 'E-wallet / QR', v: 2619.00, conf: 92, pos: 2619.00 },
      { k: 'Covers', v: 174, conf: 89, count: true }
    ]
  },
  closingHistoryBangsar: [
    { date: '2026-12-06', reportNo: 'BGS-Z-0504', time: '6 Dec, 11:52 pm', cashDiff: 0 },
    { date: '2026-12-05', reportNo: 'BGS-Z-0503', time: '6 Dec, 12:08 am', cashDiff: 12.50 }
  ],

  // ---- budget vs actual (SS15 Subang) ----
  budget: {
    november: [
      { cat: 'Food & beverage',         budget: 66000, actual: 68940 },
      { cat: 'Staff & payroll',         budget: 62000, actual: 62000, due: 24 },
      { cat: 'Part-timers, gas & consumables', budget: 26500, actual: 27410 },
      { cat: 'Rent',                    budget: 16500, actual: 16500, due: 1 },
      { cat: 'Utilities',               budget: 4300,  actual: 4980 },
      { cat: 'Loan instalment',         budget: 2800,  actual: 2800, due: 15 },
      { cat: 'Payment fees (MDR)',      budget: 2100,  actual: 1960 },
      { cat: 'Marketing & vouchers',    budget: 2500,  actual: 3420 },
      { cat: 'Repairs & misc.',         budget: 1800,  actual: 1240 }
    ],
    revenue: { november: { budget: 205000, actual: 201630 } }
  },
  // ---- outlets comparison (November) ----
  outletStats: [
    { id: 'ss15',    sales: 201630, covers: 5710, avgBill: 35.31, foodPct: 34.2, labourPct: 30.7, failedPay: 0.9, readiness: 'Complete' },
    { id: 'bangsar', sales: 152240, covers: 4480, avgBill: 33.98, foodPct: 36.9, labourPct: 32.9, failedPay: 1.6, readiness: 'Incomplete' }
  ],

  // ---- rewards (restaurant-funded) ----
  // Other campaign costs are illustrative estimates for creative and print materials, pending invoice validation.
  campaigns: [
    { name: 'DRAGON10 · RM10 off (min. spend RM150)', issued: 420, redeemed: 138, cost: 1380, otherCost: 200, sales: 24860, incrementalPct: 35, margin: 65, status: 'Running' },
    { name: 'Free Chinese tea for 4 (min. spend RM80)', issued: 300, redeemed: 96, cost: 576, otherCost: 100, sales: 9420, incrementalPct: 20, margin: 65, status: 'Running' }
  ],
  points: { earnRate: 'RM1 = 1 point', redeem: '100 points = RM5 off', outstanding: 18240, liabilityRM: 912 },

  // ---- P3 ----
  orders: [
    { id: 'o1', outlet: 'SS15 Subang', table: 'Table 14', type: 'Ordered, not billed', detail: '2× Salted Egg Prawns sent to kitchen, only 1× on the bill', value: 48.00, sev: 'bad' },
    { id: 'o2', outlet: 'SS15 Subang', table: 'Table 6',  type: 'Void after cooking',  detail: 'Steamed Tilapia voided 18 min after the kitchen marked it done', value: 42.00, sev: 'warn' },
    { id: 'o3', outlet: 'SS15 Subang', table: 'Table 2',  type: 'Discount without approval', detail: '15% staff discount applied with no manager PIN', value: 21.60, sev: 'warn' },
    { id: 'o4', outlet: 'SS15 Subang', table: 'Table 11', type: 'Price mismatch', detail: 'Kailan billed at RM14.00; menu price RM16.00', value: 2.00, sev: 'grey' },
    { id: 'o5', outlet: 'Bangsar', table: 'Table 8', type: 'Ordered, not billed', detail: '1× Black Pepper Beef sent to kitchen, missing from the bill', value: 38.00, sev: 'bad' },
    { id: 'o6', outlet: 'Bangsar', table: 'Table 3', type: 'Void after cooking', detail: 'Claypot tofu voided after the kitchen marked it ready', value: 26.00, sev: 'warn' },
    { id: 'o7', outlet: 'Bangsar', table: 'Table 16', type: 'Price mismatch', detail: '2× iced tea billed at RM5.00 each; menu price RM6.00', value: 2.00, sev: 'grey' }
  ],
  orderTicketCounts: { 'SS15 Subang': 212, Bangsar: 184 },
  orderThirtyDayTotals: { 'SS15 Subang': 1846.20, Bangsar: 1124.70 },
  labour: [
    { outlet: 'SS15 Subang', day: 'Mon', date: '2026-11-30', sales: 5020, hours: 96,  cost: 1730 },
    { outlet: 'SS15 Subang', day: 'Tue', date: '2026-12-01', sales: 5350, hours: 92,  cost: 1650 },
    { outlet: 'SS15 Subang', day: 'Wed', date: '2026-12-02', sales: 5480, hours: 92,  cost: 1650 },
    { outlet: 'SS15 Subang', day: 'Thu', date: '2026-12-03', sales: 6120, hours: 96,  cost: 1720 },
    { outlet: 'SS15 Subang', day: 'Fri', date: '2026-12-04', sales: 8730, hours: 118, cost: 2160 },
    { outlet: 'SS15 Subang', day: 'Sat', date: '2026-12-05', sales: 9910, hours: 122, cost: 2290 },
    { outlet: 'SS15 Subang', day: 'Sun', date: '2026-12-06', sales: 8240, hours: 116, cost: 2120 },
    { outlet: 'Bangsar', day: 'Mon', date: '2026-11-30', sales: 4680, hours: 92,  cost: 1650 },
    { outlet: 'Bangsar', day: 'Tue', date: '2026-12-01', sales: 4900, hours: 90,  cost: 1650 },
    { outlet: 'Bangsar', day: 'Wed', date: '2026-12-02', sales: 5400, hours: 94,  cost: 1740 },
    { outlet: 'Bangsar', day: 'Thu', date: '2026-12-03', sales: 6300, hours: 100, cost: 1840 },
    { outlet: 'Bangsar', day: 'Fri', date: '2026-12-04', sales: 9200, hours: 124, cost: 2320 },
    { outlet: 'Bangsar', day: 'Sat', date: '2026-12-05', sales: 10800, hours: 132, cost: 2520 },
    { outlet: 'Bangsar', day: 'Sun', date: '2026-12-06', sales: 8600, hours: 120, cost: 2200 }
  ],
  labourOvertime: [
    { outlet: 'SS15 Subang', hours: 48 },
    { outlet: 'SS15 Subang', hours: 47 },
    { outlet: 'SS15 Subang', hours: 46 },
    { outlet: 'Bangsar', hours: 48 },
    { outlet: 'Bangsar', hours: 46 }
  ],
  feedback: [
    { name: 'Mei Ling T.', rating: 5, date: '6 Dec', outlet: 'Bangsar', text: 'Splitting the bill took one minute. Salted egg prawns were excellent.', tags: ['Bill splitting', 'Food'] },
    { name: 'Hafiz R.',    rating: 4, date: '6 Dec', outlet: 'SS15',    text: 'Good food. Waited a while for our second round of drinks.', tags: ['Service speed'] },
    { name: 'Priya K.',    rating: 3, date: '5 Dec', outlet: 'SS15',    text: 'Tilapia was slightly overcooked. Staff fixed it quickly.', tags: ['Food', 'Staff'] },
    { name: 'Daniel L.',   rating: 5, date: '4 Dec', outlet: 'Bangsar', text: 'The RM10 voucher was applied automatically. Will come back.', tags: ['Vouchers'] },
    { name: 'Aisha M.',    rating: 5, date: '7 Dec', outlet: 'SS15',    text: 'The sambal was fresh and our group split the bill without any hassle.', tags: ['Food', 'Bill splitting'] },
    { name: 'Jason W.',    rating: 4, date: '7 Dec', outlet: 'SS15',    text: 'Staff helped us divide the bill quickly, though one side dish arrived late.', tags: ['Bill splitting', 'Service speed'] },
    { name: 'Nurul A.',    rating: 5, date: '8 Dec', outlet: 'SS15',    text: 'The final total matched the menu and everything tasted great.', tags: ['Pricing', 'Food'] },
    { name: 'Rebecca C.',  rating: 4, date: '7 Dec', outlet: 'Bangsar', text: 'Our food arrived hot, but we waited a few minutes for water.', tags: ['Food', 'Service speed'] },
    { name: 'Amir Z.',     rating: 5, date: '7 Dec', outlet: 'Bangsar', text: 'Shared payment went through smoothly and everyone could see their share.', tags: ['Payments', 'Bill splitting'] },
    { name: 'Chloe P.',    rating: 4, date: '8 Dec', outlet: 'Bangsar', text: 'The voucher was easy to use, though I had to look around for its terms.', tags: ['Vouchers', 'Clarity'] }
  ]
};
