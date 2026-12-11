# BrowserQR.online

A privacy-first, browser-based QR code and barcode studio built with Astro, Preact and Tailwind CSS.

> **Repository status:** this repository is initialized. The complete source bundle is available as the project ZIP provided in this ChatGPT conversation; the source tree still needs to be uploaded before GitHub Actions or Cloudflare can build it.

## Planned capabilities

- QR creation for URLs, text, Wi-Fi, vCards, UPI and WhatsApp
- QR styling, colors, gradients, corners and optional logo
- SVG and PNG export
- Barcode generation, including EAN-13 and Code 128
- Bulk QR creation from CSV with ZIP export
- QR and barcode scanning using camera or uploaded images
- A4 PDF poster export and local recent-history storage
- Static SEO landing pages, sitemap, structured data and crawler guidance files

## Technology

- Astro static site generation
- Preact UI components
- Tailwind CSS
- qr-code-styling, JsBarcode, jsQR and BarcodeDetector
- jsPDF, JSZip, PapaParse and FileSaver
- Cloudflare Pages or Cloudflare Workers Static Assets

## Local development

Requirements: Node.js 22+ and npm 10+.

```bash
npm install
npm run dev
```

## Validate and build

```bash
npm run test
npm run check
npm run build
npm run preview
```

Astro writes the production site to `dist/`.

## Deploy to Cloudflare Pages

1. Open Cloudflare Dashboard → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
2. Select this GitHub repository and use `main` as the production branch.
3. Build command: `npm run build`.
4. Build output directory: `dist`.
5. Set Node.js version to `22` if the project settings expose that option.
6. Deploy, then add your custom domain in the Pages project.

## Deploy as a Cloudflare Worker with static assets

The project includes a `wrangler.jsonc` configuration for the generated `dist/` directory.

```bash
npm install
npm run build
npx wrangler login
npx wrangler deploy
```

## Important notes

- QR codes are static payloads; this project is not a dynamic redirect or analytics service.
- Camera scanning requires HTTPS (or localhost) and user permission.
- Barcode generation does not grant or assign GS1/GTIN identifiers.
- Test generated codes on multiple devices before printing or distributing them.
- Performance scores must be measured against the deployed build; no Lighthouse score is guaranteed.

## Routes included in the source bundle

- `/` — QR studio
- `/wifi-qr-code-generator`
- `/vcard-qr-code-generator`
- `/upi-qr-code-generator`
- `/whatsapp-qr-code-generator`
- `/barcode-generator`
- `/ean-13-barcode-generator`
- `/code-128-barcode-generator`
- `/bulk-qr-code-generator`
- `/qr-code-scanner`
- `/about`, `/privacy-policy`, `/terms`

## Source and build status

The project archive contains the Astro pages, components, utility modules, styles, tests, static SEO assets and deployment configuration. The full dependency install and Astro production build have not yet been verified in this environment; run the validation commands above after uploading the source files.
