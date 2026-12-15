import JSZip from 'jszip';
import {
  PDFArray,
  PDFDocument,
  PDFRawStream,
  StandardFonts,
  decodePDFRawStream,
  rgb,
} from 'pdf-lib';

/* ---------------- JSON ---------------- */
export function formatJson(input: string, spaces: number): string {
  const parsed: unknown = JSON.parse(input);
  return spaces === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, spaces);
}

/* ---------------- Base64 (UTF-8 safe) ---------------- */
export function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function decodeBase64Utf8(input: string): string {
  const compact = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!compact) return '';
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) throw new Error('Invalid Base64 input string.');
  const padded = compact.padEnd(Math.ceil(compact.length / 4) * 4, '=');
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error('Invalid Base64 input string.');
  }
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/* ---------------- JWT ---------------- */
export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  isExpired: boolean;
}

function decodeBase64UrlJson(part: string): Record<string, unknown> {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('JWT segment is not a JSON object.');
  }
  return value as Record<string, unknown>;
}

export function decodeJwt(token: string, nowMs: number = Date.now()): DecodedJwt {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    throw new Error('JWT must have 3 dot-separated parts (Header.Payload.Signature)');
  }
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = decodeBase64UrlJson(parts[0]);
    payload = decodeBase64UrlJson(parts[1]);
  } catch {
    throw new Error('Invalid Base64URL encoding or malformed JSON inside token.');
  }
  const exp = payload.exp;
  return { header, payload, isExpired: typeof exp === 'number' ? nowMs >= exp * 1000 : false };
}

/* ---------------- Crypto ---------------- */
export const PASSWORD_CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=';

/** Unbiased (rejection-sampled) password from a CSPRNG. */
export function generatePassword(
  length: number,
  fillRandom: (array: Uint32Array) => void = (a) => globalThis.crypto.getRandomValues(a),
): string {
  if (!Number.isInteger(length) || length < 1 || length > 256) {
    throw new Error('Password length must be between 1 and 256.');
  }
  const limit = Math.floor(0x100000000 / PASSWORD_CHARSET.length) * PASSWORD_CHARSET.length;
  let out = '';
  while (out.length < length) {
    const batch = new Uint32Array(Math.max(16, (length - out.length) * 2));
    fillRandom(batch);
    for (const value of batch) {
      if (value >= limit) continue; // reject to avoid modulo bias
      out += PASSWORD_CHARSET[value % PASSWORD_CHARSET.length];
      if (out.length === length) break;
    }
  }
  return out;
}

/* ---------------- Markdown (escaped first: no raw-HTML XSS) ---------------- */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(escaped: string): string {
  const codeSpans: string[] = [];
  let text = escaped.replace(/`([^`]+)`/g, (_m, code: string) => {
    codeSpans.push(`<code class="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">${code}</code>`);
    return `\u0000${codeSpans.length - 1}\u0000`;
  });
  text = text
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-indigo-400 underline">$1</a>',
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em class="italic">$2</em>');
  return text.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => codeSpans[Number(i)]);
}

export function renderMarkdown(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const html: string[] = [];
  let inCode = false;
  let codeBuffer: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (listType) html.push(`</${listType}>`);
    listType = null;
  };

  for (const rawLine of lines) {
    if (/^```/.test(rawLine.trim())) {
      if (inCode) {
        html.push(
          `<pre class="p-3 my-3 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto font-mono text-slate-200">${escapeHtml(codeBuffer.join('\n'))}</pre>`,
        );
        codeBuffer = [];
        inCode = false;
      } else {
        closeList();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeBuffer.push(rawLine);
      continue;
    }

    const line = rawLine.trimEnd();
    if (!line.trim()) {
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      const sizes = ['text-xl', 'text-lg', 'text-base', 'text-sm', 'text-sm', 'text-xs'];
      html.push(
        `<h${level} class="${sizes[level - 1]} font-bold text-white mt-4 mb-2">${renderInline(escapeHtml(heading[2]))}</h${level}>`,
      );
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      closeList();
      html.push('<hr class="my-4 border-slate-800" />');
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      closeList();
      html.push(
        `<blockquote class="border-l-2 border-indigo-500 pl-4 my-3 text-slate-400 italic">${renderInline(escapeHtml(quote[1]))}</blockquote>`,
      );
      continue;
    }
    const unordered = line.match(/^[-*+]\s+(.*)$/);
    const ordered = line.match(/^\d+[.)]\s+(.*)$/);
    if (unordered || ordered) {
      const type = unordered ? 'ul' : 'ol';
      if (listType !== type) {
        closeList();
        listType = type;
        html.push(`<${type} class="my-2 space-y-1 ${type === 'ul' ? 'list-disc' : 'list-decimal'} ml-5">`);
      }
      html.push(`<li class="text-slate-300">${renderInline(escapeHtml((unordered ?? ordered)![1]))}</li>`);
      continue;
    }
    closeList();
    html.push(`<p class="my-2 leading-relaxed text-slate-300">${renderInline(escapeHtml(line.trim()))}</p>`);
  }
  if (inCode) {
    html.push(
      `<pre class="p-3 my-3 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto font-mono text-slate-200">${escapeHtml(codeBuffer.join('\n'))}</pre>`,
    );
  }
  closeList();
  return html.join('\n');
}

