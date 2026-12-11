const FIXED = { 'EAN-13': 13, 'EAN-8': 8, 'UPC-A': 12, 'UPC-E': 8, 'ITF-14': 14 };
function checksum(digits) {
  let sum = 0; const values = digits.split('').map(Number);
  for (let i = 0; i < values.length; i++) sum += values[i] * ((digits.length - i) % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}
export function validateBarcode(value, format) {
  const raw = String(value ?? '').trim();
  if (!raw) return { valid: false, message: 'Enter a value to encode.' };
  if (format === 'ISBN') {
    const digits = raw.replace(/[-\s]/g, '');
    if (!/^\d{13}$/.test(digits) || !digits.startsWith('978') && !digits.startsWith('979')) return { valid: false, message: 'ISBN-13 needs 13 digits and starts with 978 or 979.' };
    return { valid: Number(digits.at(-1)) === checksum(digits.slice(0, -1)), message: Number(digits.at(-1)) === checksum(digits.slice(0, -1)) ? 'Valid ISBN-13 check digit.' : `Check digit should be ${checksum(digits.slice(0, -1))}.` };
  }
  if (FIXED[format]) {
    if (!/^\d+$/.test(raw)) return { valid: false, message: `${format} accepts digits only.` };
    const expected = FIXED[format];
    if (raw.length !== expected && raw.length !== expected - 1) return { valid: false, message: `${format} requires ${expected - 1} data digits (or ${expected} including check digit).` };
    if (raw.length === expected - 1) return { valid: true, message: `Valid length. Check digit: ${checksum(raw)} (will be appended by the encoder).` };
    const valid = Number(raw.at(-1)) === checksum(raw.slice(0, -1));
    return { valid, message: valid ? 'Valid check digit.' : `Invalid check digit. Expected ${checksum(raw.slice(0, -1))}.` };
  }
  if (format === 'Code 39' && !/^[0-9A-Z .\-$/+%]*$/.test(raw)) return { valid: false, message: 'Code 39 supports uppercase A–Z, digits and . - $ / + % space.' };
  if (format === 'Code 128' && !/^[\x20-\x7E]+$/.test(raw)) return { valid: false, message: 'Code 128 input must contain printable ASCII characters.' };
  if (format === 'ITF-14' && !/^\d+$/.test(raw)) return { valid: false, message: 'ITF-14 accepts digits only.' };
  return { valid: true, message: 'Input looks valid.' };
}
export function addCheckDigit(value, format) {
  const expected = FIXED[format];
  if (!expected) return value;
  const raw = String(value).trim();
  return raw.length === expected - 1 ? `${raw}${checksum(raw)}` : raw;
}
