export const QR_TYPES = [
  { id: 'url', label: 'Website', icon: '↗' }, { id: 'wifi', label: 'Wi-Fi', icon: '⌁' },
  { id: 'vcard', label: 'Contact', icon: '♙' }, { id: 'upi', label: 'UPI', icon: '₹' },
  { id: 'whatsapp', label: 'WhatsApp', icon: '◉' }, { id: 'sms', label: 'SMS', icon: '✉' },
  { id: 'email', label: 'Email', icon: '＠' }, { id: 'event', label: 'Event', icon: '▦' },
  { id: 'geo', label: 'Location', icon: '⌖' }, { id: 'sepa', label: 'SEPA', icon: '€' },
  { id: 'crypto', label: 'Crypto', icon: '₿' }, { id: 'text', label: 'Text', icon: 'T' },
];

const clean = (value) => String(value ?? '').trim();
const escapeVCard = (value) => clean(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const icsDate = (value) => clean(value).replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function buildPayload(type, data) {
  const v = (key) => clean(data[key]);
  switch (type) {
    case 'url': {
      const raw = v('url');
      if (!raw) throw new Error('Enter a website URL.');
      let url;
      try { url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { throw new Error('Enter a valid website URL.'); }
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP and HTTPS URLs are supported.');
      return url.toString();
    }
    case 'wifi':
      if (!v('ssid')) throw new Error('Enter the Wi-Fi network name (SSID).');
      return `WIFI:T:${v('security') || 'WPA'};S:${v('ssid').replace(/[\\;,:]/g, '\\$&')};P:${v('password').replace(/[\\;,:]/g, '\\$&')};H:${data.hidden ? 'true' : 'false'};;`;
    case 'vcard': {
      if (!v('name')) throw new Error('Enter a contact name.');
      const [first, ...rest] = v('name').split(/\s+/);
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${escapeVCard(rest.join(' '))};${escapeVCard(first)};;;`, `FN:${escapeVCard(v('name'))}`];
      for (const [key, label] of [['org','ORG'],['title','TITLE'],['phone','TEL;TYPE=CELL'],['email','EMAIL'],['website','URL'],['address','ADR;TYPE=WORK']]) if (v(key)) lines.push(`${label}:${escapeVCard(v(key))}`);
      lines.push('END:VCARD'); return lines.join('\r\n');
    }
    case 'upi': {
      if (!v('vpa')) throw new Error('Enter a UPI ID, for example name@bank.');
      const params = new URLSearchParams({ pa: v('vpa'), pn: v('payee') || 'Payment', cu: 'INR' });
      if (v('amount')) { const amount = Number(v('amount')); if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid amount greater than zero.'); params.set('am', amount.toFixed(2)); }
      if (v('note')) params.set('tn', v('note'));
      return `upi://pay?${params.toString()}`;
    }
    case 'whatsapp': {
      const phone = v('phone').replace(/\D/g, ''); if (!phone) throw new Error('Enter a WhatsApp number including country code.');
      const url = new URL(`https://wa.me/${phone}`); if (v('message')) url.searchParams.set('text', v('message')); return url.toString();
    }
    case 'sms': {
      if (!v('phone')) throw new Error('Enter a phone number.');
      return `smsto:${v('phone')}${v('message') ? `:${v('message')}` : ''}`;
    }
    case 'email': {
      if (!v('email') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) throw new Error('Enter a valid email address.');
      const params = new URLSearchParams(); if (v('subject')) params.set('subject', v('subject')); if (v('message')) params.set('body', v('message'));
      return `mailto:${v('email')}${params.size ? `?${params}` : ''}`;
    }
    case 'event': {
      if (!v('eventTitle') || !v('start')) throw new Error('Add an event title and start date/time.');
      const start = new Date(v('start')); const end = v('end') ? new Date(v('end')) : new Date(start.getTime() + 60 * 60 * 1000);
      if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf()) || end <= start) throw new Error('Check the event start and end times.');
      const fmt = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      return ['BEGIN:VEVENT', `SUMMARY:${escapeVCard(v('eventTitle'))}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`, ...(v('location') ? [`LOCATION:${escapeVCard(v('location'))}`] : []), ...(v('description') ? [`DESCRIPTION:${escapeVCard(v('description'))}`] : []), 'END:VEVENT'].join('\r\n');
    }
    case 'geo': {
      const lat = Number(v('lat')); const lng = Number(v('lng'));
      if (!v('lat') || !v('lng') || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) throw new Error('Enter valid latitude (−90 to 90) and longitude (−180 to 180).');
      return `geo:${lat},${lng}`;
    }
    case 'sepa': {
      if (!v('name') || !v('iban')) throw new Error('Enter the recipient name and IBAN.');
      if (!/^([A-Z]{2}\d{2}[A-Z0-9]{11,30})$/i.test(v('iban').replace(/\s/g, ''))) throw new Error('Check the IBAN format.');
      const amount = v('amount') ? `EUR${Number(v('amount')).toFixed(2)}` : '';
      return ['BCD','002','1','SCT',v('bic').toUpperCase(),v('name'),v('iban').replace(/\s/g,''),amount,v('purpose'),v('reference'),v('note')].join('\n');
    }
    case 'crypto': {
      if (!v('address')) throw new Error('Enter a wallet address.');
      if (v('currency') === 'Ethereum') { if (!/^0x[a-fA-F0-9]{40}$/.test(v('address'))) throw new Error('Enter a valid-looking Ethereum address.'); return `ethereum:${v('address')}${v('amount') ? `?value=${v('amount')}` : ''}`; }
      if (v('currency') === 'Bitcoin') { if (!/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{20,80}$/.test(v('address'))) throw new Error('Enter a valid-looking Bitcoin address.'); return `bitcoin:${v('address')}${v('amount') ? `?amount=${encodeURIComponent(v('amount'))}` : ''}`; }
      throw new Error('Choose Bitcoin or Ethereum.');
    }
    case 'text': if (!v('text')) throw new Error('Enter the text to encode.'); return v('text');
    default: throw new Error('Choose a supported QR type.');
  }
}

