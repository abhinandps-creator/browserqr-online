import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import QRCodeStyling from 'qr-code-styling';
import JsBarcode from 'jsbarcode';
import jsQR from 'jsqr';
import Papa from 'papaparse';
import JSZip from 'jszip';
import FileSaver from 'file-saver';
const { saveAs } = FileSaver;
import { jsPDF } from 'jspdf';
import { buildPayload, FIELD_DEFS, QR_TYPES } from '../lib/payloads.js';
import { addCheckDigit, validateBarcode } from '../lib/barcodes.js';

const STORE_KEY = 'browserqr-history-v1';
const DEFAULT_DATA = { url: 'https://browserqr.online', security: 'WPA', currency: 'Bitcoin' };
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function contrastRatio(a, b) {
  const lum = (hex) => {
    const rgb = hex.replace('#', '').match(/.{2}/g).map((v) => parseInt(v, 16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
function downloadDataUrl(dataUrl, name) {
  const link = document.createElement('a'); link.href = dataUrl; link.download = name; link.click();
}
function svgDataUrl(svg) { return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; }

export default function Studio({ initialMode = 'url', compact = false }) {
  const [mode, setMode] = useState(initialMode);
  const [data, setData] = useState({ ...DEFAULT_DATA });
  const [payload, setPayload] = useState('https://browserqr.online');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dotStyle, setDotStyle] = useState('rounded');
  const [eyeStyle, setEyeStyle] = useState('extra-rounded');
  const [foreground, setForeground] = useState('#101828');
  const [background, setBackground] = useState('#ffffff');
  const [gradient, setGradient] = useState(false);
  const [logo, setLogo] = useState('');
  const [transparent, setTransparent] = useState(false);
  const [size, setSize] = useState(1024);
  const [history, setHistory] = useState([]);
  const [scannerResult, setScannerResult] = useState('');
  const [barcodeMode, setBarcodeMode] = useState(false);
  const [barcodeValue, setBarcodeValue] = useState('590123412345');
  const [barcodeFormat, setBarcodeFormat] = useState('EAN-13');
  const [barcodeWidth, setBarcodeWidth] = useState(2);
  const [barcodeHeight, setBarcodeHeight] = useState(90);
  const [barcodeMargin, setBarcodeMargin] = useState(12);
  const [barcodeFontSize, setBarcodeFontSize] = useState(18);
  const [barcodeText, setBarcodeText] = useState(true);
  const [barcodeError, setBarcodeError] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const qrHost = useRef(null);
  const barcodeHost = useRef(null);
  const qrRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const contrast = useMemo(() => contrastRatio(foreground, background), [foreground, background]);
  const payloadResult = useMemo(() => { try { return { value: buildPayload(mode, data), error: '' }; } catch (e) { return { value: '', error: e.message }; } }, [mode, data]);
  const normalizedBarcode = useMemo(() => addCheckDigit(barcodeValue, barcodeFormat), [barcodeValue, barcodeFormat]);
  const barcodeValidation = useMemo(() => validateBarcode(barcodeValue, barcodeFormat), [barcodeValue, barcodeFormat]);

  useEffect(() => {
    try { setHistory(JSON.parse(localStorage.getItem(STORE_KEY) || '[]').slice(0, 25)); } catch { setHistory([]); }
  }, []);

  useEffect(() => {
    if (!qrHost.current) return;
    const code = new QRCodeStyling({
      width: 280, height: 280, type: 'svg', data: payload || ' ', margin: 12,
      qrOptions: { errorCorrectionLevel: logo ? 'H' : 'Q', mode: 'Byte' },
      image: logo || undefined, imageOptions: { hideBackgroundDots: true, imageSize: .22, margin: 5, crossOrigin: 'anonymous' },
      dotsOptions: { type: dotStyle, color: foreground, ...(gradient ? { gradient: { type: 'linear', rotation: 0, colorStops: [{ offset: 0, color: foreground }, { offset: 1, color: '#8b5cf6' }] } } : {}) },
      cornersSquareOptions: { type: eyeStyle, color: foreground },
      cornersDotOptions: { type: 'dot', color: foreground },
      backgroundOptions: { color: transparent ? 'rgba(0,0,0,0)' : background },
    });
    qrHost.current.replaceChildren(); code.append(qrHost.current); qrRef.current = code;
    return () => { qrHost.current?.replaceChildren(); };
  }, [payload, dotStyle, eyeStyle, foreground, background, gradient, logo, transparent]);

  useEffect(() => {
    if (!barcodeHost.current) return;
    barcodeHost.current.replaceChildren(); setBarcodeError('');
    if (!barcodeValidation.valid) { setBarcodeError(barcodeValidation.message); return; }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      const format = ({ 'EAN-13': 'EAN13', 'EAN-8': 'EAN8', 'UPC-A': 'UPC', 'UPC-E': 'UPCE', 'ITF-14': 'ITF14', 'Code 128': 'CODE128', 'Code 39': 'CODE39', ISBN: 'EAN13' })[barcodeFormat];
      JsBarcode(svg, normalizedBarcode, { format, lineColor: '#101828', background: '#ffffff', width: barcodeWidth, height: barcodeHeight, margin: barcodeMargin, fontSize: barcodeFontSize, displayValue: barcodeText, valid: (valid) => { if (!valid) setBarcodeError('The encoder rejected this input.'); } });
      barcodeHost.current.append(svg);
    } catch (e) { setBarcodeError(e.message || 'Could not render this barcode.'); }
  }, [barcodeValue, barcodeFormat, barcodeWidth, barcodeHeight, barcodeMargin, barcodeFontSize, barcodeText, normalizedBarcode, barcodeValidation.valid]);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); }, []);

  function updateField(key, value) { setData((current) => ({ ...current, [key]: value })); }
  function generate() {
    try {
      const next = buildPayload(mode, data); setPayload(next); setError(''); setNotice('QR content updated. This is a static code: its encoded content will not change after export.');
      const item = { id: crypto.randomUUID?.() || String(Date.now()), type: mode, label: QR_TYPES.find((x) => x.id === mode)?.label || mode, payload: next, createdAt: new Date().toISOString() };
      const updated = [item, ...history.filter((x) => x.payload !== next)].slice(0, 25); setHistory(updated); localStorage.setItem(STORE_KEY, JSON.stringify(updated));
    } catch (e) { setError(e.message); setNotice(''); }
  }
  async function exportQr(format) {
    if (!qrRef.current || !payload) return;
    try {
      if (format === 'svg') { const blob = await qrRef.current.getRawData('svg'); saveAs(blob, 'browserqr-code.svg'); }
      else {
        const blob = await qrRef.current.getRawData('png');
        const bitmap = await createImageBitmap(blob); const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
        const context = canvas.getContext('2d'); if (!transparent) { context.fillStyle = background; context.fillRect(0, 0, size, size); }
        context.drawImage(bitmap, 0, 0, size, size); canvas.toBlob((png) => png && saveAs(png, `browserqr-${size}px.png`), 'image/png'); bitmap.close();
      }
      setNotice(`${format.toUpperCase()} export prepared.`);
    } catch (e) { setError(`Export failed: ${e.message}`); }
  }
  async function verifyQr() {
    try {
      const raw = await qrRef.current.getRawData('png'); const bitmap = await createImageBitmap(raw);
      const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(bitmap, 0, 0);
      const image = context.getImageData(0, 0, canvas.width, canvas.height); const decoded = jsQR(image.data, image.width, image.height);
      setScannerResult(decoded?.data === payload ? 'Verified: the generated QR decodes to the exact payload.' : decoded ? 'A QR was decoded, but the content differs from the current payload.' : 'No readable QR found. Increase contrast, remove the logo or simplify the content.');
      bitmap.close();
    } catch (e) { setScannerResult(`Verification unavailable: ${e.message}`); }
  }
  function exportBarcode(format) {
    const svg = barcodeHost.current?.querySelector('svg'); if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    if (format === 'svg') saveAs(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), 'browserqr-barcode.svg');
    else { const image = new Image(); image.onload = () => { const canvas = document.createElement('canvas'); canvas.width = image.width * 3; canvas.height = image.height * 3; canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); canvas.toBlob((blob) => blob && saveAs(blob, 'browserqr-barcode.png')); }; image.src = svgDataUrl(xml); }
  }
  async function exportBulk(file) {
    if (!file) return;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async ({ data: rows, errors: parseErrors, meta }) => {
      if (parseErrors.length) { setError(`CSV error: ${parseErrors[0].message}`); return; }
      if (rows.length > 2000) { setError('Bulk generation is limited to 2,000 data rows per file.'); return; }
      const key = meta.fields?.find((field) => ['text','url','content','payload'].includes(field.toLowerCase())) || meta.fields?.[0];
      if (!key) { setError('CSV needs a header column named text, url, content or payload.'); return; }
      const zip = new JSZip(); let created = 0;
      for (const [index, row] of rows.entries()) {
        const value = String(row[key] ?? '').trim(); if (!value) continue;
        try {
          const instance = new QRCodeStyling({ width: 600, height: 600, type: 'svg', data: value, margin: 16, qrOptions: { errorCorrectionLevel: 'Q' }, dotsOptions: { color: '#101828', type: 'rounded' }, backgroundOptions: { color: '#ffffff' } });
          const blob = await instance.getRawData('svg'); const title = String(row.name || row.id || `qr-${String(index + 1).padStart(4, '0')}`).replace(/[^a-z0-9_-]+/gi, '-').slice(0, 64);
          zip.file(`${title || `qr-${index + 1}`}.svg`, blob); created++;
        } catch { /* Skip individual malformed rows and report the count. */ }
      }
      if (!created) { setError('No valid rows were found in the selected CSV.'); return; }
      const blob = await zip.generateAsync({ type: 'blob' }); saveAs(blob, 'browserqr-bulk-codes.zip'); setNotice(`Created ${created} SVG QR code(s) in a ZIP file.`); setError('');
    } });
  }
  function printPoster(title = 'SCAN ME') {
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(28); pdf.text(title, 105, 35, { align: 'center', maxWidth: 175 });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(11); pdf.text('Scan with your phone camera', 105, 46, { align: 'center' });
    qrRef.current?.getRawData('png').then((blob) => { const reader = new FileReader(); reader.onload = () => { pdf.addImage(reader.result, 'PNG', 45, 65, 120, 120); pdf.setFontSize(8); pdf.text('Created privately with BrowserQR.online', 105, 205, { align: 'center' }); pdf.save('browserqr-poster-a4.pdf'); }; reader.readAsDataURL(blob); });
  }
  async function startCamera() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is not supported in this browser.');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); streamRef.current = stream; videoRef.current.srcObject = stream; await videoRef.current.play(); setScannerActive(true);
      const scan = async () => {
        if (!streamRef.current || !videoRef.current || videoRef.current.readyState < 2) return;
        const video = videoRef.current; const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(video, 0, 0);
        if ('BarcodeDetector' in window) {
          try { const detector = new BarcodeDetector({ formats: ['qr_code'] }); const found = await detector.detect(canvas); if (found[0]) { setScannerResult(found[0].rawValue); stopCamera(); return; } } catch { /* fall back to jsQR */ }
        }
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height); const found = jsQR(pixels.data, pixels.width, pixels.height);
        if (found) { setScannerResult(found.data); stopCamera(); return; }
        requestAnimationFrame(scan);
      };
      requestAnimationFrame(scan);
    } catch (e) { setError(e.message || 'Could not start the camera.'); }
  }
  function stopCamera() { streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; setScannerActive(false); }
  async function readImage(file) {
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file); const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height; const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(bitmap, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height); const decoded = jsQR(pixels.data, pixels.width, pixels.height); setScannerResult(decoded?.data || 'No QR code was detected in this image.'); bitmap.close();
    } catch (e) { setError(`Could not read image: ${e.message}`); }
  }
  function exportHistory() { saveAs(new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' }), 'browserqr-history.json'); }
  function importHistory(file) {
    if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const parsed = JSON.parse(String(reader.result)); if (!Array.isArray(parsed)) throw new Error('Expected a JSON array.'); const safe = parsed.filter((x) => typeof x.payload === 'string' && x.payload.length < 10000).slice(0, 25); setHistory(safe); localStorage.setItem(STORE_KEY, JSON.stringify(safe)); setNotice(`Imported ${safe.length} history item(s).`); } catch (e) { setError(`Import failed: ${e.message}`); } }; reader.readAsText(file);
  }

  const fields = FIELD_DEFS[mode] || [];
  return <section id="studio" class="container studio-shell" style="padding:26px 0 0">
    <div class="surface" style="padding:18px;margin-bottom:18px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div><p class="eyebrow" style="margin:0 0 5px">Browser studio</p><h2 style="font-size:20px;letter-spacing:-.03em;margin:0">Create your code</h2></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class={`btn ${!barcodeMode ? 'btn-primary' : ''}`} onClick={() => setBarcodeMode(false)}>▦ QR code</button><button class={`btn ${barcodeMode ? 'btn-primary' : ''}`} onClick={() => setBarcodeMode(true)}>▥ Barcode</button></div>
      </div>
    </div>
    {barcodeMode ? <div class="tool-grid">
      <div class="surface" style="padding:22px">
        <div class="field" style="margin-bottom:18px"><label for="barcode-type">Barcode format</label><select id="barcode-type" value={barcodeFormat} onChange={(e) => setBarcodeFormat(e.currentTarget.value)}>{['EAN-13','EAN-8','UPC-A','UPC-E','Code 128','Code 39','ITF-14','ISBN'].map((x) => <option value={x}>{x}</option>)}</select></div>
        <div class="field" style="margin-bottom:14px"><label for="barcode-value">Barcode value</label><input id="barcode-value" value={barcodeValue} onInput={(e) => setBarcodeValue(e.currentTarget.value)} placeholder="Enter numbers or text" /></div>
        <p class={barcodeValidation.valid ? 'success' : 'danger'} style="font-size:12px;margin:-5px 0 16px">{barcodeValidation.message}</p>
        <div class="grid grid-cols-2 gap-4">
          <div class="field"><label for="bar-width">Bar width: {barcodeWidth}</label><input id="bar-width" type="range" min="1" max="4" value={barcodeWidth} onInput={(e) => setBarcodeWidth(Number(e.currentTarget.value))} /></div>
          <div class="field"><label for="bar-height">Height: {barcodeHeight}px</label><input id="bar-height" type="range" min="40" max="180" value={barcodeHeight} onInput={(e) => setBarcodeHeight(Number(e.currentTarget.value))} /></div>
          <div class="field"><label for="bar-margin">Margin: {barcodeMargin}px</label><input id="bar-margin" type="range" min="0" max="30" value={barcodeMargin} onInput={(e) => setBarcodeMargin(Number(e.currentTarget.value))} /></div>
          <div class="field"><label for="bar-font">Font size: {barcodeFontSize}px</label><input id="bar-font" type="range" min="10" max="28" value={barcodeFontSize} onInput={(e) => setBarcodeFontSize(Number(e.currentTarget.value))} /></div>
        </div>
        <label style="display:flex;gap:9px;align-items:center;font-size:13px;margin-top:16px"><input type="checkbox" checked={barcodeText} onChange={(e) => setBarcodeText(e.currentTarget.checked)} /> Show human-readable text</label>
        {barcodeError && <p class="danger" role="alert" style="font-size:13px">{barcodeError}</p>}
      </div>
      <aside class="surface tool-side" style="padding:22px;position:sticky;top:88px">
        <p class="eyebrow" style="margin:0 0 14px">Live preview</p><div style="min-height:180px;display:grid;place-items:center;overflow:auto"><div class="barcode-preview" ref={barcodeHost} role="img" aria-label="Generated barcode preview" /></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"><button class="btn btn-primary" onClick={() => exportBarcode('svg')} disabled={!barcodeValidation.valid}>Download SVG</button><button class="btn" onClick={() => exportBarcode('png')} disabled={!barcodeValidation.valid}>Download PNG</button></div>
        <p class="muted" style="font-size:12px;line-height:1.6;margin-top:14px">ISBN is encoded using EAN-13. Always verify retail barcode dimensions and quiet zones against your retailer or GS1 requirements before printing.</p>
      </aside>
    </div> : <div class="surface" style="padding:18px;margin-bottom:18px">
      <div class="tab-row" role="tablist" aria-label="QR code type">{QR_TYPES.map((item) => <button class="tab" role="tab" aria-selected={mode === item.id} onClick={() => { setMode(item.id); setError(''); }}>{item.icon} {item.label}</button>)}</div>
      {(mode === "upi" || mode === "sepa" || mode === "crypto") && <aside role="note" aria-live="polite" style="padding:12px 14px;margin:14px 0 4px;border:1px solid #f4d7a1;background:#fffbeb;border-radius:12px;color:#854d0e;font-size:13px;line-height:1.6"><strong>Payment safety check:</strong> BrowserQR only encodes the details you enter. Double-check the recipient name, UPI ID, IBAN or wallet address in your trusted payment app, and test-scan the QR before printing or sharing. Never treat a generated code as proof that a payment was sent or received.</aside>}
      <div class="tool-grid" style="margin-top:15px">
        <div style="padding:6px 5px 4px">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((field) => <div class="field" style={field.multiline ? { gridColumn: '1 / -1' } : {}}><label for={`field-${field.key}`}>{field.label}</label>{field.multiline ? <textarea id={`field-${field.key}`} placeholder={field.placeholder} value={data[field.key] || ''} onInput={(e) => updateField(field.key, e.currentTarget.value)} /> : field.type === 'select' ? <select id={`field-${field.key}`} value={data[field.key] || field.options[0]} onChange={(e) => updateField(field.key, e.currentTarget.value)}>{field.options.map((option) => <option value={option}>{option}</option>)}</select> : <input id={`field-${field.key}`} type={field.type || 'text'} placeholder={field.placeholder} value={data[field.key] || ''} onInput={(e) => updateField(field.key, e.currentTarget.value)} />}</div>)}
          </div>
          {mode === 'wifi' && <label style="display:flex;gap:9px;align-items:center;font-size:13px;margin-top:14px"><input type="checkbox" checked={!!data.hidden} onChange={(e) => updateField('hidden', e.currentTarget.checked)} /> Hidden network</label>}
          <div style="display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-top:20px"><button class="btn btn-primary" onClick={generate}>Generate QR code <span aria-hidden="true">→</span></button><span class="muted" style="font-size:12px">Generated locally in your browser</span></div>
          {error && <p class="danger" role="alert" style="font-size:13px;margin:12px 0 0">{error}</p>}
          {notice && <p class="success" role="status" style="font-size:12px;margin:10px 0 0">{notice}</p>}
        </div>
        <aside class="tool-side" style="background:#f9fafb;border:1px solid #eaecf0;border-radius:14px;padding:18px;position:relative">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><span style="font-size:13px;font-weight:700">Live preview</span><span class="pill">Static QR</span></div>
          <div class="preview-box"><div ref={qrHost} aria-label="Generated QR code preview" /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn btn-primary" onClick={() => exportQr('png')}>↓ PNG</button><button class="btn" onClick={() => exportQr('svg')}>↓ SVG</button></div>
          <div style="display:flex;gap:8px;align-items:center;margin-top:10px"><label for="png-size" class="muted" style="font-size:12px">PNG size</label><select id="png-size" value={size} onChange={(e) => setSize(Number(e.currentTarget.value))} style="flex:1;border:1px solid #d0d5dd;border-radius:8px;padding:6px;background:white;font-size:12px">{[512,1024,2048,3000,4000].map((n) => <option value={n}>{n}px</option>)}</select></div>
          <button class="btn" style="width:100%;margin-top:9px" onClick={verifyQr}>✓ Test scannability</button>
          {scannerResult && <p role="status" style="fontSize:12px;lineHeight:1.5;margin:10px 0 0;color:#475467">{scannerResult}</p>}
          <p class="muted" style="font-size:11px;line-height:1.55;margin:12px 0 0">For reliable scanning, keep a dark foreground on a light background and leave the quiet zone clear.</p>
        </aside>
      </div>
    </div>}
    {!barcodeMode && <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="surface" style="padding:20px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px"><div><p class="eyebrow" style="margin:0 0 4px">Appearance</p><h3 style="margin:0;font-size:16px">Customize your QR</h3></div><span class="pill">Pro controls · free</span></div>
        <div class="grid grid-cols-2 gap-4"><div class="field"><label for="dot-style">Dot style</label><select id="dot-style" value={dotStyle} onChange={(e) => setDotStyle(e.currentTarget.value)}>{['square','rounded','dots','classy','classy-rounded','extra-rounded'].map((x) => <option value={x}>{x}</option>)}</select></div><div class="field"><label for="eye-style">Corner style</label><select id="eye-style" value={eyeStyle} onChange={(e) => setEyeStyle(e.currentTarget.value)}>{['square','dot','extra-rounded'].map((x) => <option value={x}>{x}</option>)}</select></div>
          <div class="field"><label for="fg-color">Foreground</label><input id="fg-color" type="color" value={foreground} onInput={(e) => setForeground(e.currentTarget.value)} /></div><div class="field"><label for="bg-color">Background</label><input id="bg-color" type="color" value={background} onInput={(e) => setBackground(e.currentTarget.value)} /></div></div>
        <div style="display:flex;gap:20px;flex-wrap:wrap;margin-top:15px"><label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" checked={gradient} onChange={(e) => setGradient(e.currentTarget.checked)} /> Gradient dots</label><label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.currentTarget.checked)} /> Transparent PNG</label></div>
        <div class="field" style="margin-top:16px"><label for="logo-file">Center logo (PNG, SVG or WebP)</label><input id="logo-file" type="file" accept="image/png,image/svg+xml,image/webp" onChange={(e) => { const file = e.currentTarget.files?.[0]; if (file && file.size > 2 * 1024 * 1024) { setError('Logo must be 2 MB or smaller.'); return; } if (file) { const reader = new FileReader(); reader.onload = () => setLogo(String(reader.result)); reader.readAsDataURL(file); } else setLogo(''); }} /></div>
        {logo && <button class="btn" style="margin-top:9px" onClick={() => setLogo('')}>Remove logo</button>}
        <div class="notice" style="margin-top:16px">Logo mode raises QR error correction to H. A logo can still reduce reliability; use a small, high-contrast logo and test on multiple devices.</div>
      </div>
      <div class="surface" style="padding:20px"><p class="eyebrow" style="margin:0 0 4px">Scannability guard</p><h3 style="margin:0 0 16px;font-size:16px">Contrast & safety</h3>
        <div style="display:flex;align-items:end;justify-content:space-between"><div><span style="font-size:34px;font-weight:800;letter-spacing:-.05em">{contrast.toFixed(2)}:1</span><p class="muted" style="font-size:12px;margin:2px 0">WCAG contrast ratio</p></div><span class="pill" style={contrast >= 4.5 ? 'color:#027a48;border-color:#abefc6;background:#ecfdf3' : 'color:#b54708;border-color:#fedf89;background:#fffaeb'}>{contrast >= 4.5 ? 'Strong contrast' : 'Needs improvement'}</span></div>
        <div style="height:8px;border-radius:99px;background:#eaecf0;margin:13px 0 18px;overflow:hidden"><div style={{height:'100%',width:`${clamp((contrast / 7) * 100, 0, 100)}%`,background:contrast >= 4.5 ? '#12b76a' : '#f79009',borderRadius:99}} /></div>
        <p class="muted" style="font-size:13px;line-height:1.65">Use a dark foreground on a lighter background. This meter checks WCAG luminance contrast, not actual camera readability. Avoid inverted codes, low contrast, busy backgrounds and large center logos.</p>
        <div style="border-top:1px solid #eaecf0;padding-top:15px;margin-top:14px"><h4 style="font-size:13px;margin:0 0 9px">Print a ready-made poster</h4><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onClick={() => printPoster('SCAN ME')}>SCAN ME</button><button class="btn" onClick={() => printPoster('SCAN FOR FREE WI-FI')}>FREE WI-FI</button><button class="btn" onClick={() => printPoster('PAY VIA UPI')}>PAY VIA UPI</button></div><p class="muted" style="font-size:11px;margin:8px 0 0">A4 PDF with the current QR code.</p></div>
      </div>
    </div>}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4" style="margin-top:16px">
      <div class="surface" style="padding:20px"><p class="eyebrow" style="margin:0 0 4px">Bulk engine</p><h3 style="font-size:16px;margin:0 0 8px">CSV to QR ZIP</h3><p class="muted" style="font-size:13px;line-height:1.6">Upload a CSV with a <code>text</code>, <code>url</code>, <code>content</code> or <code>payload</code> column. Optional <code>name</code> or <code>id</code> values become filenames. Up to 2,000 rows.</p><div class="field"><label for="bulk-csv">CSV file</label><input id="bulk-csv" type="file" accept=".csv,text/csv" onChange={(e) => exportBulk(e.currentTarget.files?.[0])} /></div></div>
      <div class="surface" style="padding:20px"><p class="eyebrow" style="margin:0 0 4px">Local vault</p><h3 style="font-size:16px;margin:0 0 8px">Your recent codes <span class="pill">{history.length}/25</span></h3><p class="muted" style="font-size:12px;margin:0 0 12px">Saved on this device only. No account or cloud sync.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn" onClick={exportHistory}>Export JSON</button><label class="btn" for="history-import">Import JSON</label><input id="history-import" type="file" accept="application/json,.json" style="display:none" onChange={(e) => importHistory(e.currentTarget.files?.[0])} /><button class="btn" onClick={() => { setHistory([]); localStorage.removeItem(STORE_KEY); }}>Clear history</button></div>
        {history.length ? <div style="display:grid;gap:8px;max-height:180px;overflow:auto">{history.map((item) => <button class="btn" style="display:flex;justify-content:space-between;text-align:left" onClick={() => { setPayload(item.payload); setNotice('Restored from local history.'); }}><span>{item.label} <span class="muted">· {item.payload.slice(0, 34)}{item.payload.length > 34 ? '…' : ''}</span></span><span aria-hidden="true">↗</span></button>)}</div> : <p class="muted" style="font-size:12px">Your generated codes will appear here after you press Generate.</p>}
      </div>
    </div>
    {scannerActive && <div class="surface" style="padding:20px;margin-top:16px"><video ref={videoRef} playsInline muted style="width:100%;max-height:340px;background:#101828;border-radius:12px" /><button class="btn" onClick={stopCamera} style="margin-top:10px">Stop camera</button></div>}
    <div class="surface" style="padding:20px;margin-top:16px"><p class="eyebrow" style="margin:0 0 4px">Scanner & verifier</p><h3 style="font-size:16px;margin:0 0 12px">Read a QR code</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" onClick={startCamera}>Use camera</button><label class="btn" for="scan-image">Read image</label><input id="scan-image" type="file" accept="image/*" style="display:none" onChange={(e) => readImage(e.currentTarget.files?.[0])} /></div>{scannerResult && <p role="status" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;padding:12px;background:#f9fafb;border-radius:9px;margin-top:12px">{scannerResult}</p>}<p class="muted" style="font-size:11px;line-height:1.6;margin-bottom:0">Camera access requires HTTPS or localhost and your permission. Native BarcodeDetector support varies; jsQR is used as a fallback. No image is uploaded.</p></div>
  </section>;
}
