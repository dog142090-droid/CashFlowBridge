/*
 * CashFlow Bridge — automated acceptance tests
 * Run: node tests/engine.test.js   (no dependencies)
 * Each test maps to a requirement ID in artefacts/06_Requirements_Traceability.md
 */
'use strict';
const assert = require('assert');
const E = require('../src/engine');
const D = require('../src/data');

const clone = (x) => JSON.parse(JSON.stringify(x));
const scen = (k) => clone(D.scenarios.find((s) => s.key === k).state);
let passed = 0, failed = 0;
const results = [];
function test(id, name, fn) {
  try { fn(); passed++; results.push({ id, name, ok: true }); console.log('  PASS ' + id + ' ' + name); }
  catch (e) { failed++; results.push({ id, name, ok: false, err: e.message }); console.log('  FAIL ' + id + ' ' + name + '\n       ' + e.message); }
}
const BANNED = /approved|pre-approved|sanctioned for you|guaranteed|creditworth|uncreditworthy|default risk|best rate/i;

console.log('\nCashFlow Bridge engine — ' + E.RULE_VERSION + '\n');

/* ---- Calculation correctness ---- */
test('TC-01', 'Report §2.2 worked example: ₹8 L, 90 days, 18% simple, 1% fee', () => {
  const c = E.loanCost(800000, 18, 1, 90, 'bullet');
  assert.strictEqual(Math.round(c.interest), 35507);
  assert.strictEqual(Math.round(c.fee), 8000);
  assert.strictEqual(Math.round(c.totalCost), 43507);
  assert.strictEqual(Math.round(c.feeTax), 1440); // GST on fee shown separately
});

test('TC-02', 'EMI schedule sums to principal and balance ends at zero', () => {
  const c = E.loanCost(400000, 24, 2, 90, 'monthly');
  assert.strictEqual(c.schedule.length, 3);
  const prin = c.schedule.reduce((a, s) => a + s.principal, 0);
  assert.ok(Math.abs(prin - 400000) < 1);
  assert.ok(c.schedule[2].balance < 1);
});

test('TC-03', 'DSO hand-calculated on a two-invoice set', () => {
  const st = { asOf: '2026-12-04', profile: {}, invoices: [
    { id: 1, number: 'X1', buyer: 'B', invoiceDate: '2026-11-01', dueDate: '2026-12-01', gross: 100000, paidAmount: '', paidDate: '' },
    { id: 2, number: 'X2', buyer: 'B', invoiceDate: '2026-10-01', dueDate: '2026-10-31', gross: 80000, paidAmount: 80000, paidDate: '2026-10-30' },
  ], flows: [] };
  // sales 180k; AR at start 0; AR at end 100k; DSO = (0+100000)/2/180000*180 = 50.0
  assert.strictEqual(E.indicators(st).dso.value, 50);
});

/* ---- Firm A: report §6.2 synthetic test case ---- */
const A = scen('firm-a');
const evA = E.evaluate(A, D.catalogue);
test('TC-04', 'Firm A: largest buyer = 60% of receivables, flagged as caution', () => {
  assert.strictEqual(evA.indicators.concentration.value, 60);
  assert.ok(evA.cautions.some((c) => c.key === 'concentration'));
});
test('TC-05', 'Firm A: partial bank data flagged; three unpaid invoices, one overdue', () => {
  assert.ok(evA.cautions.some((c) => c.key === 'bank_partial'));
  assert.strictEqual(evA.indicators.outstanding.detail.count, 3);
  assert.strictEqual(evA.indicators.overdueShare.value, 20);
});
test('TC-06', 'Firm A: hard filters give the expected matched / not-matched sets', () => {
  const by = Object.fromEntries(evA.results.map((r) => [r.offer.id, r.state]));
  assert.deepStrictEqual(by, {
    'treds-route': 'matched', 'arunodaya-wcdl': 'matched', 'kaveri-id': 'matched',
    'quickledger-stbl': 'needs_info', 'nirmaan-vf': 'not_matched', 'pragati-wl': 'not_matched',
    'sahyadri-cc': 'not_matched', 'meridian-flexi': 'expired',
  });
});
test('TC-07', 'Firm A: invoice discounting capacity = 80% of eligible accepted corporate invoices', () => {
  const k = evA.results.find((r) => r.offer.id === 'kaveri-id');
  assert.strictEqual(Math.round(k.capacity), 755200);
  assert.ok(k.subscores.amountTenor < 1); // partial coverage is shown, not hidden
});
test('TC-08', 'Firm A: overdue MSME invoice is never offered for discounting', () => {
  evA.results.filter((r) => r.alloc).forEach((r) => assert.ok(!r.alloc.some((a) => a.ref === 'INV-2597')));
});
test('TC-09', 'Firm A: GST off-slab invoice raises a data-quality warning', () => {
  assert.ok(evA.flags.some((f) => f.ref === 'INV-2574' && f.field === 'gst'));
});
test('TC-10', 'No output ever uses approval or creditworthiness language', () => {
  for (const s of D.scenarios) {
    const ev = E.evaluate(clone(s.state), D.catalogue);
    const text = JSON.stringify({ r: ev.results.map((r) => ({ s: r.state, c: r.checks, w: r.reasons })), f: ev.flags, c: ev.cautions, fc: ev.forecast.advice, b: ev.buyers });
    assert.ok(!BANNED.test(text), s.key + ' contains banned wording: ' + (text.match(BANNED) || [])[0]);
  }
});

