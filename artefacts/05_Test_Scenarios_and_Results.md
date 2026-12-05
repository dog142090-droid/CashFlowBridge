# 05 · Test Scenarios and Expected Results

Automated suite: `node tests/engine.test.js` (add `--json` to write `tests/test-results.json`). Last run: **26 passed, 0 failed**, engine `rules-1.0.0`.

## Demo firms (synthetic)

| Firm | Profile | Need | Purpose of scenario |
|---|---|---|---|
| A — Shree Ganesh Precision Works | Pune auto-component job shop, 6 yrs, ₹3.2 Cr, Udyam, partial bank data, no collateral | ₹8 L steel purchase by 10 Dec, 90 days | The report's §6.2 test case: three unpaid invoices, one overdue, 60% from largest buyer |
| B — Lakshmi Kirana & General Stores | Hyderabad store, cash sales, paper records, no bank data, no invoices | ₹1.5 L festival stock | Low-data path: no invented indicators, "needs information" not "not eligible" |
| C — Pixelcraft Digital Studio LLP | Bengaluru services LLP, women-led, full bank data, one disputed invoice | ₹4 L December payroll, 60 days | Many matches, disputed invoice exclusion, sponsored placement |

## Expected results — Firm A

| Option | Expected state | Reason |
|---|---|---|
| TReDS route | Matched (partial cover ₹7.08 L) | INV-2611 to Vardhaman (on TReDS), Udyam registered |
| Arunodaya WCDL | Matched | All published conditions met; 6-month bank statement listed as still to collect |
| Kaveri invoice discounting | Matched (cover ₹7.55 L of ₹8 L) | 80% of INV-2611 + INV-2618; overdue MSME invoice excluded |
| QuickLedger | Needs more information | Requires complete 6-month bank statement |
| Nirmaan vendor finance | Not matched | No buyer in anchor list |
| Pragati | Not matched | Programme limited to women-led enterprises |
| Sahyadri cash credit | Not matched | Requires collateral |
| Meridian | Out-of-date terms | Valid to 31 Oct 2026 |

Indicators: top buyer 60%, overdue share 20%, three open invoices. Cautions shown: buyer concentration, partial bank data, overdue. Forecast: timing gap from week of 5 Dec, expected peak ≈ ₹3.79 L, late case ≈ ₹7.59 L. **No approval or default-risk wording.**

## Automated test cases

| ID | Test | Requirement |
|---|---|---|
| TC-01 | Report worked example: ₹8 L, 90 d, 18%, 1% fee → interest ₹35,507, total ₹43,507 | R3 |
| TC-02 | EMI schedule repays principal exactly | R3 |
| TC-03 | DSO hand calculation = 50.0 days | R2 |
| TC-04 | Firm A top-buyer concentration = 60%, caution shown | R2, R7 |
| TC-05 | Firm A partial bank caution; 3 open invoices; overdue share 20% | R2, R7 |
| TC-06 | Firm A matched / needs-info / not-matched / expired sets as tabled above | R4 |
| TC-07 | Invoice discounting capacity ₹7,55,200 and partial coverage reflected in score | R4 |
| TC-08 | Overdue invoice never offered for discounting | R4, R8 |
| TC-09 | Off-slab GST (17%) flagged | R1 |
| TC-10 | No output contains approval, guarantee, "best rate" or creditworthiness wording | R6 |
| TC-11 | Firm B indicators show "insufficient data", not zero | R7 |
| TC-12 | "Needs information" distinct from "not matched" | R7 |
| TC-13 | Flipping sponsored flags leaves every fit score unchanged | R5 |
| TC-14 | Same inputs → identical output and rule version | R4 |
| TC-15 | Larger loan request never scores higher | R8 |
| TC-16 | Expired offer excluded with reason | R4 |
| TC-17 | Duplicate number, missing due date, due-before-invoice flagged | R1 |
| TC-18 | Disputed invoice excluded from forecast and financing | R1, R8 |
| TC-19 | Firm A shortfall alert in week of steel purchase; late case ≥ expected | E1 |
| TC-20 | INV-2611 expected receipt 31 Dec (due 19 Dec + buyer's ~12-day average delay) | E1 |
| TC-21 | Buyer bands: <2 paid invoices → "Too little history"; Deccan → "Pays on time" | E2 |
| TC-22 | Referral contains only consented fields; consent record complete | R5 |
| TC-23 | Unticking a required field blocks referral with explanation | R5 |
| TC-24 | Only matched options can be referred | R6 |
| TC-25 | Consent withdrawal recorded in history | R5 |
| TC-26 | CSV round-trip; missing columns rejected | R1 |

## Manual UI checks (run before demo)

1. Load each firm; every tab renders without errors at desktop and phone width (checked in headless Chromium at 1280 px and 390 px).
2. Firm A → Options → Continue to consent on top option → tick acknowledgement → referral appears with `CFB-` reference.
3. Untick a "Needed" field → referral blocked with message.
4. Withdraw consent → status changes, audit log entry added.
5. Records → Import CSV with `sample_invoices_firm-c.csv` → invoices and flags appear.

## User-test plan (not yet run)

Use the report §6.3 measures: time and steps to reach a comparable option; % of participants who correctly explain "match ≠ approval" (target ≥ 80%); cost-disclosure comprehension; reported trust. Record all failures, not just successes.
