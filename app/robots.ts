import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// ห้ามใส่ /profile ใน disallow เพราะ Google ต้องเปิดหน้าได้จึงจะเห็น noindex ของหน้านั้น
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
