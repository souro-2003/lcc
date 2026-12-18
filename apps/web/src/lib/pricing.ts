// Shared by the server and the booking form. Amounts are whole numbers internally and shown in pounds.

export type PayOption = "FULL" | "PARTIAL";
export type CourseLike = { pricePence: number; allowPartial: boolean; depositPence: number };
export type CouponLike = { type: "PERCENT" | "FIXED"; value: number } | null;

export function quote(course: CourseLike, coupon: CouponLike, payOption: PayOption) {
  const subtotal = course.pricePence;
  let discount = 0;
  if (coupon) {
    discount = coupon.type === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  }
  discount = Math.max(0, Math.min(discount, subtotal));
  const total = subtotal - discount;
  const canPartial = course.allowPartial && course.depositPence > 0 && course.depositPence < total;
  const partial = payOption === "PARTIAL" && canPartial;
  const dueNow = partial ? course.depositPence : total;
  return { subtotal, discount, total, canPartial, partial, dueNow, balanceLater: total - dueNow };
}

const fmt = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export const gbp = (pence: number) => fmt.format(pence / 100).replace(/\.00$/, "");

export const pounds = (pence: number) => (pence / 100).toFixed(2);

export function toPence(value: unknown) {
  const n = parseFloat(String(value ?? "").replace(/[£,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

export const TYPE_LABEL: Record<string, string> = {
  CLASSROOM: "Classroom",
  ONLINE: "Online",
  SELF_PACED: "Self paced",
};

export const CATEGORY_LABEL: Record<string, string> = {
  CITB: "CITB",
  CSCS: "CSCS Card",
  NVQ: "NVQ",
  FIRST_AID: "First Aid",
  OTHER: "Other",
};

export const TYPE_HINT: Record<string, string> = {
  CLASSROOM: "Learn face to face with a tutor at our training centre.",
  ONLINE: "Join a live tutor led class from home on Zoom.",
  SELF_PACED: "Study in your own time and finish when it suits you.",
};

export const STATUS_LABEL: Record<string, string> = {
  LEAD: "Form not finished",
  UNPAID: "Unpaid",
  PARTIAL: "Part paid",
  PAID: "Paid",
  CANCELLED: "Cancelled",
};

// Saving shown when the admin has set a higher "was" price for a course. 0 means no discount.
export function savingPence(course: { pricePence: number; wasPricePence?: number }) {
  const was = course.wasPricePence ?? 0;
  return was > course.pricePence ? was - course.pricePence : 0;
}
