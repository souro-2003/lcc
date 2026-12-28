// SumUp sends its payment notices here. They are passed to the API, which checks the payment with
// SumUp itself before marking the booking paid. If the API could not check it, an error is returned
// so SumUp sends the notice again (after 1 minute, 5 minutes, 20 minutes and 2 hours).
const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  try {
    const res = await fetch(`${API}/payments/sumup/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    return new Response(null, { status: res.ok ? 204 : 503 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
