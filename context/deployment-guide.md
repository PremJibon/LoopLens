# LoopLens — Deployment Guide

## Runtime Model

LoopLens v1 is a **local-first, zero-backend** Next.js `16.5.0` application. It requires no database, no server-side secrets, and no external API keys.

## Local Development

```bash
npm install
npm run dev
```

## Production Build Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

## Recommended Deployment (Vercel or Static/Node Host)

- **Vercel (Zero-Config):** Supports Next.js `16.5.0` App Router, `opengraph-image.tsx` (`next/og`), `sitemap.ts`, `robots.ts`, and `manifest.ts` out of the box.
- **Environment Variables:** Only optional `NEXT_PUBLIC_SITE_URL` for canonical URLs and Open Graph metadata (defaults to `http://localhost:3000` locally). No secrets required.
- **Platform Limitations:** Because all trace analysis runs in the browser, large traces (>10 MB) are constrained by the user's browser tab memory, not serverless function timeouts.
