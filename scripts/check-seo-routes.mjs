import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const routes = [
'wifi-qr-code-generator','upi-payment-qr-code-generator','vcard-digital-business-card-qr',
'whatsapp-link-qr-generator','svg-vector-qr-code-for-print','bulk-qr-code-generator-csv',
'code-128-barcode-generator','ean-13-retail-barcode-maker','qr-code-with-logo-transparent-png',
'restaurant-menu-pdf-qr-static','sms-qr-code-generator','email-qr-code-generator',
'event-ticket-qr-code-generator','location-gps-qr-code-generator','plain-text-qr-code-generator',
'bitcoin-payment-qr-code-generator','phone-call-qr-code-generator','calendar-event-qr-code-generator',
'gs1-retail-barcode-guide','terms-of-service','disclaimer'
];
for (const slug of routes) {
  const path = resolve('dist', slug, 'index.html');
  try {
    const html = await readFile(path, 'utf8');
    if (!/<h1[\s>]/i.test(html) || !/<title>[^<]+<\/title>/.test(html) || !html.includes('application/ld+json')) {
      throw new Error('missing static title, H1 or JSON-LD');
    }
  } catch (error) {
    console.error(`SEO route check failed: /${slug}/: ${error.message}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(`Verified ${routes.length} static SEO routes.`);
