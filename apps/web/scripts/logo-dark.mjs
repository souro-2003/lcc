// Makes public/lcc_logo_dark.png from public/lcc_logo.png for the light header:
// any background behind the logo is removed and the white lettering is turned navy.
// The colourful mark in the middle keeps its colours. Runs before dev and build,
// only when the logo has changed, and never stops the site from starting.
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const pub = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const src = join(pub, "lcc_logo.png");
const out = join(pub, "lcc_logo_dark.png");
const NAVY = [25, 61, 104];

try {
  if (!existsSync(src)) process.exit(0);
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) process.exit(0);
  const sharp = (await import("sharp")).default;
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const at = (x, y) => (y * w + x) * 4;

  // 1. Solid background (all four corners the same opaque colour)? Remember it so it can be removed
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
  const c0 = corners[0];
  const same = (i, j, tol) => Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) <= tol;
  const bg = corners.every((c) => data[c + 3] > 200 && same(c, c0, 30)) ? [data[c0], data[c0 + 1], data[c0 + 2]] : null;
  const bgL = bg ? (bg[0] + bg[1] + bg[2]) / 3 : 0;
  const nearBg = (i) => bg && Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 40;

  // 2. Find the colourful mark so its white parts are left alone
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (data[i + 3] < 128 || nearBg(i)) continue;
      const mx = Math.max(data[i], data[i + 1], data[i + 2]);
      const mn = Math.min(data[i], data[i + 1], data[i + 2]);
      if (mx - mn > 70 && mx > 90) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  const pad = Math.round(Math.min(w, h) * 0.07);
  const inMark = (x, y) => x1 >= 0 && x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad;

  // 3. Lettering becomes navy. On a solid background, how far each pixel is from the background
  //    colour towards white sets how solid the navy is, so soft letter edges stay smooth.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (data[i + 3] === 0) continue;
      if (inMark(x, y)) {
        if (nearBg(i)) data[i + 3] = 0;
        continue;
      }
      const mx = Math.max(data[i], data[i + 1], data[i + 2]);
      const mn = Math.min(data[i], data[i + 1], data[i + 2]);
      if (bg) {
        const t = Math.max(0, Math.min(1, ((data[i] + data[i + 1] + data[i + 2]) / 3 - bgL) / (255 - bgL || 1)));
        [data[i], data[i + 1], data[i + 2]] = NAVY;
        data[i + 3] = Math.round(t * data[i + 3]);
      } else if (mn > 150 && mx - mn < 45) [data[i], data[i + 1], data[i + 2]] = NAVY;
    }

  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(out);
  console.log("Made lcc_logo_dark.png for the header");
} catch (e) {
  console.warn("Could not make the header logo, the original logo will be used:", e?.message ?? e);
}
