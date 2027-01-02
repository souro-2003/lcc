// Images uploaded in admin are kept by the API. This passes them through at /media/<id>.
// The API address is read when the request comes in, so it works on any server without a rebuild.
export const dynamic = "force-dynamic";

const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return new Response("Not found", { status: 404 });
  try {
    const res = await fetch(`${API}/public/media/${id}`, { cache: "no-store" });
    if (!res.ok) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(res.body, {
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Image not available", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
