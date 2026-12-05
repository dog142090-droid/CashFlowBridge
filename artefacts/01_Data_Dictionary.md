# 01 · Data Dictionary

All data is entered by the user or loaded from synthetic demo firms. Nothing is fetched from banks, GST, Account Aggregators or TReDS.

## Business profile (`profile`)

| Field | Type | Allowed values / unit | Used for | Required? |
|---|---|---|---|---|
| name | text | — | Referral identification | For referral |
| legalForm | enum | Proprietorship, Partnership firm, LLP, Private limited company, Other | Referral | No |
| sector | enum | manufacturing, trading, services | Context; CCC interpretation | No |
| industry | text | — | Referral | No |
| state | enum | Indian states | Location filter | If product restricts location |
| vintageYears | number | years | Minimum vintage filter | If product sets one |
| turnoverL | number | ₹ lakh per year | Minimum turnover filter | If product sets one |
| udyam | boolean | true / false / blank | Udyam-only routes (TReDS) | If product requires it |
| womenLed | boolean | true / false / blank (optional) | Only for programmes that publish this condition | Optional |
| collateral | boolean | true / false / blank | Secured products | If product requires it |
| bankCoverage | enum | full (≥6 months), partial, none | Bank-statement condition; caution | Yes for most loans |
| accounting | enum | software, spreadsheet, paper | Context, assisted route | No |
| openingCash | number | ₹ | Forecast starting balance | For forecast |
| inventoryDays, payableDays | number | days | Cash conversion cycle | Optional |
| docs | list | keys in `DOCS` (see below) | Document fit sub-score | No |
| contactName, contactPhone | text | — | Referral contact | For referral |

Document keys: `gst_returns_12m`, `bank_6m`, `bank_3m`, `udyam_cert`, `itr_2y`, `financials_audited`, `invoice_copies`, `kyc_promoter`, `collateral_docs`.

## Cash need (`need`)

| Field | Type | Meaning |
|---|---|---|
| amount | number (₹) | Amount the business says it needs |
| purpose | enum | raw_material, payroll, receivable_gap, seasonal_stock, operating_expenses |
| requiredDate | date | When cash is needed |
| tenorDays | number | How long until repayment |
| expectedInflowDate | date | When the business expects the repaying cash |
| repaymentSource, currentFacilities | text | Context for the provider |

## Invoice (`invoices[]`) — also the CSV import schema

| Column | Type | Rules |
|---|---|---|
| number | text | Must be unique (case-insensitive) |
| buyer | text | Required |
| buyerType | enum | corporate, psu, govt, msme |
| buyerOnTReDS | boolean | Buyer onboarded on a TReDS platform (user-declared) |
| invoiceDate, dueDate | date YYYY-MM-DD | dueDate ≥ invoiceDate |
| gross | number ₹ | Invoice value including GST, > 0 |
| gst | number ₹ | Implied rate checked against 0/5/12/18/28% slabs |
| paidAmount | number ₹ | ≤ gross |
| paidDate | date | Required if paidAmount > 0; not before invoiceDate or after as-of date |
| status | enum | accepted, unconfirmed, disputed |

## Cash flow item (`flows[]`)

| Field | Type | Meaning |
|---|---|---|
| label | text | Description; owner estimates should say so |
| direction | enum | in, out |
| amount | number ₹ | > 0 |
| date | date | First occurrence; past items feed net-cash indicator, future items feed forecast |
| recurring | enum | once, weekly, monthly |

## Referral record (created on consent)

| Field | Meaning |
|---|---|
| ref | `CFB-YYYYMMDD-####` |
| offerId, provider, product | Chosen option |
| shared[] | Field key, label and the exact value snapshot sent |
| notShared[] | Field labels withheld |
| consent | id, purpose, recipient, timestamp, retention (90 days), withdrawal route, rule version, catalogue version, terms date |
| platformCompensation | How CashFlow Bridge would be paid by this provider |
| status, history[] | referred_simulated → awaiting_provider → consent_withdrawn |

## Audit log entry

`{ at (ISO UTC), event, detail, ruleVersion }` — events include scenario_loaded, field_changed, invoice_added/edited/deleted, csv_imported, sorted, consent_screen_opened, consent_given, referral_created, consent_withdrawn.
