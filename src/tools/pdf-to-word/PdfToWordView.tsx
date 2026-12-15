'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { FileText, Upload, Download, Loader2, Sparkles } from 'lucide-react';
import { buildDocx, extractPdfText } from '@/lib/tools';

export default function PdfToWordView() {
  const [file, setFile] = useState<File | null>(null);
  const [wordBlobUrl, setWordBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [extractedLines, setExtractedLines] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const processPdf = async (pdfFile: File) => {
    if (pdfFile.type !== 'application/pdf' && !pdfFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    setFile(pdfFile);
    setLoading(true);
    setError(null);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setWordBlobUrl(null);
    try {
      const bytes = new Uint8Array(await pdfFile.arrayBuffer());
      const { pageCount: count, pages } = await extractPdfText(bytes);
      setPageCount(count);
      const paragraphs: string[] = [];
      pages.forEach((pageText, index) => {
        if (count > 1) paragraphs.push(`— Page ${index + 1} —`);
        if (pageText) paragraphs.push(...pageText.split('\n'));
        else paragraphs.push('(No extractable text on this page — it may be scanned or image-based.)');
      });
      setExtractedLines(paragraphs.length);
      const docx = await buildDocx(paragraphs);
      const blob = new Blob([docx as unknown as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setWordBlobUrl(url);
    } catch {
      setError('Could not parse this PDF — it may be corrupted or password-protected.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = async () => {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    page.drawText('LocalForge sample PDF', { x: 50, y: 750, size: 18 });
    page.drawText('This text is extracted locally and written into a real .docx file.', { x: 50, y: 715, size: 12 });
    const bytes = await pdfDoc.save();
    await processPdf(new File([bytes as unknown as BlobPart], 'sample-document.pdf', { type: 'application/pdf' }));
  };

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}
      {!file ? (
        <div className="space-y-4">
          <div onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-indigo-500/60 rounded-2xl p-12 cursor-pointer bg-slate-950/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold text-white">Select a PDF file to convert to Word (.docx)</span>
            <span className="text-xs text-slate-400 mt-1">Text is extracted locally; layout and images are not preserved</span>
            <input ref={fileInputRef} type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && processPdf(e.target.files[0])} className="hidden" />
          </div>
          <div className="flex justify-center">
            <button onClick={loadSample} className="px-3.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Load Sample PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-indigo-400" />
              <div>
                <p className="text-sm font-semibold text-white">{file.name}</p>
                <p className="text-xs text-slate-400">
                  {pageCount === null ? 'Parsing…' : `${pageCount} page${pageCount === 1 ? '' : 's'} · ${extractedLines} text lines extracted`}
                </p>
              </div>
            </div>
            <button onClick={() => { setFile(null); setWordBlobUrl(null); setPageCount(null); }} className="text-xs text-rose-400 hover:text-rose-300">Convert Another</button>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-indigo-400">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium text-slate-300">Extracting text and building .docx locally…</span>
            </div>
          ) : (
            wordBlobUrl && (
              <div className="flex justify-end">
                <a href={wordBlobUrl} download={`${file.name.replace(/\.[^/.]+$/, '')}-converted.docx`} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
                  <Download className="w-4 h-4" /> Download Word Document (.docx)
                </a>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
