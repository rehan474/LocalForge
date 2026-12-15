# Contributing to LocalForge

Thanks for your interest! LocalForge is a privacy-first, client-side utility
suite built with Next.js, React and TypeScript.

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

## Ground rules

- **Privacy first.** Tools must process data locally in the browser. Do not
  add features that upload user files or content to a server without clearly
  flagging it in the PR and the UI.
- **Offline-friendly.** Prefer Web Workers / WebAssembly for heavy work so
  the UI stays responsive and the PWA keeps working offline.
- **Small PRs.** One tool or concern per pull request, with a clear title
  (`feat:`, `fix:`, `docs:`, `chore:`).
- **Verify before pushing.** `npm run lint` and `npm run build` should pass;
  CI runs on every pull request.

## Pull requests

1. Fork and branch from `main`.
2. Make your change and test the affected tool end-to-end in the browser.
3. Describe what changed and why; screenshots help for UI changes.
