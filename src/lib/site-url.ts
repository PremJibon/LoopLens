/**
 * Resolves the canonical public origin for metadata, sitemaps, and robots.txt.
 * Supports explicit NEXT_PUBLIC_SITE_URL as well as Vercel's automatic
 * VERCEL_PROJECT_PRODUCTION_URL and VERCEL_URL environment variables.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    try {
      return new URL(explicit).origin;
    } catch {
      // Fall through to Vercel/default URLs if invalid
    }
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const normalized = vercelProd.startsWith("http")
      ? vercelProd
      : `https://${vercelProd}`;
    try {
      return new URL(normalized).origin;
    } catch {
      // Fall through
    }
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    const normalized = vercelPreview.startsWith("http")
      ? vercelPreview
      : `https://${vercelPreview}`;
    try {
      return new URL(normalized).origin;
    } catch {
      // Fall through
    }
  }

  return "http://localhost:3000";
}
