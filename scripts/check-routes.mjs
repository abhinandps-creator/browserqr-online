import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('dist');
const htmlFiles = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
await walk(root);

const errors = [];
const canonicalUrls = new Set();
const seenCanonical = new Map();
const missingLinks = new Set();

for (const file of htmlFiles) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  const html = await readFile(file, 'utf8');
  const isNotFound = /(?:^|\/)404(?:\/index)?\.html$/i.test(relative);
  const isRedirectAlias = /(?:^|\/)privacy\/index\.html$/i.test(relative) || /http-equiv=["']refresh["']/i.test(html);
  if (!isNotFound && !isRedirectAlias) {
    const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
      || html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
    if (!canonical) errors.push(relative + ': missing canonical link');
    else {
      const url = canonical[1];
      if (!url.startsWith('https://browserqr.online/')) errors.push(relative + ': canonical must use the HTTPS apex host (' + url + ')');
      if (seenCanonical.has(url)) errors.push(relative + ': duplicate canonical also used by ' + seenCanonical.get(url));
      seenCanonical.set(url, relative);
      canonicalUrls.add(url);
    }
    const description = html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
    if (!description || description[1].trim().length < 70 || description[1].trim().length > 180) {
      errors.push(relative + ': meta description missing or outside 70–180 characters');
    }
    if (/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
      errors.push(relative + ': page contains a noindex directive');
    }
  }

  const attrs = [...html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)];
  for (const match of attrs) {
    const raw = match[1].trim();
    if (!raw || /^(?:#|https?:|mailto:|tel:|javascript:|data:|blob:|\/\/)/i.test(raw)) continue;
    let pathname;
    try { pathname = decodeURIComponent(new URL(raw, 'https://browserqr.invalid').pathname); }
    catch { missingLinks.add(relative + ' -> ' + raw + ' (invalid URL)'); continue; }
    const target = path.resolve(root, '.' + (pathname.startsWith('/') ? pathname : '/' + pathname));
    if (!target.startsWith(root)) { missingLinks.add(relative + ' -> ' + raw + ' (path escapes output directory)'); continue; }
    const candidates = path.extname(target)
      ? [target]
      : pathname.endsWith('/')
        ? [path.join(target, 'index.html')]
        : [path.join(target, 'index.html'), target + '.html'];
    let found = false;
    for (const candidate of candidates) { try { await access(candidate); found = true; break; } catch {} }
    if (!found) missingLinks.add(relative + ' -> ' + raw + ' (target not found in dist)');
  }
}

for (const file of ['sitemap-index.xml', 'sitemap-0.xml']) {
  try {
    const xml = await readFile(path.join(root, file), 'utf8');
    if (!xml.includes('<?xml') || !xml.includes('<loc>')) errors.push(file + ': missing XML declaration or loc entries');
    if (xml.includes('localhost') || xml.includes('127.0.0.1') || xml.includes('www.browserqr.online')) errors.push(file + ': non-canonical host in sitemap');
    if (file === 'sitemap-0.xml' && /\/404(?:\.html)?\/?</i.test(xml)) errors.push(file + ': not-found page must not be indexed');
  } catch { errors.push(file + ': generated sitemap file is missing'); }
}

try {
  const sitemap = await readFile(path.join(root, 'sitemap-0.xml'), 'utf8');
  const sitemapUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].trim()));
  for (const url of canonicalUrls) if (!sitemapUrls.has(url)) errors.push('sitemap-0.xml: missing canonical page ' + url);
  for (const url of sitemapUrls) if (!canonicalUrls.has(url)) errors.push('sitemap-0.xml: contains URL without an indexable page canonical ' + url);
  if (sitemapUrls.size !== canonicalUrls.size) errors.push('sitemap-0.xml: URL count does not match indexable canonical page count');
} catch {}

const worker = await readFile(path.resolve('src/worker.js'), 'utf8').catch(() => '');
if (!worker.includes("url.pathname === '/sitemap.xml'") || !worker.includes("url.pathname = '/sitemap-index.xml'")) {
  errors.push('src/worker.js: legacy /sitemap.xml redirect is not configured');
}
const wrangler = await readFile(path.resolve('wrangler.jsonc'), 'utf8').catch(() => '');
for (const host of ['browserqr.online/*', 'www.browserqr.online/*']) {
  if (!wrangler.includes(host)) errors.push('wrangler.jsonc: missing hostname route ' + host);
}
const robots = await readFile(path.join(root, 'robots.txt'), 'utf8').catch(() => '');
if (!robots.includes('Sitemap: https://browserqr.online/sitemap-index.xml')) errors.push('robots.txt: sitemap declaration missing or incorrect');

if (missingLinks.size) errors.push(...[...missingLinks].map(item => 'broken local link: ' + item));
if (errors.length) {
  console.error('Release SEO audit failed:');
  for (const item of errors) console.error('- ' + item);
  process.exitCode = 1;
} else {
  console.log('Release SEO audit passed: ' + canonicalUrls.size + ' indexable canonical pages, exact sitemap coverage, metadata, robots.txt and local links checked.');
}
