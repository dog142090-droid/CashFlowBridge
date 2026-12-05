# 09 · Limitations Log

| # | Limitation | Effect | How to address |
|---|---|---|---|
| L1 | All providers, terms, businesses and buyers are fictional | Results show the workflow, not real market availability or pricing | Partner discovery with 3–5 real providers; source register (artefact 04) |
| L2 | No live data connections (Account Aggregator, GST/e-invoice, TReDS, ULI, OCEN) | All data is user-entered or CSV | Only through an authorised participant role and consent artefact; never scraping or shared credentials |
| L3 | Fit-score weights are uncalibrated | Order of options is a design hypothesis | Calibrate with user research and provider feedback; publish changes |
| L4 | Cost figures are simple arithmetic, not the lender's APR | May differ from KFS APR | Display the provider's KFS link for each live offer |
| L5 | Forecast uses average historical delay and owner estimates | Can be wrong for seasonal businesses or new buyers | Back-test; add seasonality and confidence calibration |
| L6 | TReDS shown as a route with illustrative rate range | Actual cost depends on bids and buyer acceptance | Link to authorised TReDS platforms' own onboarding |
| L7 | Referral and provider status are simulated | No real lead reaches a provider | Provider API or secure handoff under contract |
| L8 | Backend has no authentication, encryption or rate limiting | Not safe for real data | Do not use with real financial records; production hardening required |
| L9 | Browser storage is per device | Demo data does not sync between devices | Backend mode or accounts in a later build |
| L10 | No user testing or interviews completed yet | Usability and comprehension claims are untested | Run report §6.3 plan; record results honestly |
| L11 | English only, desktop/mobile web only | Excludes non-English and low-literacy users | Vernacular and assisted flows (report §5.2) |
| L12 | Demo as-of date fixed at 4 Dec 2026 | Dates do not move with the calendar | Intended, for reproducible results; change `asOf` in data or in code |
