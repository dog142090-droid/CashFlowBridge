# 10 · Change Log

| Version | Date | Change | Tests |
|---|---|---|---|
| rules-1.0.0 / catalogue-1.2 | 04 Dec 2026 | First working prototype: intake, records with CSV import and data-quality flags, six indicators, two-stage matching with disclosed weights, cost comparison, consent and simulated referral, audit log. Extension 1: 12-week cash-gap forecast with shortfall alert. Extension 2: buyer payment behaviour. Minimal Node backend. | 26/26 pass |
| rules-1.0.0 (pre-release) | 04 Dec 2026 | Forecast pattern split: "slow_recovery" added so a recovering balance is not labelled structural (found in Firm B review) | 26/26 pass |

## How to log a change

1. Describe what changed and why (link to requirement ID).
2. Bump `RULE_VERSION` in `src/engine.js` for rule/weight changes, or `catalogue.version` in `src/data.js` for offer changes.
3. Update artefacts 03 / 04 as needed.
4. Run `node tests/engine.test.js --json`; record the result here.
