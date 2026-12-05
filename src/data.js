/*
 * CashFlow Bridge — synthetic data (prototype)
 * ALL providers, terms, businesses, buyers and invoices below are FICTIONAL.
 * Any resemblance to real entities is coincidental. Terms are illustrative and
 * must not be read as real market pricing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFBData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ALL_PURPOSES = ['raw_material', 'payroll', 'receivable_gap', 'seasonal_stock', 'operating_expenses'];
  const BASE_REQ = ['businessName', 'contact', 'location', 'vintage', 'need'];

  const catalogue = {
    version: 'catalogue-1.2 (synthetic)',
    date: '2026-11-20',
    offers: [
      {
        id: 'arunodaya-wcdl', provider: 'Arunodaya Small Finance Bank', product: 'Working Capital Demand Loan',
        type: 'term_loan', minAmount: 200000, maxAmount: 2500000, minTenor: 30, maxTenor: 180,
        rate: 17.0, feePct: 1.0, repayment: 'bullet', minVintage: 2, minTurnoverL: 50, states: 'ALL',
        purposes: ALL_PURPOSES, collateral: false, requiresUdyam: false, bankData: 'partial',
        docs: ['gst_returns_12m', 'bank_6m', 'udyam_cert', 'kyc_promoter'], turnaroundDays: 5,
        penal: '2% p.a. on overdue principal (fictional)', termsDate: '2026-11-20', validUntil: '2027-02-28',
        paysPlatform: 'Referral fee of 0.5% of any sanctioned amount, paid by the provider (disclosed)', sponsored: false,
        requiredFields: BASE_REQ.concat(['bank']), optionalFields: ['udyam', 'indicators', 'buyerHistory'],
      },
      {
        id: 'kaveri-id', provider: 'Kaveri Capital (NBFC)', product: 'Invoice Discounting (with recourse)',
        type: 'invoice_discounting', minAmount: 100000, maxAmount: 5000000, advanceRate: 0.8,
        rate: 14.0, feePct: 0.5, minVintage: 1, minTurnoverL: 25, states: 'ALL',
        purposes: ['raw_material', 'payroll', 'receivable_gap', 'operating_expenses'],
        buyerTypes: ['corporate', 'psu'], acceptedOnly: true, minDaysToDue: 15, maxDaysToDue: 120, bankData: 'partial',
        docs: ['invoice_copies', 'gst_returns_12m', 'kyc_promoter'], turnaroundDays: 3,
        penal: '18% p.a. on amount unpaid after due date (fictional)', termsDate: '2026-11-18', validUntil: '2027-01-31',
        paysPlatform: 'Referral fee of ₹1,500 per qualified lead, paid by the provider (disclosed)', sponsored: false,
        requiredFields: BASE_REQ.concat(['invoices']), optionalFields: ['udyam', 'indicators', 'buyerHistory', 'bank'],
      },
      {
        id: 'treds-route', provider: 'Any RBI-authorised TReDS platform', product: 'TReDS receivable discounting (route information)',
        type: 'treds_route', minAmount: 0, maxAmount: 1e9, advanceRate: 1.0,
        rate: 8.5, rateMax: 12.0, feePct: 0, minVintage: 0, states: 'ALL', purposes: ALL_PURPOSES,
        buyerTypes: ['corporate', 'psu', 'govt'], acceptedOnly: true, needsBuyerOnTReDS: true, requiresUdyam: true,
        minDaysToDue: 7, maxDaysToDue: 180, bankData: 'any',
        docs: ['udyam_cert', 'kyc_promoter', 'invoice_copies'], turnaroundDays: 4,
        penal: 'Set by the TReDS platform rulebook', termsDate: '2026-11-15', validUntil: '2027-06-30',
        paysPlatform: 'None — CashFlow Bridge receives no payment for this route', sponsored: false, route: true,
        routeNote: 'Rates are set by financier bids on the TReDS platform after your buyer accepts the factoring unit. The range shown is illustrative. Platform charges apply as per the TReDS operator’s schedule.',
        requiredFields: BASE_REQ.concat(['udyam', 'invoices']), optionalFields: [],
      },
      {
        id: 'sahyadri-cc', provider: 'Sahyadri Co-operative Bank', product: 'Cash Credit limit',
        type: 'cash_credit', minAmount: 500000, maxAmount: 5000000, minTenor: 90, maxTenor: 365,
        rate: 11.5, feePct: 0.5, repayment: 'bullet', minVintage: 3, minTurnoverL: 100,
        states: ['Maharashtra', 'Goa', 'Gujarat'], purposes: ALL_PURPOSES, collateral: true, bankData: 'partial',
        docs: ['financials_audited', 'itr_2y', 'bank_6m', 'collateral_docs', 'gst_returns_12m'], turnaroundDays: 21,
        penal: '2% p.a. above applicable rate on overdrawn amount (fictional)', termsDate: '2026-11-10', validUntil: '2027-03-31',
        paysPlatform: 'Referral fee of ₹2,000 per qualified lead (disclosed)', sponsored: false,
        requiredFields: BASE_REQ.concat(['bank', 'udyam']), optionalFields: ['indicators'],
      },
      {
        id: 'quickledger-stbl', provider: 'QuickLedger Finance (NBFC)', product: 'Short-term Business Loan (unsecured)',
        type: 'term_loan', minAmount: 100000, maxAmount: 1000000, minTenor: 60, maxTenor: 365,
        rate: 24.0, feePct: 2.0, repayment: 'monthly', minVintage: 1, minTurnoverL: 20, states: 'ALL',
        purposes: ALL_PURPOSES, collateral: false, bankData: 'full',
        docs: ['bank_6m', 'gst_returns_12m', 'kyc_promoter'], turnaroundDays: 2,
        penal: '3% per month on overdue EMI (fictional)', termsDate: '2026-11-25', validUntil: '2027-01-31',
        paysPlatform: 'Sponsored placement fee plus 1% referral fee on disbursal (disclosed)', sponsored: true,
        requiredFields: BASE_REQ.concat(['bank']), optionalFields: ['indicators'],
      },
      {
        id: 'nirmaan-vf', provider: 'Nirmaan Fintech (NBFC)', product: 'Vendor finance — Bharat Tractors supplier programme',
        type: 'vendor_finance', minAmount: 50000, maxAmount: 3000000, advanceRate: 0.9,
        rate: 12.5, feePct: 0.75, minVintage: 1, states: 'ALL', purposes: ALL_PURPOSES,
        anchors: ['Bharat Tractors Ltd'], acceptedOnly: true, minDaysToDue: 7, maxDaysToDue: 90, bankData: 'any',
        docs: ['invoice_copies', 'kyc_promoter'], turnaroundDays: 2,
        penal: 'Recovered from anchor payment (fictional)', termsDate: '2026-11-12', validUntil: '2027-03-31',
        paysPlatform: 'Referral fee of ₹1,000 per onboarded supplier (disclosed)', sponsored: false,
        requiredFields: BASE_REQ.concat(['invoices']), optionalFields: ['udyam'],
      },
      {
        id: 'pragati-wl', provider: 'Pragati Small Finance Bank', product: 'Mahila Udyam Credit Line',
        type: 'term_loan', minAmount: 100000, maxAmount: 2000000, minTenor: 60, maxTenor: 365,
        rate: 13.5, feePct: 0.5, repayment: 'monthly', minVintage: 1, states: 'ALL', purposes: ALL_PURPOSES,
        collateral: false, requiresUdyam: true, requiresWomenLed: true, bankData: 'partial',
        docs: ['udyam_cert', 'bank_6m', 'gst_returns_12m', 'kyc_promoter'], turnaroundDays: 7,
        penal: '2% p.a. on overdue EMI (fictional)', termsDate: '2026-11-05', validUntil: '2027-03-31',
        paysPlatform: 'Referral fee of 0.4% of sanctioned amount (disclosed)', sponsored: false,
        requiredFields: BASE_REQ.concat(['udyam', 'bank']), optionalFields: ['indicators'],
      },
      {
        id: 'meridian-flexi', provider: 'Meridian Credit (NBFC)', product: 'Flexi Working Capital',
        type: 'term_loan', minAmount: 100000, maxAmount: 1500000, minTenor: 30, maxTenor: 180,
        rate: 19.0, feePct: 1.5, repayment: 'bullet', minVintage: 1, states: 'ALL', purposes: ALL_PURPOSES,
        bankData: 'partial', docs: ['bank_6m', 'kyc_promoter'], turnaroundDays: 3,
        penal: '2% per month (fictional)', termsDate: '2026-08-01', validUntil: '2026-10-31',
        paysPlatform: 'Referral fee of 1% (disclosed)', sponsored: false,
        requiredFields: BASE_REQ, optionalFields: [],
      },
    ],
  };

  const DOCS = {
    gst_returns_12m: 'GST returns (12 months)', bank_6m: 'Bank statements (6 months)', bank_3m: 'Bank statements (3 months)',
    udyam_cert: 'Udyam certificate', itr_2y: 'Income-tax returns (2 years)', financials_audited: 'Audited financials',
    invoice_copies: 'Copies of invoices', kyc_promoter: 'Promoter KYC', collateral_docs: 'Collateral documents',
  };

  const PURPOSES = {
    raw_material: 'Raw material / inputs', payroll: 'Wages and salaries', receivable_gap: 'Bridge until a customer pays',
    seasonal_stock: 'Seasonal stock', operating_expenses: 'Other operating expenses',
  };

  const inv = (id, number, buyer, buyerType, onT, invoiceDate, dueDate, taxable, gstPct, paidDate, status, gstOverride) => {
    const gst = gstOverride !== undefined ? gstOverride : Math.round(taxable * gstPct / 100);
    const gross = taxable + gst;
    return { id, number, buyer, buyerType, buyerOnTReDS: onT, invoiceDate, dueDate, gross, gst, paidAmount: paidDate ? gross : '', paidDate: paidDate || '', status: status || 'accepted' };
  };

  const scenarios = [
    {
      key: 'firm-a',
      title: 'Shree Ganesh Precision Works',
      blurb: 'Pune auto-component job shop. Needs ₹8 L for steel while a large buyer’s invoice is pending. Report test case §6.2.',
      state: {
        asOf: '2026-12-04',
        profile: {
          name: 'Shree Ganesh Precision Works', legalForm: 'Partnership firm', industry: 'Auto components — CNC machining', sector: 'manufacturing',
          state: 'Maharashtra', vintageYears: 6, turnoverL: 320, employees: '21–50', udyam: true, womenLed: false, collateral: false,
          bankCoverage: 'partial', accounting: 'software', inventoryDays: 35, payableDays: 30, openingCash: 250000,
          docs: ['gst_returns_12m', 'bank_3m', 'udyam_cert', 'kyc_promoter', 'invoice_copies', 'itr_2y'],
          contactName: 'Prakash Kulkarni (synthetic)', contactPhone: '+91 90000 00001',
        },
        need: { amount: 800000, purpose: 'raw_material', requiredDate: '2026-12-10', tenorDays: 90, expectedInflowDate: '2026-12-31', repaymentSource: 'Collection from Vardhaman Auto Components invoice INV-2611', currentFacilities: 'None', openToNonCredit: true },
        invoices: [
          inv('a1', 'INV-2541', 'Vardhaman Auto Components Ltd', 'corporate', true, '2026-06-15', '2026-08-14', 500000, 18, '2026-08-26'),
          inv('a2', 'INV-2549', 'Konkan Fabricators', 'msme', false, '2026-06-28', '2026-08-27', 100000, 18, '2026-09-25'),
          inv('a3', 'INV-2556', 'Vardhaman Auto Components Ltd', 'corporate', true, '2026-07-14', '2026-09-12', 550000, 18, '2026-09-22'),
          inv('a4', 'INV-2560', 'Deccan Pumps Pvt Ltd', 'corporate', false, '2026-07-25', '2026-09-23', 200000, 18, '2026-09-22'),
          inv('a5', 'INV-2569', 'Vardhaman Auto Components Ltd', 'corporate', true, '2026-08-12', '2026-10-11', 600000, 18, '2026-10-25'),
          inv('a6', 'INV-2574', 'Konkan Fabricators', 'msme', false, '2026-08-20', '2026-10-19', 100000, 18, '2026-11-12', 'accepted', 17000),
          inv('a7', 'INV-2583', 'Vardhaman Auto Components Ltd', 'corporate', true, '2026-09-10', '2026-11-09', 450000, 18, '2026-11-20'),
          inv('a8', 'INV-2588', 'Deccan Pumps Pvt Ltd', 'corporate', false, '2026-09-20', '2026-11-19', 150000, 18, '2026-11-18'),
          inv('a9', 'INV-2597', 'Konkan Fabricators', 'msme', false, '2026-09-15', '2026-11-14', 200000, 18, ''),
          inv('a10', 'INV-2611', 'Vardhaman Auto Components Ltd', 'corporate', true, '2026-10-20', '2026-12-19', 600000, 18, ''),
          inv('a11', 'INV-2618', 'Deccan Pumps Pvt Ltd', 'corporate', false, '2026-11-10', '2027-01-09', 200000, 18, ''),
        ],
        flows: [
          { id: 'f1', label: 'Wages paid (Sep–Nov)', direction: 'out', amount: 945000, date: '2026-11-30', recurring: 'once' },
          { id: 'f2', label: 'Raw material paid (Sep–Nov)', direction: 'out', amount: 1820000, date: '2026-11-15', recurring: 'once' },
          { id: 'f3', label: 'Rent and utilities paid (Sep–Nov)', direction: 'out', amount: 315000, date: '2026-11-05', recurring: 'once' },
          { id: 'f4', label: 'Steel purchase — stockist', direction: 'out', amount: 850000, date: '2026-12-10', recurring: 'once' },
          { id: 'f5', label: 'Wages and salaries', direction: 'out', amount: 320000, date: '2026-12-31', recurring: 'monthly' },
          { id: 'f6', label: 'Factory rent', direction: 'out', amount: 60000, date: '2027-01-05', recurring: 'monthly' },
          { id: 'f7', label: 'Power and consumables', direction: 'out', amount: 45000, date: '2026-12-15', recurring: 'monthly' },
          { id: 'f8', label: 'Scrap sales (owner estimate)', direction: 'in', amount: 30000, date: '2026-12-12', recurring: 'monthly' },
          { id: 'f9', label: 'Collections on new orders (owner estimate)', direction: 'in', amount: 650000, date: '2027-01-25', recurring: 'monthly' },
        ],
      },
    },
    {
      key: 'firm-b',
      title: 'Lakshmi Kirana & General Stores',
      blurb: 'Hyderabad neighbourhood store. Mostly cash sales, paper records, no bank data. Tests the “insufficient data” path.',
      state: {
        asOf: '2026-12-04',
        profile: {
          name: 'Lakshmi Kirana & General Stores', legalForm: 'Proprietorship', industry: 'Grocery retail', sector: 'trading',
          state: 'Telangana', vintageYears: 4, turnoverL: 35, employees: '1–5', udyam: false, womenLed: '', collateral: false,
          bankCoverage: 'none', accounting: 'paper', inventoryDays: '', payableDays: '', openingCash: 40000,
          docs: ['kyc_promoter'], contactName: 'S. Lakshmi (synthetic)', contactPhone: '+91 90000 00002',
        },
        need: { amount: 150000, purpose: 'seasonal_stock', requiredDate: '2026-12-20', tenorDays: 60, expectedInflowDate: '2027-01-20', repaymentSource: 'Sankranti festival sales', currentFacilities: 'Supplier credit (15 days)', openToNonCredit: true },
        invoices: [],
        flows: [
          { id: 'b1', label: 'Festival stock purchase', direction: 'out', amount: 150000, date: '2026-12-20', recurring: 'once' },
          { id: 'b2', label: 'Cash sales (owner estimate)', direction: 'in', amount: 42000, date: '2026-12-06', recurring: 'weekly' },
          { id: 'b3', label: 'Regular stock top-up', direction: 'out', amount: 30000, date: '2026-12-08', recurring: 'weekly' },
          { id: 'b4', label: 'Shop rent', direction: 'out', amount: 18000, date: '2026-12-05', recurring: 'monthly' },
        ],
      },
    },
    {
      key: 'firm-c',
      title: 'Pixelcraft Digital Studio LLP',
      blurb: 'Bengaluru design studio, women-led. Needs ₹4 L for December payroll before two corporate clients pay.',
      state: {
        asOf: '2026-12-04',
        profile: {
          name: 'Pixelcraft Digital Studio LLP', legalForm: 'LLP', industry: 'Design and digital services', sector: 'services',
          state: 'Karnataka', vintageYears: 3, turnoverL: 140, employees: '6–20', udyam: true, womenLed: true, collateral: false,
          bankCoverage: 'full', accounting: 'software', inventoryDays: 0, payableDays: 15, openingCash: 180000,
          docs: ['gst_returns_12m', 'bank_6m', 'udyam_cert', 'kyc_promoter', 'itr_2y', 'invoice_copies'],
          contactName: 'Ananya Rao (synthetic)', contactPhone: '+91 90000 00003',
        },
        need: { amount: 400000, purpose: 'payroll', requiredDate: '2026-12-30', tenorDays: 60, expectedInflowDate: '2027-01-25', repaymentSource: 'Northwind Retail and Zenith Hospitals invoices', currentFacilities: 'Business credit card', openToNonCredit: true },
        invoices: [
          inv('c1', 'PX-1041', 'Brightline Edtech Pvt Ltd', 'corporate', false, '2026-08-05', '2026-09-04', 100000, 18, '2026-09-30'),
          inv('c2', 'PX-1046', 'Northwind Retail India Pvt Ltd', 'corporate', false, '2026-08-28', '2026-10-27', 250000, 18, '2026-10-27'),
          inv('c3', 'PX-1052', 'Zenith Hospitals Ltd', 'corporate', true, '2026-09-18', '2026-10-18', 150000, 18, '2026-10-24'),
          inv('c4', 'PX-1058', 'Brightline Edtech Pvt Ltd', 'corporate', false, '2026-10-01', '2026-10-31', 100000, 18, '2026-11-28'),
          inv('c5', 'PX-1063', 'Northwind Retail India Pvt Ltd', 'corporate', false, '2026-11-21', '2027-01-20', 300000, 18, ''),
          inv('c6', 'PX-1064', 'Zenith Hospitals Ltd', 'corporate', true, '2026-12-01', '2027-01-05', 200000, 18, ''),
          inv('c7', 'PX-1059', 'Brightline Edtech Pvt Ltd', 'corporate', false, '2026-10-20', '2026-11-19', 80000, 18, '', 'disputed'),
        ],
        flows: [
          { id: 'c-f1', label: 'Salaries paid (Sep–Nov)', direction: 'out', amount: 1080000, date: '2026-11-30', recurring: 'once' },
          { id: 'c-f2', label: 'Software and rent paid (Sep–Nov)', direction: 'out', amount: 210000, date: '2026-11-10', recurring: 'once' },
          { id: 'c-f3', label: 'Salaries', direction: 'out', amount: 370000, date: '2026-12-30', recurring: 'monthly' },
          { id: 'c-f4', label: 'Studio rent and software', direction: 'out', amount: 70000, date: '2026-12-10', recurring: 'monthly' },
          { id: 'c-f5', label: 'Retainer — Brightline (owner estimate)', direction: 'in', amount: 120000, date: '2027-01-15', recurring: 'monthly' },
          { id: 'c-f6', label: 'New project billing (owner estimate)', direction: 'in', amount: 300000, date: '2027-02-10', recurring: 'monthly' },
        ],
      },
    },
  ];

  const blank = {
    asOf: '2026-12-04',
    profile: { name: '', legalForm: '', industry: '', sector: '', state: '', vintageYears: '', turnoverL: '', employees: '', udyam: '', womenLed: '', collateral: '', bankCoverage: '', accounting: '', inventoryDays: '', payableDays: '', openingCash: '', docs: [], contactName: '', contactPhone: '' },
    need: { amount: '', purpose: '', requiredDate: '', tenorDays: '', expectedInflowDate: '', repaymentSource: '', currentFacilities: '', openToNonCredit: true },
    invoices: [], flows: [],
  };

  return { catalogue, scenarios, blank, DOCS, PURPOSES };
});
