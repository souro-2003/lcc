import type { Prisma } from "@prisma/client";

export const FILTERS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Unpaid" },
  { key: "partial", label: "Part paid" },
  { key: "paid", label: "Paid" },
  { key: "cancelled", label: "Cancelled" },
];

export function bookingWhere(filter?: string, q?: string): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {};
  if (filter === "unpaid") where.status = { in: ["LEAD", "UNPAID"] };
  if (filter === "partial") where.status = "PARTIAL";
  if (filter === "paid") where.status = "PAID";
  if (filter === "cancelled") where.status = "CANCELLED";
  const term = (q ?? "").trim();
  if (term) {
    where.OR = [
      { email: { contains: term, mode: "insensitive" } },
      { firstName: { contains: term, mode: "insensitive" } },
      { lastName: { contains: term, mode: "insensitive" } },
      { phone: { contains: term } },
      { ref: { contains: term, mode: "insensitive" } },
    ];
  }
  return where;
}
