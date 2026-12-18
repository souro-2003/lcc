// Quick check page: open /api/health to see whether the website can reach the API.
// Shows only the API address and the result, never any password or key.
export const dynamic = "force-dynamic";

export async function GET() {
  const raw = process.env.API_URL;
  const api = (raw ?? "http://localhost:4000").replace(/\/$/, "");
  const started = Date.now();
  try {
    const res = await fetch(`${api}/public/courses`, { cache: "no-store" });
    const text = await res.text();
    let courses: number | null = null;
    try {
      const data = JSON.parse(text);
      courses = Array.isArray(data) ? data.length : null;
    } catch {
      // Not JSON, for example a login page in front of the API
    }
    return Response.json({
      apiUrlSet: Boolean(raw),
      apiUrl: api,
      status: res.status,
      courses,
      looksLikeLoginPage: /vercel|sso|login/i.test(text.slice(0, 2000)) && courses === null,
      firstChars: courses === null ? text.slice(0, 200) : undefined,
      ms: Date.now() - started,
    });
  } catch (e) {
    return Response.json({ apiUrlSet: Boolean(raw), apiUrl: api, error: (e as Error).message, ms: Date.now() - started }, { status: 502 });
  }
}
