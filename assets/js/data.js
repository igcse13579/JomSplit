/* =========================================================
   JomSplit prototype — fictional demo data
   Dragon One Dining is a FICTIONAL restaurant. All people,
   figures and transactions below are invented for the demo.
   Figures are illustrative, pending Member 4 validation.
   ========================================================= */
window.JS_DATA = {
  demoDate: '2026-12-08', // fixed "today" so every screen tells the same story

  product: {
    name: 'JomSplit',
    tagline: 'Split Smarter, Manage Better.',
    subscriptionRM: 99,           // illustrative, per outlet per month
    trialDays: 30
  },

  restaurant: {
    name: 'Dragon One Dining',
    type: 'Chinese shared-dish restaurant',
    outlets: [
      { id: 'ss15', name: 'SS15 Subang', short: 'SS15', tables: 22 },
      { id: 'bangsar', name: 'Bangsar', short: 'Bangsar', tables: 18 }
    ]
  },

  // Charges applied to a table bill (illustrative)
  charges: {
    serviceChargePct: 10,   // on original subtotal before discount
    sstPct: 6               // on (original subtotal + service charge), before discount
  },

  // The demo diner and their friends at Table 8 (SS15 Subang)
  diners: [
    { id: 'you',    name: 'G16Sep26', short: 'You',      initials: 'G1', cls: '' ,  isYou: true },
    { id: 'meiling', name: 'Mei Ling', short: 'Mei Ling', initials: 'ML', cls: 'b' },
    { id: 'jason',  name: 'Jason',    short: 'Jason',    initials: 'JS', cls: 'c' },
    { id: 'arjun',  name: 'Arjun',    short: 'Arjun',    initials: 'AR', cls: 'd' }
  ],

  // Sample Table 8 bill for the standalone JomSplit QR flow.
  // "share" = default portions per diner (0 = didn't have it).
  // The second Iced Lemon Tea is a deliberate duplicate for the demo.
  tableBill: {
    billNo: 'D1-SS15-T08-0412',
    outlet: 'ss15',
    table: 'Table 8',
    restaurantName: 'Dragon One Dining',
    outletName: 'SS15 Subang',
    diners: ['you', 'meiling', 'jason', 'arjun'],
    charges: { serviceChargePct: 10, sstPct: 6 },
    openedAt: '2026-12-08T19:42:00',
    voucher: { code: 'DRAGON10', label: 'RM10 off (min. spend RM150)', amount: 10, minSpend: 150, fundedBy: 'Dragon One Dining' },
    items: [
      { id: 'i1',  name: 'Salted Egg Prawns',          price: 48.00, shared: true,  share: { you: 1, meiling: 1, jason: 1, arjun: 1 } },
      { id: 'i2',  name: 'Steamed Tilapia (HK style)', price: 42.00, shared: true,  share: { you: 1, meiling: 1, jason: 1, arjun: 1 } },
      { id: 'i3',  name: 'Sweet & Sour Pork',          price: 26.00, shared: true,  share: { you: 1, meiling: 0, jason: 1, arjun: 1 } },
      { id: 'i4',  name: 'Kailan with Garlic',         price: 16.00, shared: true,  share: { you: 1, meiling: 1, jason: 1, arjun: 1 } },
      { id: 'i5',  name: 'Yang Chow Fried Rice',       price: 14.00, shared: false, share: { meiling: 1 } },
      { id: 'i6',  name: 'Claypot Loh Shu Fun',        price: 15.00, shared: false, share: { arjun: 1 } },
      { id: 'i7',  name: 'White Rice',                 price: 2.00,  shared: false, share: { you: 1 } },
      { id: 'i8',  name: 'White Rice',                 price: 2.00,  shared: false, share: { jason: 1 } },
      { id: 'i9',  name: 'Chinese Tea (4 pax)',        price: 6.00,  shared: true,  share: { you: 1, meiling: 1, jason: 1, arjun: 1 } },
      { id: 'i10', name: 'Iced Lemon Tea',             price: 6.50,  shared: false, share: { jason: 1 } },
      { id: 'i11', name: 'Iced Lemon Tea',             price: 6.50,  shared: false, share: {}, duplicateOf: 'i10' },
      { id: 'i12', name: 'Barley Ice',                 price: 4.50,  shared: false, share: { meiling: 1 } }
    ]
  },

  // Paper receipt used by the diner OCR demo: a traditional restaurant
  // WITHOUT a compatible POS (uses JomSplit standalone billing / DuitNow QR).
  ocrBill: {
    billNo: 'KMA-20261208-118',
    restaurantName: 'Kedai Makan Ah Seng (fictional)',
    table: 'Paper receipt',
    charges: { serviceChargePct: 0, sstPct: 0 },
    voucher: null,
    standalone: true,
    diners: ['you', 'meiling', 'jason'],
    items: [
      { id: 'o1', name: 'Nasi Lemak Ayam',        price: 12.90, conf: 98, share: { you: 1 } },
      { id: 'o2', name: 'Mee Goreng Mamak',       price: 9.50,  conf: 97, share: { meiling: 1 } },
      { id: 'o3', name: 'Roti Canai x2',          price: 3.60,  conf: 91, share: { jason: 1 } },
      { id: 'o4', name: 'Teh Tarik x3',           price: 9.00,  conf: 95, share: { you: 1, meiling: 1, jason: 1 } },
      { id: 'o5', name: 'Ayam Goreng (shared)',   price: 8.00,  conf: 88, share: { you: 1, meiling: 1, jason: 1 } },
      { id: 'o6', name: 'Sambal Sotong (shared)', price: 16.00, conf: 72, share: { you: 1, meiling: 1, jason: 1 } }
    ]
  },

  // Employer used in the corporate-claim demo (fictional)
  employer: { name: 'Lumen Logistics Sdn Bhd (fictional)', approver: 'Finance team', policy: 'Client meals up to RM80 per person' },

  // Demo diner's personal finance (Wallet / Home). Other restaurants are fictional.
  dinerFinance: {
    monthLabel: 'December 2026',
    monthlyBudget: 300.00,          // personal dining budget
    spentBeforeTonight: 238.60,     // personal dining spend 1–7 Dec (business meals tracked separately)
    businessThisMonth: 126.30,
    recentMeals: [
      { date: '2026-12-06', place: 'Dragon One Dining · Bangsar', amount: 38.40, type: 'personal', split: '4 pax' },
      { date: '2026-12-04', place: 'Warung Seri Pagi (fictional)', amount: 14.90, type: 'personal', split: 'Solo' },
      { date: '2026-12-03', place: 'Dragon One Dining · SS15', amount: 126.30, type: 'business', split: '6 pax · claimed' },
      { date: '2026-12-02', place: 'Kopi & Kaya House (fictional)', amount: 22.80, type: 'personal', split: '2 pax' }
    ],
    vouchers: [
      { restaurant: 'Dragon One Dining', title: 'RM10 off, min. spend RM150', note: 'Applied automatically at Table 8', fundedBy: 'restaurant' },
      { restaurant: 'Dragon One Dining', title: 'Free Chinese tea for 4', note: 'Next visit · min. spend RM80', fundedBy: 'restaurant' }
    ],
    weekly: [
      { label: '1–7 Dec', dateRange: '1–7 Dec 2026', amount: 238.60 },
      { label: '24–30 Nov', dateRange: '24–30 Nov 2026', amount: 61.20 },
      { label: '17–23 Nov', dateRange: '17–23 Nov 2026', amount: 74.50 },
      { label: '10–16 Nov', dateRange: '10–16 Nov 2026', amount: 52.80 }
    ],
    voucherSavings: 18.00,
    claims: [
      { id: 'CLM-1203-01', date: '2026-12-03', place: 'Dragon One Dining · SS15', amount: 126.30, purpose: 'Client lunch (6 pax)', status: 'reimbursed' }
    ],
    points: [
      { restaurant: 'Dragon One Dining', balance: 340, note: 'Usable only at Dragon One Dining · not cash, not transferable' }
    ]
  },

  // Payment methods shown to diners — generic, no brand names.
  paymentMethods: [
    { id: 'duitnow', name: 'DuitNow QR', note: 'Any participating bank or e-wallet app' },
    { id: 'fpx',     name: 'Online banking', note: 'Pay from your bank account' },
    { id: 'ewallet', name: 'E-wallet', note: 'Supported e-wallets' },
    { id: 'card',    name: 'Debit / credit card', note: 'Via the restaurant’s payment terminal' }
  ]
};
