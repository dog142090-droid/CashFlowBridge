# 04 · Fictional Provider Criteria and Offer Source Register

Catalogue `catalogue-1.2 (synthetic)` dated 20 Nov 2026. Machine-readable copy: `provider_catalogue_fictional.csv` (regenerate with `node tools/gen_artefacts.js`).

**Every provider below is fictional. Rates and fees are illustrative and are not market data.** The TReDS entry is a *route description*, not an offer: real rates come from financier bids on an RBI-authorised TReDS platform.

| ID | Provider (fictional) | Product | Type | Amount ₹ | Tenor (days) | Rate % p.a. | Fee | Key conditions | Turnaround | Terms dated | Valid to | Platform paid? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| arunodaya-wcdl | Arunodaya Small Finance Bank | Working Capital Demand Loan | Term loan, single payment | 2 L – 25 L | 30–180 | 17.0 | 1% | ≥2 yrs, ≥₹50 L turnover, partial bank data OK | 5 | 20 Nov 2026 | 28 Feb 2027 | 0.5% of sanction |
| kaveri-id | Kaveri Capital (NBFC) | Invoice Discounting (with recourse) | Invoice discounting, 80% advance | 1 L – 50 L | 15–120 to due | 14.0 | 0.5% of invoice | Accepted invoices to corporate/PSU buyers; ≥1 yr | 3 | 18 Nov 2026 | 31 Jan 2027 | ₹1,500 per lead |
| treds-route | Any RBI-authorised TReDS platform | TReDS receivable discounting | Route information, 100% | — | 7–180 to due | 8.5–12.0 (illustrative bids) | Platform schedule | Udyam registered; buyer onboarded on TReDS and accepts factoring unit | 4 | 15 Nov 2026 | 30 Jun 2027 | None |
| sahyadri-cc | Sahyadri Co-operative Bank | Cash Credit limit | Cash credit | 5 L – 50 L | 90–365 | 11.5 | 0.5% | Collateral; ≥3 yrs; ≥₹100 L; MH/Goa/GJ only | 21 | 10 Nov 2026 | 31 Mar 2027 | ₹2,000 per lead |
| quickledger-stbl | QuickLedger Finance (NBFC) | Short-term Business Loan | Term loan, monthly EMI | 1 L – 10 L | 60–365 | 24.0 | 2% | Full 6-month bank statement; ≥1 yr | 2 | 25 Nov 2026 | 31 Jan 2027 | **Sponsored** + 1% |
| nirmaan-vf | Nirmaan Fintech (NBFC) | Vendor finance — Bharat Tractors programme | Vendor finance, 90% | 0.5 L – 30 L | 7–90 to due | 12.5 | 0.75% of invoice | Buyer must be anchor "Bharat Tractors Ltd" | 2 | 12 Nov 2026 | 31 Mar 2027 | ₹1,000 per supplier |
| pragati-wl | Pragati Small Finance Bank | Mahila Udyam Credit Line | Term loan, monthly EMI | 1 L – 20 L | 60–365 | 13.5 | 0.5% | Women-led; Udyam; ≥1 yr | 7 | 5 Nov 2026 | 31 Mar 2027 | 0.4% of sanction |
| meridian-flexi | Meridian Credit (NBFC) | Flexi Working Capital | Term loan | 1 L – 15 L | 30–180 | 19.0 | 1.5% | — | 3 | 1 Aug 2026 | **31 Oct 2026 (expired)** | 1% |

## Why these eight

Each entry exercises a different rule path: a matched loan (Arunodaya), partial invoice coverage (Kaveri), a regulated route that is not a CashFlow Bridge offer (TReDS), collateral and geography exclusions (Sahyadri), the "needs information" state and a sponsored placement (QuickLedger), anchor-list exclusion (Nirmaan), a published ownership condition (Pragati) and a stale catalogue entry (Meridian).

## Source register procedure for a live pilot (not done in the prototype)

For each real offer, record: provider legal name and RBI registration; product page URL; KFS sample URL; date and time accessed; screenshot file; person who verified; next review date (maximum 30 days). Offers without a current verification are excluded automatically through `validUntil`.
