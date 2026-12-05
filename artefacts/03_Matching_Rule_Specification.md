# 03 · Matching Rule Specification — `rules-1.0.0` (4 Dec 2026)

Implements report §2.2 (two-stage method) and §4.1–4.2 (RBI Digital Lending Directions 2025: consistent, documented matching; unmatched lenders shown; unbiased display).

## Stage 0 — catalogue currency

An offer whose `validUntil` is before the as-of date is **excluded** with the reason "terms expired". It is still displayed in an "Out-of-date terms" section.

## Stage 1 — hard filters (each produces ✓ pass, ✕ fail, or ? missing)

| Check | Applies when | Fail / missing rule |
|---|---|---|
| Purpose | always | Purpose not in product list → ✕ |
| Business age | `minVintage` set | vintage < minimum → ✕; blank → ? |
| Turnover | `minTurnoverL` set | below → ✕; blank → ? |
| Location | `states` ≠ ALL | state not served → ✕ |
| Collateral | product secured | user said no → ✕; blank → ? |
| Udyam | `requiresUdyam` | not registered → ✕ |
| Women-led | `requiresWomenLed` | not women-led → ✕; not stated → ? |
| Bank statements | `bankData` ≠ any | coverage below requirement → **?** (can be supplied; never ✕) |
| Amount, tenor | loans | outside published range → ✕ |
| Eligible invoices | invoice products | none eligible → ✕. Eligible = open, due in future, buyer-accepted, not disputed, buyer type covered, in anchor list (vendor finance), buyer on TReDS (TReDS route), days to due within window |
| Minimum ticket | invoice products | eligible financing value below minimum → ✕ |

**Result state:** any ✕ → *Not matched*; else any ? → *Needs more information*; else *Matches your need*. "Needs more information" is worded as missing data, never as a judgement on the business.

## Stage 2 — disclosed fit score (0–100), for matched and needs-information options

| Dimension | Weight | Score |
|---|---|---|
| Amount & tenure | 25% | Loans: 1 (already within range). Invoice products: financed ÷ requested, capped at 1 |
| Repayment alignment | 25% | Invoice products: 1 (self-liquidating). Single-payment loan: 1 if repayment date ≥ expected inflow, else 1 − gap/60 (floor 0). EMI loan: 0.6 if first EMI falls before expected inflow, else 1. Unknown inflow: 0.5 |
| Total cost | 20% | (highest − this) ÷ (highest − lowest) simple annualised cost among compared options; TReDS uses range mid-point |
| Documents | 20% | documents available ÷ documents listed by product |
| Timing | 10% | 1 if published turnaround ≤ days until needed, else 1 − excess/14 (floor 0) |

Fit = 100 × Σ weight × score. Ties broken by offer ID (deterministic).

**Weights are a design hypothesis** — not calibrated on lender outcomes or user research (report §2.2 footnote).

## Neutrality controls

* `sponsored` and `paysPlatform` are **never inputs** to filters or fit (test TC-13 flips every sponsored flag and confirms identical scores).
* Sponsored options are shown in a separately labelled "Sponsored — paid placement" box.
* How the platform is paid is printed on every option card and on the consent screen.
* Users can re-sort by fit, lowest cost, or fastest turnaround (publicly disclosed metrics).
* Ranking never rewards a higher amount (test TC-15).
* Banned phrases in all outputs: approved, pre-approved, guaranteed, best rate, creditworthy/uncreditworthy, default risk (test TC-10).

## Versioning

Any change to a check, a weight or a band → bump `RULE_VERSION`, update this file and `10_Change_Log.md`, re-run tests. Every referral stores the rule and catalogue version in its consent record.
