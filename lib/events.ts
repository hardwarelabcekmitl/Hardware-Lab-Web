import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sampleEvents } from "@/lib/dev-sample";
import { EVENT_KIND, type EventKind, type LabEvent } from "@/lib/event-format";

// อ่านปฏิทินแล็บ ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น ชนิดข้อมูลอยู่ที่ lib/event-format.ts
// from, to: ช่วงเวลาที่ต้องการ (เวลาจริง) คืนกิจกรรมที่เริ่มในช่วงนั้น หรือเริ่มก่อนแต่ยังไม่จบ
export async function getEvents(
  from: number,
  to: number,
): Promise<{ items: LabEvent[]; error?: string }> {
  if (await sampleOn()) return { items: sampleEvents(from, to) };
  if (!hasSupabase) return { items: [] };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("events")
    .select("id, title, kind, starts_at, ends_at, all_day, place, detail")
    .lt("starts_at", new Date(to).toISOString())
    .or(
      `starts_at.gte.${new Date(from).toISOString()},ends_at.gte.${new Date(from).toISOString()}`,
    )
    .order("starts_at", { ascending: true })
    .limit(300);
  if (error) {
    console.warn("[events] อ่านไม่ได้ (รัน 0012 แล้วหรือยัง):", error.message);
    return { items: [], error: error.message };
  }
  return {
    items: (data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      kind: (r.kind in EVENT_KIND ? r.kind : "other") as EventKind,
      startsAt: r.starts_at,
      endsAt: r.ends_at,
      allDay: r.all_day,
      place: r.place,
      detail: r.detail,
    })),
  };
}
