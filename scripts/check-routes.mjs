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

const missing = [];
const seen = new Set();
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const attrs = [...html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)];
  for (const match of attrs) {
    const raw = match[1].trim();
    if (!raw || /^(?:#|https?:|mailto:|tel:|javascript:|data:|blob:|\/\/)/i.test(raw)) continue;
    let pathname;
    try { pathname = decodeURIComponent(new URL(raw, 'https://browserqr.invalid').pathname); }
    catch { missing.push({ from: path.relative(root, file), target: raw, reason: 'invalid URL' }); continue; }
    const target = path.resolve(root, '.' + (pathname.startsWith('/') ? pathname : '/' + pathname));
    if (!target.startsWith(root)) { missing.push({ from: path.relative(root, file), target: raw, reason: 'path escapes output directory' }); continue; }
    const candidates = path.extname(target)
      ? [target]
      : pathname.endsWith('/')
        ? [path.join(target, 'index.html')]
        : [path.join(target, 'index.html'), target + '.html'];
    let found = false;
    for (const candidate of candidates) { try { await access(candidate); found = true; break; } catch {} }
    if (!found) {
      const key = path.relative(root, file) + ' -> ' + raw;
      if (!seen.has(key)) { seen.add(key); missing.push({ from: path.relative(root, file), target: raw, reason: 'target not found in dist' }); }
    }
  }
}

// Sitemap is a release requirement: validate both generated XML files and canonical URLs.
for (const file of ['sitemap-index.xml', 'sitemap-0.xml']) {
  try {
    const xml = await readFile(path.join(root, file), 'utf8');
    if (!xml.includes('<?xml') || !xml.includes('<loc>')) {
      missing.push({ from: file, target: file, reason: 'missing XML declaration or loc entries' });
    }
    if (xml.includes('localhost') || xml.includes('127.0.0.1') || xml.includes('www.browserqr.online')) {
      missing.push({ from: file, target: file, reason: 'non-canonical host in sitemap' });
    }
    if (file === 'sitemap-0.xml' && /\/404(?:\.html)?\/?</i.test(xml)) {
      missing.push({ from: file, target: '/404', reason: 'not-found page must not be indexed' });
    }
  } catch {
    missing.push({ from: file, target: file, reason: 'generated sitemap file is missing' });
  }
}


const worker = await readFile(path.resolve('src/worker.js'), 'utf8').catch(() => '');
if (!worker.includes("url.pathname === '/sitemap.xml'") || !worker.includes("url.pathname = '/sitemap-index.xml'")) {
  missing.push({ from: 'src/worker.js', target: '/sitemap.xml', reason: 'legacy sitemap redirect is not configured' });
}
const wrangler = await readFile(path.resolve('wrangler.jsonc'), 'utf8').catch(() => '');
for (const host of ['browserqr.online/*', 'www.browserqr.online/*']) {
  if (!wrangler.includes(host)) missing.push({ from: 'wrangler.jsonc', target: host, reason: 'canonical hostname route is missing' });
}

const robots = await readFile(path.join(root, 'robots.txt'), 'utf8').catch(() => '');
if (!robots.includes('Sitemap: https://browserqr.online/sitemap-index.xml')) {
  missing.push({ from: 'robots.txt', target: 'sitemap-index.xml', reason: 'robots.txt sitemap declaration missing or incorrect' });
}

if (missing.length) {
  console.error('Release audit failed:');
  for (const item of missing) console.error('- ' + item.from + ': ' + item.target + ' (' + item.reason + ')');
  process.exitCode = 1;
} else {
  console.log('Release audit passed: ' + htmlFiles.length + ' HTML pages, sitemap index, sitemap URLs and robots.txt checked.');
}
