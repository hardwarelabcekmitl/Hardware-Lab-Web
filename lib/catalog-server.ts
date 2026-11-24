import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { DEFAULT_CATALOG, buildCatalog, type Catalog } from "@/lib/catalog";
import { SUPABASE_KEY as key, SUPABASE_URL as url } from "@/lib/supabase/env";

// อ่าน catalog (ทักษะ แนวทางรายปี แผนที่ของสาย) ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// ตาราง lab_config เปิดให้อ่านได้ทุกคน จึงอ่านด้วย key สาธารณะและเก็บใน cache ของ Next.js ได้
// หน้าแก้ไขของกรรมการล้างป้าย CATALOG_TAG หลังบันทึก เว็บจึงเปลี่ยนทันที
// ตารางยังไม่มี (ก่อนรัน 0012) หรืออ่านไม่ได้ ใช้ค่าตั้งต้นในโค้ด
export const CATALOG_TAG = "catalog";

export const getCatalog = cache(async (): Promise<Catalog> => {
  if (!url || !key) return DEFAULT_CATALOG;
  try {
    const db = createClient(url, key, {
      auth: { persistSession: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            next: { revalidate: 300, tags: [CATALOG_TAG] },
          }),
      },
    });
    const { data, error } = await db.from("lab_config").select("key, value");
    if (error) return DEFAULT_CATALOG;
    return buildCatalog((data ?? []) as { key: string; value: unknown }[]);
  } catch {
    return DEFAULT_CATALOG;
  }
});
