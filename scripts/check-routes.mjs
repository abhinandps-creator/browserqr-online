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
if (missing.length) {
  console.error('Internal link audit failed:');
  for (const item of missing) console.error('- ' + item.from + ': ' + item.target + ' (' + item.reason + ')');
  process.exitCode = 1;
} else {
  console.log('Internal link audit passed: ' + htmlFiles.length + ' HTML pages checked.');
}
