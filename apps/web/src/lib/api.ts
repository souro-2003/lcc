import { unstable_noStore } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// All data comes from the NestJS API. The browser never calls the API directly.
const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export const COOKIE = "lcc_admin";
export const SITE_TAG = "site";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Init = RequestInit & { next?: { revalidate?: number; tags?: string[] } };

async function send<T>(path: string, init: Init): Promise<T> {
  const res = await fetch(API + path, init);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "Request failed");
  return data as T;
}

const json = (method: string, body?: unknown, token?: string): Init => ({
  method,
  cache: "no-store",
  headers: {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  },
  body: body !== undefined ? JSON.stringify(body) : undefined,
});

// Public data for the website. Kept in the Next.js cache so pages are served instantly.
// If the API is down, lists fall back to empty. With strict set the error is thrown instead,
// so a single course or policy page keeps its last good copy and is never cached as "not found".
export async function cached<T>(path: string, fallback: T, strict = false): Promise<T> {
  try {
    const data = await send<T | null>(path, { next: { revalidate: 60, tags: [SITE_TAG] } });
    return data ?? fallback;
  } catch (e) {
    if (strict) throw e;
    console.error(`API not reachable for ${path}:`, (e as Error).message);
    // Never save a page built from the empty fallback: the page is made fresh on each visit instead,
    // and a page saved earlier keeps its last good copy until the API answers again
    unstable_noStore();
    return fallback;
  }
}

// Live call without login (booking form).
export function call<T>(path: string, method = "GET", body?: unknown) {
  return send<T>(path, json(method, body));
}

// Sends a file to the API with the admin login.
export async function adminUpload<T>(path: string, form: FormData): Promise<T> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect("/admin/login");
  const res = await fetch(API + path, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, cache: "no-store" });
  const data = await res.json().catch(() => null);
  if (res.status === 401) redirect("/admin/login");
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "Upload failed");
  return data as T;
}

// Live call with the admin login. Sends the visitor to the login page if the session has ended.
export async function admin<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect("/admin/login");
  try {
    return await send<T>(path, json(method, body, token));
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/admin/login");
    throw e;
  }
}
