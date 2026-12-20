import { call } from "@/lib/api";

// Proves to Bing that the IndexNow pings sent by the API come from this site
export async function GET() {
  const { key } = await call<{ key: string }>("/public/indexnow-key").catch(() => ({ key: "" }));
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
