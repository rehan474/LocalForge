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
2. **Bulk Image Compressor** (Web Workers)
3. **Private PDF Merger** (`pdf-lib`)
4. **PDF to Word Converter** (.docx)
5. **Word to PDF Compiler**
6. **QR Code Studio** (SVG export)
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
npm run build   # production build
npm run start   # serve the production build
npm run lint    # lint the codebase
```

## 🛠 Stack

- **Next.js 15** + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **pdf-lib**, **browser-image-compression**, **JSZip**, **Lucide** icons
- Web Workers / WebAssembly for heavy client-side processing

## 🔒 Privacy model

Tools are designed to process data locally in browser memory. Nothing you
open in LocalForge is uploaded for processing, which makes it safe for
sensitive documents, tokens and images — and usable fully offline once loaded.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and feature ideas are
welcome via GitHub Issues.

## Author

**Mohammad Rehan** — full-stack developer.
[GitHub](https://github.com/rehan474) · [LinkedIn](https://www.linkedin.com/in/mdrehan474)

MIT licensed — see [LICENSE](LICENSE).
