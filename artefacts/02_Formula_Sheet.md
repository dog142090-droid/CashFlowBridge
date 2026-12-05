# 02 · Formula Sheet

As-of date for the demo is fixed at **4 Dec 2026** so every result is reproducible. Rule version `rules-1.0.0`.

## Working-capital indicators (report §2.2)

| Indicator | Formula in code | Shown as "insufficient data" when |
|---|---|---|
| Days sales outstanding | ((receivables at start of 180-day period + receivables at as-of date) ÷ 2) ÷ invoices raised in the period × 180 | No invoices raised in last 180 days |
| On-time collection | invoices paid in full on or before due date ÷ invoices due by as-of date × 100 (also by value) | No invoice due yet |
| Overdue share | outstanding past due (excluding disputed) ÷ total outstanding × 100 | Nothing outstanding |
| Top-buyer concentration | largest buyer's outstanding ÷ total outstanding × 100 | Nothing outstanding |
| Net operating cash (90 days) | invoice collections + other receipts − operating payments, last 90 days | No paid outflows recorded |
| Cash conversion cycle | inventory days + DSO − payable days | DSO or profile days missing |

Outstanding on day *d* = gross − amount paid on or before *d* (zero if invoice not yet issued).

## Costs

| Item | Formula |
|---|---|
| Single-payment interest | P × r × days ÷ 365 |
| EMI (monthly) | P·i ÷ (1 − (1+i)^−n), i = r ÷ 12, n = ⌈days ÷ 30⌉ |
| Invoice discount | Σ (amount financed on invoice × r × days to due ÷ 365) |
| Processing fee | P × fee % (loans) or invoice value × fee % (invoice products) |
| GST on fee | fee × 18% — shown separately |
| Total cost (excl. taxes) | interest or discount + fee |
| Cash received | amount financed − fee − GST on fee (− discount for invoice products) |
| Simple annualised cost | total cost ÷ amount financed × 365 ÷ tenor. **Not the lender's APR**; the lender's KFS governs. |

**Check against report worked example:** ₹8,00,000 × 18% × 90/365 = ₹35,507; fee 1% = ₹8,000; total ₹43,507 excl. taxes. Verified by test TC-01.

## Forecast (Extension 1)

* Horizon 12 weeks; week 1 starts the day after the as-of date.
* For each open, undisputed invoice with a due date:
  * on-time case = due date
  * expected = due date + buyer's average days late (portfolio average if buyer has no history; never earlier than due)
  * late case = due date + max(buyer's worst delay, average + 15 days)
* Weekly balance = opening cash + cumulative (receipts + other inflows − outflows).
* Pattern: **no_gap** (late case never negative) · **watch** (only late case negative) · **timing_gap** (negative, recovers in horizon) · **slow_recovery** (still negative but improving over last 4 weeks) · **structural** (negative and not improving).
* Sizing note compares the requested amount with the expected and late-case peak gaps.

## Buyer payment behaviour (Extension 2)

Per buyer, from fully paid invoices: average days late, worst delay, on-time %. Bands: fewer than 2 paid → *Too little history*; on-time ≥ 80% and average ≤ 7 days → *Pays on time*; average ≤ 30 → *Usually late, within 30 days*; else *Often more than 30 days late*. Descriptive only; never an input to ranking.
