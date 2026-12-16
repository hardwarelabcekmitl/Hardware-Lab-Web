import { hasSupabase } from "@/lib/supabase/env";
import { sampleOn } from "@/lib/sample-mode";
import { createSupabaseServer } from "@/lib/supabase/server";
import { bkk } from "@/lib/thai-date";
import { sampleSkillHistory, sampleSkillLog } from "@/lib/dev-sample";

// ประวัติการเปลี่ยนระดับทักษะ (ตาราง skill_log ใน 0012) ใช้ทำกราฟตามเวลาในหน้าภาพรวม
// อ่านเฉพาะช่องที่ใช้นับ ไม่อ่านว่าเป็นของใคร
export type SkillEvent = {
  level: number;
  prev: number;
  source: "self" | "session" | "review" | "start" | "admin";
  at: string;
};
export const WEEKS = 12;
const DAY = 864e5;

// วันจันทร์ 00:00 ตามเวลาไทย ของสัปดาห์ที่มี t (คืนเป็นเวลาจริง)
export function weekStart(t: number) {
  const d = bkk(t);
  const sinceMonday = (d.getUTCDay() + 6) % 7;
  return (
    Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate() - sinceMonday,
    ) -
    7 * 3600e3
  );
}

export async function getSkillLog(
  now: number,
): Promise<{ items: SkillEvent[]; ready: boolean }> {
  const since = weekStart(now) - (WEEKS - 1) * 7 * DAY;
  if (await sampleOn()) return { items: sampleSkillLog(now), ready: true };
  if (!hasSupabase) return { items: [], ready: false };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("skill_log")
    .select("level, prev, source, created_at")
    .gte("created_at", new Date(since).toISOString())
    .order("created_at", { ascending: true })
    .limit(5000);
  // ตารางยังไม่มี (ก่อนรัน 0012)
  if (error) return { items: [], ready: false };
  return {
    items: (data ?? []).map((r) => ({
      level: r.level,
      prev: r.prev,
      source: r.source,
      at: r.created_at,
    })),
    ready: true,
  };
}

export type WeekBucket = {
  start: number;
  self: number;
  session: number;
  review: number;
  total: number;
};
// จำนวนครั้งที่ระดับทักษะขยับขึ้น ต่อสัปดาห์ แยกตามที่มา ไม่นับค่าตั้งต้นตอนเริ่มเก็บ
export function weeklyGains(items: SkillEvent[], now: number): WeekBucket[] {
  const first = weekStart(now) - (WEEKS - 1) * 7 * DAY;
  const weeks: WeekBucket[] = Array.from({ length: WEEKS }, (_, i) => ({
    start: first + i * 7 * DAY,
    self: 0,
    session: 0,
    review: 0,
    total: 0,
  }));
  for (const e of items) {
    // การปรับโดยกรรมการ (admin) ไม่นับเป็นการขยับขึ้นในกราฟนี้
    if (e.source === "start" || e.source === "admin" || e.level <= e.prev)
      continue;
    const i = Math.floor((new Date(e.at).getTime() - first) / (7 * DAY));
    if (i < 0 || i >= WEEKS) continue;
    weeks[i][e.source] += 1;
    weeks[i].total += 1;
  }
  return weeks;
}

// ประวัติระดับทักษะล่าสุดของสมาชิกหนึ่งคน ใช้ในหน้าโปรไฟล์ให้กรรมการเห็นว่าใครแก้อะไรเมื่อไร
export type SkillHistory = {
  skill: string;
  level: number;
  prev: number;
  source: SkillEvent["source"];
  note: string;
  by: string | null; // slug ของคนที่ทำ (ว่าง = สมาชิกแก้เอง)
  at: string;
};
export async function getSkillHistory(person: string): Promise<SkillHistory[]> {
  if (await sampleOn()) return sampleSkillHistory(person);
  if (!hasSupabase) return [];
  const supabase = await createSupabaseServer();
  // select("*") เพราะช่อง note และ by_id มาใน 0013
  const { data, error } = await supabase
    .from("skill_log")
    .select("*")
    .eq("person_id", person)
    .neq("source", "start")
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) return [];
  return (data ?? []).map((r) => ({
    skill: r.skill,
    level: r.level,
    prev: r.prev,
    source: r.source,
    note: r.note ?? "",
    by: r.by_id == null ? null : String(r.by_id),
    at: r.created_at,
  }));
}
