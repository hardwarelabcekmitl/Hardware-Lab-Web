import { sampleLab } from "@/lib/dev-sample";
import { cleanLab, type LabLayout } from "@/lib/lab-format";
import { sampleOn } from "@/lib/sample-mode";
import { hasSupabase } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

// ผังห้องปฏิบัติการจากตาราง lab_layouts (0033) all = ทุกแบบ (กรรมการ) ไม่งั้นได้เฉพาะผังปัจจุบัน
// กฎของตารางกันซ้ำอีกชั้น: สมาชิกทั่วไปอ่านได้แค่แถวที่ is_current
export async function getLabLayouts(all: boolean): Promise<{
  layouts: LabLayout[];
  error?: { code?: string; message: string };
}> {
  if (await sampleOn())
    return { layouts: sampleLab().filter((l) => all || l.current) };
  if (!hasSupabase) return { layouts: [] };
  const supabase = await createSupabaseServer();
  let query = supabase
    .from("lab_layouts")
    .select("id, name, items, is_current")
    .order("created_at");
  if (!all) query = query.eq("is_current", true);
  const { data, error } = await query;
  if (error) return { layouts: [], error };
  return {
    layouts: data.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      items: cleanLab(r.items),
      current: r.is_current === true,
    })),
  };
}
