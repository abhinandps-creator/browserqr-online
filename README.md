# BrowserQR.online

A static Astro + Preact QR code and barcode studio. QR generation, barcode rendering, CSV processing, scanning and exports happen in the browser. The app does not require a runtime API, account service, or server-side code-generation endpoint.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Run locally

```bash
npm install
npm run check
npm run build
npm run preview
```

Astro writes the static site to `dist/`. The project pins its direct dependency versions in `package.json`. `npm install` creates `package-lock.json`. Commit the generated lockfile after the first successful install; then CI can use `npm ci` for fully reproducible dependency resolution.

## GitHub

Create an empty GitHub repository named `browserqr-online`, then from this directory run:

```bash
git init
git add .
git commit -m "Build BrowserQR.online static QR and barcode studio"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/browserqr-online.git
git push -u origin main
```

## Cloudflare Pages (Git integration)

1. In Cloudflare, open **Workers & Pages** and choose **Create application → Pages → Connect to Git**.
2. Select the `browserqr-online` repository and production branch `main`.
3. Set framework preset to **Astro** (or leave it as None if the UI does not list it).
4. Build command: `npm run build`.
5. Build output directory: `dist`.
6. Node version: `22` (set `NODE_VERSION=22` if needed).
7. Deploy. Add `browserqr.online` and `www` custom domains in the Pages project and configure DNS as Cloudflare instructs.

## Cloudflare Workers Static Assets

`wrangler.jsonc` points the Worker assets binding at `./dist`. Build and deploy with:

```bash
npm install
npm run build
npx wrangler deploy
```

Authenticate Wrangler using `npx wrangler login` first. This is a static-asset deployment; there is no worker request handler or server-side QR API.

## Build validation status

The source JavaScript utility modules have been syntax-checked with Node.js. A full Astro type-check and production build require installing dependencies from npm. If your environment cannot access the npm registry, run these commands once network access is available and commit the generated `package-lock.json`:

```bash
npm install
npm run check
npm run build
```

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
- `/about`, `/privacy-policy`, `/terms`

## Client-side capabilities

- `qr-code-styling`: QR dots, corners, gradients, logo and SVG/PNG output
- `jsbarcode`: retail and logistics barcode symbologies
- `papaparse` + `jszip` + `file-saver`: local CSV-to-SVG-ZIP exports (up to 2,000 rows)
- `jspdf`: A4 poster PDFs
- `jsqr` and `BarcodeDetector` where supported: image and camera scanning
- `localStorage`: optional local history, at most 25 recent payloads

## Important implementation notes

- Static QR means the payload is stored in the code. The destination can still become unavailable or change. BrowserQR does not provide a redirect manager or analytics.
- A logo can reduce scan reliability even with error correction H. Test the final printed code on multiple phones.
- WCAG contrast ratio is a helpful contrast signal, not a camera-readability guarantee.
- Camera access needs HTTPS (or localhost) and explicit user permission. `BarcodeDetector` is not available in every browser; jsQR is the fallback.
- Barcode creation does not assign licensed GTINs. Obtain identifiers from GS1 or the required standards authority.
- The site does not promise a Lighthouse score. Measure the deployed build on target devices and optimize based on actual lab and field data.

## Font

Inter Variable is bundled from `@fontsource-variable/inter` during the build. It is served from the generated local asset bundle; no Google Fonts CDN request is made.
