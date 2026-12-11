# Deployment guide

## Cloudflare Pages (recommended)

1. Upload the complete project source tree to this repository. The repository scaffold alone is not yet a deployable app.
2. In Cloudflare Dashboard, open **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
3. Authorize GitHub if prompted and choose `abhinandps-creator/browserqr-online`.
4. Set the production branch to `main`.
5. Use build command `npm run build` and output directory `dist`.
6. Set the Node.js version to 22 where available.
7. Start the deployment. Once successful, add `browserqr.online` and `www.browserqr.online` as custom domains in the Pages project and follow Cloudflare's DNS instructions.

## Cloudflare Workers Static Assets

After the source is uploaded and the build succeeds:

```bash
npm install
npm run build
npx wrangler login
npx wrangler deploy
```

The `wrangler.jsonc` file configures `dist/` as the static asset directory.

## GitHub Actions

Do not configure production deployment secrets until the source files are present and the CI build passes. If you later add a deployment workflow, use GitHub Actions secrets for credentials; never commit API tokens or account secrets to the repository.

## First deployment checklist

- [ ] Upload all source files from the project ZIP, keeping `package.json` at repository root.
- [ ] Run `npm install` and commit the generated `package-lock.json`.
- [ ] Verify `npm run test`, `npm run check` and `npm run build`.
- [ ] Connect the repository to Cloudflare Pages.
- [ ] Verify the production URL and all SEO routes.
- [ ] Add the custom domain and verify HTTPS.