/* ---- Firm B: low-data / cash-heavy ---- */
const B = scen('firm-b');
const evB = E.evaluate(B, D.catalogue);
test('TC-11', 'Firm B: no indicators are invented — all show insufficient data', () => {
  ['dso', 'onTime', 'overdueShare', 'concentration'].forEach((k) => {
    assert.strictEqual(evB.indicators[k].value, null);
    assert.ok(/Insufficient data/.test(evB.indicators[k].note));
  });
});
test('TC-12', 'Firm B: "needs information" state is distinct from "not matched"', () => {
  const q = evB.results.find((r) => r.offer.id === 'quickledger-stbl');
  assert.strictEqual(q.state, 'needs_info');
  assert.strictEqual(evB.results.filter((r) => r.state === 'matched').length, 0);
});

/* ---- Fairness / neutrality ---- */
test('TC-13', 'Sponsorship never changes fit score or order', () => {
  const cat2 = clone(D.catalogue);
  cat2.offers.forEach((o) => (o.sponsored = !o.sponsored));
  const C = scen('firm-c');
  const a = E.evaluate(C, D.catalogue).results.map((r) => r.offer.id + ':' + r.fit);
  const b = E.evaluate(C, cat2).results.map((r) => r.offer.id + ':' + r.fit);
  assert.deepStrictEqual(a, b);
});
test('TC-14', 'Deterministic: identical inputs give identical outputs and rule version', () => {
  const a = JSON.stringify(E.evaluate(scen('firm-c'), D.catalogue));
  const b = JSON.stringify(E.evaluate(scen('firm-c'), D.catalogue));
  assert.strictEqual(a, b);
  assert.strictEqual(E.evaluate(scen('firm-c'), D.catalogue).ruleVersion, E.RULE_VERSION);
});
test('TC-15', 'Ranking does not reward borrowing more', () => {
  const C1 = scen('firm-c'), C2 = scen('firm-c');
  C2.need.amount = 800000;
  const f1 = E.evaluate(C1, D.catalogue).results.find((r) => r.offer.id === 'arunodaya-wcdl').fit;
  const f2 = E.evaluate(C2, D.catalogue).results.find((r) => r.offer.id === 'arunodaya-wcdl').fit;
  assert.ok(f2 <= f1);
});
test('TC-16', 'Stale catalogue entries are excluded, with the reason shown', () => {
  const m = evA.results.find((r) => r.offer.id === 'meridian-flexi');
  assert.strictEqual(m.state, 'expired');
  assert.ok(/expired/.test(m.checks[0].detail));
});

/* ---- Data quality ---- */
test('TC-17', 'Duplicate number, missing due date and due-before-invoice are flagged', () => {
  const st = { asOf: '2026-12-04', profile: {}, flows: [], invoices: [
    { id: 1, number: 'D-1', buyer: 'X', invoiceDate: '2026-11-01', dueDate: '2026-12-01', gross: 1000 },
    { id: 2, number: 'd-1 ', buyer: 'X', invoiceDate: '2026-11-02', dueDate: '', gross: 1000 },
    { id: 3, number: 'D-3', buyer: 'X', invoiceDate: '2026-11-10', dueDate: '2026-11-01', gross: 1000 },
  ] };
  const f = E.dataQuality(st);
  assert.ok(f.filter((x) => /Duplicate/.test(x.message)).length === 2);
  assert.ok(f.some((x) => /Missing due date/.test(x.message)));
  assert.ok(f.some((x) => /before invoice date/.test(x.message)));
});
test('TC-18', 'Disputed invoices are excluded from forecast and financing', () => {
  const evC = E.evaluate(scen('firm-c'), D.catalogue);
  assert.ok(evC.forecast.notCounted.some((n) => n.ref === 'PX-1059'));
  evC.results.filter((r) => r.alloc).forEach((r) => assert.ok(!r.alloc.some((a) => a.ref === 'PX-1059')));
});

