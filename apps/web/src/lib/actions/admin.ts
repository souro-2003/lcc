"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { admin, adminUpload, ApiError, call, COOKIE, SITE_TAG } from "@/lib/api";

// These actions pass the admin forms to the NestJS API, then refresh the cached website pages.

const fields = (fd: FormData) => Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
const id = (fd: FormData) => encodeURIComponent(String(fd.get("id") ?? ""));

function refreshSite() {
  revalidateTag(SITE_TAG);
  revalidatePath("/", "layout");
}

// Login

export async function login(fd: FormData) {
  let token = "";
  try {
    const res = await call<{ token: string }>("/auth/login", "POST", {
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
    });
    token = res.token;
  } catch (e) {
    redirect(e instanceof ApiError && e.status === 401 ? "/admin/login?error=1" : "/admin/login?error=api");
  }
  const jar = await cookies();
  jar.set(COOKIE, token, {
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

// Images

export async function uploadImage(fd: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Please choose an image" };
  const form = new FormData();
  form.append("file", file, file.name);
  if (fd.get("library")) form.append("library", "true");
  try {
    const res = await adminUpload<{ url: string }>("/admin/media", form);
    revalidatePath("/admin/media");
    return { ok: true, url: res.url };
  } catch (e) {
    return { ok: false, error: e instanceof ApiError ? e.message : "Upload failed, please try again" };
  }
}

export async function deleteImage(fd: FormData) {
  await admin(`/admin/media/${id(fd)}`, "DELETE");
  redirect("/admin/media");
}

// Courses

export async function saveCourse(fd: FormData) {
  const res = await admin<{ ok: boolean }>("/admin/courses", "POST", fields(fd));
  if (!res.ok) redirect(`/admin/courses/${String(fd.get("id") ?? "") || "new"}?error=title`);
  refreshSite();
  redirect("/admin/courses");
}

// From the course list or the edit page. "mode" is hide or delete; "bookings=delete" also deletes the course's bookings.
export async function deleteCourse(fd: FormData) {
  const mode = String(fd.get("mode") ?? "delete") === "hide" ? "hide" : "delete";
  const withBookings = String(fd.get("bookings") ?? "") === "delete";
  const res = await admin<{ ok: boolean; error?: string }>(
    `/admin/courses/${id(fd)}?mode=${mode}${withBookings ? "&bookings=delete" : ""}`,
    "DELETE"
  ).catch(() => ({ ok: false, error: "The course could not be deleted." }));
  refreshSite();
  redirect(res.ok ? `/admin/courses?done=${mode}` : `/admin/courses?error=${encodeURIComponent(res.error ?? "The course could not be deleted.")}`);
}

// CSCS card types

export async function saveCard(fd: FormData) {
  const res = await admin<{ ok: boolean }>("/admin/cards", "POST", fields(fd));
  if (!res.ok) redirect(`/admin/cards/${String(fd.get("id") ?? "") || "new"}?error=title`);
  refreshSite();
  redirect("/admin/cards");
}

export async function deleteCard(fd: FormData) {
  await admin(`/admin/cards/${id(fd)}`, "DELETE");
  refreshSite();
  redirect("/admin/cards");
}

// Home banner slides

export async function saveSlide(fd: FormData) {
  const res = await admin<{ ok: boolean }>("/admin/slides", "POST", fields(fd));
  if (!res.ok) redirect(`/admin/slides/${String(fd.get("id") ?? "") || "new"}?error=title`);
  refreshSite();
  redirect("/admin/slides?saved=1");
}

export async function deleteSlide(fd: FormData) {
  await admin(`/admin/slides/${id(fd)}`, "DELETE");
  refreshSite();
  redirect("/admin/slides");
}

// Coupons

export async function saveCoupon(fd: FormData) {
  const res = await admin<{ ok: boolean; error?: string }>("/admin/coupons", "POST", fields(fd));
  refreshSite();
  if (res.ok) redirect("/admin/coupons?saved=1");
  const editing = String(fd.get("id") ?? "");
  redirect(`/admin/coupons?error=${res.error ?? "value"}${editing ? `&edit=${encodeURIComponent(editing)}` : ""}`);
}

export async function toggleCoupon(fd: FormData) {
  await admin(`/admin/coupons/${id(fd)}/toggle`, "POST");
  refreshSite();
  redirect("/admin/coupons");
}

export async function deleteCoupon(fd: FormData) {
  await admin(`/admin/coupons/${id(fd)}`, "DELETE");
  refreshSite();
  redirect("/admin/coupons");
}

// Pages: terms, refund policy and any other text page

export async function savePage(fd: FormData) {
  const res = await admin<{ ok: boolean }>("/admin/pages", "POST", fields(fd));
  if (!res.ok) redirect(`/admin/pages/${String(fd.get("id") ?? "") || "new"}?error=title`);
  refreshSite();
  redirect("/admin/pages");
}

export async function deletePage(fd: FormData) {
  await admin(`/admin/pages/${id(fd)}`, "DELETE");
  refreshSite();
  redirect("/admin/pages");
}

// Settings

export async function saveSettings(fd: FormData) {
  await admin("/admin/settings", "POST", fields(fd));
  refreshSite();
  redirect("/admin/settings?saved=1");
}

// Bookings

export async function updateBooking(fd: FormData) {
  await admin(`/admin/bookings/${id(fd)}`, "PATCH", fields(fd));
  redirect(`/admin/bookings/${id(fd)}?saved=${Date.now()}`);
}

export async function recordPayment(fd: FormData) {
  await admin(`/admin/bookings/${id(fd)}/payment`, "POST", fields(fd));
  redirect(`/admin/bookings/${id(fd)}?saved=${Date.now()}`);
}

export async function syncPayments(fd: FormData) {
  const res = await admin<{ ok: boolean; error?: string }>(`/admin/bookings/${id(fd)}/sync`, "POST").catch(() => ({ ok: false, error: "SumUp could not be checked." }));
  redirect(`/admin/bookings/${id(fd)}?${res.ok ? `checked=${Date.now()}` : `mailerror=${encodeURIComponent(res.error ?? "SumUp could not be checked.")}`}`);
}

export async function setBookingCancelled(fd: FormData) {
  await admin(`/admin/bookings/${id(fd)}/cancel`, "POST");
  redirect(`/admin/bookings/${id(fd)}?saved=${Date.now()}`);
}

export async function deleteBooking(fd: FormData) {
  await admin(`/admin/bookings/${id(fd)}`, "DELETE");
  const back = String(fd.get("back") ?? "");
  redirect(back.startsWith("/admin") ? back : "/admin/bookings");
}

// SSP Registration

export async function updateSsp(fd: FormData) {
  await admin(`/admin/ssp/${id(fd)}`, "PATCH", fields(fd));
  redirect(`/admin/ssp/${id(fd)}?saved=${Date.now()}`);
}

// Moves the entry to Deleted entries (it can be restored)
export async function deleteSsp(fd: FormData) {
  const res = await admin<{ ok: boolean; done?: boolean }>(`/admin/ssp/${id(fd)}`, "DELETE").catch(() => ({ ok: false }));
  const back = String(fd.get("back") ?? "");
  const to = back.startsWith("/admin") ? back : "/admin/ssp";
  redirect(`${to}${to.includes("?") ? "&" : "?"}${res.ok ? "deleted=1" : "failed=1"}`);
}

export async function emailSsp(fd: FormData) {
  const res = await admin<{ ok: boolean; error?: string }>(`/admin/ssp/${id(fd)}/email`, "POST").catch(() => ({ ok: false, error: "The email could not be sent." }));
  redirect(`/admin/ssp/${id(fd)}?${res.ok ? "emailed=1" : `mailerror=${encodeURIComponent(res.error ?? "The email could not be sent.")}`}`);
}

export async function restoreSsp(fd: FormData) {
  const res = await admin<{ ok: boolean }>(`/admin/ssp/${id(fd)}/restore`, "POST").catch(() => ({ ok: false }));
  redirect(res.ok ? `/admin/ssp/${id(fd)}?restored=1` : "/admin/ssp?deleted=1&view=deleted&failed=1");
}

// Removes an entry for good. Only possible from Deleted entries.
export async function purgeSsp(fd: FormData) {
  const res = await admin<{ ok: boolean }>(`/admin/ssp/${id(fd)}/permanent`, "DELETE").catch(() => ({ ok: false }));
  redirect(`/admin/ssp?view=deleted&${res.ok ? "purged=1" : "failed=1"}`);
}

// Sends the booking form PDF to the candidate again
export async function emailBookingForm(fd: FormData) {
  const res = await admin<{ ok: boolean; error?: string }>(`/admin/bookings/${id(fd)}/email`, "POST").catch(() => ({ ok: false, error: "The email could not be sent." }));
  redirect(`/admin/bookings/${id(fd)}?${res.ok ? `emailed=${Date.now()}` : `mailerror=${encodeURIComponent(res.error ?? "The email could not be sent.")}`}`);
}

// Delete several at once from the lists
const safeBack = (fd: FormData, fallback: string) => {
  const back = String(fd.get("back") ?? "");
  return back.startsWith("/admin") ? back : fallback;
};

export async function deleteBookings(fd: FormData) {
  const ids = fd.getAll("ids").map(String).filter(Boolean).slice(0, 500);
  for (const one of ids) await admin(`/admin/bookings/${encodeURIComponent(one)}`, "DELETE").catch(() => undefined);
  redirect(safeBack(fd, "/admin/bookings"));
}

export async function deleteSsps(fd: FormData) {
  const ids = fd.getAll("ids").map(String).filter(Boolean).slice(0, 500);
  for (const one of ids) await admin(`/admin/ssp/${encodeURIComponent(one)}`, "DELETE").catch(() => undefined);
  redirect(safeBack(fd, "/admin/ssp"));
}
