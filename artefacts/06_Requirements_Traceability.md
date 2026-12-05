# 06 · Requirements Traceability Matrix

Links each stakeholder need (report §6.3, Figure 4) to the implemented rule, the screen/control and the acceptance test. Follows the IIBA traceability approach cited in the report.

| ID | Stakeholder need | Requirement / design response | Where implemented | Screen | Acceptance test |
|---|---|---|---|---|---|
| R1 | Enter records once, cleanly | Structured invoice schema, CSV import, data-quality flags with fix hints | `engine.dataQuality`, `parseCSV` | Records | TC-09, TC-17, TC-18, TC-26 |
| R2 | Understand my working-capital position | Six indicators with formulas and data coverage shown | `engine.indicators` | Cash view | TC-03, TC-04, TC-05 |
| R3 | Compare total cost transparently | Interest/discount, fee, GST on fee, cash received, annualised cost, schedule; KFS note | `loanCost`, `discountCost` | Options | TC-01, TC-02 |
| R4 | Know whether an option fits my need, and why | Published hard filters, explainable checks, disclosed versioned weights, unmatched and expired options listed | `evaluateOffer`, `fitScores` | Options | TC-06, TC-07, TC-14, TC-16 |
| R5 | Control what is shared | Purpose-specific consent, per-field selection, required vs optional, recipient, retention, withdrawal, audit log; platform pay disclosed | `createReferral`, `withdrawConsent` | Consent, Referrals | TC-13, TC-22, TC-23, TC-25 |
| R6 | Not mistake a match for approval | Persistent disclaimer strip, acknowledgement checkbox, status vocabulary without approval words | `STATUS`, UI strip | All | TC-10, TC-24 |
| R7 | Not be excluded for having little data | "Insufficient data" indicators; "needs information" state; assisted-route wording | `indicators`, state logic | Cash view, Options | TC-11, TC-12 |
| R8 | Avoid unsuitable or unnecessary borrowing | Borrow / wait / renegotiate advice; sizing vs forecast gap; ranking never rewards bigger loans; disputed/overdue invoices not financed | `forecast`, `fitScores` | Need, Options | TC-08, TC-15, TC-18 |
| E1 | See a cash shortfall before it happens (Extension) | 12-week forecast with on-time/expected/late bands and shortfall alert | `forecast` | Cash view | TC-19, TC-20 |
| E2 | Know which buyers pay late (Extension) | Descriptive buyer payment behaviour bands from own records, excluded from ranking | `buyerBehaviour` | Cash view | TC-21 |
| N1 | Providers: receive complete, permissioned leads | Referral record with field snapshot, consent, versions | `createReferral`, `/api/referrals` | Referrals | TC-22 |
| N2 | Regulator/auditor: reconstruct any result | Fixed as-of date, rule + catalogue versions, deterministic ranking, append-only audit log | engine, backend | Referrals, Method | TC-14 |
