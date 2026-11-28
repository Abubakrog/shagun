export const APP_NAME = "Shagun";
export const APP_TAGLINE = "A wedding wishlist guests can actually chip in to.";

/**
 * The configured public URL, or null if none is set. Server-only, so no NEXT_PUBLIC_ prefix needed.
 * Order: APP_URL → NEXT_PUBLIC_APP_URL (older setups) → Vercel's production domain.
 */
export function configuredAppUrl(): string | null {
  const explicit = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.trim().replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  return null;
}

export function appUrl() {
  return configuredAppUrl() ?? "http://localhost:3000";
}