export const FIELD_DEFS = {
  url: [{key:'url',label:'Website URL',placeholder:'https://example.com',type:'url'}],
  wifi: [{key:'ssid',label:'Network name (SSID)',placeholder:'Your Wi-Fi name'},{key:'password',label:'Password',placeholder:'Network password',type:'password'},{key:'security',label:'Security',type:'select',options:['WPA','WEP','nopass']}],
  vcard: [{key:'name',label:'Full name',placeholder:'Alex Morgan'},{key:'phone',label:'Phone',placeholder:'+1 555 0100',type:'tel'},{key:'email',label:'Email',placeholder:'alex@example.com',type:'email'},{key:'org',label:'Organization',placeholder:'Company name'},{key:'title',label:'Job title',placeholder:'Product designer'},{key:'website',label:'Website',placeholder:'https://example.com'},{key:'address',label:'Address',placeholder:'Street, city, country'}],
  upi: [{key:'vpa',label:'UPI ID',placeholder:'name@bank'},{key:'payee',label:'Payee name',placeholder:'Store name'},{key:'amount',label:'Amount (INR, optional)',placeholder:'250',type:'number'},{key:'note',label:'Payment note',placeholder:'Order 123'}],
  whatsapp: [{key:'phone',label:'Phone with country code',placeholder:'919876543210'},{key:'message',label:'Pre-filled message',placeholder:'Hi! I would like to know more.'}],
  sms: [{key:'phone',label:'Phone number',placeholder:'+1 555 0100',type:'tel'},{key:'message',label:'Message',placeholder:'Your message'}],
  email: [{key:'email',label:'Email address',placeholder:'hello@example.com',type:'email'},{key:'subject',label:'Subject',placeholder:'Hello'},{key:'message',label:'Message',placeholder:'Write a message',multiline:true}],
  event: [{key:'eventTitle',label:'Event title',placeholder:'Product launch'},{key:'start',label:'Start date & time',type:'datetime-local'},{key:'end',label:'End date & time',type:'datetime-local'},{key:'location',label:'Location',placeholder:'Venue or address'},{key:'description',label:'Description',placeholder:'Event details',multiline:true}],
  geo: [{key:'lat',label:'Latitude',placeholder:'37.7749',type:'number'},{key:'lng',label:'Longitude',placeholder:'-122.4194',type:'number'}],
  sepa: [{key:'name',label:'Recipient name',placeholder:'Recipient'},{key:'iban',label:'IBAN',placeholder:'DE89370400440532013000'},{key:'bic',label:'BIC (optional)',placeholder:'COBADEFFXXX'},{key:'amount',label:'Amount in EUR (optional)',placeholder:'12.50',type:'number'},{key:'purpose',label:'Purpose code (optional)',placeholder:'GDDS'},{key:'reference',label:'Reference (optional)',placeholder:'Invoice 1001'},{key:'note',label:'Remittance info',placeholder:'Payment note'}],
  crypto: [{key:'currency',label:'Currency',type:'select',options:['Bitcoin','Ethereum']},{key:'address',label:'Wallet address',placeholder:'Wallet address'},{key:'amount',label:'Amount (optional)',placeholder:'0.01'}],
  text: [{key:'text',label:'Text to encode',placeholder:'Type anything you want to share…',multiline:true}],
};
