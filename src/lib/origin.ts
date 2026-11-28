import "server-only";
import { headers } from "next/headers";
import { appUrl } from "./brand";

/** Public origin for share links. Prefers NEXT_PUBLIC_APP_URL, falls back to the request host. */
export async function getOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) return appUrl();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return appUrl();
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
