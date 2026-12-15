'use client';

import React, { useEffect, useRef, useState } from 'react';
import { savedPercent as calcSavedPercent } from '@/lib/tools';
import imageCompression from 'browser-image-compression';
import { Upload, Download, Loader2, Sparkles, Image as ImageIcon, CheckCircle, RotateCcw } from 'lucide-react';

export default function ImageCompressorView() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlsRef = useRef<string[]>([]);

  const trackUrl = (url: string) => { urlsRef.current.push(url); return url; };
  useEffect(() => () => urlsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPG or WebP image.');
      return;
    }
    setError(null);
    setOriginalFile(file);
    setOriginalUrl(trackUrl(URL.createObjectURL(file)));
    setLoading(true);
    setCompressedUrl(null);
    setCompressedSize(null);

    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.8,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
      });
      // Never hand back a larger file than the user gave us.
      const best = compressed.size < file.size ? compressed : file;
      setCompressedSize(best.size);
      setCompressedUrl(trackUrl(URL.createObjectURL(best)));
    } catch {
      setError('Compression failed for this image. Try a different file.');
    } finally {
      setLoading(false);
    }
  };

  // Generate a sample image locally on a canvas — no network fetch.
  const loadSampleImage = async () => {
    setLoading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1000;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, '#312e81');
      gradient.addColorStop(0.55, '#0f172a');
      gradient.addColorStop(1, '#065f46');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < 9000; i += 1) {
        ctx.fillStyle = `hsla(${Math.random() * 360}, 80%, 65%, 0.5)`;
        ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 3, 3);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('LocalForge sample', 80, 140);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Sample generation failed');
      await processFile(new File([blob], 'localforge-sample.png', { type: 'image/png' }));
    } catch {
      setLoading(false);
      setError('Could not generate the sample image in this browser.');
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const resetAll = () => {
    setOriginalFile(null);
    setOriginalUrl(null);
    setCompressedUrl(null);
    setCompressedSize(null);
  };

  const savedPercent = originalFile && compressedSize ? calcSavedPercent(originalFile.size, compressedSize) : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{error}</div>
      )}
      {!originalFile ? (
        <div className="space-y-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 sm:p-14 cursor-pointer transition-all duration-200 ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
                : 'border-slate-800 hover:border-indigo-500/60 bg-slate-950/40 hover:bg-slate-900/50'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 shadow-inner">
              <Upload className="w-6 h-6 animate-bounce" />
            </div>
            <span className="text-sm font-semibold text-white">Drag & drop your image here, or browse</span>
            <span className="text-xs text-slate-400 mt-1.5">Supports PNG, JPG, WebP (processed 100% locally in a Web Worker)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
              className="hidden"
            />
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <span className="text-xs text-slate-500">Want to test right now?</span>
            <button
              onClick={loadSampleImage}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30 flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Load Sample Test Image
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <ImageIcon className="w-5 h-5 text-indigo-400" />
              <div>
                <p className="text-sm font-semibold text-white">{originalFile.name}</p>
                <p className="text-xs text-slate-400">Processed via multi-threaded Web Worker</p>
              </div>
            </div>
            <button
              onClick={resetAll}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Compress Another
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
              <p className="text-xs font-medium text-slate-300">Running multi-threaded compression worker...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Before / After Comparison Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold uppercase tracking-wider">Original File</span>
                    <span className="text-rose-400 font-mono font-semibold">{(originalFile.size / 1024).toFixed(1)} KB</span>
                  </div>
                  {originalUrl && (
                    <div className="aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {/* Blob URL preview: next/image cannot optimise local object URLs. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={originalUrl} alt="Original" className="max-h-44 object-contain" />
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3 relative overflow-hidden">
                  <div className="absolute top-0 right-0 bg-emerald-500 text-slate-950 text-[10px] font-bold px-3 py-0.5 rounded-bl-lg uppercase tracking-wider">
                    Saved {savedPercent}%
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Compressed Output
                    </span>
                    <span className="text-emerald-400 font-mono font-semibold">
                      {compressedSize ? (compressedSize / 1024).toFixed(1) : 0} KB
                    </span>
                  </div>
                  {compressedUrl && (
                    <div className="aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={compressedUrl} alt="Compressed" className="max-h-44 object-contain" />
                    </div>
                  )}
                </div>
              </div>

              {/* Download Action */}
              {compressedUrl && (
                <div className="flex justify-end pt-2">
                  <a
                    href={compressedUrl}
                    download={`optimized-${originalFile.name}`}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                  >
                    <Download className="w-4 h-4" /> Download Optimized Image
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
