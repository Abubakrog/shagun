const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(paise: number) {
  return inr.format(Math.round(paise / 100));
}

export function rupeesToPaise(rupees: number) {
  return Math.round(rupees * 100);
}

export function percent(raised: number, target: number) {
  if (target <= 0) return 0;
  return Math.min(100, Math.floor((raised / target) * 100));
}

export function coupleName(w: { partnerOne: string; partnerTwo: string }) {
  return `${w.partnerOne} & ${w.partnerTwo}`;
}

export function formatWeddingDate(d: string | null) {
  if (!d) return null;
  const date = new Date(`${d}T00:00:00`);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function daysUntil(d: string | null, now: Date) {
  if (!d) return null;
  const target = new Date(`${d}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function relativeTime(date: Date, now: Date) {
  const s = Math.round((now.getTime() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "dashboard", "login", "logout", "signup", "settings", "w", "www",
  "help", "support", "about", "terms", "privacy",
]);

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
