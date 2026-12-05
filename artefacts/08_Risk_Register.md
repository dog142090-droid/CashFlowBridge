# 08 · Risk Register (prototype view)

Extends the report's Appendix risk register with the control that the prototype actually implements.

| # | Risk | Likelihood / impact | Control in prototype | Still needed before live use | Suggested owner |
|---|---|---|---|---|---|
| 1 | Platform performs LSP/DLA functions without proper arrangements | Medium / High | Referral only; no underwriting, pricing or disbursal; role stated on every screen | Map each step to RBI Digital Lending Directions 2025; RE–LSP contracts; legal review | Compliance (Sonal) |
| 2 | Stale or misleading offer information | High / High | `validUntil` auto-exclusion; terms date on every card; unknowns shown as unknown | Provider feed with signed attestations; 30-day re-verification | Product |
| 3 | Referral conflict or biased ranking | Medium / High | Sponsorship not an input (TC-13); separate sponsored box; compensation disclosed per card; re-sort by public metrics | Independent ranking audit; published neutrality policy | Revenue (Jitya) |
| 4 | Low-quality or manipulated invoice data | Medium / High | Duplicate, date, GST-slab, overpayment checks; disputed and overdue invoices not financed | Official e-invoice/IRN validation via authorised interface; provider verification | Engineering |
| 5 | Personal data breach or over-sharing | Medium / High | Per-field consent; minimum fields pre-selected; never-shared list; retention and withdrawal recorded | Encryption at rest, access control, DPDP-aligned notices, incident response | Security |
| 6 | Exclusion of low-data businesses | High / Medium | "Insufficient data" and "needs information" states; assisted-route wording; manual entry and cash-flow table | Vernacular UI, accountant-assisted flow, inclusion testing by segment | Inclusion (Nishchay) |
| 7 | Unsuitable or unnecessary borrowing | Medium / High | Borrow/wait/renegotiate advice; sizing vs forecast gap; no reward for larger loans (TC-15) | User testing of comprehension; complaints route | Product |
| 8 | Forecast mistaken for certainty | Medium / Medium | On-time/expected/late band; owner estimates labelled; disputed invoices excluded | Back-test forecast accuracy against actual receipts | Analytics (Shashank) |
| 9 | Buyer behaviour summary read as a credit rating of the buyer | Low / Medium | Explicit "not a credit rating" text; excluded from ranking | Legal review of buyer-level data use | Product |
| 10 | Unit economics do not support service quality | Medium / Medium | Out of prototype scope | Measure cost per qualified lead, conversion, support cost | Strategy (Vikas) |
