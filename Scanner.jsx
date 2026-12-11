import { useEffect, useRef, useState } from 'preact/hooks';
import jsQR from 'jsqr';

export default function Scanner() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);
  function stop() { streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; setRunning(false); }
  async function start() {
    setError(''); setResult('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream; videoRef.current.srcObject = stream; await videoRef.current.play(); setRunning(true);
      const tick = async () => {
        if (!streamRef.current || videoRef.current.readyState < 2) return;
        const video = videoRef.current; const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(video, 0, 0);
        if ('BarcodeDetector' in window) { try { const d = new BarcodeDetector({ formats: ['qr_code'] }); const codes = await d.detect(canvas); if (codes[0]) { setResult(codes[0].rawValue); stop(); return; } } catch { /* Browser implementation unavailable; use jsQR. */ } }
        const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height); const code = jsQR(data, width, height);
        if (code) { setResult(code.data); stop(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch (e) { setError(e.message || 'Unable to access the camera. Check browser permissions and HTTPS.'); }
  }
  async function decode(file) {
    if (!file) return; setError(''); setResult('');
    try { const bitmap = await createImageBitmap(file); const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height; const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(bitmap, 0, 0); const image = ctx.getImageData(0, 0, canvas.width, canvas.height); const code = jsQR(image.data, image.width, image.height); setResult(code?.data || 'No QR code found in this image.'); bitmap.close(); }
    catch (e) { setError(e.message || 'Could not decode the selected image.'); }
  }
  return <div class="surface" style="padding:22px">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><div><p class="eyebrow" style="margin:0 0 5px">Private scanner</p><h2 style="font-size:20px;margin:0">Scan a QR code</h2></div><span class="pill">On-device decoding</span></div>
    <p class="muted" style="font-size:13px;line-height:1.65;margin:10px 0 18px">Use your device camera or choose an image. The image is decoded in this browser; nothing is uploaded.</p>
    <video ref={videoRef} playsInline muted style="display:block;width:100%;max-height:360px;background:#101828;object-fit:contain;border-radius:12px" />
    <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:14px"><button class="btn btn-primary" onClick={start} disabled={running}>Start camera</button><button class="btn" onClick={stop} disabled={!running}>Stop camera</button><label class="btn" for="scanner-image">Choose image</label><input id="scanner-image" type="file" accept="image/*" style="display:none" onChange={(e) => decode(e.currentTarget.files?.[0])} /></div>
    {error && <p role="alert" class="danger" style="font-size:13px">{error}</p>}
    {result && <div style="background:#f9fafb;border:1px solid #eaecf0;border-radius:12px;padding:16px;margin-top:16px"><p class="eyebrow" style="margin:0 0 8px">Decoded content</p><p style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;margin:0 0 12px">{result}</p><button class="btn" onClick={() => navigator.clipboard?.writeText(result)}>Copy result</button></div>}
    <p class="muted" style="font-size:11px;line-height:1.6;margin:15px 0 0">Camera access requires a secure context (HTTPS or localhost) and permission. QR decoding uses native BarcodeDetector when supported and jsQR as a fallback.</p>
  </div>;
}
