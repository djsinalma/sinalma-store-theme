# Sin Alma Arcade · Shopify theme

Custom Online Store 2.0 theme for **spoilme.sinalma.berlin**, the Sin Alma store.
Based on Shopify's Dawn 16.2.0, restyled with a retro arcade / racing look in the Sin Alma brand.

## What's custom

| File | What it does |
|---|---|
| `sections/sa-hero.liquid` | Start-grid hero: logo, animated racetrack, logo-stamp sun, HUD with BPM speedometer |
| `sections/sa-marquee.liquid` | Slanted ticker tape (pink, dark, checkered, cyan) |
| `sections/sa-track-select.liquid` | "Select your track" category tiles (merch / digital / free) |
| `sections/sa-free-downloads.liquid` | Free downloads vault: email signup unlocks download links, tags customers `newsletter, free-download, vault` |
| `sections/sa-main-site.liquid` | Bio, latest release cassette, socials, link back to sinalma.berlin |
| `sections/sa-game-over.liquid` | 404 page |
| `sections/sa-legal-page.liquid` + `templates/page.legal.json` | Legal pages with a draft warning |
| `templates/product.digital.json` | Product template for downloads (no shipping tabs, withdrawal note) |
| `snippets/sa-head.liquid`, `assets/sinalma.css` | Brand fonts, colors, global arcade styling |
| `snippets/sa-body-end.liquid`, `assets/sinalma.js` | Micro-interactions: "+1 UP" on add to cart, card tilt, BPM needle, vault unlock, secret code `sinalma` |
| `snippets/sa-a11y-head.liquid`, `snippets/sa-a11y-switch.liquid`, `assets/sa-a11y.css`, `assets/sa-a11y.js` | Accessibility switch next to the flags (more contrast, larger text, no animations). Off by default; texts in `locales/*.json` > `sa_a11y` |

Brand settings live in **Theme settings > Sin Alma brand** (main site link, colors, font file URLs, arcade extras).

## Setup in Shopify

1. **Connect the repo:** Online Store > Themes > Add theme > Connect from GitHub > `djsinalma/sinalma-store-theme`, branch `main`. Changes pushed to `main` sync automatically; edits in the theme editor are committed back.
2. **Preview, then publish** the theme.
3. **Menus** (Online Store > Navigation):
   - `main-menu`: Merch, Digital, Free, About (link `https://sinalma.berlin/#about`)
   - `footer`: Impressum, Privacy, Terms, Withdrawal, Shipping
4. **Collections:** create `Merch` (Printful products), `Digital`, `Free`, then pick them in the "Select your track" tiles on the home page.
5. **Digital products:** install Shopify's free **Digital Downloads** app, create the product, uncheck "This is a physical product", attach the file, and assign the template `product.digital`.
6. **Free products:** either put files in the **Free downloads vault** section (upload under Content > Files, paste the link), or create €0 digital products (buyers go through checkout and leave their email).
7. **Email marketing:** turn on double opt-in for marketing emails and use Shopify Email with the `vault` tag segment.
8. **Fonts:** upload Planet Kosmos and Helvetica Now `.woff2` files under Content > Files (only if your license covers web use) and paste the URLs in Theme settings > Sin Alma brand.
9. **Domain:** Settings > Domains > Connect existing domain > `spoilme.sinalma.berlin` (CNAME `shops.myshopify.com` at your DNS provider).
10. **Legal:** see `docs/legal-placeholders.md`. Required before the store goes public.

## Development

```
shopify theme dev --store <your-store>.myshopify.com
shopify theme check
```
