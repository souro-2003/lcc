// Candidate uploads for the SSP pre-registration form. The file is passed straight to the API,
// which checks its type and size and keeps the original.
const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export const runtime = "nodejs";

export async function POST(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  if (!type.startsWith("multipart/form-data")) return Response.json({ ok: false, error: "Please choose a file" }, { status: 400 });
  try {
    const res = await fetch(`${API}/public/ssp-docs`, {
      method: "POST",
      headers: { "content-type": type },
      body: req.body,
      // Streams the upload instead of holding it in memory
      duplex: "half",
      cache: "no-store",
    } as RequestInit & { duplex: "half" });
    if (res.status === 413) return Response.json({ ok: false, error: "The file is too large." }, { status: 413 });
    const data = await res.json().catch(() => ({ ok: false, error: "The upload failed. Please try again." }));
    return Response.json(data, { status: res.ok ? 200 : res.status });
  } catch {
    return Response.json({ ok: false, error: "The upload failed. Please check your connection and try again." }, { status: 502 });
  }
}
