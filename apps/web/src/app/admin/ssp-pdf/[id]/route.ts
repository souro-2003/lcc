import { cookies } from "next/headers";
import { COOKIE } from "@/lib/api";

const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

// The complete registration PDF of one SSP entry. Opens only for a signed in admin.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.get("download") ? "?download=1" : "";
  const res = await fetch(`${API}/admin/ssp/${encodeURIComponent(id)}/pdf${download}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": res.headers.get("content-disposition") ?? "inline", "Cache-Control": "private, no-store" },
  });
}
