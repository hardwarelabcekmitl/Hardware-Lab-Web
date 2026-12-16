import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { SessionItem } from "@/lib/session-format";
import { sampleSessions } from "@/lib/dev-sample";

// อ่านรอบสอนจากฐานข้อมูล ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
// ชนิดข้อมูลและตัวจัดรูปวันเวลาอยู่ใน lib/session-format.ts
// now = เวลาตอนอ่าน ส่งต่อให้การ์ดใช้ตัดสินสถานะของรอบ เซิร์ฟเวอร์กับเบราว์เซอร์จึงเห็นตรงกัน
// แสดงรอบที่ผ่านมาย้อนหลังเท่านี้วัน คนสอนจะได้กลับมาเช็กชื่อได้
const PAST_DAYS = 60;

export async function getSessions(): Promise<{
  items: SessionItem[];
  now: number;
  error?: string;
}> {
  const now = Date.now();
  if (await sampleOn()) return { items: await sampleSessions(now), now };
  if (!hasSupabase) return { items: [], now };
  const supabase = await createSupabaseServer();
  const since = new Date(now - PAST_DAYS * 864e5).toISOString();
  const { data, error } = await supabase
    .from("sessions")
    .select(
      "id, title, topic, detail, starts_at, minutes, place, seats, host_id, status, session_people(person_id, attended)",
    )
    .gte("starts_at", since)
    .order("starts_at", { ascending: true });
  if (error) {
    console.warn("[sessions] อ่านไม่ได้ (รัน 0009 แล้วหรือยัง):", error.message);
    return { items: [], now, error: error.message };
  }
  return {
    now,
    items: (data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      topic: r.topic,
      detail: r.detail,
      startsAt: r.starts_at,
      minutes: r.minutes,
      place: r.place,
      seats: r.seats,
      host: String(r.host_id),
      status: r.status === "cancelled" ? "cancelled" : "open",
      people: (
        (r.session_people ?? []) as { person_id: number; attended: boolean }[]
      ).map((p) => ({ slug: String(p.person_id), attended: p.attended })),
    })),
  };
}
