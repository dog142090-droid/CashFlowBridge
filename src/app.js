/*
 * CashFlow Bridge — web app (prototype UI)
 * Vanilla JS, no build-time framework. State lives in memory (and in this
 * browser's localStorage when available). When served by backend/server.js
 * (data-backend="on"), referrals and the audit log are also posted to the API.
 */
{
  const E = window.CFBEngine, D = window.CFBData;
  const $ = (s) => document.querySelector(s);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (x) => (x === null || x === undefined || isNaN(x) ? '—' : (x < 0 ? '−₹' : '₹') + Math.abs(Math.round(x)).toLocaleString('en-IN'));
  const lakh = (x) => (x === null || x === undefined || isNaN(x) ? '—' : '₹' + (x / 1e5).toFixed(2) + ' L');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fdate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? +m[3] + ' ' + MON[+m[2] - 1] + ' ' + m[1] : '—'; };
  const sdate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? +m[3] + ' ' + MON[+m[2] - 1] : ''; };
  const BACKEND = document.documentElement.dataset.backend === 'on';
  const TYPE_LABEL = { term_loan: 'Term loan', invoice_discounting: 'Invoice discounting', treds_route: 'TReDS route', cash_credit: 'Cash credit', vendor_finance: 'Vendor finance' };
  const STATE_LABEL = { matched: 'Matches your need', needs_info: 'Needs more information', not_matched: 'Not matched', expired: 'Terms out of date' };
  const STATES = ['Andhra Pradesh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal', 'Other'];

  /* ---------------- state ---------------- */
  const S = { key: 'firm-a', st: null, referrals: [], audit: [], seq: 1, sort: 'fit', compare: [], consentFor: null, consentFields: [], ack: false, editInv: null };
  function loadScenario(key) {
    const sc = D.scenarios.find((s) => s.key === key);
    S.key = key; S.st = clone(sc ? sc.state : D.blank); S.compare = []; S.consentFor = null; S.editInv = null;
    log('scenario_loaded', sc ? sc.title : 'Blank business');
  }
  function persist() { try { localStorage.setItem('cfb-proto-v1', JSON.stringify({ key: S.key, st: S.st, referrals: S.referrals, audit: S.audit.slice(-300), seq: S.seq })); } catch (e) { /* storage unavailable */ } }
  function restore() {
    try { const x = JSON.parse(localStorage.getItem('cfb-proto-v1') || 'null'); if (x && x.st) { Object.assign(S, x); return true; } } catch (e) { /* ignore */ }
    return false;
  }
  function log(event, detail) {
    const entry = { at: new Date().toISOString(), event, detail: String(detail || ''), ruleVersion: E.RULE_VERSION };
    S.audit.push(entry);
    if (BACKEND) fetch('api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) }).catch(() => {});
  }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200); }
  const ev = () => E.evaluate(S.st, D.catalogue);

  /* ---------------- routing ---------------- */
  const VIEWS = [
    ['start', 'Start'], ['business', 'Business'], ['need', 'Need'], ['records', 'Records'],
    ['cash', 'Cash view'], ['options', 'Options'], ['consent', 'Consent'], ['referrals', 'Referrals'], ['method', 'Method'],
  ];
  const STEP = { business: 1, need: 2, records: 3, cash: 4, options: 5, consent: 6, referrals: 7 };
  const view = () => { const h = location.hash.slice(1); return VIEWS.some((v) => v[0] === h) ? h : 'start'; };

  function profileCompleteness() {
    const p = S.st.profile;
    const f = ['name', 'legalForm', 'industry', 'sector', 'state', 'vintageYears', 'turnoverL', 'udyam', 'collateral', 'bankCoverage', 'accounting', 'openingCash', 'contactName'];
    const done = f.filter((k) => p[k] !== '' && p[k] !== null && p[k] !== undefined).length;
    return Math.round((done / f.length) * 100);
  }
  function stepDone(v) {
    const n = S.st.need;
    return {
      business: profileCompleteness() >= 80,
      need: !!(n.amount && n.purpose && n.requiredDate && n.tenorDays),
      records: S.st.invoices.length + S.st.flows.length > 0,
      cash: S.st.invoices.length + S.st.flows.length > 0,
      options: false, consent: S.referrals.length > 0, referrals: false,
    }[v];
  }

  function renderTabs() {
    const cur = view();
    $('#tabs').innerHTML = VIEWS.map(([k, label]) => `<a href="#${k}" class="${stepDone(k) ? 'done' : ''}" ${k === cur ? 'aria-current="page"' : ''}>${STEP[k] ? '<b>' + STEP[k] + '</b>' : ''}${esc(label)}</a>`).join('');
    const a = $('#tabs a[aria-current]'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function renderFirmSel() {
    $('#firmSel').innerHTML = D.scenarios.map((s) => `<option value="${s.key}" ${s.key === S.key ? 'selected' : ''}>${esc(s.title)}</option>`).join('') + `<option value="blank" ${S.key === 'blank' ? 'selected' : ''}>Blank business (enter your own)</option>`;
  }
  function render() {
    renderTabs(); renderFirmSel();
    const v = view();
    $('#main').innerHTML = R[v]();
    if (v === 'cash') drawChart();
    persist();
  }

  /* ---------------- field helpers ---------------- */
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), S.st);
  function set(path, val) { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], S.st)[last] = val; }
  function field(path, label, opt = {}) {
    const v = get(path);
    const hint = opt.hint ? `<small>${esc(opt.hint)}</small>` : '';
    const cls = opt.full ? 'f full' : 'f';
    if (opt.options) {
      return `<label class="${cls}">${esc(label)}${hint}<select data-bind="${path}" data-kind="${opt.kind || 'text'}"><option value="">Select…</option>${opt.options.map(([val, l]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    }
    return `<label class="${cls}">${esc(label)}${hint}<input data-bind="${path}" data-kind="${opt.type === 'number' ? 'number' : 'text'}" type="${opt.type || 'text'}" ${opt.type === 'number' ? 'inputmode="decimal" min="0"' : ''} value="${esc(v)}" placeholder="${esc(opt.ph || '')}"></label>`;
  }
  const YN = [['true', 'Yes'], ['false', 'No']];

  /* ---------------- views ---------------- */
  const R = {};

  R.start = () => {
    const cards = D.scenarios.map((s) => `
      <article class="card ${s.key === S.key ? 'em' : ''}">
        <h3>${esc(s.title)}</h3><p class="small">${esc(s.blurb)}</p>
        <button class="btn ${s.key === S.key ? 'ghost' : ''} sm" data-act="load" data-key="${s.key}" ${s.key === S.key ? 'style="border-color:currentColor;color:inherit"' : ''}>${s.key === S.key ? 'Loaded — continue' : 'Load this firm'}</button>
      </article>`).join('');
    const steps = [
      ['Describe the business', 'Only fields a provider would publish as conditions.'],
      ['State the cash event', 'What is due, what is expected, and when — not just “how much loan”.'],
      ['Add invoices and flows', 'Type, edit or import a CSV. Data-quality flags explain each issue.'],
      ['See the cash gap', 'Indicators with formulas, a 12-week forecast and buyer payment behaviour.'],
      ['Compare options', 'Published rules, disclosed weights, total cost — and why others did not match.'],
      ['Consent and refer', 'Choose exactly what is shared. The provider takes the decision.'],
    ];
    return `
      <section class="grid2">
        <div>
          <h1>From a cash-flow gap to a clear, comparable set of financing routes</h1>
          <p>CashFlow Bridge helps a small business organise its invoices, see when cash will run short, and compare working-capital options on a like-for-like basis before choosing to share data with one provider.</p>
          <div class="btns"><a class="btn em" href="#business">Start with ${esc(S.st.profile.name || 'your business')}</a><a class="btn ghost" href="#options">Jump to options</a></div>
        </div>
        <div class="card pink">
          <h3>What this prototype does not do</h3>
          <p class="small" style="margin:0">It does not lend, approve, score creditworthiness, pull bank or GST data, or contact real providers. Every provider, firm and term shown is fictional. Referrals are simulated.</p>
        </div>
      </section>
      <h2 style="margin-top:36px">Demo firms</h2>
      <div class="grid3">${cards}</div>
      <p class="tiny mut">Synthetic records created for testing. Choose “Blank business” in the header to enter your own figures.</p>
      <h2 style="margin-top:32px">How it works</h2>
      <ol class="grid3" style="list-style:none;padding:0;margin:0">${steps.map((s, i) => `<li class="card soft"><b class="chip em">${i + 1}</b><h3 style="margin-top:10px">${s[0]}</h3><p class="small" style="margin:0">${s[1]}</p></li>`).join('')}</ol>`;
  };

  R.business = () => {
    const pc = profileCompleteness();
    const docs = S.st.profile.docs || [];
    return `
      <h1>Business profile</h1>
      <div class="grid2">
        <div class="card"><div class="form">
          ${field('profile.name', 'Business name', { full: true })}
          ${field('profile.legalForm', 'Legal form', { options: ['Proprietorship', 'Partnership firm', 'LLP', 'Private limited company', 'Other'].map((x) => [x, x]) })}
          ${field('profile.sector', 'Sector', { options: [['manufacturing', 'Manufacturing'], ['trading', 'Trading'], ['services', 'Services']] })}
          ${field('profile.industry', 'Industry', { ph: 'e.g. Auto components' })}
          ${field('profile.state', 'State', { options: STATES.map((x) => [x, x]) })}
          ${field('profile.vintageYears', 'Years in operation', { type: 'number' })}
          ${field('profile.turnoverL', 'Annual turnover (₹ lakh)', { type: 'number', hint: 'Approximate band is enough' })}
          ${field('profile.udyam', 'Udyam registered?', { options: YN, kind: 'bool' })}
          ${field('profile.womenLed', 'Women-led enterprise?', { options: YN, kind: 'bool', hint: 'Optional. Used only for programmes that publish this condition.' })}
          ${field('profile.collateral', 'Collateral available?', { options: YN, kind: 'bool' })}
          ${field('profile.bankCoverage', 'Bank statements you can share', { options: [['full', '6 months or more'], ['partial', 'Less than 6 months'], ['none', 'None right now']] })}
          ${field('profile.accounting', 'How records are kept', { options: [['software', 'Accounting software'], ['spreadsheet', 'Spreadsheet'], ['paper', 'Paper / notebook']] })}
          ${field('profile.openingCash', 'Cash and bank balance today (₹)', { type: 'number' })}
          ${field('profile.inventoryDays', 'Inventory days', { type: 'number', hint: 'Optional, for cash conversion cycle' })}
          ${field('profile.payableDays', 'Supplier credit days', { type: 'number', hint: 'Optional' })}
          ${field('profile.contactName', 'Contact person')}
          ${field('profile.contactPhone', 'Contact phone')}
          <div class="full"><b class="small">Documents you have ready</b>
            <div class="checks" style="margin-top:8px">${Object.entries(D.DOCS).map(([k, l]) => `<label class="ck"><input type="checkbox" data-doc="${k}" ${docs.indexOf(k) >= 0 ? 'checked' : ''}><span class="small">${esc(l)}</span></label>`).join('')}</div>
          </div>
        </div></div>
        <aside class="stack-gap">
          <div class="card"><h3>Profile ${pc}% complete</h3><div class="meter"><i style="width:${pc}%"></i></div>
            <p class="small mut" style="margin-top:10px">Missing fields never count against you. Options that depend on them show “needs more information”, not “not eligible”.</p></div>
          <div class="card soft"><h3>Why we ask</h3><p class="small" style="margin:0">Each field maps to a condition that providers publish (age, turnover, location, registration, collateral). Nothing here is shared until you consent to a specific referral.</p></div>
          <a class="btn em" href="#need">Next: the cash need</a>
        </aside>
      </div>`;
  };

  R.need = () => {
    const e = ev(); const f = e.forecast; const n = S.st.need;
    return `
      <h1>What is the cash need?</h1>
      <div class="grid2">
        <div class="card"><div class="form">
          ${field('need.amount', 'Amount needed (₹)', { type: 'number' })}
          ${field('need.purpose', 'What is it for?', { options: Object.entries(D.PURPOSES) })}
          ${field('need.requiredDate', 'Needed by', { type: 'date' })}
          ${field('need.tenorDays', 'For how many days?', { type: 'number', hint: 'Until you expect to repay' })}
          ${field('need.expectedInflowDate', 'When do you expect the cash to come in?', { type: 'date' })}
          ${field('need.repaymentSource', 'Repayment source', { ph: 'e.g. payment from buyer X' })}
          ${field('need.currentFacilities', 'Existing facilities', { full: true, ph: 'e.g. none, overdraft, supplier credit' })}
        </div></div>
        <aside class="stack-gap">
          <div class="card ${f.pattern === 'no_gap' ? 'em' : f.pattern === 'structural' ? 'pink' : ''}">
            <h3>Borrow, wait or renegotiate?</h3>
            <p class="small">${esc(f.advice)}</p>
            ${f.sizing ? `<p class="small" style="margin:0"><b>Sizing:</b> ${esc(f.sizing)}</p>` : ''}
          </div>
          <div class="card soft small">
            <b>Need summary</b><br>${n.amount ? lakh(+n.amount) : '—'} for ${esc(D.PURPOSES[n.purpose] || '—').toLowerCase()}, needed by ${fdate(n.requiredDate)} for ${esc(n.tenorDays || '—')} days. Cash expected ${fdate(n.expectedInflowDate)}.
          </div>
          <a class="btn em" href="#records">Next: records</a>
        </aside>
      </div>`;
  };

  R.records = () => {
    const e = ev();
    const flagsBy = {}; e.flags.forEach((f) => (flagsBy[f.invoiceId] = flagsBy[f.invoiceId] || []).push(f));
    const asOf = E.dn(S.st.asOf);
    const rows = S.st.invoices.map((i) => {
      const fl = flagsBy[i.id] || [];
      const out = E.outstandingAt(i, asOf);
      const due = E.dn(i.dueDate);
      const st = i.status === 'disputed' ? '<span class="chip risk">Disputed</span>' : out <= 0 ? '<span class="chip good">Paid</span>' : due !== null && due < asOf ? '<span class="chip pink">Overdue</span>' : '<span class="chip muted">Open</span>';
      const sev = fl.some((x) => x.severity === 'error') ? 'risk' : fl.some((x) => x.severity === 'warning') ? 'watch' : 'muted';
      return `<tr><td><b>${esc(i.number)}</b></td><td>${esc(i.buyer)}</td><td class="num">${sdate(i.invoiceDate)}</td><td class="num">${sdate(i.dueDate)}</td><td class="r num">${inr(+i.gross)}</td><td class="r num">${out > 0 ? inr(out) : '—'}</td><td>${st} ${fl.length ? `<span class="chip ${sev}">${fl.length} flag${fl.length > 1 ? 's' : ''}</span>` : ''}</td><td><button class="btn ghost sm" data-act="editInv" data-id="${esc(i.id)}">Edit</button></td></tr>`;
    }).join('');
    const editor = S.editInv ? invEditor(S.st.invoices.find((x) => x.id === S.editInv)) : '';
    const flags = e.flags.map((f) => `<li><span class="chip ${f.severity === 'error' ? 'risk' : f.severity === 'warning' ? 'watch' : 'muted'}">${f.severity}</span> <b>${esc(f.ref)}</b> — ${esc(f.message)}. <span class="mut">${esc(f.fix)}</span></li>`).join('');
    const flows = S.st.flows.map((f) => `<tr>
        <td><input class="inp" data-flow="${esc(f.id)}" data-f="label" value="${esc(f.label)}" aria-label="Label"></td>
        <td><select class="inp" data-flow="${esc(f.id)}" data-f="direction" aria-label="Direction"><option value="in" ${f.direction === 'in' ? 'selected' : ''}>Cash in</option><option value="out" ${f.direction === 'out' ? 'selected' : ''}>Cash out</option></select></td>
        <td><input class="inp" type="number" inputmode="decimal" data-flow="${esc(f.id)}" data-f="amount" value="${esc(f.amount)}" aria-label="Amount"></td>
        <td><input class="inp" type="date" data-flow="${esc(f.id)}" data-f="date" value="${esc(f.date)}" aria-label="Date"></td>
        <td><select class="inp" data-flow="${esc(f.id)}" data-f="recurring" aria-label="Repeats"><option value="once" ${f.recurring === 'once' ? 'selected' : ''}>Once</option><option value="weekly" ${f.recurring === 'weekly' ? 'selected' : ''}>Weekly</option><option value="monthly" ${f.recurring === 'monthly' ? 'selected' : ''}>Monthly</option></select></td>
        <td><button class="btn ghost sm" data-act="delFlow" data-id="${esc(f.id)}" aria-label="Remove">Remove</button></td></tr>`).join('');
    return `
      <h1>Invoices and cash flows</h1>
      <p class="mut">Records as of ${fdate(S.st.asOf)}. Indicators are calculated only from what is entered here — nothing is estimated for missing data.</p>
      <section class="card">
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center">
          <h2 style="margin:0">Invoices <span class="mut small">(${S.st.invoices.length})</span></h2>
          <div class="btns" style="margin:0"><button class="btn sm" data-act="addInv">Add invoice</button><label class="btn ghost sm" style="cursor:pointer">Import CSV<input type="file" accept=".csv,text/csv" id="csvFile" hidden></label><button class="btn ghost sm" data-act="copyCsv">Copy as CSV</button></div>
        </div>
        ${editor}
        ${S.st.invoices.length ? `<table class="stack" style="margin-top:12px"><thead><tr><th>Invoice</th><th>Buyer</th><th>Date</th><th>Due</th><th class="r">Value</th><th class="r">Outstanding</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
        : `<div class="card soft" style="margin-top:12px"><b>No invoices yet.</b> <span class="small">That is fine for cash-sale businesses: add expected sales and payments under cash flows below, or use an assisted route. Invoice-based products will show as not available.</span></div>`}
        <details style="margin-top:12px"><summary class="small">CSV format</summary><p class="tiny mut">Columns: ${E.CSV_COLS.join(', ')}. Dates as YYYY-MM-DD; buyerType is corporate, psu, govt or msme; status is accepted, unconfirmed or disputed.</p></details>
      </section>
      <section class="card ${e.flags.length ? '' : 'soft'}" style="margin-top:18px">
        <h3>Data-quality checks</h3>
        ${e.flags.length ? `<ul class="small" style="padding-left:18px;margin:0">${flags}</ul>` : '<p class="small" style="margin:0">No issues found in the entered invoices.</p>'}
      </section>
      <section class="card" style="margin-top:18px">
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center"><h2 style="margin:0">Other cash flows</h2><button class="btn sm" data-act="addFlow">Add flow</button></div>
        <p class="small mut">Payments made in the last 90 days feed the net-cash indicator; future items feed the 12-week forecast. Owner estimates should be labelled as such.</p>
        <div class="scroll"><table class="stack"><thead><tr><th>Label</th><th>Direction</th><th>Amount (₹)</th><th>Date</th><th>Repeats</th><th></th></tr></thead><tbody>${flows || '<tr><td colspan="6" class="mut">No flows yet.</td></tr>'}</tbody></table></div>
      </section>
      <div class="btns"><a class="btn em" href="#cash">Next: cash view</a></div>`;
  };

  function invEditor(i) {
    if (!i) return '';
    const f = (k, l, t, extra = '') => `<label class="f">${l}<input data-inv="${esc(i.id)}" data-f="${k}" type="${t || 'text'}" ${t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(i[k])}" ${extra}></label>`;
    const s = (k, l, opts) => `<label class="f">${l}<select data-inv="${esc(i.id)}" data-f="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(i[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return `<div class="card soft" style="margin-top:14px"><h3>Edit ${esc(i.number || 'new invoice')}</h3><div class="form">
      ${f('number', 'Invoice number')}${f('buyer', 'Buyer')}
      ${s('buyerType', 'Buyer type', [['corporate', 'Corporate'], ['psu', 'PSU'], ['govt', 'Government'], ['msme', 'MSME']])}
      ${s('buyerOnTReDS', 'Buyer onboarded on TReDS?', [['true', 'Yes'], ['false', 'No / not sure']])}
      ${f('invoiceDate', 'Invoice date', 'date')}${f('dueDate', 'Due date', 'date')}
      ${f('gross', 'Gross value incl. GST (₹)', 'number')}${f('gst', 'GST amount (₹)', 'number')}
      ${f('paidAmount', 'Amount received (₹)', 'number')}${f('paidDate', 'Date received', 'date')}
      ${s('status', 'Buyer acceptance', [['accepted', 'Accepted by buyer'], ['unconfirmed', 'Not yet confirmed'], ['disputed', 'Disputed']])}
    </div><div class="btns"><button class="btn sm" data-act="closeInv">Done</button><button class="btn ghost sm" data-act="delInv" data-id="${esc(i.id)}">Delete invoice</button></div></div>`;
  }

  const IND = [
    ['dso', 'Days sales outstanding', 'Average receivables ÷ credit sales × 180 days', (v) => v + ' days'],
    ['onTime', 'On-time collection', 'Invoices paid by due date ÷ invoices due × 100', (v, x) => v + '% <span class="tiny mut">(' + x.byValue + '% by value)</span>'],
    ['overdueShare', 'Overdue share', 'Overdue receivables ÷ total outstanding × 100 (disputed shown separately)', (v) => v + '%'],
    ['concentration', 'Top-buyer concentration', 'Largest buyer’s receivables ÷ total outstanding × 100', (v, x) => v + '% <span class="tiny mut">' + esc(x.detail.buyer) + '</span>'],
    ['netCash', 'Net operating cash, 90 days', 'Collections + other receipts − operating payments, last 90 days', (v) => inr(v)],
    ['ccc', 'Cash conversion cycle', 'Inventory days + receivable days − payable days', (v) => v + ' days'],
  ];

  R.cash = () => {
    const e = ev(), f = e.forecast, i = e.indicators;
    const tiles = IND.map(([k, label, formula, fmt]) => {
      const x = i[k];
      return `<div class="card"><div class="small mut">${label}</div><div class="num" style="font-size:28px;font-weight:800;margin:4px 0">${x.value === null ? '<span class="mut" style="font-size:18px">Insufficient data</span>' : fmt(x.value, x)}</div><div class="tiny mut">${esc(x.value === null ? x.note : formula)}</div></div>`;
    }).join('');
    const sf = f.shortfall, sp = f.shortfallPessimistic;
    const alert = sf
      ? `<div class="card pink"><h3>Shortfall alert: ${lakh(sf.peak)} expected by week of ${fdate(sf.peakWeek)}</h3><p class="small" style="margin:0">Cash first goes negative in the week from ${fdate(sf.from)}. If buyers pay as late as their worst history, the gap could reach ${lakh(sp.peak)}. ${esc(f.advice)}</p></div>`
      : sp ? `<div class="card pink"><h3>Watch: shortfall only if buyers pay late</h3><p class="small" style="margin:0">${esc(f.advice)}</p></div>`
      : `<div class="card em"><h3>No shortfall in the next ${f.horizonWeeks} weeks</h3><p class="small" style="margin:0">${esc(f.advice)}</p></div>`;
    const rec = f.receipts.map((r) => `<tr><td>${esc(r.ref)}</td><td>${esc(r.buyer)}</td><td class="r num">${inr(r.amount)}</td><td class="num">${sdate(r.optimistic)}</td><td class="num"><b>${sdate(r.expected)}</b></td><td class="num">${sdate(r.pessimistic)}</td><td class="tiny mut">${esc(r.basis)}</td></tr>`).join('');
    const buyers = e.buyers.map((b) => `<tr><td><b>${esc(b.buyer)}</b><div class="tiny mut">${esc(b.buyerType || '')}${b.onTReDS ? ' · on TReDS' : ''}</div></td><td class="r num">${b.paidCount}</td><td class="r num">${b.avgDelay === null ? '—' : (b.avgDelay > 0 ? '+' : '') + b.avgDelay + ' d'}</td><td class="r num">${b.onTimeRate === null ? '—' : b.onTimeRate + '%'}</td><td class="r num">${inr(b.outstanding)}</td><td><span class="chip ${b.tone}">${esc(b.band)}</span></td></tr>`).join('');
    return `
      <h1>Cash view</h1>
      <p class="mut">Calculated from ${i.coverage.invoices} invoice${i.coverage.invoices === 1 ? '' : 's'} and ${S.st.flows.length} cash-flow item${S.st.flows.length === 1 ? '' : 's'} entered. Bank data: ${esc(i.coverage.bank)}. User expectations are kept separate from paid history.</p>
      ${e.cautions.length ? `<div class="card soft" style="margin-bottom:18px"><b>Read with care</b><ul class="small" style="margin:6px 0 0;padding-left:18px">${e.cautions.map((c) => `<li>${esc(c.text)}</li>`).join('')}</ul></div>` : ''}
      <div class="grid3">${tiles}</div>
      <h2 style="margin-top:34px">12-week cash forecast <span class="chip em">Extension</span></h2>
      ${alert}
      <div class="card" style="margin-top:14px">
        <div class="fig" id="fig" style="position:relative;min-height:320px"><svg id="chart" role="img" aria-label="Weekly cash balance forecast" style="position:absolute;inset:0;width:100%;height:100%"></svg></div>
        <p class="tiny mut" style="margin:8px 0 0">Line: expected balance (due date + each buyer’s average delay). Band: on-time to worst-history timing. Opening balance ${inr(f.opening)}. Disputed or undated invoices are not counted${f.notCounted.length ? ' (' + f.notCounted.map((n) => esc(n.ref)).join(', ') + ')' : ''}.</p>
      </div>
      ${rec ? `<details class="card" style="margin-top:14px"><summary><b>Expected receipt dates</b></summary><div class="scroll"><table class="stack" style="margin-top:10px"><thead><tr><th>Invoice</th><th>Buyer</th><th class="r">Amount</th><th>On time</th><th>Expected</th><th>Late case</th><th>Basis</th></tr></thead><tbody>${rec}</tbody></table></div></details>` : ''}
      <h2 style="margin-top:34px">Buyer payment behaviour <span class="chip em">Extension</span></h2>
      <p class="small mut">Descriptive summary of your own records. It is not a credit rating of the buyer and is never used to rank financing options.</p>
      ${buyers ? `<div class="card"><table class="stack"><thead><tr><th>Buyer</th><th class="r">Paid invoices</th><th class="r">Avg days late</th><th class="r">On time</th><th class="r">Outstanding</th><th>Pattern</th></tr></thead><tbody>${buyers}</tbody></table></div>` : '<div class="card soft small">No invoices yet, so there is no buyer history to summarise.</div>'}
      <div class="btns"><a class="btn em" href="#options">Next: compare options</a></div>`;
  };

  function drawChart() {
    const s = $('#chart'); if (!s) return;
    const f = ev().forecast; const W = s.clientWidth, H = s.clientHeight;
    if (!W || !H) return;
    const narrow = W < 520;
    const pad = { l: narrow ? 52 : 70, r: 14, t: 16, b: 34 };
    const vals = f.weeks.flatMap((w) => [w.balanceExpected, w.balanceOptimistic, w.balancePessimistic]).concat([0, f.opening]);
    let lo = Math.min(...vals), hi = Math.max(...vals); const span = hi - lo || 1; lo -= span * 0.08; hi += span * 0.08;
    const n = f.weeks.length;
    const x = (k) => pad.l + (k / n) * (W - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
    const pts = (key) => [[0, f.opening]].concat(f.weeks.map((w, k) => [k + 1, w[key]]));
    const line = (key) => pts(key).map(([k, v], j) => (j ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const band = pts('balanceOptimistic').map(([k, v]) => x(k).toFixed(1) + ',' + y(v).toFixed(1)).concat(pts('balancePessimistic').reverse().map(([k, v]) => x(k).toFixed(1) + ',' + y(v).toFixed(1))).join(' ');
    const ticks = [hi - (hi - lo) * 0.08, 0, lo + (hi - lo) * 0.08].filter((v, k, a) => k === 1 || Math.abs(v) > (hi - lo) * 0.12);
    const css = getComputedStyle(document.documentElement);
    const em = css.getPropertyValue('--em').trim() || '#00a86b';
    let out = `<rect x="${pad.l}" y="${y(0)}" width="${W - pad.l - pad.r}" height="${Math.max(0, H - pad.b - y(0))}" fill="var(--pink)" opacity=".55"/>`;
    out += ticks.map((v) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v === 0 ? 'stroke-width="1.5" stroke="var(--mut)"' : ''}/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mut)">${v === 0 ? '₹0' : (v / 1e5).toFixed(1) + ' L'}</text>`).join('');
    out += `<polygon points="${band}" fill="${em}" opacity=".16"/>`;
    out += `<path d="${line('balanceExpected')}" fill="none" stroke="var(--em)" stroke-width="3" stroke-linejoin="round"/>`;
    out += pts('balanceExpected').map(([k, v]) => `<circle cx="${x(k)}" cy="${y(v)}" r="${narrow ? 3 : 4}" fill="${v < 0 ? 'var(--bad)' : 'var(--em)'}"/>`).join('');
    const every = narrow ? 4 : 2;
    out += f.weeks.map((w, k) => ((k + 1) % every === 0 || k === 0) ? `<text x="${x(k + 1)}" y="${H - 10}" text-anchor="${k === n - 1 ? 'end' : 'middle'}" font-size="12" fill="var(--mut)">${sdate(w.end)}</text>` : '').join('');
    s.innerHTML = out;
  }
  const ro = new ResizeObserver(() => { if (view() === 'cash') drawChart(); });

  function offerCard(r, rank) {
    const o = r.offer, c = r.cost;
    const subs = r.subscores ? Object.entries(E.WEIGHTS).map(([k, w]) => {
      const nm = { amountTenor: 'Amount & tenure', repayment: 'Repayment fit', cost: 'Total cost', eligibility: 'Documents', time: 'Timing' }[k];
      return `<div style="display:grid;grid-template-columns:8.5em minmax(0,1fr) 3em;gap:8px;align-items:center" title="${esc(r.reasons[k])}"><span class="tiny">${nm} <span class="mut">${Math.round(w * 100)}%</span></span><div class="meter"><i style="width:${Math.round(r.subscores[k] * 100)}%"></i></div><span class="tiny num" style="text-align:right">${Math.round(r.subscores[k] * 100)}</span></div>`;
    }).join('') : '';
    const costRow = c && r.state !== 'not_matched' ? `
      <table style="margin-top:10px"><tbody>
        <tr><td>Amount financed</td><td class="r num">${inr(c.financed)}</td></tr>
        <tr><td>Interest / discount</td><td class="r num">${inr(c.interest)}${c.high ? ' – ' + inr(c.high.interest) : ''}</td></tr>
        <tr><td>Processing fee <span class="tiny mut">(+ ${inr(c.feeTax)} GST)</span></td><td class="r num">${inr(c.fee)}</td></tr>
        <tr><td><b>Total cost</b> <span class="tiny mut">excl. taxes</span></td><td class="r num"><b>${inr(c.totalCost)}${c.high ? ' – ' + inr(c.high.totalCost) : ''}</b></td></tr>
        <tr><td>Cash you receive</td><td class="r num">${inr(c.cashReceived)}</td></tr>
        <tr><td>Simple annualised cost <span class="tiny mut">(not the lender’s APR)</span></td><td class="r num">${c.annualisedCost.toFixed(1)}%${c.high ? ' – ' + c.high.annualisedCost.toFixed(1) + '%' : ''}</td></tr>
        <tr><td>Tenor · repayment</td><td class="r num">${c.tenorDays} d · ${c.repayment === 'monthly' ? 'monthly EMI' : c.repayment === 'self_liquidating' ? 'paid by buyer' : 'single payment'}</td></tr>
      </tbody></table>` : '';
    const sched = c && r.state !== 'not_matched' && c.schedule.length ? `<details style="margin-top:8px"><summary class="small">Repayment schedule</summary><table class="small" style="margin-top:6px"><tbody>${c.schedule.map((s) => `<tr><td>${s.ref ? esc(s.ref) + ' · ' + esc(s.buyer) : 'Payment ' + s.n}</td><td class="num">${s.date ? fdate(s.date) : 'Day ' + s.dayOffset}</td><td class="r num">${inr(s.payment)}</td></tr>`).join('')}</tbody></table></details>` : '';
    const checks = r.checks.map((k) => `<li>${k.pass === true ? '✓' : k.pass === false ? '✕' : '?'} <b>${esc(k.label)}:</b> ${esc(k.detail)}</li>`).join('');
    const canRefer = r.state === 'matched';
    return `<article class="card" style="border-color:${r.state === 'matched' ? 'var(--em)' : 'var(--line)'};border-width:2px">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap">
        <div><div class="tiny mut">${rank ? '#' + rank + ' by disclosed fit · ' : ''}${esc(TYPE_LABEL[o.type])} · fictional</div><h3 style="margin:2px 0">${esc(o.product)}</h3><div class="small">${esc(o.provider)}</div></div>
        ${r.fit !== undefined ? `<div style="text-align:right"><div class="num" style="font-size:32px;font-weight:800;line-height:1">${Math.round(r.fit)}</div><div class="tiny mut">fit / 100</div></div>` : `<span class="chip ${r.state === 'expired' ? 'muted' : 'pink'}">${STATE_LABEL[r.state]}</span>`}
      </div>
      ${subs ? `<div style="display:grid;gap:5px;margin-top:12px">${subs}</div>` : ''}
      ${costRow}${sched}
      ${o.routeNote ? `<p class="tiny" style="margin-top:10px">${esc(o.routeNote)}</p>` : ''}
      <details style="margin-top:8px" ${r.state !== 'matched' ? 'open' : ''}><summary class="small">Why this result</summary><ul class="small" style="padding-left:18px;margin:6px 0">${checks}${r.missingDocs && r.missingDocs.length ? `<li>? <b>Documents still to collect:</b> ${esc(r.missingDocs.map((d) => D.DOCS[d]).join(', '))}</li>` : ''}</ul>
        ${r.state === 'needs_info' ? '<p class="tiny">This is not a judgement on your business. Add the missing information, or ask for the assisted route (an accountant or our support team helps collect documents).</p>' : ''}</details>
      <p class="tiny mut" style="margin:8px 0 0">Terms dated ${fdate(o.termsDate)}, valid to ${fdate(o.validUntil)} · Penal charges: ${esc(o.penal)} · KFS: issued by the provider before signing · <b>How we are paid:</b> ${esc(o.paysPlatform)}</p>
      ${r.state === 'matched' || r.state === 'needs_info' ? `<div class="btns">${canRefer ? `<button class="btn em sm" data-act="consent" data-id="${o.id}">Continue to consent</button>` : '<a class="btn sm" href="#business">Add missing information</a>'}<label class="ck" style="min-height:36px;padding:6px 10px"><input type="checkbox" data-cmp="${o.id}" ${S.compare.indexOf(o.id) >= 0 ? 'checked' : ''}><span class="small">Compare</span></label></div>` : ''}
    </article>`;
  }

  R.options = () => {
    const e = ev();
    const live = E.sortResults(e.results.filter((r) => r.state === 'matched'), S.sort);
    const sponsored = e.results.filter((r) => r.offer.sponsored && (r.state === 'matched' || r.state === 'needs_info'));
    const info = e.results.filter((r) => r.state === 'needs_info');
    const nm = e.results.filter((r) => r.state === 'not_matched');
    const ex = e.results.filter((r) => r.state === 'expired');
    const cmp = e.results.filter((r) => S.compare.indexOf(r.offer.id) >= 0 && r.cost);
    const cmpTable = cmp.length >= 2 ? `<section class="card soft" style="margin-bottom:18px"><h3>Side-by-side</h3><div class="scroll"><table><thead><tr><th></th>${cmp.map((r) => `<th>${esc(r.offer.provider)}</th>`).join('')}</tr></thead><tbody>
      ${[['Product', (r) => esc(TYPE_LABEL[r.offer.type])], ['Financed', (r) => inr(r.cost.financed)], ['Total cost', (r) => inr(r.cost.totalCost)], ['Cash received', (r) => inr(r.cost.cashReceived)], ['Annualised cost', (r) => r.cost.annualisedCost.toFixed(1) + '%'], ['Tenor', (r) => r.cost.tenorDays + ' d'], ['Turnaround', (r) => r.offer.turnaroundDays + ' d'], ['Fit', (r) => (r.fit !== undefined ? Math.round(r.fit) : '—')], ['Collateral', (r) => (r.offer.collateral ? 'Required' : 'No')]].map(([l, fn]) => `<tr><th>${l}</th>${cmp.map((r) => `<td class="num">${fn(r)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></section>` : '';
    return `
      <h1>Financing options</h1>
      <p>${live.length} of ${e.results.length} catalogue entries match ${esc(S.st.profile.name || 'this business')}'s need of ${lakh(+S.st.need.amount)}. ${info.length} need more information, ${nm.length} do not match, ${ex.length} ${ex.length === 1 ? 'has' : 'have'} out-of-date terms.</p>
      <div class="card soft small" style="margin-bottom:18px">
        <b>How ranking works.</b> Hard filters first remove options whose published conditions you do not meet. Remaining options are ordered by a disclosed fit score: amount & tenure 25%, repayment alignment 25%, total cost 20%, documents 20%, timing 10%. Weights are a design hypothesis, not calibrated on lender outcomes. Payment to CashFlow Bridge is never an input. Rules ${esc(e.ruleVersion)} · ${esc(e.catalogueVersion)} dated ${fdate(e.catalogueDate)}.
        <div class="btns" role="group" aria-label="Sort by">${[['fit', 'Fit score'], ['cost', 'Lowest cost'], ['time', 'Fastest']].map(([k, l]) => `<button class="btn sm ${S.sort === k ? '' : 'ghost'}" data-act="sort" data-k="${k}" aria-pressed="${S.sort === k}">${l}</button>`).join('')}</div>
      </div>
      ${cmpTable}
      ${!S.st.need.amount ? '<div class="card pink">Enter the amount and purpose on the Need step to see options.</div>' : ''}
      <div class="stack-gap">${live.map((r, k) => offerCard(r, S.sort === 'fit' ? k + 1 : 0)).join('') || '<div class="card soft">No option matches all published conditions yet. See below for what is missing.</div>'}</div>
      ${sponsored.length ? `<h2 style="margin-top:32px">Sponsored <span class="chip pink">Paid placement</span></h2><p class="small mut">Shown separately because the provider pays for visibility. Sponsored status does not change any fit score or position above.</p><div class="stack-gap">${sponsored.map((r) => `<div class="card soft small"><b>${esc(r.offer.product)}</b> — ${esc(r.offer.provider)} · ${STATE_LABEL[r.state]} · fit ${r.fit !== undefined ? Math.round(r.fit) : '—'}</div>`).join('')}</div>` : ''}
      ${info.length ? `<h2 style="margin-top:32px">Needs more information</h2><div class="stack-gap">${info.map((r) => offerCard(r)).join('')}</div>` : ''}
      ${nm.length ? `<h2 style="margin-top:32px">Not matched</h2><p class="small mut">Shown so you can see the whole catalogue, as required for multi-lender displays.</p><div class="stack-gap">${nm.map((r) => offerCard(r)).join('')}</div>` : ''}
      ${ex.length ? `<h2 style="margin-top:32px">Out-of-date terms</h2><div class="stack-gap">${ex.map((r) => offerCard(r)).join('')}</div>` : ''}`;
  };

  R.consent = () => {
    const e = ev();
    const r = S.consentFor && e.results.find((x) => x.offer.id === S.consentFor);
    if (!r) return `<h1>Consent and referral</h1><div class="card soft"><p>Choose an option on the <a href="#options">Options</a> step first.</p></div>`;
    const o = r.offer;
    const all = o.requiredFields.concat(o.optionalFields || []);
    const items = all.map((k) => {
      const req = o.requiredFields.indexOf(k) >= 0;
      return `<label class="ck ${req ? 'req' : ''}"><input type="checkbox" data-cf="${k}" ${S.consentFields.indexOf(k) >= 0 ? 'checked' : ''}><span><b class="small">${esc(E.FIELD_CATALOG[k].label)}</b> ${req ? '<span class="chip em">Needed</span>' : '<span class="chip muted">Optional</span>'}<br><span class="tiny mut">${esc(E.FIELD_CATALOG[k].why)}</span></span></label>`;
    }).join('');
    const never = Object.keys(E.FIELD_CATALOG).filter((k) => all.indexOf(k) < 0).map((k) => E.FIELD_CATALOG[k].label);
    return `
      <h1>Consent and referral</h1>
      <div class="grid2">
        <div class="stack-gap">
          <div class="card"><div class="tiny mut">${esc(TYPE_LABEL[o.type])} · fictional</div><h2 style="margin:2px 0">${esc(o.product)}</h2><p class="small" style="margin:0">${esc(o.provider)} · fit ${Math.round(r.fit)} · total cost ${inr(r.cost.totalCost)}</p></div>
          <div class="card"><h3>What will be shared</h3><p class="small mut">Untick anything optional. If you untick something the provider needs, we will tell you before anything is sent.</p><div class="checks">${items}</div>
            ${never.length ? `<p class="tiny mut" style="margin-top:12px">Never shared with this provider: ${esc(never.join('; '))}.</p>` : ''}</div>
        </div>
        <aside class="stack-gap">
          <div class="card soft small">
            <p><b>Recipient:</b> ${esc(o.provider)}</p>
            <p><b>Purpose:</b> so the provider can assess this request. The provider verifies your business and invoices and makes every credit decision.</p>
            <p><b>Retention:</b> 90 days, then deleted unless you apply with the provider.</p>
            <p><b>Withdraw:</b> any time from the Referrals step.</p>
            <p style="margin:0"><b>How we are paid:</b> ${esc(o.paysPlatform)}.</p>
          </div>
          <label class="ck" style="border-color:var(--em)"><input type="checkbox" id="ack" ${S.ack ? 'checked' : ''}><span class="small">I understand this is a referral, not an application or an approval. Only ${esc(o.provider)} can decide, and its final terms may differ.</span></label>
          <button class="btn em" data-act="refer" ${S.ack ? '' : 'disabled'}>Give consent and send referral</button>
          <a class="btn ghost" href="#options">Back to options</a>
        </aside>
      </div>`;
  };

  R.referrals = () => {
    const list = S.referrals.slice().reverse().map((x) => `
      <article class="card" style="border-color:${x.status === 'consent_withdrawn' ? 'var(--line)' : 'var(--em)'};border-width:2px">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><div class="tiny mut">${esc(x.ref)} · consent ${esc(x.consent.id)}</div><h3 style="margin:2px 0">${esc(x.product)}</h3><div class="small">${esc(x.provider)}</div></div><span class="chip ${x.status === 'consent_withdrawn' ? 'muted' : 'em'}">${esc(E.STATUS[x.status])}</span></div>
        <ol class="small" style="padding-left:18px;margin:10px 0">${x.history.map((h) => `<li>${esc(h.label)} <span class="mut">· ${esc(h.at.replace('T', ' ').slice(0, 16))} UTC</span></li>`).join('')}</ol>
        <details><summary class="small">Shared fields (${x.shared.length})</summary><table class="small" style="margin-top:6px"><tbody>${x.shared.map((s) => `<tr><td>${esc(s.label)}</td><td>${esc(s.value)}</td></tr>`).join('')}</tbody></table><p class="tiny mut">Not shared: ${esc(x.notShared.join('; '))}</p></details>
        <p class="tiny mut" style="margin:8px 0 0">Rules ${esc(x.consent.ruleVersion)} · ${esc(x.consent.catalogueVersion)} · terms dated ${fdate(x.consent.termsDate)} · ${esc(x.platformCompensation)}</p>
        ${x.status !== 'consent_withdrawn' ? `<div class="btns"><button class="btn ghost sm" data-act="withdraw" data-ref="${esc(x.ref)}">Withdraw consent</button></div>` : ''}
      </article>`).join('');
    const audit = S.audit.slice(-40).reverse().map((a) => `<tr><td class="num">${esc(a.at.replace('T', ' ').slice(0, 19))}</td><td>${esc(a.event)}</td><td>${esc(a.detail)}</td></tr>`).join('');
    return `
      <h1>Referrals and audit trail</h1>
      <p class="mut">Status updates would come only from a provider’s supported status feed. In this prototype they stop at “awaiting provider acknowledgement”.${BACKEND ? ' <b>Backend mode:</b> records are also saved by the API.' : ''}</p>
      <div class="stack-gap">${list || '<div class="card soft">No referrals yet. Pick a matched option and give consent to create one.</div>'}</div>
      <h2 style="margin-top:32px">Audit log</h2>
      <div class="btns" style="margin-top:0"><button class="btn ghost sm" data-act="copyAudit">Copy log as JSON</button><button class="btn ghost sm" data-act="reset">Reset demo</button></div>
      <div class="card" style="margin-top:12px"><div class="scroll"><table class="stack"><thead><tr><th>Time (UTC)</th><th>Event</th><th>Detail</th></tr></thead><tbody>${audit}</tbody></table></div></div>`;
  };

  R.method = () => `
    <h1>Method, scope and limits</h1>
    <div class="grid2"><div class="stack-gap">
      <div class="card"><h3>What the prototype demonstrates</h3><ul class="small" style="padding-left:18px">
        <li>Structured business and need intake that starts from the cash event.</li>
        <li>Invoice entry, CSV import and data-quality flags (duplicates, missing or inconsistent dates, off-slab GST, overpayment, disputes).</li>
        <li>Six working-capital indicators with formulas shown, and “insufficient data” instead of guesses.</li>
        <li>Two-stage matching: published hard filters, then a disclosed, versioned fit score.</li>
        <li>Like-for-like cost: interest or discount, fees, GST on fees, cash received, simple annualised cost, schedule.</li>
        <li>Purpose-specific consent, minimum sharing, a simulated referral, withdrawal and an audit log.</li>
        <li><b>Extension 1:</b> 12-week cash-gap forecast with on-time / expected / late bands and a shortfall alert.</li>
        <li><b>Extension 2:</b> buyer payment behaviour summary drawn only from the user’s own records.</li></ul></div>
      <div class="card"><h3>Formulas</h3><ul class="small" style="padding-left:18px">${IND.map((x) => `<li><b>${x[1]}:</b> ${esc(x[2])}</li>`).join('')}
        <li><b>Loan interest (single payment):</b> principal × annual rate × days ÷ 365</li><li><b>EMI:</b> P·i ÷ (1 − (1+i)<sup>−n</sup>), i = annual rate ÷ 12</li>
        <li><b>Invoice discount:</b> amount financed × rate × days to due ÷ 365, per invoice</li><li><b>Simple annualised cost:</b> (interest + fees) ÷ amount financed × 365 ÷ tenor. Not the lender’s APR under its KFS.</li></ul></div>
    </div><aside class="stack-gap">
      <div class="card pink small"><b>Limits.</b> Synthetic data only. No live Account Aggregator, GST, TReDS, ULI or OCEN connection. No user testing has been run yet; acceptance targets in the report are targets, not results. Weights are uncalibrated. Regulatory role (LSP, DLA or software provider) must be confirmed with counsel before any live use.</div>
      <div class="card soft small"><b>Versions</b><br>Engine ${esc(E.RULE_VERSION)} (${esc(E.RULE_DATE)})<br>${esc(D.catalogue.version)} dated ${fdate(D.catalogue.date)}<br>Demo date fixed at ${fdate(S.st.asOf)} so results are reproducible.</div>
      <div class="card soft small"><b>Group B03</b> · Fintech & the Platform Economy · SBM NMIMS · 2026–27</div>
    </aside></div>`;

  /* ---------------- events ---------------- */
  const main = $('#main');
  main.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.bind) {
      const kind = t.dataset.kind;
      let v = t.value;
      if (kind === 'number') v = v === '' ? '' : +v;
      if (kind === 'bool') v = v === '' ? '' : v === 'true';
      set(t.dataset.bind, v); log('field_changed', t.dataset.bind); render(); return;
    }
    if (t.dataset.doc) {
      const d = S.st.profile.docs = S.st.profile.docs || [];
      const k = t.dataset.doc; const i = d.indexOf(k);
      if (t.checked && i < 0) d.push(k); if (!t.checked && i >= 0) d.splice(i, 1);
      log('documents_updated', k + (t.checked ? ' added' : ' removed')); render(); return;
    }
    if (t.dataset.inv) {
      const inv = S.st.invoices.find((x) => x.id === t.dataset.inv); const f = t.dataset.f;
      let v = t.value;
      if (['gross', 'gst', 'paidAmount'].indexOf(f) >= 0) v = v === '' ? '' : +v;
      if (f === 'buyerOnTReDS') v = v === 'true';
      inv[f] = v; log('invoice_edited', (inv.number || inv.id) + ' · ' + f); render(); return;
    }
    if (t.dataset.flow) {
      const fl = S.st.flows.find((x) => x.id === t.dataset.flow); const f = t.dataset.f;
      fl[f] = f === 'amount' ? (t.value === '' ? '' : +t.value) : t.value; log('flow_edited', fl.label + ' · ' + f); render(); return;
    }
    if (t.dataset.cmp) {
      const k = t.dataset.cmp, i = S.compare.indexOf(k);
      if (t.checked && i < 0) S.compare.push(k); if (!t.checked && i >= 0) S.compare.splice(i, 1);
      if (S.compare.length > 3) { S.compare.shift(); toast('Comparing up to three options.'); }
      render(); return;
    }
    if (t.dataset.cf) {
      const k = t.dataset.cf, i = S.consentFields.indexOf(k);
      if (t.checked && i < 0) S.consentFields.push(k); if (!t.checked && i >= 0) S.consentFields.splice(i, 1);
      return;
    }
    if (t.id === 'ack') { S.ack = t.checked; render(); return; }
    if (t.id === 'csvFile' && t.files[0]) {
      const rd = new FileReader();
      rd.onload = () => {
        const res = E.parseCSV(String(rd.result));
        if (res.errors.length) { toast(res.errors.join('; ')); return; }
        const stamp = Date.now();
        res.invoices.forEach((x, k) => (x.id = 'imp-' + stamp + '-' + k));
        S.st.invoices = S.st.invoices.concat(res.invoices);
        log('csv_imported', res.invoices.length + ' invoices'); toast('Imported ' + res.invoices.length + ' invoices. Check the data-quality flags.'); render();
      };
      rd.readAsText(t.files[0]);
    }
  });

  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'load') { if (b.dataset.key !== S.key) loadScenario(b.dataset.key); location.hash = 'business'; render(); }
    if (a === 'addInv') { const id = 'n' + Date.now(); S.st.invoices.push({ id, number: '', buyer: '', buyerType: 'corporate', buyerOnTReDS: false, invoiceDate: S.st.asOf, dueDate: '', gross: '', gst: '', paidAmount: '', paidDate: '', status: 'accepted' }); S.editInv = id; log('invoice_added', id); render(); }
    if (a === 'editInv') { S.editInv = b.dataset.id; render(); }
    if (a === 'closeInv') { S.editInv = null; render(); }
    if (a === 'delInv') { const i = S.st.invoices.findIndex((x) => x.id === b.dataset.id); const n = S.st.invoices[i]; S.st.invoices.splice(i, 1); S.editInv = null; log('invoice_deleted', n.number || n.id); render(); }
    if (a === 'addFlow') { S.st.flows.push({ id: 'fl' + Date.now(), label: 'New item', direction: 'out', amount: '', date: S.st.asOf, recurring: 'once' }); log('flow_added', ''); render(); }
    if (a === 'delFlow') { S.st.flows = S.st.flows.filter((x) => x.id !== b.dataset.id); log('flow_deleted', b.dataset.id); render(); }
    if (a === 'copyCsv') copy(E.toCSV(S.st.invoices), 'Invoices copied as CSV.');
    if (a === 'sort') { S.sort = b.dataset.k; log('sorted', S.sort); render(); }
    if (a === 'consent') {
      const o = D.catalogue.offers.find((x) => x.id === b.dataset.id);
      S.consentFor = o.id; S.consentFields = o.requiredFields.slice(); S.ack = false;
      log('consent_screen_opened', o.provider); location.hash = 'consent'; render();
    }
    if (a === 'refer') {
      try {
        const ref = E.createReferral(S.st, ev(), S.consentFor, S.consentFields, new Date().toISOString(), S.seq++);
        S.referrals.push(ref); log('consent_given', ref.consent.id + ' → ' + ref.provider + ' · fields: ' + ref.shared.map((s) => s.field).join(', '));
        log('referral_created', ref.ref + ' (simulated)');
        if (BACKEND) fetch('api/referrals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ref) }).then((r) => r.ok && toast('Saved to backend: ' + ref.ref)).catch(() => toast('Backend not reachable — kept in this browser.'));
        S.consentFor = null; S.ack = false; location.hash = 'referrals'; render(); toast('Referral ' + ref.ref + ' created. The provider decides from here.');
      } catch (err) { toast(err.message); }
    }
    if (a === 'withdraw') {
      const i = S.referrals.findIndex((x) => x.ref === b.dataset.ref);
      S.referrals[i] = E.withdrawConsent(S.referrals[i]); log('consent_withdrawn', b.dataset.ref);
      if (BACKEND) fetch('api/referrals/' + encodeURIComponent(b.dataset.ref) + '/withdraw', { method: 'POST' }).catch(() => {});
      render(); toast('Consent withdrawn. The provider is asked to delete shared data.');
    }
    if (a === 'copyAudit') copy(JSON.stringify({ audit: S.audit, referrals: S.referrals }, null, 2), 'Audit log copied.');
    if (a === 'reset') { S.referrals = []; S.audit = []; S.seq = 1; loadScenario('firm-a'); location.hash = 'start'; render(); toast('Demo reset.'); }
  });

  function copy(text, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast(ok), () => toast('Copy was blocked by the browser.'));
    else toast('Copy is not available here.');
  }

  $('#firmSel').addEventListener('change', (e) => { loadScenario(e.target.value); render(); toast('Loaded ' + (S.st.profile.name || 'a blank business')); });
  window.addEventListener('hashchange', () => { render(); main.focus({ preventScroll: true }); window.scrollTo(0, 0); });

  if (!restore()) loadScenario('firm-a');
  render();
  ro.observe(main);
}
