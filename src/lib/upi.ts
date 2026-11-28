/** UPI IDs (VPAs) look like name@bank: letters, digits, dot, dash, underscore, then a handle. */
export const UPI_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,255}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function normalizeUpiId(input: string) {
  return input.trim().replace(/\s+/g, "").toLowerCase();
}

/** Short reference shown in the guest's UPI app and the couple's dashboard, to match payments. */
export function upiReference(contributionId: string) {
  return `SHG${contributionId.replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

/** 12-digit UPI transaction reference (UTR / RRN) as shown in UPI apps. */
export const UPI_REF_RE = /^\d{12}$/;

/**
 * Standard UPI deep link (NPCI "upi://pay"). Opens any UPI app with the payee,
 * amount and note filled in. `tr` is our reference so the couple can match it.
 */
export function buildUpiUri(input: {
  upiId: string;
  payeeName: string;
  amountRupees: number;
  note: string;
  reference: string;
}) {
  // The UPI ID is validated to URL-safe characters and must keep a literal "@":
  // several UPI apps reject "%40" in `pa`. Everything else is percent-encoded (%20, not "+").
  const enc = encodeURIComponent;
  const parts = [
    `pa=${input.upiId}`,
    `pn=${enc(input.payeeName.slice(0, 50))}`,
    `am=${input.amountRupees.toFixed(2)}`,
    `cu=INR`,
    `tn=${enc(input.note.slice(0, 80))}`,
    `tr=${enc(input.reference.slice(0, 35))}`,
  ];
  return `upi://pay?${parts.join("&")}`;
}
