# Deployment guide

## Current project status

The source tree is now in the expected Astro layout. GitHub Actions has passed the unit tests, Astro diagnostics, and production build. Cloudflare deployment is configured but remains gated until you add the required repository settings.

## Cloudflare Workers Static Assets

The repository is configured for a Cloudflare Worker named `browserqr-online` with static assets generated into `dist/`.

To enable automatic deployment:

1. In Cloudflare Dashboard, open **Workers & Pages** and copy your Account ID.
2. Create a Cloudflare API token with permission to edit Workers Scripts for the account.
3. In GitHub, open **Settings → Secrets and variables → Actions** for this repository.
4. Add repository secret `CLOUDFLARE_API_TOKEN` with the token value.
5. Add repository secret `CLOUDFLARE_ACCOUNT_ID` with the Cloudflare Account ID.
6. Under **Variables**, add `CLOUDFLARE_DEPLOY_ENABLED` with value `true`.

After these are configured, pushes to `main` run the build and deploy the Worker. Pull requests run the validation build only. Never commit API tokens or account secrets to the repository.

## Manual deployment

```bash
npm install
npm run check:unit
npm run check
npm run build
npx wrangler login
npx wrangler deploy
```

## Custom domain

After the first successful Worker deployment, open the Worker in Cloudflare Dashboard and add `browserqr.online` and `www.browserqr.online` as custom domains. Complete any DNS instructions Cloudflare displays, then verify HTTPS and all routes.

## Build settings

- Node.js: 22
- Build command: `npm run build`
- Static output: `dist/`
- Worker entry point: `src/worker.js`
- Static asset binding: `ASSETS`
