// Override with NEXT_PUBLIC_MIN_GIFT_RUPEES (e.g. 1 for a live smoke test). Razorpay's floor is ₹1.
// TEMPORARY: default lowered to ₹1 for a production smoke test. Restore to 101 afterwards.
export const MIN_GIFT_RUPEES = Math.max(1, Number(process.env.NEXT_PUBLIC_MIN_GIFT_RUPEES) || 1);
export const MAX_GIFT_RUPEES = 5_00_000;
export const QUICK_AMOUNTS = [501, 1100, 2100, 5100];
