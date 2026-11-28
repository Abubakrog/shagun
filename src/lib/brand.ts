export const APP_NAME = "Shagun";
export const APP_TAGLINE = "A wedding wishlist guests can actually chip in to.";

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