/* ---- Extension 1: cash-gap forecast ---- */
test('TC-19', 'Firm A: shortfall alert in the week of the steel purchase, recovering later', () => {
  const f = evA.forecast;
  assert.strictEqual(f.pattern, 'timing_gap');
  assert.ok(f.shortfall && f.shortfall.from === '2026-12-05');
  assert.ok(f.shortfall.peak > 0 && f.shortfallPessimistic.peak >= f.shortfall.peak);
});
test('TC-20', 'Forecast uses buyer history for expected receipt dates', () => {
  const r = evA.forecast.receipts.find((x) => x.ref === 'INV-2611');
  assert.strictEqual(r.optimistic, '2026-12-19');
  assert.strictEqual(r.expected, '2026-12-31'); // due + ~12 days average delay
});

/* ---- Extension 2: buyer payment behaviour ---- */
test('TC-21', 'Buyer behaviour bands are descriptive and need ≥2 paid invoices', () => {
  const evC = E.evaluate(scen('firm-c'), D.catalogue);
  const n = evC.buyers.find((b) => b.buyer === 'Northwind Retail India Pvt Ltd');
  assert.strictEqual(n.band, 'Too little history');
  const d = evA.buyers.find((b) => b.buyer === 'Deccan Pumps Pvt Ltd');
  assert.strictEqual(d.band, 'Pays on time');
});

/* ---- Consent and referral ---- */
test('TC-22', 'Referral shares only consented fields and records consent', () => {
  const ev = E.evaluate(scen('firm-c'), D.catalogue);
  const o = D.catalogue.offers.find((x) => x.id === 'pragati-wl');
  const ref = E.createReferral(scen('firm-c'), ev, 'pragati-wl', o.requiredFields, '2026-12-04T10:00:00Z', 7);
  assert.deepStrictEqual(ref.shared.map((s) => s.field), o.requiredFields);
  assert.ok(ref.notShared.some((l) => /indicators/i.test(l)));
  assert.strictEqual(ref.consent.recipient, o.provider);
  assert.strictEqual(ref.ref, 'CFB-20261204-0007');
  assert.ok(!BANNED.test(JSON.stringify(ref.history)));
});
test('TC-23', 'Referral is blocked if a required field is unticked', () => {
  const ev = E.evaluate(scen('firm-c'), D.catalogue);
  assert.throws(() => E.createReferral(scen('firm-c'), ev, 'pragati-wl', ['businessName'], null, 1), /needs/);
});
test('TC-24', 'Only matched options can be referred', () => {
  assert.throws(() => E.createReferral(A, evA, 'quickledger-stbl', ['businessName', 'contact', 'location', 'vintage', 'need', 'bank'], null, 1), /Only matched/);
});
test('TC-25', 'Consent withdrawal is recorded in the status history', () => {
  const ev = E.evaluate(scen('firm-c'), D.catalogue);
  const o = D.catalogue.offers.find((x) => x.id === 'pragati-wl');
  const ref = E.createReferral(scen('firm-c'), ev, 'pragati-wl', o.requiredFields, '2026-12-04T10:00:00Z', 1);
  const w = E.withdrawConsent(ref, '2026-12-05T10:00:00Z');
  assert.strictEqual(w.status, 'consent_withdrawn');
  assert.strictEqual(w.history.length, 3);
});

/* ---- CSV import ---- */
test('TC-26', 'CSV round-trip preserves invoices and rejects missing columns', () => {
  const csv = E.toCSV(A.invoices);
  const back = E.parseCSV(csv);
  assert.strictEqual(back.errors.length, 0);
  assert.strictEqual(back.invoices.length, A.invoices.length);
  assert.strictEqual(back.invoices[9].gross, A.invoices[9].gross);
  assert.ok(E.parseCSV('number,buyer\nX,Y').errors.length === 1);
});

console.log('\n' + passed + ' passed, ' + failed + ' failed\n');
if (process.argv.includes('--json')) require('fs').writeFileSync(__dirname + '/test-results.json', JSON.stringify({ ruleVersion: E.RULE_VERSION, ran: new Date().toISOString(), passed, failed, results }, null, 2));
process.exit(failed ? 1 : 0);
