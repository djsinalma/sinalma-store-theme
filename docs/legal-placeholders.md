# Legal pages: placeholders (NOT legal advice)

Before the store goes public in Germany you need, at minimum:

| Page | Why | Where in Shopify |
|---|---|---|
| **Impressum** (legal notice, § 5 DDG) | Required for any commercial website in DE | Settings > Policies > Contact information, or a page with template `page.legal` |
| **Datenschutzerklärung** (privacy policy, GDPR) | Required: you collect emails, run Shopify, Printful, payments, analytics | Settings > Policies > Privacy policy |
| **AGB** (terms of service) | Strongly recommended for online sales | Settings > Policies > Terms of service |
| **Widerrufsbelehrung** (right of withdrawal) + model withdrawal form | Required for consumer sales in the EU | Settings > Policies > Refund policy |
| **Versand & Zahlung** (shipping and payment info) | Required price/shipping transparency | Settings > Policies > Shipping policy |

Things that are specific to this store:

- **Print on demand:** custom-made items can be excluded from withdrawal only if they are truly personalised. Standard merch designs are usually *not* excluded, so plan for returns.
- **Digital downloads:** the right of withdrawal expires only if the buyer explicitly agrees to immediate delivery and confirms they lose the right. Use a checkout checkbox app or Shopify's checkout settings for this.
- **Free downloads and email signup:** use double opt-in (Settings > Customer accounts / Marketing > double opt-in) and keep the consent note under the form.
- **GPSR (EU product safety, since Dec 2024):** each physical product needs manufacturer and EU responsible-person info. Printful provides its GPSR details; fill in the "product safety (GPSR)" tab in the product template.
- **Small business (Kleinunternehmer, § 19 UStG):** if you use it, prices show no VAT and you need a note like "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet." Adjust Settings > Taxes accordingly.
- **Cookie banner:** turn on Shopify's cookie banner (Settings > Customer privacy) for EU visitors.

Recommended: generate these texts with a German legal-text service that keeps them updated (for example IT-Recht Kanzlei, Händlerbund, Trusted Shops or eRecht24), most of which have a Shopify integration.

## Impressum template (fill in)

```
Impressum

Angaben gemäß § 5 DDG

[Vorname Nachname]
Sin Alma
[Straße Hausnummer]
[PLZ] Berlin
Deutschland

Kontakt
E-Mail: [email]
Telefon: [optional but recommended]

Umsatzsteuer-ID: [if applicable, otherwise remove]
[Kleinunternehmer nach § 19 UStG, if applicable]

Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV:
[Vorname Nachname, Anschrift wie oben]

EU-Streitschlichtung: Wir sind nicht bereit oder verpflichtet, an
Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.
```
