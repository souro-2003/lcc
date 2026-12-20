import { createHash } from "crypto";

// IndexNow tells Bing (and the search engines that share its list) about a new or changed page straight away.
// Google does not use it; Google finds changes through the sitemap.

const site = () => (process.env.SITE_URL ?? "").replace(/\/$/, "");

// The key is made from the login secret, so it stays the same between deploys
export const indexNowKey = () => createHash("sha256").update(`indexnow:${process.env.AUTH_SECRET ?? "lcc"}`).digest("hex").slice(0, 32);

export function pingIndexNow(paths: string[]) {
  const base = site();
  if (!/^https:\/\//.test(base) || /localhost|127\.0\.0\.1/.test(base) || !paths.length) return;
  const host = new URL(base).host;
  fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: indexNowKey(), keyLocation: `${base}/indexnow.txt`, urlList: paths.map((p) => base + p) }),
  }).catch(() => undefined);
}
