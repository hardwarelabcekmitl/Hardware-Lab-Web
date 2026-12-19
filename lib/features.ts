import { toFeature, type WebFeature } from "@/lib/feature-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// รายการฟีเจอร์ของเว็บสำหรับหน้า /features ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// สมาชิกที่เข้าสู่ระบบอ่านได้ทุกคน (กฎของตาราง web_features ใน 0026) Mockup และโหมดตัวอย่างคืนข้อมูลสมมติ
export async function getFeatures(): Promise<{
  items: WebFeature[];
  error?: string;
}> {
  if (await sampleOn()) {
    const { sampleFeatures } = await import("@/lib/dev-sample");
    return { items: sampleFeatures() };
  }
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("web_features")
    .select("id, title, detail, status, href, owner")
    .order("id");
  if (error) return { items: [], error: error.message };
  return { items: (data ?? []).map(toFeature) };
}
