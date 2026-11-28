import "server-only";
import { headers } from "next/headers";
import { appUrl, configuredAppUrl } from "./brand";

/** Public origin for share links and QR codes. Prefers the configured URL, else the request host. */
export async function getOrigin() {
  const configured = configuredAppUrl();
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return appUrl();
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
