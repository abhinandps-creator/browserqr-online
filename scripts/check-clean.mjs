import { readdir, readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const root = 'dist';
const blocked = [
  'acscdn.com',
  'adcash.com',
  'ufpcdn.com',
  'googletagmanager.com',
  'google-analytics.com',
  'googlesyndication.com',
  'doubleclick.net',
  'adservice.google.com',
  'adsbygoogle.js',
  'adsterra.com',
  'propellerads.com',
  'monetag.com',
  'exoclick.com',
  'clickadu.com',
  'trafficstars.com',
  'taboola.com',
  'outbrain.com'
];
const extensions = new Set(['.html', '.js', '.mjs', '.css', '.json', '.txt']);
const files = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (extensions.has(extname(entry.name)) || entry.name === '_headers') files.push(path);
  }
}

await walk(root);
const findings = [];
for (const file of files) {
  const content = await readFile(file, 'utf8');
  for (const host of blocked) {
    if (content.toLowerCase().includes(host)) findings.push(`${file}: ${host}`);
  }
}
if (findings.length) {
  console.error('Unexpected advertising or tracking code found in production output:');
  for (const finding of findings) console.error(` - ${finding}`);
  process.exit(1);
}
console.log(`Clean-build check passed: scanned ${files.length} production files; no known ad-network or tag-manager references found.`);
