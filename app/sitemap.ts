import type { MetadataRoute } from "next";
import { getPublicData } from "@/lib/public-data";
import { getOpenEvents } from "@/lib/public-events";
import { SITE } from "@/lib/site";

// หน้าที่อยากให้ Google เก็บ ไม่ใส่ /profile (noindex) และ /games (ตั้งใจไม่ลิงก์จากหน้าแล็บ ดู AGENTS.md)
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ posts }, events] = await Promise.all([
    getPublicData(),
    getOpenEvents(),
  ]);
  return [
    "/",
    "/events",
    ...posts.map((p) => `/activities/${p.slug}`),
    ...events.map((e) => `/events/${e.slug}`),
  ].map((path) => ({ url: `${SITE}${path}` }));
}
