const FIXED = { 'EAN-13': 13, 'EAN-8': 8, 'UPC-A': 12, 'UPC-E': 8, 'ITF-14': 14 };

function checksum(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const fromRight = digits.length - 1 - i;
    sum += Number(digits[i]) * (fromRight % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

function expandUpce(value) {
  const digits = String(value).replace(/[-\\s]/g, '');
  if (!/^\\d{7,8}$/.test(digits)) return null;
  const ns = digits[0];
  const [a,b,c,d,e,f] = digits.slice(1,7);
  let manufacturer;
  let product;
  if (f === '0' || f === '1' || f === '2') {
    manufacturer = a + b + f;
    product = '0000' + c + d + e;
  } else if (f === '3') {
    manufacturer = a + b + c;
    product = '00000' + d + e;
  } else if (f === '4') {
    manufacturer = a + b + c + d;
    product = '00000' + e;
  } else {
    manufacturer = a + b + c + d + e;
    product = '0000' + f;
  }
  return ns + manufacturer.padEnd(5, '0').slice(0, 5) + product.padStart(5, '0').slice(-5);
}

export function validateBarcode(value, format) {
  const raw = String(value ?? '').trim();
  if (!raw) return { valid: false, message: 'Enter a value to encode.' };

  if (format === 'ISBN') {
    const digits = raw.replace(/[-\\s]/g, '');
    if (!/^\\d{13}$/.test(digits) || (!digits.startsWith('978') && !digits.startsWith('979'))) {
      return { valid: false, message: 'ISBN-13 needs 13 digits and starts with 978 or 979.' };
    }
    const valid = Number(digits.at(-1)) === checksum(digits.slice(0, -1));
    return { valid, message: valid ? 'Valid ISBN-13 check digit.' : `Check digit should be ${checksum(digits.slice(0, -1))}.` };
  }

  if (format === 'UPC-E') {
    const digits = raw.replace(/[-\\s]/g, '');
    if (!/^\\d{7,8}$/.test(digits)) return { valid: false, message: 'UPC-E requires 7 data digits or 8 digits including the check digit.' };
    const expanded = expandUpce(digits);
    if (!expanded) return { valid: false, message: 'Enter a valid UPC-E value.' };
    if (digits.length === 7) return { valid: true, message: `Valid length. Check digit: ${checksum(expanded)} (will be appended by the encoder).` };
    const valid = Number(digits.at(-1)) === checksum(expanded);
    return { valid, message: valid ? 'Valid UPC-E check digit.' : `Invalid check digit. Expected ${checksum(expanded)}.` };
  }

  if (FIXED[format]) {
    if (!/^\\d+$/.test(raw)) return { valid: false, message: `${format} accepts digits only.` };
    const expected = FIXED[format];
    if (raw.length !== expected && raw.length !== expected - 1) return { valid: false, message: `${format} requires ${expected - 1} data digits (or ${expected} including check digit).` };
    if (raw.length === expected - 1) return { valid: true, message: `Valid length. Check digit: ${checksum(raw)} (will be appended by the encoder).` };
    const valid = Number(raw.at(-1)) === checksum(raw.slice(0, -1));
    return { valid, message: valid ? 'Valid check digit.' : `Invalid check digit. Expected ${checksum(raw.slice(0, -1))}.` };
  }

  if (format === 'Code 39' && !/^[0-9A-Z .\\-$/+%]+$/.test(raw)) return { valid: false, message: 'Code 39 supports uppercase A–Z, digits and . - $ / + % space.' };
  if (format === 'Code 128' && !/^[\\x20-\\x7E]+$/.test(raw)) return { valid: false, message: 'Code 128 input must contain printable ASCII characters.' };
  return { valid: true, message: 'Input looks valid.' };
}

export function addCheckDigit(value, format) {
  const raw = String(value ?? '').trim();
  if (format === 'UPC-E' && raw.replace(/[-\\s]/g, '').length === 7) {
    const digits = raw.replace(/[-\\s]/g, '');
    const expanded = expandUpce(digits);
    return expanded ? digits + checksum(expanded) : raw;
  }
  const expected = FIXED[format];
  if (!expected) return raw;
  const digits = raw.replace(/[-\\s]/g, '');
  return digits.length === expected - 1 ? digits + checksum(digits) : digits;
}
