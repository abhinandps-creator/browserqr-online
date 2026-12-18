# BrowserQR.online

A static Astro + Preact QR code and barcode studio. QR generation, barcode rendering, CSV processing, scanning and exports are designed to run in the browser. The app does not require a runtime API, account service, or server-side code-generation endpoint.

**Project creator:** Abhinand PS — AI Expert & Software Developer.  
**Support:** helloabhinandpsblog@gmail.com  
**Creator profile:** https://www.quickresumemaker.online/about/

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Run locally

```bash
npm install
npm run check:unit
npm run check
npm run build
npm run check:routes
npm run preview
```

Astro writes the static site to `dist/`. The route audit checks local href and src targets in generated HTML. The project pins direct dependency versions in `package.json`; commit a generated `package-lock.json` after a successful npm install so CI can use reproducible `npm ci` installs.

## Cloudflare Workers Static Assets

`wrangler.jsonc` points the Worker assets binding at `./dist`. Build and deploy with:

```bash
npm install
npm run build
npx wrangler deploy
```

Authenticate Wrangler using `npx wrangler login` first. The GitHub Actions deploy job is intentionally gated until Cloudflare credentials and the `CLOUDFLARE_DEPLOY_ENABLED=true` repository variable are configured. Do not commit API tokens.

## Routes

- `/` — all-in-one QR generator
- `/wifi-qr-code-generator`
- `/vcard-qr-code-generator`
- `/upi-qr-code-generator`
- `/whatsapp-qr-code-generator`
- `/barcode-generator`
- `/ean-13-barcode-generator`
- `/code-128-barcode-generator`
- `/bulk-qr-code-generator`
- `/qr-code-scanner`
- `/about`, `/contact`, `/privacy-policy`, `/terms`

## Client-side capabilities

- QR styling, optional logo, SVG/PNG export and A4 PDF posters
- EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF-14 and ISBN barcode formats
- CSV-to-SVG-ZIP exports (up to 2,000 rows)
- Camera and image scanning using BarcodeDetector where supported and jsQR fallback
- Optional local history, at most 25 recent payloads

## SEO, privacy and advertising notes

- Sitemap generation is provided by `@astrojs/sitemap`; `robots.txt` points crawlers to the sitemap index.
- `llms.txt` and `llms-full.txt` describe the actual product and canonical routes; these files do not guarantee AI search visibility.
- HTML responses are configured to revalidate while versioned static assets use long-lived immutable caching.
- The privacy policy explains browser-local processing, hosting logs and the site-wide AdSense loader. The current source does not include an on-page consent-management interface; configure and verify an appropriate consent solution and AdSense privacy settings before serving personalized ads where consent is required.
- No AdSense publisher ID or approval is assumed. Add Google-provided code and an accurate `ads.txt` entry only after receiving publisher account details and following the current publisher setup instructions.
- Search ranking, indexing, traffic and AdSense approval are controlled by external providers and cannot be guaranteed.

## Important implementation notes

- Static QR means the payload is stored in the code. The destination can still become unavailable or change. BrowserQR does not provide a redirect manager or scan analytics.
- A logo can reduce scan reliability even with error correction H. Test the final printed code on multiple phones.
- WCAG contrast ratio is a helpful contrast signal, not a camera-readability guarantee.
- Camera access needs HTTPS (or localhost) and explicit user permission.
- Barcode creation does not assign licensed GTINs. Obtain identifiers from GS1 or the required standards authority.
