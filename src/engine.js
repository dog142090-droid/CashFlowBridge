/*
 * CashFlow Bridge — rules engine (prototype)
 * ------------------------------------------------------------
 * Pure functions, no DOM. Runs in the browser (window.CFBEngine)
 * and in Node (require('./engine')), so the same logic is used by
 * the web app, the minimal backend and the automated tests.
 *
 * Scope boundary (see report §1.2, §4): this engine ORGANISES and
 * EXPLAINS user-entered records and FILTERS a fictional offer
 * catalogue with published, versioned rules. It is not a credit
 * model and never produces an approval, a risk grade or a score of
 * creditworthiness.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFBEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const RULE_VERSION = 'rules-1.0.0';
  const RULE_DATE = '2026-12-04';
  // Illustrative governance weights (report §2.2, Table "Matching dimension").
  // NOT calibrated on lender outcomes — disclosed to users as a design hypothesis.
  const WEIGHTS = { amountTenor: 0.25, repayment: 0.25, cost: 0.20, eligibility: 0.20, time: 0.10 };
  const GST_SLABS = [0, 5, 12, 18, 28];
  const GST_ON_FEES = 0.18;
  const BANK_RANK = { none: 0, partial: 1, full: 2 };
  const HORIZON_WEEKS = 12;
  const DSO_PERIOD = 180;
  const CASH_WINDOW = 90;

  // Status vocabulary. Deliberately contains no "approved", "pre-approved" or "sanctioned".
  const STATUS = {
    referred_simulated: 'Referral sent to provider (simulated)',
    awaiting_provider: 'Awaiting provider acknowledgement',
    consent_withdrawn: 'Consent withdrawn — provider asked to delete shared data',
  };

  /* ---------------- date + number helpers ---------------- */
  function dn(s) {
    if (!s || typeof s !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(t);
    if (d.getUTCMonth() !== +m[2] - 1) return null; // rejects 2026-02-31
    return Math.round(t / 864e5);
  }
  function ds(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function addMonths(dayNum, k) {
    const d = new Date(dayNum * 864e5);
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + k, day = d.getUTCDate();
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Math.round(Date.UTC(y, m, Math.min(day, last)) / 864e5);
  }
  const num = (x) => (x === '' || x === null || x === undefined || isNaN(+x) ? null : +x);
  const round = (x, p = 0) => { const f = 10 ** p; return Math.round(x * f) / f; };
  const sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);

  /* ---------------- invoice helpers ---------------- */
  function paidBy(inv, day) {
    const pd = dn(inv.paidDate);
    const amt = num(inv.paidAmount) || 0;
    return pd !== null && pd <= day ? amt : 0;
  }
  function outstandingAt(inv, day) {
    const id = dn(inv.invoiceDate);
    if (id === null || id > day) return 0;
    return Math.max(0, (num(inv.gross) || 0) - paidBy(inv, day));
  }
  function usable(inv) { return dn(inv.invoiceDate) !== null && (num(inv.gross) || 0) > 0; }
  function paidInFull(inv) { return (num(inv.paidAmount) || 0) >= (num(inv.gross) || 0) - 1 && dn(inv.paidDate) !== null; }

  /* ---------------- 1. data-quality flags ---------------- */
  function dataQuality(st) {
    const asOf = dn(st.asOf);
    const flags = [];
    const seen = {};
    (st.invoices || []).forEach((inv) => {
      const k = String(inv.number || '').trim().toLowerCase();
      if (k) seen[k] = (seen[k] || 0) + 1;
    });
    (st.invoices || []).forEach((inv) => {
      const ref = inv.number || '(no number)';
      const add = (severity, field, message, fix) => flags.push({ invoiceId: inv.id, ref, severity, field, message, fix });
      const id = dn(inv.invoiceDate), dd = dn(inv.dueDate), pd = dn(inv.paidDate);
      const gross = num(inv.gross), gst = num(inv.gst), paid = num(inv.paidAmount) || 0;
      const k = String(inv.number || '').trim().toLowerCase();
      if (!k) add('error', 'number', 'Missing invoice number', 'Add the number printed on the invoice.');
      else if (seen[k] > 1) add('warning', 'number', 'Duplicate invoice number', 'Check whether this invoice was entered twice; duplicates inflate receivables.');
      if (!String(inv.buyer || '').trim()) add('error', 'buyer', 'Buyer name missing', 'Add the buyer so collection history can be tracked.');
      if (id === null) add('error', 'invoiceDate', 'Missing or invalid invoice date', 'Use the format YYYY-MM-DD.');
      if (dd === null) add('error', 'dueDate', 'Missing due date — excluded from overdue and forecast', 'Add the payment due date agreed with the buyer.');
      if (id !== null && dd !== null && dd < id) add('error', 'dueDate', 'Due date is before invoice date', 'Correct either date.');
      if (id !== null && asOf !== null && id > asOf) add('warning', 'invoiceDate', 'Invoice dated in the future', 'Future-dated invoices are not counted as receivables yet.');
      if (!(gross > 0)) add('error', 'gross', 'Invoice value missing or zero', 'Enter the gross invoice value including GST.');
      if (gross > 0 && gst !== null && gst > 0) {
        const taxable = gross - gst;
        const rate = taxable > 0 ? (gst / taxable) * 100 : 0;
        if (!GST_SLABS.some((s) => Math.abs(s - rate) <= 0.25))
          add('warning', 'gst', 'GST amount implies ' + round(rate, 1) + '% — not a standard slab', 'Re-check the tax amount against the invoice.');
      }
      if (gross > 0 && paid > gross + 1) add('error', 'paidAmount', 'Paid amount exceeds invoice value', 'Check for a typo or a payment against several invoices.');
      if (paid > 0 && pd === null) add('warning', 'paidDate', 'Payment amount without a payment date', 'Add the date the money reached your bank.');
      if (pd !== null && id !== null && pd < id) add('warning', 'paidDate', 'Payment dated before the invoice', 'Could be an advance — or a date error.');
      if (pd !== null && asOf !== null && pd > asOf) add('warning', 'paidDate', 'Payment date is in the future', 'Only record payments already received.');
      if (inv.status === 'disputed') add('info', 'status', 'Disputed — excluded from financing routes and cash forecast', 'Disputed receivables should not be offered for discounting.');
      if (asOf !== null && dd !== null && inv.status !== 'disputed' && outstandingAt(inv, asOf) > 0 && asOf - dd > 90)
        add('info', 'dueDate', 'Overdue by more than 90 days', 'For delayed payment disputes, MSME Samadhaan is the legal route; financing is not a remedy for buyer default.');
    });
    return flags;
  }

  /* ---------------- 2. working-capital indicators ---------------- */
  function indicators(st) {
    const asOf = dn(st.asOf);
    const p = st.profile || {};
    const inv = (st.invoices || []).filter(usable);
    const start = asOf - DSO_PERIOD;
    const out = {};
    const insufficient = (why) => ({ value: null, note: 'Insufficient data: ' + why });

    // DSO
    const sales = sum(inv.filter((i) => dn(i.invoiceDate) > start && dn(i.invoiceDate) <= asOf), (i) => +i.gross);
    const arEnd = sum(inv, (i) => outstandingAt(i, asOf));
    const arStart = sum(inv, (i) => outstandingAt(i, start));
    out.dso = sales > 0
      ? { value: round(((arStart + arEnd) / 2 / sales) * DSO_PERIOD, 1), unit: 'days', detail: { sales, arStart, arEnd, period: DSO_PERIOD } }
      : insufficient('no invoices raised in the last ' + DSO_PERIOD + ' days');

    // On-time collection
    const due = inv.filter((i) => dn(i.dueDate) !== null && dn(i.dueDate) <= asOf && i.status !== 'disputed');
    const onTime = due.filter((i) => paidInFull(i) && dn(i.paidDate) <= dn(i.dueDate));
    out.onTime = due.length
      ? { value: round((onTime.length / due.length) * 100, 1), unit: '%', byValue: round((sum(onTime, (i) => +i.gross) / sum(due, (i) => +i.gross)) * 100, 1), detail: { due: due.length, onTime: onTime.length } }
      : insufficient('no invoices have fallen due yet');

    // Outstanding, overdue, disputed
    const open = inv.filter((i) => outstandingAt(i, asOf) > 0);
    const totalOut = sum(open, (i) => outstandingAt(i, asOf));
    const overdue = sum(open.filter((i) => i.status !== 'disputed' && dn(i.dueDate) !== null && dn(i.dueDate) < asOf), (i) => outstandingAt(i, asOf));
    const disputed = sum(open.filter((i) => i.status === 'disputed'), (i) => outstandingAt(i, asOf));
    out.outstanding = { value: totalOut, unit: '₹', detail: { count: open.length, disputed } };
    out.overdueShare = totalOut > 0
      ? { value: round((overdue / totalOut) * 100, 1), unit: '%', detail: { overdue, totalOut, disputed } }
      : insufficient('no outstanding receivables');

    // Buyer concentration
    const byBuyer = {};
    open.forEach((i) => { const b = (i.buyer || '(unknown)').trim(); byBuyer[b] = (byBuyer[b] || 0) + outstandingAt(i, asOf); });
    const top = Object.entries(byBuyer).sort((a, b) => b[1] - a[1])[0];
    out.concentration = top && totalOut > 0
      ? { value: round((top[1] / totalOut) * 100, 1), unit: '%', detail: { buyer: top[0], amount: top[1], totalOut } }
      : insufficient('no outstanding receivables');

    // Net operating cash movement (last 90 days)
    const w0 = asOf - CASH_WINDOW;
    const collected = sum(inv, (i) => { const pd = dn(i.paidDate); return pd !== null && pd > w0 && pd <= asOf ? num(i.paidAmount) || 0 : 0; });
    const flowsPast = expandFlows(st.flows || [], w0 + 1, asOf);
    const otherIn = sum(flowsPast.filter((f) => f.direction === 'in'), (f) => f.amount);
    const paidOut = sum(flowsPast.filter((f) => f.direction === 'out'), (f) => f.amount);
    out.netCash = flowsPast.some((f) => f.direction === 'out')
      ? { value: collected + otherIn - paidOut, unit: '₹', detail: { collected, otherIn, paidOut, window: CASH_WINDOW } }
      : insufficient('no paid outflows recorded for the last ' + CASH_WINDOW + ' days');

    // Cash conversion cycle
    const invD = num(p.inventoryDays), payD = num(p.payableDays);
    out.ccc = out.dso.value !== null && invD !== null && payD !== null
      ? { value: round(invD + out.dso.value - payD, 1), unit: 'days', detail: { inventoryDays: invD, receivableDays: out.dso.value, payableDays: payD } }
      : insufficient('needs DSO plus inventory and payable days from the profile');

    out.coverage = {
      invoices: inv.length,
      excluded: (st.invoices || []).length - inv.length,
      paid: inv.filter((i) => dn(i.paidDate) !== null).length,
      bank: p.bankCoverage || 'unknown',
    };
    return out;
  }

  /* ---------------- 3. cautions (non-credit) ---------------- */
  function cautions(st, ind) {
    const c = [];
    const p = st.profile || {};
    if (ind.concentration.value !== null && ind.concentration.value >= 50)
      c.push({ key: 'concentration', text: ind.concentration.value + '% of receivables are due from ' + ind.concentration.detail.buyer + '. Dependence on one buyer is worth noting — it is not, by itself, a negative signal.' });
    if (p.bankCoverage === 'partial') c.push({ key: 'bank_partial', text: 'Bank data is partial. Indicators are calculated only from the records you entered and may miss collections or payments.' });
    if (p.bankCoverage === 'none' || !p.bankCoverage) c.push({ key: 'bank_none', text: 'No bank data provided. Some providers need bank statements; an assisted route is available.' });
    if (ind.coverage.invoices < 3) c.push({ key: 'few_records', text: 'Fewer than three usable invoices. Indicators are shown as "insufficient data" rather than estimated.' });
    if (ind.overdueShare.value !== null && ind.overdueShare.value > 0) c.push({ key: 'overdue', text: ind.overdueShare.value + '% of outstanding value is past due.' });
    return c;
  }

  /* ---------------- 4. buyer payment behaviour (extension 2) ---------------- */
  function buyerBehaviour(st) {
    const asOf = dn(st.asOf);
    const inv = (st.invoices || []).filter(usable);
    const g = {};
    inv.forEach((i) => {
      const b = (i.buyer || '(unknown)').trim();
      (g[b] = g[b] || { buyer: b, buyerType: i.buyerType || '', onTReDS: !!i.buyerOnTReDS, list: [] }).list.push(i);
    });
    return Object.values(g).map((x) => {
      const paid = x.list.filter((i) => paidInFull(i) && dn(i.dueDate) !== null);
      const delays = paid.map((i) => dn(i.paidDate) - dn(i.dueDate));
      const outstanding = sum(x.list, (i) => outstandingAt(i, asOf));
      const overdue = sum(x.list.filter((i) => i.status !== 'disputed' && dn(i.dueDate) !== null && dn(i.dueDate) < asOf), (i) => outstandingAt(i, asOf));
      const avg = delays.length ? sum(delays) / delays.length : null;
      const onTimeRate = delays.length ? delays.filter((d) => d <= 0).length / delays.length : null;
      let band, tone;
      if (delays.length < 2) { band = 'Too little history'; tone = 'muted'; }
      else if (onTimeRate >= 0.8 && avg <= 7) { band = 'Pays on time'; tone = 'good'; }
      else if (avg <= 30) { band = 'Usually late, within 30 days'; tone = 'watch'; }
      else { band = 'Often more than 30 days late'; tone = 'risk'; }
      return {
        buyer: x.buyer, buyerType: x.buyerType, onTReDS: x.onTReDS,
        invoices: x.list.length, paidCount: delays.length,
        avgDelay: avg === null ? null : round(avg, 1),
        maxDelay: delays.length ? Math.max(...delays) : null,
        onTimeRate: onTimeRate === null ? null : round(onTimeRate * 100),
        outstanding, overdue, band, tone,
      };
    }).sort((a, b) => b.outstanding - a.outstanding);
  }

  /* ---------------- 5. flows + cash-gap forecast (extension 1) ---------------- */
  function expandFlows(flows, from, to) {
    const outp = [];
    flows.forEach((f) => {
      const d0 = dn(f.date), amt = num(f.amount);
      if (d0 === null || !(amt > 0)) return;
      const rec = f.recurring || 'once';
      for (let k = 0, d = d0; d <= to && k < 400; k++) {
        if (d >= from) outp.push({ label: f.label, direction: f.direction, amount: amt, day: d });
        if (rec === 'once') break;
        d = rec === 'weekly' ? d0 + 7 * (k + 1) : addMonths(d0, k + 1);
      }
    });
    return outp;
  }

  function forecast(st) {
    const asOf = dn(st.asOf);
    const opening = num((st.profile || {}).openingCash) || 0;
    const behaviour = buyerBehaviour(st);
    const bmap = {}; behaviour.forEach((b) => (bmap[b.buyer] = b));
    const allDelays = behaviour.filter((b) => b.avgDelay !== null);
    const portfolioAvg = allDelays.length ? sum(allDelays, (b) => b.avgDelay * b.paidCount) / sum(allDelays, (b) => b.paidCount) : 0;
    const end = asOf + HORIZON_WEEKS * 7;
    const receipts = [];
    const notCounted = [];
    (st.invoices || []).filter(usable).forEach((i) => {
      const o = outstandingAt(i, asOf);
      if (o <= 0) return;
      const due = dn(i.dueDate);
      if (i.status === 'disputed' || due === null) { notCounted.push({ ref: i.number, amount: o, why: i.status === 'disputed' ? 'disputed' : 'no due date' }); return; }
      const b = bmap[(i.buyer || '(unknown)').trim()];
      const avg = b && b.avgDelay !== null ? b.avgDelay : portfolioAvg;
      const worst = b && b.maxDelay !== null ? Math.max(b.maxDelay, avg + 15) : avg + 15;
      const clamp = (d) => Math.max(d, asOf + 1);
      receipts.push({
        ref: i.number, buyer: i.buyer, amount: o,
        optimistic: clamp(due),
        expected: clamp(due + Math.max(0, Math.round(avg))),
        pessimistic: clamp(due + Math.max(0, Math.round(worst))),
        basis: b && b.avgDelay !== null ? 'buyer history (' + b.paidCount + ' paid invoices)' : 'portfolio average delay',
      });
    });
    const flows = expandFlows(st.flows || [], asOf + 1, end);
    const weeks = [];
    let bE = opening, bO = opening, bP = opening;
    for (let w = 0; w < HORIZON_WEEKS; w++) {
      const s = asOf + 1 + w * 7, e = s + 6;
      const inW = (d) => d >= s && d <= e;
      const fIn = sum(flows.filter((f) => f.direction === 'in' && inW(f.day)), (f) => f.amount);
      const fOut = sum(flows.filter((f) => f.direction === 'out' && inW(f.day)), (f) => f.amount);
      const rE = sum(receipts.filter((r) => inW(r.expected)), (r) => r.amount);
      const rO = sum(receipts.filter((r) => inW(r.optimistic)), (r) => r.amount);
      const rP = sum(receipts.filter((r) => inW(r.pessimistic)), (r) => r.amount);
      bE += fIn + rE - fOut; bO += fIn + rO - fOut; bP += fIn + rP - fOut;
      weeks.push({ start: ds(s), end: ds(e), inflowExpected: fIn + rE, outflow: fOut, balanceExpected: bE, balanceOptimistic: bO, balancePessimistic: bP });
    }
    const minOf = (k) => weeks.reduce((m, w) => (w[k] < m.v ? { v: w[k], w } : m), { v: Infinity, w: null });
    const mE = minOf('balanceExpected'), mP = minOf('balancePessimistic');
    const firstNeg = weeks.find((w) => w.balanceExpected < 0);
    const firstNegP = weeks.find((w) => w.balancePessimistic < 0);
    const last = weeks[weeks.length - 1];
    let pattern, advice;
    const need = num((st.need || {}).amount);
    if (!firstNegP) {
      pattern = 'no_gap';
      advice = 'Your records show no cash shortfall in the next ' + HORIZON_WEEKS + ' weeks, even if buyers pay late. Borrowing may not be needed — consider waiting.';
    } else if (!firstNeg) {
      pattern = 'watch';
      advice = 'A shortfall appears only if buyers pay as late as their worst history (from week of ' + hd(firstNegP.start) + '). Consider a smaller standby facility or asking the slow payer for a firm date.';
    } else if (last.balanceExpected < 0 && last.balanceExpected <= weeks[weeks.length - 5].balanceExpected) {
      pattern = 'structural';
      advice = 'Cash stays negative to the end of the forecast and is not improving. This looks structural rather than a timing gap — more borrowing may worsen the position. A cash-flow review (pricing, costs, payment terms) should come first.';
    } else if (last.balanceExpected < 0) {
      pattern = 'slow_recovery';
      advice = 'Cash goes negative from the week of ' + hd(firstNeg.start) + ' and is recovering, but not fully within ' + HORIZON_WEEKS + ' weeks. A longer tenor or a smaller purchase may fit better than a short bridge.';
    } else {
      pattern = 'timing_gap';
      advice = 'Timing gap: cash goes negative from the week of ' + hd(firstNeg.start) + ' and recovers as receivables arrive. Options: short-term finance sized to the gap, renegotiating the supplier date, or asking the buyer for early payment.';
    }
    const gapExpected = mE.v < 0 ? -mE.v : 0;
    const gapPessimistic = mP.v < 0 ? -mP.v : 0;
    let sizing = null;
    if (need && gapPessimistic > 0) {
      if (need > gapPessimistic * 1.1) sizing = 'The requested amount is above the largest gap in the pessimistic case (₹' + fmtL(gapPessimistic) + '). Borrowing less would cost less.';
      else if (need < gapExpected) sizing = 'The requested amount is below the expected peak gap (₹' + fmtL(gapExpected) + '). The shortfall may not be fully covered.';
      else sizing = 'The requested amount sits within the expected-to-pessimistic gap range.';
    }
    return {
      horizonWeeks: HORIZON_WEEKS, opening, weeks, receipts: receipts.map((r) => ({ ...r, optimistic: ds(r.optimistic), expected: ds(r.expected), pessimistic: ds(r.pessimistic) })),
      notCounted, portfolioAvgDelay: round(portfolioAvg, 1), pattern, advice, sizing,
      shortfall: firstNeg ? { from: firstNeg.start, peak: gapExpected, peakWeek: mE.w.start } : null,
      shortfallPessimistic: firstNegP ? { from: firstNegP.start, peak: gapPessimistic } : null,
    };
  }
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function hd(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? +m[3] + ' ' + MON[+m[2] - 1] + ' ' + m[1] : s; }
  function fmtL(x) { return (x / 1e5).toFixed(2) + ' L'; }

  /* ---------------- 6. cost calculation ---------------- */
  function loanCost(P, ratePct, feePct, tenorDays, repayment) {
    const r = ratePct / 100;
    const fee = P * (feePct || 0) / 100;
    const feeTax = fee * GST_ON_FEES;
    let interest, schedule = [];
    if (repayment === 'monthly') {
      const n = Math.max(1, Math.ceil(tenorDays / 30));
      const i = r / 12;
      const emi = i === 0 ? P / n : (P * i) / (1 - (1 + i) ** -n);
      let bal = P;
      for (let k = 1; k <= n; k++) {
        const int = bal * i, prin = emi - int; bal -= prin;
        schedule.push({ n: k, dayOffset: 30 * k, payment: emi, interest: int, principal: prin, balance: Math.max(0, bal) });
      }
      interest = emi * n - P;
    } else {
      interest = (P * r * tenorDays) / 365;
      schedule.push({ n: 1, dayOffset: tenorDays, payment: P + interest, interest, principal: P, balance: 0 });
    }
    const totalCost = interest + fee;
    return {
      financed: P, interest, fee, feeTax, totalCost, cashReceived: P - fee - feeTax,
      totalRepayment: P + interest, annualisedCost: P > 0 ? (totalCost / P) * (365 / tenorDays) * 100 : null,
      tenorDays, repayment, schedule,
    };
  }

  function discountCost(alloc, ratePct, feePct, asOf) {
    let financed = 0, discount = 0, fee = 0, wDays = 0;
    alloc.forEach((a) => {
      const days = Math.max(1, dn(a.dueDate) - asOf);
      financed += a.financed;
      discount += (a.financed * ratePct / 100 * days) / 365;
      fee += a.invoiceValue * (feePct || 0) / 100;
      wDays += a.financed * days;
    });
    const tenor = financed > 0 ? wDays / financed : 0;
    const feeTax = fee * GST_ON_FEES;
    const totalCost = discount + fee;
    return {
      financed, interest: discount, fee, feeTax, totalCost, cashReceived: financed - discount - fee - feeTax,
      totalRepayment: financed, annualisedCost: financed > 0 && tenor > 0 ? (totalCost / financed) * (365 / tenor) * 100 : null,
      tenorDays: round(tenor), repayment: 'self_liquidating',
      schedule: alloc.map((a, k) => ({ n: k + 1, date: a.dueDate, payment: a.financed, ref: a.ref, buyer: a.buyer })),
    };
  }

  /* ---------------- 7. matching ---------------- */
  function eligibleInvoices(st, offer) {
    const asOf = dn(st.asOf);
    const reasons = { notAccepted: 0, buyerType: 0, window: 0, anchor: 0, treds: 0, overdue: 0 };
    const list = [];
    (st.invoices || []).filter(usable).forEach((i) => {
      const o = outstandingAt(i, asOf);
      if (o <= 0) return;
      const due = dn(i.dueDate);
      if (due === null || due < asOf) { reasons.overdue++; return; }
      if (offer.acceptedOnly && i.status !== 'accepted') { reasons.notAccepted++; return; }
      if (i.status === 'disputed') { reasons.notAccepted++; return; }
      if (offer.buyerTypes && offer.buyerTypes.indexOf(i.buyerType) < 0) { reasons.buyerType++; return; }
      if (offer.anchors && offer.anchors.map((a) => a.toLowerCase()).indexOf(String(i.buyer).trim().toLowerCase()) < 0) { reasons.anchor++; return; }
      if (offer.needsBuyerOnTReDS && !i.buyerOnTReDS) { reasons.treds++; return; }
      const days = due - asOf;
      if (days < (offer.minDaysToDue || 0) || days > (offer.maxDaysToDue || 9999)) { reasons.window++; return; }
      list.push({ ref: i.number, buyer: i.buyer, dueDate: i.dueDate, outstanding: o, days });
    });
    list.sort((a, b) => dn(a.dueDate) - dn(b.dueDate));
    return { list, reasons };
  }

  function describeInvoiceReasons(r) {
    const parts = [];
    if (r.overdue) parts.push(r.overdue + ' overdue or undated');
    if (r.notAccepted) parts.push(r.notAccepted + ' not buyer-accepted or disputed');
    if (r.buyerType) parts.push(r.buyerType + ' to buyer types this product does not cover');
    if (r.anchor) parts.push(r.anchor + ' to buyers outside the programme’s anchor list');
    if (r.treds) parts.push(r.treds + ' to buyers not onboarded on TReDS');
    if (r.window) parts.push(r.window + ' outside the days-to-due window');
    return parts.join('; ');
  }

  const isInvoiceType = (t) => t === 'invoice_discounting' || t === 'treds_route' || t === 'vendor_finance';

  function evaluateOffer(st, offer) {
    const asOf = dn(st.asOf);
    const p = st.profile || {}, need = st.need || {};
    const checks = [];
    const chk = (label, pass, detail) => checks.push({ label, pass, detail });
    const amount = num(need.amount), tenor = num(need.tenorDays);

    if (dn(offer.validUntil) !== null && dn(offer.validUntil) < asOf) {
      return { offer, state: 'expired', checks: [{ label: 'Terms current', pass: false, detail: 'Terms expired on ' + offer.validUntil + '. Not compared until the provider refreshes them.' }] };
    }
    // Need-level checks
    if (amount === null) chk('Amount', null, 'Enter the amount you need.');
    if (!need.purpose) chk('Purpose', null, 'Tell us what the money is for.');
    else chk('Purpose', offer.purposes.indexOf(need.purpose) >= 0, offer.purposes.indexOf(need.purpose) >= 0 ? 'Product covers this purpose.' : 'Product does not cover "' + need.purpose.replace(/_/g, ' ') + '".');

    // Business-level published conditions
    const v = num(p.vintageYears);
    if (offer.minVintage) chk('Business age', v === null ? null : v >= offer.minVintage, v === null ? 'Add years in operation.' : v + ' yrs vs minimum ' + offer.minVintage);
    const t = num(p.turnoverL);
    if (offer.minTurnoverL) chk('Annual turnover', t === null ? null : t >= offer.minTurnoverL, t === null ? 'Add turnover band.' : '₹' + t + ' L vs minimum ₹' + offer.minTurnoverL + ' L');
    if (offer.states !== 'ALL') chk('Location', !p.state ? null : offer.states.indexOf(p.state) >= 0, !p.state ? 'Add your state.' : offer.states.indexOf(p.state) >= 0 ? 'Served in ' + p.state : 'Product only offered in ' + offer.states.join(', '));
    if (offer.collateral) chk('Collateral', p.collateral === undefined || p.collateral === null || p.collateral === '' ? null : !!p.collateral, p.collateral ? 'You indicated collateral is available.' : 'Product requires collateral; you indicated none.');
    if (offer.requiresUdyam) chk('Udyam registration', p.udyam === undefined || p.udyam === null || p.udyam === '' ? null : !!p.udyam, p.udyam ? 'Udyam registered.' : 'Product requires Udyam registration (free to obtain at udyamregistration.gov.in).');
    if (offer.requiresWomenLed) chk('Women-led enterprise', p.womenLed === undefined || p.womenLed === null || p.womenLed === '' ? null : !!p.womenLed, p.womenLed === null || p.womenLed === undefined || p.womenLed === '' ? 'Not stated — this programme is for women-led enterprises.' : p.womenLed ? 'Meets programme condition.' : 'Programme is limited to women-led enterprises.');
    if (offer.bankData && offer.bankData !== 'any') {
      const have = BANK_RANK[p.bankCoverage];
      const needR = BANK_RANK[offer.bankData];
      chk('Bank statements', have === undefined ? null : have >= needR ? true : null,
        have === undefined ? 'Bank data coverage not stated.' : have >= needR ? 'Coverage sufficient (' + p.bankCoverage + ').' : 'Needs ' + (offer.bankData === 'full' ? 'a complete 6-month' : 'at least a partial') + ' bank statement — you can add it or use assisted upload.');
    }

    // Product mechanics
    let cost = null, alloc = null, capacity = null;
    if (isInvoiceType(offer.type)) {
      const e = eligibleInvoices(st, offer);
      capacity = sum(e.list, (x) => x.outstanding) * (offer.advanceRate || 1);
      if (!e.list.length) {
        chk('Eligible invoices', false, 'No eligible invoices' + (describeInvoiceReasons(e.reasons) ? ' — ' + describeInvoiceReasons(e.reasons) : ' recorded') + '.');
      } else {
        let remaining = amount || capacity;
        alloc = [];
        e.list.forEach((x) => {
          if (remaining <= 0) return;
          const f = Math.min(x.outstanding * (offer.advanceRate || 1), remaining);
          alloc.push({ ...x, financed: f, invoiceValue: x.outstanding });
          remaining -= f;
        });
        const fin = sum(alloc, (a) => a.financed);
        chk('Eligible invoices', true, e.list.length + ' eligible; up to ₹' + fmtL(capacity) + ' at ' + Math.round((offer.advanceRate || 1) * 100) + '% advance' + (describeInvoiceReasons(e.reasons) ? ' (excluded: ' + describeInvoiceReasons(e.reasons) + ')' : ''));
        if (offer.minAmount && fin < offer.minAmount) chk('Minimum ticket', false, 'Eligible value ₹' + fmtL(fin) + ' is below the product minimum ₹' + fmtL(offer.minAmount));
        cost = discountCost(alloc, offer.rate, offer.feePct, asOf);
        if (offer.rateMax) cost.high = discountCost(alloc, offer.rateMax, offer.feePct, asOf);
      }
    } else {
      if (amount !== null) chk('Amount range', amount >= offer.minAmount && amount <= offer.maxAmount, '₹' + fmtL(amount) + ' vs product range ₹' + fmtL(offer.minAmount) + '–' + fmtL(offer.maxAmount));
      if (tenor === null) chk('Tenor', null, 'Add how long you need the money for.');
      else chk('Tenor', tenor >= offer.minTenor && tenor <= offer.maxTenor, tenor + ' days vs product range ' + offer.minTenor + '–' + offer.maxTenor + ' days');
      if (amount !== null && tenor !== null) cost = loanCost(amount, offer.rate, offer.feePct, tenor, offer.repayment);
    }

    const docsHave = p.docs || [];
    const missingDocs = (offer.docs || []).filter((d) => docsHave.indexOf(d) < 0);
    const state = checks.some((c) => c.pass === false) ? 'not_matched' : checks.some((c) => c.pass === null) ? 'needs_info' : 'matched';
    return { offer, state, checks, cost, alloc, capacity, missingDocs };
  }

  function fitScores(st, results) {
    const asOf = dn(st.asOf);
    const need = st.need || {};
    const amount = num(need.amount);
    const req = dn(need.requiredDate);
    const inflow = dn(need.expectedInflowDate);
    const pool = results.filter((r) => (r.state === 'matched' || r.state === 'needs_info') && r.cost && r.cost.annualisedCost !== null);
    const mid = (r) => (r.cost.high ? (r.cost.annualisedCost + r.cost.high.annualisedCost) / 2 : r.cost.annualisedCost);
    const costs = pool.map(mid);
    const cMin = Math.min(...costs), cMax = Math.max(...costs);
    pool.forEach((r) => {
      const o = r.offer, s = {}, why = {};
      if (isInvoiceType(o.type)) {
        s.amountTenor = amount ? Math.min(1, r.cost.financed / amount) : 1;
        why.amountTenor = 'Covers ₹' + fmtL(r.cost.financed) + (amount ? ' of ₹' + fmtL(amount) : '');
        s.repayment = 1; why.repayment = 'Self-liquidating: repaid from the buyer’s payment on the invoice due date.';
      } else {
        s.amountTenor = 1; why.amountTenor = 'Amount and tenor within published range.';
        const start = req !== null ? req : asOf;
        if (inflow === null) { s.repayment = 0.5; why.repayment = 'Expected collection date not given — alignment unknown.'; }
        else if (o.repayment === 'monthly') {
          s.repayment = inflow > start + 30 ? 0.6 : 1;
          why.repayment = inflow > start + 30 ? 'First EMI (~' + ds(start + 30) + ') falls before your expected collection (' + need.expectedInflowDate + ').' : 'Collections expected before the first EMI.';
        } else {
          const repay = start + (num(need.tenorDays) || 0);
          const gap = inflow - repay;
          s.repayment = gap <= 0 ? 1 : Math.max(0, 1 - gap / 60);
          why.repayment = gap <= 0 ? 'Repayment (' + ds(repay) + ') falls after expected collection (' + need.expectedInflowDate + ').' : 'Repayment due ' + gap + ' days before expected collection.';
        }
      }
      const c = mid(r);
      s.cost = cMax === cMin ? 1 : (cMax - c) / (cMax - cMin);
      why.cost = 'Simple annualised cost ' + round(c, 1) + '% vs ' + round(cMin, 1) + '–' + round(cMax, 1) + '% across compared options.';
      const nd = (o.docs || []).length;
      s.eligibility = nd ? (nd - r.missingDocs.length) / nd : 1;
      why.eligibility = r.missingDocs.length ? 'Missing: ' + r.missingDocs.join(', ').replace(/_/g, ' ') : 'All listed documents available.';
      const daysLeft = req !== null ? req - asOf : null;
      s.time = daysLeft === null ? 0.5 : o.turnaroundDays <= daysLeft ? 1 : Math.max(0, 1 - (o.turnaroundDays - daysLeft) / 14);
      why.time = 'Published turnaround ' + o.turnaroundDays + ' days' + (daysLeft !== null ? ' vs ' + daysLeft + ' days until needed.' : '.');
      r.subscores = s; r.reasons = why;
      // Sponsorship is never an input here (report §2.4, RBI DL Directions 2025).
      r.fit = round(100 * Object.keys(WEIGHTS).reduce((a, k) => a + WEIGHTS[k] * s[k], 0), 1);
    });
    return results;
  }

  function evaluate(st, catalogue) {
    const ind = indicators(st);
    const results = fitScores(st, catalogue.offers.map((o) => evaluateOffer(st, o)));
    const order = { matched: 0, needs_info: 1, not_matched: 2, expired: 3 };
    results.sort((a, b) => order[a.state] - order[b.state] || (b.fit || 0) - (a.fit || 0) || a.offer.id.localeCompare(b.offer.id));
    return {
      ruleVersion: RULE_VERSION, ruleDate: RULE_DATE, catalogueVersion: catalogue.version, catalogueDate: catalogue.date,
      evaluatedFor: st.asOf, weights: WEIGHTS,
      indicators: ind, flags: dataQuality(st), cautions: cautions(st, ind),
      buyers: buyerBehaviour(st), forecast: forecast(st), results,
    };
  }

  function sortResults(results, key) {
    const val = {
      fit: (r) => -(r.fit || 0),
      cost: (r) => (r.cost ? (r.cost.high ? (r.cost.annualisedCost + r.cost.high.annualisedCost) / 2 : r.cost.annualisedCost) : 1e9),
      time: (r) => r.offer.turnaroundDays,
    }[key];
    return results.slice().sort((a, b) => val(a) - val(b) || a.offer.id.localeCompare(b.offer.id));
  }

  /* ---------------- 8. consent + referral ---------------- */
  const FIELD_CATALOG = {
    businessName: { label: 'Business name and legal form', why: 'Identifies your business to the provider.' },
    contact: { label: 'Contact person and phone', why: 'So the provider can reach you about this referral.' },
    location: { label: 'State and industry', why: 'Product availability depends on location and sector.' },
    vintage: { label: 'Years in operation and turnover band', why: 'Published product conditions.' },
    udyam: { label: 'Udyam registration status', why: 'Needed for MSME-specific routes.' },
    need: { label: 'Amount, purpose, required date and tenor', why: 'Describes what you are asking for.' },
    invoices: { label: 'Details of the invoices to be financed', why: 'Invoice-based products are secured on these receivables.' },
    indicators: { label: 'Working-capital indicators (DSO, overdue share, concentration)', why: 'Optional summary to speed up the provider’s review.' },
    buyerHistory: { label: 'Buyer payment history summary', why: 'Optional. Helps the provider understand collection timing.' },
    bank: { label: 'Bank statement coverage flag', why: 'Tells the provider whether statements still need to be collected. Statements themselves are not shared.' },
  };

  function snapshot(st, field, ev, res) {
    const p = st.profile || {}, n = st.need || {};
    switch (field) {
      case 'businessName': return (p.name || '') + ' (' + (p.legalForm || '') + ')';
      case 'contact': return (p.contactName || '') + ', ' + (p.contactPhone || '');
      case 'location': return (p.state || '') + ' · ' + (p.industry || '');
      case 'vintage': return (p.vintageYears || '?') + ' yrs · ₹' + (p.turnoverL || '?') + ' L turnover';
      case 'udyam': return p.udyam ? 'Registered' : 'Not registered';
      case 'need': return '₹' + fmtL(+n.amount || 0) + ' · ' + (n.purpose || '').replace(/_/g, ' ') + ' · by ' + (n.requiredDate || '?') + ' · ' + (n.tenorDays || '?') + ' days';
      case 'invoices': return res && res.alloc ? res.alloc.map((a) => a.ref + ' / ' + a.buyer + ' / due ' + a.dueDate + ' / ₹' + Math.round(a.outstanding)).join('; ') : 'Not applicable';
      case 'indicators': { const i = ev.indicators; return 'DSO ' + (i.dso.value ?? 'n/a') + ' d · overdue ' + (i.overdueShare.value ?? 'n/a') + '% · top buyer ' + (i.concentration.value ?? 'n/a') + '%'; }
      case 'buyerHistory': return ev.buyers.map((b) => b.buyer + ': ' + b.band).join('; ');
      case 'bank': return p.bankCoverage || 'unknown';
      default: return '';
    }
  }

  function createReferral(st, ev, offerId, sharedFields, now, seq) {
    const res = ev.results.find((r) => r.offer.id === offerId);
    if (!res) throw new Error('Unknown offer');
    if (res.state !== 'matched') throw new Error('Only matched options can be referred. Complete the missing information first.');
    const o = res.offer;
    const missing = o.requiredFields.filter((f) => sharedFields.indexOf(f) < 0);
    if (missing.length) throw new Error('This provider needs: ' + missing.map((f) => FIELD_CATALOG[f].label).join(', ') + '. You can choose another option instead.');
    const allowed = o.requiredFields.concat(o.optionalFields || []);
    const fields = sharedFields.filter((f) => allowed.indexOf(f) >= 0);
    const ts = now || new Date().toISOString();
    const day = ts.slice(0, 10).replace(/-/g, '');
    const ref = 'CFB-' + day + '-' + String(seq || 1).padStart(4, '0');
    return {
      ref, offerId: o.id, provider: o.provider, product: o.product,
      shared: fields.map((f) => ({ field: f, label: FIELD_CATALOG[f].label, value: snapshot(st, f, ev, res) })),
      notShared: Object.keys(FIELD_CATALOG).filter((f) => fields.indexOf(f) < 0).map((f) => FIELD_CATALOG[f].label),
      consent: {
        id: 'CNS-' + day + '-' + String(seq || 1).padStart(4, '0'),
        purpose: 'Referral to ' + o.provider + ' for "' + o.product + '" so the provider can assess the request. The provider makes all credit decisions.',
        recipient: o.provider, given: ts, retentionDays: 90, withdrawRoute: 'Referrals tab → Withdraw consent, or email grievance@cashflowbridge.example',
        ruleVersion: RULE_VERSION, catalogueVersion: ev.catalogueVersion, termsDate: o.termsDate,
      },
      platformCompensation: o.paysPlatform,
      fitAtReferral: res.fit,
      status: 'awaiting_provider',
      history: [
        { at: ts, status: 'referred_simulated', label: STATUS.referred_simulated },
        { at: ts, status: 'awaiting_provider', label: STATUS.awaiting_provider },
      ],
    };
  }

  function withdrawConsent(ref, now) {
    const ts = now || new Date().toISOString();
    return { ...ref, status: 'consent_withdrawn', history: ref.history.concat([{ at: ts, status: 'consent_withdrawn', label: STATUS.consent_withdrawn }]) };
  }

  /* ---------------- 9. CSV import ---------------- */
  const CSV_COLS = ['number', 'buyer', 'buyerType', 'buyerOnTReDS', 'invoiceDate', 'dueDate', 'gross', 'gst', 'paidAmount', 'paidDate', 'status'];
  function parseCSV(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const clean = rows.filter((r) => r.some((c) => c.trim() !== ''));
    if (!clean.length) return { invoices: [], errors: ['File is empty'] };
    const head = clean[0].map((h) => h.trim());
    const missing = CSV_COLS.filter((c) => ['number', 'buyer', 'invoiceDate', 'dueDate', 'gross'].indexOf(c) >= 0 && head.indexOf(c) < 0);
    if (missing.length) return { invoices: [], errors: ['Missing columns: ' + missing.join(', ')] };
    const invoices = clean.slice(1).map((r, k) => {
      const o = { id: 'csv-' + (k + 1) };
      head.forEach((h, j) => { if (CSV_COLS.indexOf(h) >= 0) o[h] = (r[j] || '').trim(); });
      ['gross', 'gst', 'paidAmount'].forEach((f) => { if (o[f] !== undefined) o[f] = o[f] === '' ? '' : +o[f].replace(/[₹,\s]/g, ''); });
      o.buyerOnTReDS = /^(true|yes|y|1)$/i.test(o.buyerOnTReDS || '');
      o.status = o.status || 'accepted';
      o.buyerType = o.buyerType || 'corporate';
      return o;
    });
    return { invoices, errors: [] };
  }
  function toCSV(invoices) {
    const esc = (v) => { const s = v === undefined || v === null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [CSV_COLS.join(',')].concat(invoices.map((i) => CSV_COLS.map((c) => esc(i[c])).join(','))).join('\n');
  }

  return {
    RULE_VERSION, RULE_DATE, WEIGHTS, STATUS, FIELD_CATALOG, CSV_COLS,
    dn, ds, addMonths, outstandingAt,
    dataQuality, indicators, cautions, buyerBehaviour, forecast, expandFlows,
    loanCost, discountCost, eligibleInvoices, evaluateOffer, evaluate, sortResults,
    createReferral, withdrawConsent, parseCSV, toCSV,
  };
});
