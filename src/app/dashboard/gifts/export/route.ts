import { getCurrentUser, getWishlistForUser, listContributions } from "@/lib/data";
import { upiReference } from "@/lib/upi";

function csvCell(value: string | number) {
  let s = String(value);
  // Neutralise spreadsheet formula injection from guest-entered text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const wishlist = await getWishlistForUser(user.id);
  if (!wishlist) return new Response("Not found", { status: 404 });

  const rows = await listContributions(wishlist.id, { limit: 10_000 });
  const header = ["Date", "Name", "Email", "Goal", "Amount (INR)", "Message", "Anonymous", "Amount hidden", "Thanked", "Method", "Payment ID / UPI ref"];
  const lines = rows.map((c) =>
    [
      (c.paidAt ?? c.createdAt).toISOString(),
      c.guestName,
      c.guestEmail,
      c.goalTitle ?? "General fund",
      c.amountPaise / 100,
      c.message,
      c.isAnonymous ? "yes" : "no",
      c.hideAmount ? "yes" : "no",
      c.thankedAt ? "yes" : "no",
      c.method === "upi" ? "Direct UPI" : "Razorpay",
      c.method === "upi" ? c.upiRef || upiReference(c.id) : (c.razorpayPaymentId ?? ""),
    ]
      .map(csvCell)
      .join(","),
  );

  const csv = "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${wishlist.slug}-gifts.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