/* ---------------- XML / DOCX ---------------- */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Build a real .docx (OOXML zip) from plain-text paragraphs. */
export async function buildDocx(paragraphs: string[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.folder('_rels')?.file(
    '.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  const body = paragraphs
    .map(
      (p) =>
        `<w:p><w:r><w:t xml:space="preserve">${escapeXml(p)}</w:t></w:r></w:p>`,
    )
    .join('');
  zip.folder('word')?.file(
    'document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
  );
  return zip.generateAsync({ type: 'uint8array' });
}

/** Extract paragraph text from a .docx file's word/document.xml. */
export async function extractDocxParagraphs(bytes: Uint8Array): Promise<string[]> {
  const zip = await JSZip.loadAsync(bytes);
  const entry = zip.file('word/document.xml');
  if (!entry) throw new Error('Not a valid .docx file (word/document.xml missing).');
  const xml = await entry.async('string');
  const paragraphs: string[] = [];
  for (const block of xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? []) {
    const parts: string[] = [];
    const tokenPattern = /<w:t[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>/g;
    let match: RegExpExecArray | null;
    while ((match = tokenPattern.exec(block)) !== null) {
      if (match[1] !== undefined) parts.push(decodeXmlEntities(match[1]));
      else parts.push(match[0].includes('tab') ? '\t' : '\n');
    }
    const text = parts.join('').trim();
    if (text) paragraphs.push(text);
  }
  return paragraphs;
}

/* ---------------- PDF ---------------- */
export async function mergePdfBytes(documents: Uint8Array[]): Promise<Uint8Array> {
  if (documents.length < 2) throw new Error('Select at least two PDF files to merge.');
  const merged = await PDFDocument.create();
  for (const bytes of documents) {
    const pdf = await PDFDocument.load(bytes);
    const pages = await merged.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  return merged.save();
}

function parsePdfLiteral(source: string, start: number): { text: string; end: number } {
  let depth = 1;
  let i = start + 1;
  let out = '';
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '\\') {
      const next = source[i + 1] ?? '';
      const escapes: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
      if (next in escapes) {
        out += escapes[next];
        i += 2;
      } else if (/[0-7]/.test(next)) {
        const octal = source.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] ?? '';
        out += String.fromCharCode(parseInt(octal, 8));
        i += 1 + octal.length;
      } else {
        out += next;
        i += 2;
      }
    } else if (ch === '(') {
      depth += 1;
      out += ch;
      i += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth > 0) out += ch;
      i += 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  return { text: out, end: i };
}

function decodePdfHex(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  const padded = clean.length % 2 ? `${clean}0` : clean;
  let out = '';
  for (let i = 0; i < padded.length; i += 2) {
    out += String.fromCharCode(parseInt(padded.slice(i, i + 2), 16));
  }
  // UTF-16BE with BOM (common for embedded-font text)
  if (out.charCodeAt(0) === 0xfe && out.charCodeAt(1) === 0xff) {
    let decoded = '';
    for (let i = 2; i + 1 < out.length; i += 2) {
      decoded += String.fromCharCode((out.charCodeAt(i) << 8) | out.charCodeAt(i + 1));
    }
    return decoded;
  }
  return out;
}

/** Extract text-showing operators (Tj / TJ / ' / ") from a decoded content stream. */
export function extractTextFromContentStream(source: string): string {
  let result = '';
  let pending = '';
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '(') {
      const parsed = parsePdfLiteral(source, i);
      pending = parsed.text;
      i = parsed.end;
      continue;
    }
    if (ch === '[') {
      let depth = 1;
      let j = i + 1;
      let arrayText = '';
      while (j < source.length && depth > 0) {
        if (source[j] === '(') {
          const parsed = parsePdfLiteral(source, j);
          arrayText += parsed.text;
          j = parsed.end;
        } else if (source[j] === '<' && source[j + 1] !== '<') {
          const close = source.indexOf('>', j);
          if (close === -1) break;
          arrayText += decodePdfHex(source.slice(j + 1, close));
          j = close + 1;
        } else if (source[j] === '[') {
          depth += 1;
          j += 1;
        } else if (source[j] === ']') {
          depth -= 1;
          j += 1;
        } else {
          const number = source.slice(j).match(/^-?\d+(\.\d+)?/);
          if (number) {
            if (parseFloat(number[0]) < -120) arrayText += ' ';
            j += number[0].length;
          } else {
            j += 1;
          }
        }
      }
      pending = arrayText;
      i = j;
      continue;
    }
    if (ch === '<' && source[i + 1] !== '<') {
      const close = source.indexOf('>', i);
      if (close !== -1) {
        pending = decodePdfHex(source.slice(i + 1, close));
        i = close + 1;
        continue;
      }
    }
    const word = source.slice(i).match(/^(Tj|TJ|Td|TD|T\*|ET|'|")(?![A-Za-z*])/);
    if (word) {
      const op = word[1];
      if (op === 'Tj' || op === 'TJ') result += pending;
      else if (op === "'" || op === '"') result += `\n${pending}`;
      else if (result && !result.endsWith('\n')) result += '\n';
      pending = '';
      i += op.length;
      continue;
    }
    i += 1;
  }
  return result
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Best-effort text extraction from a PDF's content streams.
 * Works for text-based PDFs; scanned/image PDFs and some embedded-font
 * encodings may yield little or no text (layout is not preserved).
 */
export async function extractPdfText(bytes: Uint8Array): Promise<{ pageCount: number; pages: string[] }> {
  const pdf = await PDFDocument.load(bytes);
  const pages: string[] = [];
  for (const page of pdf.getPages()) {
    const contents = page.node.Contents();
    const streams: PDFRawStream[] = [];
    if (contents instanceof PDFRawStream) streams.push(contents);
    else if (contents instanceof PDFArray) {
      for (let idx = 0; idx < contents.size(); idx += 1) {
        const ref = contents.get(idx);
        const stream = pdf.context.lookup(ref);
        if (stream instanceof PDFRawStream) streams.push(stream);
      }
    } else if (contents) {
      const stream = pdf.context.lookup(contents);
      if (stream instanceof PDFRawStream) streams.push(stream);
    }
    let pageText = '';
    for (const stream of streams) {
      try {
        const decoded = decodePDFRawStream(stream).decode();
        pageText += `${extractTextFromContentStream(new TextDecoder('latin1').decode(decoded))}\n`;
      } catch {
        // Unsupported filter: skip this stream rather than failing the file.
      }
    }
    pages.push(pageText.trim());
  }
  return { pageCount: pdf.getPageCount(), pages };
}

function toWinAnsiSafe(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF\n\t]/g, '?');
}

/** Render plain-text paragraphs into a clean multi-page PDF. */
export async function paragraphsToPdfBytes(title: string, paragraphs: string[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const margin = 50;
  const lineHeight = 15;
  let page = pdf.addPage();
  let { width, height } = page.getSize();
  let y = height - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdf.addPage();
      ({ width, height } = page.getSize());
      y = height - margin;
    }
  };

  const drawWrapped = (text: string, size: number, useBold: boolean) => {
    const activeFont = useBold ? bold : font;
    const maxWidth = width - margin * 2;
    for (const rawLine of toWinAnsiSafe(text).split('\n')) {
      const words = rawLine.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        y -= lineHeight;
        continue;
      }
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (activeFont.widthOfTextAtSize(candidate, size) > maxWidth && line) {
          ensureSpace(lineHeight);
          page.drawText(line, { x: margin, y, size, font: activeFont, color: rgb(0.12, 0.14, 0.2) });
          y -= lineHeight;
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        ensureSpace(lineHeight);
        page.drawText(line, { x: margin, y, size, font: activeFont, color: rgb(0.12, 0.14, 0.2) });
        y -= lineHeight;
      }
    }
  };

  drawWrapped(title, 16, true);
  y -= 8;
  for (const paragraph of paragraphs) {
    drawWrapped(paragraph, 11, false);
    y -= 6;
  }
  if (paragraphs.length === 0) drawWrapped('(No extractable text was found in the source document.)', 11, false);
  return pdf.save();
}

/* ---------------- Images ---------------- */
export function savedPercent(originalSize: number, compressedSize: number): number {
  if (originalSize <= 0) return 0;
  return Math.max(0, Math.round((1 - compressedSize / originalSize) * 100));
}

