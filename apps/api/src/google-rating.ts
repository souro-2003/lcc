import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { PrismaService } from "./prisma.service";
import { DEFAULT_SETTINGS } from "./util";

// Keeps the Google stars and review count on the website the same as the Google listing.
// Uses the Google Places API with the key in GOOGLE_PLACES_KEY (server only). Without the key nothing
// changes and the rating typed in admin is shown.
const STAMP = "_google_rating_at";
const EVERY_MS = 6 * 60 * 60 * 1000;
const API = "https://places.googleapis.com/v1";

type Place = { id: string; displayName?: { text?: string }; rating?: number; userRatingCount?: number; googleMapsUri?: string };

@Injectable()
export class GoogleRating implements OnApplicationBootstrap {
  private readonly log = new Logger("GoogleRating");
  private running = false;
  constructor(private readonly db: PrismaService) {}

  onApplicationBootstrap() {
    setTimeout(() => void this.refreshIfOld(), 3000);
  }

  // Called on every website settings request; it only does work every 6 hours
  async refreshIfOld() {
    const key = process.env.GOOGLE_PLACES_KEY;
    if (!key || this.running) return;
    const last = await this.db.setting.findUnique({ where: { key: STAMP } }).catch(() => null);
    if (last && Date.now() - Date.parse(last.value) < EVERY_MS) return;
    this.running = true;
    try {
      await this.refresh(key);
    } catch (e) {
      this.log.warn(`Could not update the Google rating: ${(e as Error).message}`);
      // Try again in an hour, not on every visit
      const value = new Date(Date.now() - EVERY_MS + 60 * 60 * 1000).toISOString();
      await this.db.setting.upsert({ where: { key: STAMP }, update: { value }, create: { key: STAMP, value } }).catch(() => undefined);
    } finally {
      this.running = false;
    }
  }

  private async get(key: string): Promise<Record<string, string>> {
    const rows = await this.db.setting.findMany({ where: { key: { in: ["googlePlaceId", "mapAddress", "address", "siteName"] } } });
    return { ...(DEFAULT_SETTINGS as Record<string, string>), ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  private async refresh(key: string) {
    const s = await this.get(key);
    const headers = { "X-Goog-Api-Key": key, "Content-Type": "application/json" };
    let placeId = (s.googlePlaceId ?? "").trim();

    // First time: find the listing. The one named exactly like the business wins, then the one with most reviews.
    if (!placeId) {
      const res = await fetch(`${API}/places:searchText`, {
        method: "POST",
        headers: { ...headers, "X-Goog-FieldMask": "places.id,places.displayName,places.userRatingCount" },
        body: JSON.stringify({ textQuery: s.mapAddress || s.address, regionCode: "GB" }),
      });
      if (!res.ok) throw new Error(`search ${res.status}`);
      const places = ((await res.json()).places ?? []) as Place[];
      const name = (s.siteName || "Learning Connect Construction").toLowerCase().trim();
      const pick =
        places.find((p) => (p.displayName?.text ?? "").toLowerCase().trim() === name) ??
        [...places].sort((a, b) => (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0))[0];
      if (!pick) throw new Error("listing not found");
      placeId = pick.id;
    }

    const res = await fetch(`${API}/places/${encodeURIComponent(placeId)}`, {
      headers: { ...headers, "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,googleMapsUri" },
    });
    if (!res.ok) throw new Error(`details ${res.status}`);
    const p = (await res.json()) as Place;

    const set = (k: string, value: string) => this.db.setting.upsert({ where: { key: k }, update: { value }, create: { key: k, value } });
    const jobs = [set("googlePlaceId", placeId), set(STAMP, new Date().toISOString())];
    if (typeof p.rating === "number") jobs.push(set("googleRating", p.rating.toFixed(1)));
    if (typeof p.userRatingCount === "number") jobs.push(set("googleReviews", String(p.userRatingCount)));
    if (p.googleMapsUri) jobs.push(set("googleReviewsUrl", p.googleMapsUri));
    await this.db.$transaction(jobs);
    this.log.log(`Google rating for ${p.displayName?.text ?? placeId}: ${p.rating} from ${p.userRatingCount} reviews`);
  }
}
