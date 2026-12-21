// SumUp sends its payment notices here. They are passed to the API, which checks the payment with
// SumUp itself before marking the booking paid. SumUp needs a quick 2xx answer.
const API = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  await fetch(`${API}/payments/sumup/notify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  }).catch(() => undefined);
  return new Response(null, { status: 204 });
}
