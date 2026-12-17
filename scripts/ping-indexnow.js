#!/usr/bin/env node
/**
 * Submit this site's sitemap URLs to IndexNow after deployment.
 * Configure INDEXNOW_KEY as a GitHub Actions secret and publish the matching
 * key file at /<key>.txt. Google does not use IndexNow; this is not an indexing
 * guarantee. IndexNow acceptance means the endpoint accepted the submission.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin = (process.env.SITE_ORIGIN || 'https://browserqr.online').replace(/\/$/, '');
const key = process.env.INDEXNOW_KEY;
if (!key) {
  console.log('INDEXNOW_KEY is not configured; skipping IndexNow.');
  process.exit(0);
}
const dist = resolve(process.env.DIST_DIR || 'dist');
const files = ['sitemap-0.xml', 'sitemap-index.xml'];
const urls = new Set();
for (const file of files) {
  const xml = await readFile(resolve(dist, file), 'utf8').catch(() => '');
  for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
    const url = match[1].trim();
    if (url.startsWith(origin) && !url.endsWith('.xml')) urls.add(url);
  }
}
if (!urls.size) {
  console.error('No page URLs found in static sitemap output.');
  process.exit(1);
}
const payload = {
  host: new URL(origin).host,
  key,
  keyLocation: `${origin}/${key}.txt`,
  urlList: [...urls]
};
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload)
});
if (![200, 202].includes(response.status)) {
  console.error('IndexNow failed:', response.status, await response.text());
  process.exit(1);
}
console.log(`IndexNow accepted ${urls.size} URLs (HTTP ${response.status}); this does not guarantee crawl or indexation.`);
