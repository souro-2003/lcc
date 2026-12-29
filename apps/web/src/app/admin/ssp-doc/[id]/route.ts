import { cookies } from "next/headers";
import { COOKIE } from "@/lib/api";

const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

// An original file a candidate uploaded with the SSP form (ID or certificate), unchanged.
// Opens only for a signed in admin. ?download=1 saves it instead of opening it.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.get("download") ? "?download=1" : "";
  const res = await fetch(`${API}/admin/ssp-docs/${encodeURIComponent(id)}${download}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": res.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
