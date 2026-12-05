# 07 · Consent and Disclosure Text

Exact wording used in the prototype. Any change must be reviewed for clarity and logged in the change log.

## Persistent strip (every screen)

> **Prototype with synthetic data.** CashFlow Bridge is not a lender. A match is not an approval — only the provider decides, after its own checks.

## Consent screen

**What will be shared** — "Untick anything optional. If you untick something the provider needs, we will tell you before anything is sent."

Each field is listed with a *Needed* or *Optional* label and a reason:

| Field | Reason shown |
|---|---|
| Business name and legal form | Identifies your business to the provider. |
| Contact person and phone | So the provider can reach you about this referral. |
| State and industry | Product availability depends on location and sector. |
| Years in operation and turnover band | Published product conditions. |
| Udyam registration status | Needed for MSME-specific routes. |
| Amount, purpose, required date and tenor | Describes what you are asking for. |
| Details of the invoices to be financed | Invoice-based products are secured on these receivables. |
| Working-capital indicators | Optional summary to speed up the provider's review. |
| Buyer payment history summary | Optional. Helps the provider understand collection timing. |
| Bank statement coverage flag | Tells the provider whether statements still need to be collected. Statements themselves are not shared. |

"Never shared with this provider:" lists every field outside the provider's required and optional set.

**Side panel**
* Recipient: *[provider]*
* Purpose: so the provider can assess this request. The provider verifies your business and invoices and makes every credit decision.
* Retention: 90 days, then deleted unless you apply with the provider.
* Withdraw: any time from the Referrals step.
* How we are paid: *[provider-specific disclosure]*.

**Acknowledgement (must be ticked):**
> I understand this is a referral, not an application or an approval. Only *[provider]* can decide, and its final terms may differ.

**Button:** Give consent and send referral

## Status vocabulary

| Status | Wording |
|---|---|
| referred_simulated | Referral sent to provider (simulated) |
| awaiting_provider | Awaiting provider acknowledgement |
| consent_withdrawn | Consent withdrawn — provider asked to delete shared data |

## Not-matched and needs-information wording

* "Needs more information" options: "This is not a judgement on your business. Add the missing information, or ask for the assisted route."
* Indicators without data: "Insufficient data: …" — never zero, never a risk label.

## Words the product never uses

approved, pre-approved, guaranteed, best rate, creditworthy / uncreditworthy, default risk (enforced by test TC-10).
