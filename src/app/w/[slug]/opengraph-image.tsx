import { ImageResponse } from "next/og";
import { getPublicWishlist } from "@/lib/data";
import { coupleName, formatINR, formatWeddingDate, percent } from "@/lib/format";

export const alt = "Wedding wishlist";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicWishlist(slug);
  const name = data ? coupleName(data.wishlist) : "A wedding wishlist";
  const date = data ? formatWeddingDate(data.wishlist.weddingDate) : null;
  const goals = data?.goals.slice(0, 3) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#faf9f6",
          color: "#141414",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#76746e" }}>The wedding wishlist of</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, marginTop: 8 }}>{name}</div>
          {date && <div style={{ fontSize: 30, color: "#3d3d3a", marginTop: 8 }}>{date}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {goals.map((g) => {
            const pct = percent(g.raisedPaise, g.targetPaise);
            return (
              <div key={g.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
                  <span style={{ fontWeight: 600 }}>{g.title}</span>
                  <span style={{ color: "#76746e" }}>{formatINR(g.targetPaise)}</span>
                </div>
                <div style={{ display: "flex", height: 14, borderRadius: 7, background: "#e9e6df" }}>
                  <div style={{ width: `${Math.max(pct, 1)}%`, height: 14, borderRadius: 7, background: "#f2c230" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ),
    size,
  );
}
