import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPayload } from './payloads.js';
import { addCheckDigit, validateBarcode } from './barcodes.js';

test('website URLs default to HTTPS', () => assert.equal(buildPayload('url', { url: 'example.com' }), 'https://example.com/'));
test('Wi-Fi payload uses standard WIFI prefix', () => assert.match(buildPayload('wifi', { ssid: 'Guest', password: 'secret', security: 'WPA' }), /^WIFI:T:WPA;/));
test('UPI payload contains VPA and currency', () => { const value = buildPayload('upi', { vpa: 'shop@bank', payee: 'Shop', amount: '12' }); assert.match(value, /pa=shop%40bank/); assert.match(value, /cu=INR/); });
test('invalid geo coordinates are rejected', () => assert.throws(() => buildPayload('geo', { lat: 120, lng: 0 }), /valid latitude/));
test('barcode check digit validation works', () => { const withDigit = addCheckDigit('590123412345', 'EAN-13'); assert.equal(withDigit, '5901234123457'); assert.equal(validateBarcode(withDigit, 'EAN-13').valid, true); });
test('invalid EAN length is rejected', () => assert.equal(validateBarcode('1234', 'EAN-13').valid, false));
