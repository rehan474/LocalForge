'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, ShieldCheck } from 'lucide-react';

export default function QrGeneratorView() {
  const [text, setText] = useState('https://github.com/rehan474/LocalForge');
  const [svg, setSvg] = useState('');
  const [pngUrl, setPngUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!text.trim()) {
      setSvg('');
      setPngUrl('');
      setError('Enter a URL or text to generate a QR code.');
      return;
    }
    Promise.all([
      QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }),
      QRCode.toDataURL(text, { width: 512, margin: 1, errorCorrectionLevel: 'M' }),
    ])
      .then(([svgMarkup, dataUrl]) => {
        if (cancelled) return;
        setSvg(svgMarkup);
        setPngUrl(dataUrl);
        setError(null);
      })
      .catch(() => {
        if (!cancelled) setError('Content is too long to encode in a QR code. Shorten it and try again.');
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  const svgDownload = svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : '';

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6 items-center">
        <div className="space-y-4">
          <div>
            <label htmlFor="qr-content" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              QR Code Content (URL or Text)
            </label>
            <textarea
              id="qr-content"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full h-32 p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
              placeholder="Enter link or text..."
            />
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Generated locally in your browser — your content is never sent to a QR API.
          </p>
          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>

        <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="w-48 h-48 bg-white p-3 rounded-xl flex items-center justify-center shadow-lg">
            {svg ? (
              // QRCode.toString output is generated locally from the input above.
              <div className="w-full h-full [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: svg }} />
            ) : (
              <span className="text-xs text-slate-500">No QR code</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 w-full">
            <a
              href={svgDownload || undefined}
              download="localforge-qrcode.svg"
              aria-disabled={!svg}
              className={`py-2.5 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 ${svg ? 'bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/20' : 'bg-slate-800 pointer-events-none opacity-50'}`}
            >
              <Download className="w-4 h-4" /> SVG
            </a>
            <a
              href={pngUrl || undefined}
              download="localforge-qrcode.png"
              aria-disabled={!pngUrl}
              className={`py-2.5 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 ${pngUrl ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' : 'bg-slate-800 pointer-events-none opacity-50'}`}
            >
              <Download className="w-4 h-4" /> PNG
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
