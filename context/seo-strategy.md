# LoopLens — SEO Strategy

Grounded in Next.js 16.5.0 Metadata API conventions (`node_modules/next/dist/docs/app/getting-started/metadata-and-og-images.md`) and `openseo-review-web-content`. No paid SEO APIs or external infrastructure required.

## Public Pages & Metadata

- **Unique Title & Description:** Configured via `export const metadata: Metadata` in `src/app/layout.tsx` and per-route overrides where applicable.
  - Title template: `%s | LoopLens`
  - Default title: `LoopLens — Find Out Where Your AI Agent Went Wrong`
  - Description: Concise, accurate positioning as a local-first AI agent execution trace analyzer and debugging tool.
- **Canonical URLs:** `metadataBase` + `alternates.canonical` configured from `NEXT_PUBLIC_SITE_URL` (defaulting safely to `http://localhost:3000` in local dev).
- **Open Graph & Twitter/X:**
  - `src/app/opengraph-image.tsx` (1200 × 630 PNG via `next/og` `ImageResponse`)
  - `src/app/twitter-image.tsx` (1200 × 630 PNG)
- **Icons & Manifest:**
  - `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`
  - `src/app/manifest.ts`
- **Crawlability:**
  - `src/app/sitemap.ts`
  - `src/app/robots.ts`
- **Structured Data (JSON-LD):** Only truthful `SoftwareApplication` schema (name, category `DeveloperApplication`, operatingSystem `Web`, free/local-first). **Never add fake reviews, ratings, or organization claims.**
