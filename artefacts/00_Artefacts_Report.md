# CashFlow Bridge — Working Prototype: Artefacts Report

**FT26 · Fintech & the Platform Economy · Group B03 · SBM NMIMS · December 2026**

## 1. Purpose

This report prefaces the codebase and maintenance artefacts submitted with the CashFlow Bridge working prototype, as required by the project guidelines ("associated artefacts prefaced with a report identifying and briefly describing each"). The prototype implements the invoice-to-offer workflow described in Section 6 of the group report and two proposed extensions.

## 2. What the prototype covers

| Guideline focus area | How it is met |
|---|---|
| Reasonable set of functionalities, basic workflow | Six-step journey: business profile → cash need → invoices and cash flows → cash view → options → consent and referral, plus an audit trail |
| User interface — attractive, clickable | Responsive web app usable on laptop and phone; every step is clickable and editable; three demo firms and a blank business |
| Minimal viable backend | Rules engine shared by the browser and a zero-dependency Node.js REST API that stores referrals, consents and an audit log |
| One or two proposed extensions | Extension 1: 12-week cash-gap forecast with shortfall alert (report §5.1, §6.1). Extension 2: buyer payment behaviour summary |
| Gen AI-based code generation | Code generated with Claude, reviewed and covered by 26 automated tests |

## 3. Artefact index

| # | Artefact | File | Description |
|---|---|---|---|
| — | Run / setup guide | `README.md` | How to open, build, run the backend and run tests; folder structure; API; how to change rules safely |
| — | Codebase | `src/`, `backend/`, `build.js`, `dist/index.html` | Engine, synthetic data, UI, backend; single-file build for demo |
| 01 | Data dictionary | `01_Data_Dictionary.md` | Every field for profile, need, invoice (CSV schema), cash flow, referral and audit records |
| 02 | Formula sheet | `02_Formula_Sheet.md` | Indicator, cost, forecast and buyer-band formulas; check against the report's ₹8 L worked example |
| 03 | Matching-rule specification | `03_Matching_Rule_Specification.md` | Hard filters, result states, fit-score weights, neutrality controls, versioning |
| 04 | Fictional provider criteria and source register | `04_Provider_Criteria_and_Source_Register.md`, `provider_catalogue_fictional.csv` | Eight fictional catalogue entries, the rule path each tests, and the verification procedure for real offers |
| 05 | Test scenarios and results | `05_Test_Scenarios_and_Results.md`, `../tests/test-results.json` | Three synthetic firms, expected outcomes, 26 automated tests (all passing), manual UI checks, user-test plan |
| — | Sample invoice data | `sample_invoices_firm-a.csv`, `-firm-b.csv`, `-firm-c.csv` | Importable CSVs for the demo firms |
| 06 | Requirements traceability matrix | `06_Requirements_Traceability.md` | Need → requirement → code → screen → test |
| 07 | Consent and disclosure text | `07_Consent_Screen_Text.md` | Exact wording, status vocabulary, banned phrases |
| 08 | Risk register | `08_Risk_Register.md` | Report risks with the control now implemented and what remains |
| 09 | Limitations log | `09_Limitations_Log.md` | What the prototype does not prove and how to address it |
| 10 | Change log | `10_Change_Log.md` | Version history and change procedure |
| 11 | Demo script | `11_Demo_Script.md` | Timed walkthrough for the final presentation |

## 4. Key results from testing

* All 26 automated acceptance tests pass on engine `rules-1.0.0` and catalogue `catalogue-1.2`.
* Firm A (the report's §6.2 test case) behaves as specified: buyer concentration (60%) and partial bank data are flagged as cautions; only options that pass hard filters are shown as matches; the overdue invoice is never offered for discounting; the firm is never labelled "approved" or as a default risk.
* The forecast identifies a timing gap peaking at about ₹3.79 L (₹7.59 L if buyers pay as late as their worst history), so the ₹8 L request sits at the upper end of the plausible range — an insight the report's design aims for (borrow / wait / renegotiate).
* Firm B (cash-sale store, no bank data) receives "insufficient data" indicators and "needs more information" — never a creditworthiness label.

## 5. Honest limits

Data, providers and terms are fictional; no live integrations; weights uncalibrated; no user testing completed yet. Full list in artefact 09. Any claim in the report about user comprehension or adoption must stay a target until the §6.3 user tests are run.
