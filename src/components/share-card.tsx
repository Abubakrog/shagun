import { Download, ExternalLink } from "lucide-react";
import QRCode from "qrcode";
import { CopyButton } from "./copy-button";

export async function ShareCard({ url, couple }: { url: string; couple: string }) {
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, color: { dark: "#141414", light: "#ffffff" } });
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `${couple} are getting married! Instead of gifts, they've made a wishlist of what they're saving for. Chip in here: ${url}`,
  )}`;

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div
          className="mx-auto size-32 shrink-0 rounded-xl border border-line bg-white p-2.5 sm:mx-0 [&_svg]:h-full [&_svg]:w-full"
          aria-label="QR code for your wishlist"
          role="img"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Share your wishlist</h2>
          <p className="mt-1 text-sm text-ink-2">
            Send the link to the family group, or print the QR code on your invite card.
          </p>
          <p className="mt-3 truncate rounded-lg bg-bg px-3 py-2 font-mono text-sm text-ink-2">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={url} />
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              Share on WhatsApp
            </a>
            <a href="/dashboard/qr" download className="btn btn-ghost btn-sm">
              <Download className="size-4" /> QR code
            </a>
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              <ExternalLink className="size-4" /> View page
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
