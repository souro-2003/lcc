"use server";

import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { COOKIE, createToken } from "@/lib/token";
import { toPence } from "@/lib/pricing";
import { applyPayment } from "@/lib/payments";
import { DEFAULT_SETTINGS } from "@/lib/settings";

const str = (fd: FormData, key: string, max = 20000) => String(fd.get(key) ?? "").trim().slice(0, max);
const on = (fd: FormData, key: string) => fd.get(key) === "on";
const int = (fd: FormData, key: string) => Math.max(0, parseInt(str(fd, key), 10) || 0);

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/* Login */

export async function login(fd: FormData) {
  const email = str(fd, "email", 200).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  const ok =
    !!process.env.AUTH_SECRET && !!adminEmail && !!adminPassword && same(email, adminEmail) && same(password, adminPassword);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800));
    redirect("/admin/login?error=1");
  }
  const jar = await cookies();
  jar.set(COOKIE, await createToken(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(COOKIE);
  redirect("/admin/login");
}

/* Courses */

export async function saveCourse(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const title = str(fd, "title", 150);
  if (!title) redirect(`/admin/courses/${id || "new"}?error=title`);

  let slug = slugify(str(fd, "slug") || title) || "course";
  const clash = await db.course.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const type = str(fd, "type");
  const data = {
    title,
    slug,
    type: (["CLASSROOM", "ONLINE", "SELF_PACED"].includes(type) ? type : "CLASSROOM") as
      | "CLASSROOM"
      | "ONLINE"
      | "SELF_PACED",
    summary: str(fd, "summary", 300),
    description: str(fd, "description"),
    pricePence: toPence(fd.get("price")),
    allowPartial: on(fd, "allowPartial"),
    depositPence: toPence(fd.get("deposit")),
    duration: str(fd, "duration", 100),
    location: str(fd, "location", 150),
    dates: str(fd, "dates", 3000),
    imageUrl: str(fd, "imageUrl", 500),
    isActive: on(fd, "isActive"),
    sortOrder: int(fd, "sortOrder"),
  };

  if (id) await db.course.update({ where: { id }, data });
  else await db.course.create({ data });
  revalidatePath("/", "layout");
  redirect("/admin/courses");
}

export async function deleteCourse(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const used = await db.booking.count({ where: { courseId: id } });
  // A course with bookings is hidden instead of deleted so booking history is kept.
  if (used > 0) await db.course.update({ where: { id }, data: { isActive: false } });
  else await db.course.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/admin/courses");
}

/* Coupons */

export async function saveCoupon(fd: FormData) {
  await requireAdmin();
  const code = str(fd, "code", 40).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const type = str(fd, "type") === "FIXED" ? "FIXED" : "PERCENT";
  const value = type === "FIXED" ? toPence(fd.get("value")) : Math.min(100, int(fd, "value"));
  if (!code || value <= 0) redirect("/admin/coupons?error=1");
  const expires = str(fd, "expiresAt");
  const data = {
    type: type as "FIXED" | "PERCENT",
    value,
    maxUses: int(fd, "maxUses"),
    expiresAt: expires ? new Date(`${expires}T23:59:59`) : null,
    isActive: true,
  };
  await db.coupon.upsert({ where: { code }, update: data, create: { code, ...data } });
  redirect("/admin/coupons");
}

export async function toggleCoupon(fd: FormData) {
  await requireAdmin();
  const coupon = await db.coupon.findUnique({ where: { id: str(fd, "id") } });
  if (coupon) await db.coupon.update({ where: { id: coupon.id }, data: { isActive: !coupon.isActive } });
  redirect("/admin/coupons");
}

export async function deleteCoupon(fd: FormData) {
  await requireAdmin();
  await db.coupon.deleteMany({ where: { id: str(fd, "id") } });
  redirect("/admin/coupons");
}

/* Pages: terms, refund policy and any other text page */

export async function savePage(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const title = str(fd, "title", 150);
  if (!title) redirect(`/admin/pages/${id || "new"}?error=title`);
  let slug = slugify(str(fd, "slug") || title) || "page";
  const clash = await db.contentPage.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const data = {
    title,
    slug,
    body: str(fd, "body", 100000),
    showInFooter: on(fd, "showInFooter"),
    showAtBooking: on(fd, "showAtBooking"),
  };
  if (id) await db.contentPage.update({ where: { id }, data });
  else await db.contentPage.create({ data });
  revalidatePath("/", "layout");
  redirect("/admin/pages");
}

export async function deletePage(fd: FormData) {
  await requireAdmin();
  await db.contentPage.deleteMany({ where: { id: str(fd, "id") } });
  revalidatePath("/", "layout");
  redirect("/admin/pages");
}

/* Settings */

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const value = str(fd, key, 1000);
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

/* Bookings */

export async function updateBooking(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  await db.booking.update({
    where: { id },
    data: { adminNotes: str(fd, "adminNotes", 5000), contacted: on(fd, "contacted") },
  });
  redirect(`/admin/bookings/${id}?saved=1`);
}

// For money taken by phone, bank transfer or cash.
export async function recordPayment(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const amount = toPence(fd.get("amount"));
  if (amount > 0) await applyPayment(id, amount);
  redirect(`/admin/bookings/${id}`);
}

export async function setBookingCancelled(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  await db.booking.update({ where: { id }, data: { status: "CANCELLED" } });
  redirect(`/admin/bookings/${id}`);
}

export async function deleteBooking(fd: FormData) {
  await requireAdmin();
  await db.booking.deleteMany({ where: { id: str(fd, "id") } });
  redirect("/admin/bookings");
}
