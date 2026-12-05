# CashFlow Bridge — Working Prototype

**FT26 · Fintech & the Platform Economy · Group B03 · SBM NMIMS**

A working-capital discovery and coordination prototype for small businesses. It implements the invoice-to-offer workflow described in Section 6 of the group report: structured intake → invoice records and data-quality flags → working-capital indicators → rules-based matching against a fictional offer catalogue → like-for-like cost comparison → consent-based, simulated referral. Two proposed extensions are built in: a **12-week cash-gap forecast with shortfall alert** and a **buyer payment behaviour summary**.

> CashFlow Bridge is not a lender. All providers, businesses and terms in this prototype are fictional. A match is not an approval.

## Run it

| Mode | How | What you get |
|---|---|---|
| Hosted demo | Open the published artifact link | Full app, runs in the browser, data kept in that browser |
| Offline | Open `dist/index.html` in Chrome/Edge | Same app, no install, no internet needed (fonts fall back) |
| With backend | `node build.js` then `node backend/server.js`, open http://localhost:8080 | App + REST API; referrals, consents and audit log saved to `backend/data/db.json` |
| Tests | `node tests/engine.test.js` | 26 automated acceptance tests (see artefact 05) |

Requirements: Node.js 18 or later. No npm packages are needed.

## Folder structure

```
cashflow-bridge/
├── README.md                  this run/setup guide
├── build.js                   inlines src/* into one self-contained dist/index.html
├── src/
│   ├── engine.js              rules engine: indicators, data-quality, forecast, matching, cost, consent (no DOM)
│   ├── data.js                fictional offer catalogue + 3 synthetic demo firms
│   ├── app.js                 user interface (vanilla JavaScript)
│   ├── styles.css             visual design
│   └── index.template.html    page shell
├── dist/index.html            built app (what is demoed and published)
├── backend/server.js          minimal viable backend (Node http, JSON file storage)
├── tests/engine.test.js       automated acceptance tests  → tests/test-results.json
├── tools/gen_artefacts.js     regenerates CSV artefacts from src/data.js
└── artefacts/                 maintenance artefacts, prefaced by 00_Artefacts_Report.md
```

## API (backend mode)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Rule and catalogue versions |
| GET | `/api/catalogue` | Fictional offer catalogue |
| POST | `/api/evaluate` | Body `{asOf, profile, need, invoices, flows}` → indicators, flags, forecast, ranked results |
| GET/POST | `/api/referrals` | List / store referral with consent record |
| POST | `/api/referrals/:ref/withdraw` | Record consent withdrawal |
| GET/POST | `/api/audit` | Append-only audit log |

## Changing things safely

* **Offer terms**: edit `src/data.js` → bump `catalogue.version` and `date` → `node tools/gen_artefacts.js` → `node build.js`. Offers past `validUntil` are automatically excluded.
* **Matching weights or rules**: edit `WEIGHTS` / `evaluateOffer` in `src/engine.js` → bump `RULE_VERSION` → update artefact 03 and the change log → run tests.
* **Wording**: the test `TC-10` fails if any output uses approval, guarantee or creditworthiness language.

## Built with Generative AI

Code was generated with Claude (Anthropic) from the group report and faculty guidelines, then reviewed and tested. Record the prompts in the group's Gen AI usage declaration.
