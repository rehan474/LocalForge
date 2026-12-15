# ⚡ LocalForge — Zero-Server Privacy Utility Suite

[![LocalForge CI](https://github.com/rehan474/LocalForge/actions/workflows/ci.yml/badge.svg)](https://github.com/rehan474/LocalForge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**LocalForge** is a privacy-first suite of media, PDF, developer and security
utilities that runs **100% client-side** in the browser using **Web Workers**
and **WebAssembly**. Your files never leave your device — no uploads, no
server processing, works offline as a PWA.

**Live demo:** https://local-forge-lake.vercel.app

## ✨ 10 core client-side utilities

1. **JSON Formatter & Validator**
2. **Image Compressor** (Web Worker; never returns a larger file)
3. **Private PDF Merger** (`pdf-lib`)
4. **PDF to Word Converter** (extracts the PDF text layer into an editable .docx; layout/images not preserved)
5. **Word to PDF Converter** (renders .docx paragraphs into a clean multi-page PDF)
6. **QR Code Studio** (generated locally — SVG + PNG export, no QR API)
7. **Markdown Live Previewer**
8. **Offline JWT Debugger**
9. **UTF-8 Base64 Codec**
10. **WebCrypto Password & UUID Generator**

## 🚀 Quick start

```bash
npm install
npm run dev     # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint (flat config)
npm run typecheck  # tsc --noEmit
npm test           # node:test suite for the tool logic in src/lib
```

## 🛠 Stack

- **Next.js 15** + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **pdf-lib**, **browser-image-compression**, **JSZip**, **qrcode**, **Lucide** icons
- Web Workers / WebAssembly for heavy client-side processing

## Dashboard

Dark command-centre home with category filters, search, **favourites** and
**recently used** tools (stored only in your browser's `localStorage`), and a
**Cmd/Ctrl + K** command palette with arrow-key navigation.

## 🔒 Privacy model

Every tool processes data locally in browser memory — including QR codes,
which are generated on-device rather than via a third-party QR API. Nothing
you open in LocalForge is uploaded for processing, which makes it safe for
sensitive documents, tokens and images. (Optional AdSense, if enabled by the
site owner via environment variables, loads Google's ad script like any other
website; tool inputs are never sent to it.)

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and feature ideas are
welcome via GitHub Issues.

## Author

**Mohammad Rehan** — full-stack developer.
[GitHub](https://github.com/rehan474) · [LinkedIn](https://www.linkedin.com/in/mdrehan474)

MIT licensed — see [LICENSE](LICENSE).
