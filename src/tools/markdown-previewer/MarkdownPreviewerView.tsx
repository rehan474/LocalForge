'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { renderMarkdown } from '@/lib/tools';

const SAMPLE_MD = `# LocalForge Markdown Studio

Welcome to the **LocalForge** live markdown compiler.

### Features
- 100% client-side processing
- Zero server uploads
- Instant HTML export

> Privacy is not an option, and it shouldn't be the price we accept for using the internet.

Inline \`code\`, [links](https://github.com/rehan474/LocalForge), headings, lists and quotes are supported. Raw HTML is escaped for safety.
`;

export default function MarkdownPreviewerView() {
  const [input, setInput] = useState(SAMPLE_MD);
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => renderMarkdown(input), [input]);

  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Dual-Pane Markdown Compiler</span>
        <button onClick={copyHtml} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5">
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied HTML' : 'Copy HTML Output'}
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="md-input" className="block text-[11px] uppercase tracking-wider text-slate-500 mb-1.5">Markdown Input</label>
          <textarea id="md-input" value={input} onChange={(e) => setInput(e.target.value)} className="w-full h-80 p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500" />
        </div>
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-500 mb-1.5">Live Rendered Preview</span>
          {/* renderMarkdown escapes all raw HTML before applying markdown transforms. */}
          <div className="w-full h-80 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 overflow-y-auto" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </div>
  );
}
