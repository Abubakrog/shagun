import QRCode from "qrcode";
import { getWishlistForUser, getCurrentUser } from "@/lib/data";
import { getOrigin } from "@/lib/origin";

/** High-resolution PNG of the wishlist QR code, for printing on invites. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const wishlist = await getWishlistForUser(user.id);
  if (!wishlist) return new Response("Not found", { status: 404 });

  const url = `${await getOrigin()}/w/${wishlist.slug}`;
  const png = await QRCode.toBuffer(url, { width: 1200, margin: 2, color: { dark: "#141414", light: "#ffffff" } });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${wishlist.slug}-qr.png"`,
      "Cache-Control": "private, no-store",
    },
  });
}
