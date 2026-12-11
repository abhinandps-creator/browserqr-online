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

test('EAN-13 known check digit is calculated correctly', () => {
  assert.equal(addCheckDigit('400638133393', 'EAN-13'), '4006381333931');
  assert.equal(validateBarcode('4006381333931', 'EAN-13').valid, true);
});
test('EAN-8 known check digit is calculated correctly', () => {
  assert.equal(addCheckDigit('9638507', 'EAN-8'), '96385074');
  assert.equal(validateBarcode('96385074', 'EAN-8').valid, true);
});
test('UPC-A uses the correct GS1 check digit', () => {
  assert.equal(addCheckDigit('03600029145', 'UPC-A'), '036000291452');
  assert.equal(validateBarcode('036000291452', 'UPC-A').valid, true);
});
test('Code 128 and Code 39 validation rejects unsupported input', () => {
  assert.equal(validateBarcode('HELLO-123', 'Code 128').valid, true);
  assert.equal(validateBarcode('lowercase', 'Code 39').valid, false);
});
