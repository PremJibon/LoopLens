# LoopLens — Deployment Guide (Vercel)

## Runtime Model

LoopLens v1 is a **local-first, zero-backend** Next.js `16.5.0` application. It requires no database, no server-side secrets, and no external API keys.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Verification

```bash
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
npx playwright test
```

## Deploying to Vercel

1. Push the repository to GitHub (`https://github.com/PremJibon/LoopLens`).
2. Import the repository in **Vercel** (Framework Preset: **Next.js** — auto-detected).
3. **Environment Variables (Optional):**
   - `NEXT_PUBLIC_SITE_URL`: Set to your custom production domain (e.g., `https://looplens.vercel.app`).
   - If omitted, `src/lib/site-url.ts` automatically falls back to Vercel's built-in `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` (and `http://localhost:3000` locally).
4. **Included Vercel Optimizations:**
   - `poweredByHeader: false` and strict HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.ts`.
   - Static prerendering for `/`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/icon.svg`, `/opengraph-image`, and `/twitter-image`.
   - `IBM Plex Sans` and `JetBrains Mono` self-hosted at build time via `next/font/google`.
5. **Platform Limitations:**
   - All trace parsing and analysis run client-side in the browser; large traces (capped at `10 MB` / `50,000` events) are bounded by browser tab memory rather than Vercel serverless function limits.
