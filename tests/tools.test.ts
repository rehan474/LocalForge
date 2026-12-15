import { test } from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import { PDFDocument } from 'pdf-lib';
import {
  buildDocx,
  decodeBase64Utf8,
  decodeJwt,
  encodeBase64Utf8,
  extractDocxParagraphs,
  extractPdfText,
  extractTextFromContentStream,
  formatJson,
  generatePassword,
  mergePdfBytes,
  paragraphsToPdfBytes,
  renderMarkdown,
  savedPercent,
} from '../src/lib/tools.ts';

test('JSON: beautify, minify, invalid throws', () => {
  assert.equal(formatJson('{"a":1}', 2), '{\n  "a": 1\n}');
  assert.equal(formatJson('{ "a" : [1, 2] }', 0), '{"a":[1,2]}');
  assert.throws(() => formatJson('{nope', 2));
});

test('Base64: UTF-8 + emoji round-trip, whitespace/url-safe decode, invalid throws', () => {
  const original = 'LocalForge 🔐 café — 100% local';
  const encoded = encodeBase64Utf8(original);
  assert.equal(decodeBase64Utf8(encoded), original);
  assert.equal(decodeBase64Utf8(`  ${encoded.slice(0, 8)}\n${encoded.slice(8)}  `), original);
  assert.equal(decodeBase64Utf8(encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')), original);
  assert.throws(() => decodeBase64Utf8('!!!not-base64!!!'));
  assert.equal(decodeBase64Utf8(''), '');
});

test('JWT: decodes unpadded base64url, expiry, malformed throws', () => {
  const b64url = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  const token = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: '42', name: 'Réhan', exp: 2000000000 })}.sig`;
  const decoded = decodeJwt(token, 1700000000000);
  assert.equal(decoded.header.alg, 'HS256');
  assert.equal(decoded.payload.name, 'Réhan');
  assert.equal(decoded.isExpired, false);
  assert.equal(decodeJwt(token, 2100000000000).isExpired, true);
  assert.throws(() => decodeJwt('only.two'));
  assert.throws(() => decodeJwt('a.b.c'));
  assert.throws(() => decodeJwt(''));
});

test('Crypto: password length/charset, rejection sampling, bounds', () => {
  const password = generatePassword(32);
  assert.equal(password.length, 32);
  assert.match(password, /^[A-Za-z0-9!@#$%^&*()_+\-=]+$/);
  // Values >= limit must be rejected, not modulo-mapped.
  let call = 0;
  const deterministic = generatePassword(4, (array) => {
    call += 1;
    array.fill(call === 1 ? 0xffffffff : 0);
  });
  assert.equal(deterministic, 'AAAA');
  assert.throws(() => generatePassword(0));
  assert.match(globalThis.crypto.randomUUID(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('Markdown: renders structure and escapes raw HTML (no XSS)', () => {
  const html = renderMarkdown('# Title\n\nHello **bold** and `code`\n\n- one\n- two\n\n> quote\n\n[site](https://example.com)');
  assert.match(html, /<h1/);
  assert.match(html, /<strong/);
  assert.match(html, /<li/);
  assert.match(html, /<blockquote/);
  assert.match(html, /href="https:\/\/example\.com"/);
  const xss = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))');
  assert.doesNotMatch(xss, /<script>/);
  assert.doesNotMatch(xss, /<img/);
  assert.doesNotMatch(xss, /href="javascript:/);
  assert.match(xss, /&lt;script&gt;/);
});

test('QR: generated locally as SVG, no external service', async () => {
  const svg = await QRCode.toString('https://github.com/rehan474/LocalForge', { type: 'svg' });
  assert.match(svg, /<svg/);
  assert.doesNotMatch(svg, /qrserver/);
});

test('PDF merge: page counts add up; single doc rejected', async () => {
  const make = async (label: string, pages: number) => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pages; i += 1) doc.addPage().drawText(`${label} ${i + 1}`);
    return doc.save();
  };
  const merged = await mergePdfBytes([await make('A', 2), await make('B', 3)]);
  assert.equal((await PDFDocument.load(merged)).getPageCount(), 5);
  const single = await make('A', 1);
  await assert.rejects(() => mergePdfBytes([single]));
});

test('PDF text extraction: content-stream operators + generated PDF', async () => {
  assert.equal(extractTextFromContentStream('BT (Hello \\(Forge\\)) Tj ET'), 'Hello (Forge)');
  assert.equal(extractTextFromContentStream('BT [(Loc) -200 (alForge)] TJ ET'), 'Loc alForge');
  const doc = await PDFDocument.create();
  doc.addPage().drawText('LocalForge extraction works');
  const { pageCount, pages } = await extractPdfText(await doc.save());
  assert.equal(pageCount, 1);
  assert.match(pages[0], /LocalForge extraction works/);
});

test('DOCX: build then extract paragraphs (XML-escaped)', async () => {
  const paragraphs = ['First <paragraph> & symbols', 'Second paragraph — café'];
  const bytes = await buildDocx(paragraphs);
  assert.deepEqual(await extractDocxParagraphs(bytes), paragraphs);
  await assert.rejects(() => extractDocxParagraphs(new Uint8Array([1, 2, 3])));
});

test('Word->PDF rendering: multi-page, unicode-safe', async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1} with “quotes” and emoji 🔐 and plenty of words to wrap across the page width nicely.`);
  const bytes = await paragraphsToPdfBytes('Converted document', paragraphs);
  const pdf = await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() > 1);
  const { pages } = await extractPdfText(bytes);
  assert.match(pages.join('\n'), /Paragraph 1/);
});

test('Image stats: saved percent', () => {
  assert.equal(savedPercent(1000, 250), 75);
  assert.equal(savedPercent(1000, 1200), 0);
  assert.equal(savedPercent(0, 0), 0);
});
