'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FileText, Upload, Download, Loader2, Sparkles } from 'lucide-react';
import { buildDocx, extractDocxParagraphs, paragraphsToPdfBytes } from '@/lib/tools';

export default function WordToPdfView() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [paragraphCount, setParagraphCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const processWord = async (wordFile: File) => {
    if (!wordFile.name.toLowerCase().endsWith('.docx')) {
      setError('Please select a .docx file (legacy .doc is not supported).');
      return;
    }
    setFile(wordFile);
    setLoading(true);
    setError(null);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setPdfBlobUrl(null);
    try {
      const bytes = new Uint8Array(await wordFile.arrayBuffer());
      const paragraphs = await extractDocxParagraphs(bytes);
      setParagraphCount(paragraphs.length);
      const title = wordFile.name.replace(/\.[^/.]+$/, '');
      const pdfBytes = await paragraphsToPdfBytes(title, paragraphs);
      const url = URL.createObjectURL(new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' }));
      urlRef.current = url;
      setPdfBlobUrl(url);
    } catch {
      setError('Could not read this .docx — it may be corrupted or not a real Word document.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = async () => {
    const bytes = await buildDocx([
      'LocalForge sample contract',
      'This paragraph was read out of a real .docx file and rendered into this PDF entirely in your browser.',
      'No file was uploaded anywhere.',
    ]);
    await processWord(new File([bytes as unknown as BlobPart], 'sample-contract.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }));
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
            <span className="text-sm font-semibold text-white">Select a Word document (.docx) to convert to PDF</span>
            <span className="text-xs text-slate-400 mt-1">Paragraph text is rendered locally; complex formatting is simplified</span>
            <input ref={fileInputRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => e.target.files?.[0] && processWord(e.target.files[0])} className="hidden" />
          </div>
          <div className="flex justify-center">
            <button onClick={loadSample} className="px-3.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Load Sample Word File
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
                  {paragraphCount === null ? 'Reading document…' : `${paragraphCount} paragraphs rendered to PDF`}
                </p>
              </div>
            </div>
            <button onClick={() => { setFile(null); setPdfBlobUrl(null); setParagraphCount(null); }} className="text-xs text-rose-400 hover:text-rose-300">Convert Another</button>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-indigo-400">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium text-slate-300">Rendering PDF locally…</span>
            </div>
          ) : (
            pdfBlobUrl && (
              <div className="flex justify-end">
                <a href={pdfBlobUrl} download={`${file.name.replace(/\.[^/.]+$/, '')}-converted.pdf`} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-600/20">
                  <Download className="w-4 h-4" /> Download Converted PDF
                </a>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
