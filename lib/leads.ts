import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleLeads } from "@/lib/dev-sample";

// หัวหน้าสายของแต่ละสาย { รหัสสาย: [slug ของคน] } ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// อ่านผ่านฟังก์ชัน track_leads (0012) เพราะตาราง members อ่านได้เฉพาะแถวของตัวเอง ก่อนรัน 0012 ได้ค่าว่าง
export async function getTrackLeads(): Promise<Record<string, string[]>> {
  if (await sampleOn()) return sampleLeads();
  if (!hasSupabase) return {};
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.rpc("track_leads");
  if (error) return {};
  const out: Record<string, string[]> = {};
  for (const r of (data ?? []) as { track: string; person_id: number }[])
    (out[r.track] ??= []).push(String(r.person_id));
  return out;
}
